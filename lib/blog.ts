import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { unstable_cache } from "next/cache";
import { cache as reactCache } from "react";
import type { FigureKind } from "@/components/diagram/TypeFigure";
import { getCluster, type BlogCluster } from "@/lib/blog-clusters";
import { BLOB_TAG, POSTS_PREFIX, isBlobConfigured, mapLimit, slugFromPath, vercelBlobOps, type BlobEntry } from "@/lib/blog-blob";
import { postFrontmatterSchema, type PostFrontmatter } from "@/lib/blog-schema";
import type { ImageKey } from "@/lib/images";

/**
 * 給湯器コラムの記事の読み込み（サーバー専用）。記事は前付けつきの Markdown。
 * - content/blog/*.md（Git）… 手書きの記事と、2026-12-05 までの自動投稿（GitHub Actions が足してコミットしていた）
 * - Vercel Blob（lib/blog-blob.ts）… 2026-12-07 からの毎日の自動投稿（Vercel Cron → app/api/cron/daily-post）。同じ形の Markdown
 * サイトは getAllPosts（両方を合わせた一覧・非同期）を使う。スクリプトの検査は getLocalPosts（Git だけ・同期）。
 *
 * frontmatter が検査に通らない記事があると、ビルドを失敗させる（壊れた記事を公開しないため）。
 * lib/routes.ts（sitemap・内部リンクの検査）は、記事の一覧を引数で受け取る（ページは getAllPosts、スクリプトは getLocalPosts）。
 */
export const BLOG_DIR = path.join(process.cwd(), "content", "blog");
export const POSTS_PER_PAGE = 12;
/** コラムの一覧・カテゴリ別の一覧を検索結果に出すのに必要な記事数（これ未満は noindex。sitemap にも載せない） */
export const MIN_POSTS_TO_INDEX = 3;
/** コラム全体の名前（パンくず・見出し・RSS） */
export const BLOG_NAME = "給湯器コラム";
/** コラム全体（/blog）が担当する検索語（記事・固定ページの検索語と重ねない） */
export const BLOG_HUB_KEYWORDS = ["給湯器 コラム", "給湯器 ブログ"];

/** 記事の冒頭と一覧に出す絵。写真は使わない（給湯器の施工写真がまだ無いため） */
export type PostCover = { type: "figure"; kind: FigureKind } | { type: "illust"; image: ImageKey };

export type Post = PostFrontmatter & {
  body: string;
  cluster: BlogCluster;
  cover: PostCover;
  /** 本文の文字数（空白・記号を除く目安） */
  length: number;
  headings: { level: 2 | 3; text: string; id: string }[];
};

/** 見出しの文字列から、ページ内リンク用の id を作る（components/blog/MarkdownBody.tsx と同じ作り方） */
export function headingId(text: string): string {
  return (
    text
      .trim()
      .toLowerCase()
      .replace(/[\s　]+/g, "-")
      .replace(/[^\p{L}\p{N}-]/gu, "")
      .slice(0, 60) || "section"
  );
}

function extractHeadings(body: string): Post["headings"] {
  const out: Post["headings"] = [];
  const seen = new Map<string, number>();
  let inCode = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^```/.test(line)) inCode = !inCode;
    if (inCode) continue;
    const m = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (!m) continue;
    const text = m[2].replace(/[*_`]/g, "");
    let id = headingId(text);
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    if (n > 0) id = `${id}-${n + 1}`;
    out.push({ level: m[1].length as 2 | 3, text, id });
  }
  return out;
}

/** Markdown の記号を除いた本文の文字数 */
export function bodyLength(body: string): number {
  return body
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`|\-]/g, "")
    .replace(/\s+/g, "").length;
}

/** 本文の中のサイト内リンクのパス（クエリと # を除いたもの） */
export function internalLinkPaths(body: string): string[] {
  return [...body.matchAll(/(?<!!)\[[^\]]+\]\((\/[^)\s]*)\)/g)].map((m) => m[1].split(/[?#]/)[0].replace(/(.)\/$/, "$1"));
}

function coverOf(fm: PostFrontmatter, cluster: BlogCluster): PostCover {
  if (fm.figure) return { type: "figure", kind: fm.figure };
  return cluster.cover.type === "figure" ? { type: "figure", kind: cluster.cover.kind } : { type: "illust", image: cluster.cover.image };
}

/** 日本時間の今日（YYYY-MM-DD） */
function todayJst(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

/**
 * 記事の Markdown（前付けつき）を、記事の形にする。content/blog のファイルと Vercel Blob の記事で同じ読み方。
 * 形の誤り（frontmatter・slug とファイル名・日付の順・カテゴリ）があれば例外にする。
 */
export function parsePost(raw: string, file: string): Post {
  const { data, content } = matter(raw);
  const parsed = postFrontmatterSchema.safeParse(data);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" / ");
    throw new Error(`[blog] ${file} の frontmatter が正しくありません → ${detail}`);
  }
  const fm = parsed.data;
  if (`${fm.slug}.md` !== file) throw new Error(`[blog] ${file}: ファイル名と slug（${fm.slug}）が一致していません`);
  if (fm.updatedAt < fm.publishedAt) throw new Error(`[blog] ${file}: updatedAt（${fm.updatedAt}）が publishedAt（${fm.publishedAt}）より前です`);
  const cluster = getCluster(fm.category);
  if (!cluster) throw new Error(`[blog] ${file}: カテゴリ ${fm.category} がありません`);
  const body = content.trim();
  return { ...fm, body, cluster, cover: coverOf(fm, cluster), length: bodyLength(body), headings: extractHeadings(body) };
}

/** 新しい順。同じ日は slug 順で固定する */
const byNewest = (a: Post, b: Post) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug);

let cache: Post[] | null = null;

/**
 * content/blog（Git）の記事（新しい順。今日より先の日付の記事は含めない）。同期で読める（スクリプト・検査用）。
 * サイトの表示は、Vercel Blob の自動投稿も合わせた getAllPosts を使う。
 * フォルダーは BLOG_DIR に固定して読む（引数で受け取ると、Turbopack がプロジェクト全体を各ページの関数に同梱してしまう）
 */
export function getLocalPosts(): Post[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  if (!fs.existsSync(BLOG_DIR)) {
    // 本番の描き直し（ISR）でフォルダーが見つからないのは、同梱の失敗。空の一覧で描き直すと、記事が黙って消えるので、
    // 例外にして、前のページを出しつづけてもらう（next.config.ts の outputFileTracingIncludes を確かめる）
    if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
      throw new Error("[blog] content/blog が見つかりません（記事のファイルが同梱されていない可能性）");
    }
    return (cache = []);
  }
  const files = fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith(".md") && !f.startsWith("_"));
  const posts = files.map((file) => parsePost(fs.readFileSync(path.join(BLOG_DIR, file), "utf8"), file));
  posts.sort(byNewest);
  const today = todayJst();
  return (cache = posts.filter((p) => p.publishedAt <= today));
}

/**
 * Vercel Blob の記事（blog/posts/<日付>/<slug>.md）を記事の形にする。読めない記事（前付けの欠けなど）は、その1本だけ外して記録に残す
 * （Git の記事と違い、ビルドで止められないため。一覧全体は止めない）。read は、ページからは Next.js のキャッシュで包んだもの、Cron からはそのまま
 */
export async function readBlobPosts(entries: BlobEntry[], read: (e: BlobEntry) => Promise<string | null>): Promise<Post[]> {
  const files = entries.filter((e) => e.pathname.startsWith(POSTS_PREFIX) && e.pathname.endsWith(".md"));
  const texts = await mapLimit(files, 8, read);
  const posts: Post[] = [];
  files.forEach((e, k) => {
    const raw = texts[k];
    if (raw === null) return; // 一覧と読み出しの間に消された
    try {
      posts.push(parsePost(raw, `${slugFromPath(e.pathname)}.md`));
    } catch (err) {
      console.error(`[blog] Vercel Blob の記事を読めませんでした（${e.pathname}）`, err);
    }
  });
  return posts;
}

/**
 * Git の記事と Blob の記事を1つの一覧にする（新しい順。今日より先の日付は含めない）。
 * 同じ slug が両方（または Blob に2つ）あるときは、updatedAt の新しい方を出す。同じ日なら Git を優先する
 * （見直し＝リライトした記事は Blob に同じ slug で置かれる。Blob の記事を content/blog に移したときに二重にならないように）
 */
export function mergePosts(fromGit: Post[], fromBlob: Post[], today: string = todayJst()): Post[] {
  const bySlug = new Map<string, Post>(fromGit.map((p) => [p.slug, p]));
  for (const p of [...fromBlob].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))) {
    const cur = bySlug.get(p.slug);
    if (!cur || p.updatedAt > cur.updatedAt) bySlug.set(p.slug, p);
  }
  return [...bySlug.values()].filter((p) => p.publishedAt <= today).sort(byNewest);
}

/**
 * Vercel Blob の自動投稿（2026-12-07 から）。Next.js のキャッシュで包む：
 * - 一覧はタグ BLOB_TAG・1時間。Cron が公開したら revalidateTag(BLOB_TAG) ですぐ捨てる（app/api/cron/daily-post）
 * - 本文は pathname と ETag を鍵に持ちつづける（記事は上書きしない。変われば ETag が変わる＝別の鍵）
 */
const cachedBlobList = unstable_cache(async (): Promise<BlobEntry[]> => vercelBlobOps().list(POSTS_PREFIX), ["yb-blob-list-v1"], { tags: [BLOB_TAG], revalidate: 3600 });
const cachedBlobText = unstable_cache(
  async (pathname: string, etag: string): Promise<string | null> => {
    void etag; // 鍵にだけ使う
    return vercelBlobOps().read(pathname);
  },
  ["yb-blob-text-v1"],
);

async function blobPosts(): Promise<Post[]> {
  if (!isBlobConfigured()) return [];
  try {
    return await readBlobPosts(await cachedBlobList(), (e) => cachedBlobText(e.pathname, e.etag));
  } catch (e) {
    // Next.js の外（tsx のスクリプト・試験）では unstable_cache が使えない → そのまま読む
    if (String(e).includes("incrementalCache missing")) {
      const ops = vercelBlobOps();
      return readBlobPosts(await ops.list(POSTS_PREFIX), (x) => ops.read(x.pathname));
    }
    // 読めないときは投げる：実行時は ISR が前のページを出しつづけ、ビルド時は公開が止まる（前の本番がそのまま）。
    // 「記事が消えた一覧」を作って配らないため
    console.error("[blog] Vercel Blob の記事を読めませんでした", e);
    throw e;
  }
}

/**
 * 公開中の記事（新しい順）。ページ・sitemap・RSS・共有画像はここだけを使う。
 * content/blog（手書きの記事と 12/5 までの自動投稿）＋ Vercel Blob（12/7 からの自動投稿・見直し）。1回の描画の中では1回だけ読む（react の cache）
 */
export const getAllPosts = reactCache(async (): Promise<Post[]> => mergePosts(getLocalPosts(), await blobPosts()));

export async function getPost(slug: string): Promise<Post | undefined> {
  return (await getAllPosts()).find((p) => p.slug === slug);
}

export async function getPostsByCluster(id: string): Promise<Post[]> {
  return (await getAllPosts()).filter((p) => p.category === id);
}

/** 複数のカテゴリにまたがる記事（先に挙げたカテゴリを優先） */
export async function getPostsByClusters(ids: string[], limit = 4): Promise<Post[]> {
  const all = await getAllPosts();
  const out: Post[] = [];
  for (const id of ids) for (const p of all) if (p.category === id && !out.includes(p)) out.push(p);
  return out.slice(0, limit);
}

/**
 * 固定ページ（/guide/timing・/hybrid など）の「関連コラム」に出す記事。
 * そのページを親ページにしているカテゴリの記事 → relatedPages に挙げている記事 → 本文からリンクしている記事 の順。
 */
export async function getPostsByPage(pagePath: string, limit = 4): Promise<Post[]> {
  const all = await getAllPosts();
  const picked: Post[] = [];
  const add = (p: Post) => {
    if (!picked.includes(p) && picked.length < limit) picked.push(p);
  };
  all.filter((p) => p.cluster.pillar.href === pagePath).forEach(add);
  all.filter((p) => p.relatedPages.includes(pagePath)).forEach(add);
  // 地域のページ（/area/<slug>）は、その地域を relatedAreas に挙げた記事も
  const area = /^\/area\/([a-z0-9-]+)$/.exec(pagePath)?.[1];
  if (area) all.filter((p) => p.relatedAreas.includes(area)).forEach(add);
  all.filter((p) => internalLinkPaths(p.body).includes(pagePath)).forEach(add);
  return picked;
}

/** 機種のページに出す記事（その機種を relatedProducts に挙げているか、本文からリンクしている記事） */
export async function getPostsByProduct(product: { id: string; brand: string; slug: string }, limit = 3): Promise<Post[]> {
  const href = `/products/${product.brand}/${product.slug}`;
  return (await getAllPosts()).filter((p) => p.relatedProducts.includes(product.id) || internalLinkPaths(p.body).includes(href)).slice(0, limit);
}

/** 地域のページに出す記事 */
export async function getPostsByArea(areaSlug: string, limit = 4): Promise<Post[]> {
  return (await getAllPosts()).filter((p) => p.relatedAreas.includes(areaSlug) || internalLinkPaths(p.body).includes(`/area/${areaSlug}`)).slice(0, limit);
}

/**
 * 記事の下に出す関連記事。指定があればそれを、足りなければ 同じカテゴリ → 同じ親ページ → 同じ固定ページ・機種を挙げた記事 の順に補う。
 */
export async function getRelatedPosts(post: Post, limit = 3): Promise<Post[]> {
  const all = (await getAllPosts()).filter((p) => p.slug !== post.slug);
  const picked: Post[] = [];
  const add = (p?: Post) => {
    if (p && !picked.includes(p) && picked.length < limit) picked.push(p);
  };
  post.relatedArticles.forEach((slug) => add(all.find((p) => p.slug === slug)));
  all.filter((p) => p.category === post.category).forEach(add);
  all.filter((p) => p.cluster.pillar.href === post.cluster.pillar.href).forEach(add);
  all.filter((p) => p.relatedPages.some((x) => post.relatedPages.includes(x)) || p.relatedProducts.some((x) => post.relatedProducts.includes(x))).forEach(add);
  return picked;
}

export function pageCount(total: number): number {
  return Math.max(1, Math.ceil(total / POSTS_PER_PAGE));
}

export function paginate<T>(items: T[], page: number): T[] {
  return items.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);
}

/** 記事が1本以上あるカテゴリ（一覧のタブ・サイトマップ用）。記事の多い順。posts は getAllPosts（ページ）か getLocalPosts（スクリプト）の一覧 */
export function activeClusters(posts: Pick<Post, "category">[]): { cluster: BlogCluster; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of posts) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  return [...counts.entries()]
    .map(([id, count]) => ({ cluster: getCluster(id)!, count }))
    .sort((a, b) => b.count - a.count || a.cluster.genre - b.cluster.genre);
}
