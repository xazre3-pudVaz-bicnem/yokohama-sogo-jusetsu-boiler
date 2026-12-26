import { publishedAreas } from "@/data/areas";
import { brands } from "@/data/brands";
import { categories } from "@/data/categories";
import { works, worksOfBrand, worksOfGroup, workUpdatedAt } from "@/data/works";
import { activeClusters, getLocalPosts, MIN_POSTS_TO_INDEX, pageCount, type Post } from "@/lib/blog";
import { img } from "@/lib/images";
import { allContentPages, contentPagePath } from "@/lib/content";
import { latestProductUpdate, productPath, products, productUpdatedAt } from "@/lib/products";
import { SUCCESSOR_PATH, successorBrandPath, successorBrands, successorsUpdatedAt } from "@/lib/successors";
import { errorCodeBrands, errorCodesBrandPath, errorCodesUpdatedAt } from "@/lib/error-codes";

/**
 * サイトの URL の一覧（sitemap.xml・内部リンクの検査・コラムの自動生成のリンクの検査が使う）。
 * ページを足したら、ここにも足す。検索結果に出さないページ（/compare・/contact/thanks・準備中の /works）は sitemap に入れない。
 * サーバー側とスクリプト（tsx）からだけ読む。fs を使う lib/blog を読み込むので、クライアントコンポーネントから import しないこと。
 * コラムの記事の一覧は引数で受け取る（ページ・sitemap.xml・自動投稿は getAllPosts＝Git と Vercel Blob の両方。
 * 省略したとき〔スクリプトの検査〕は getLocalPosts＝content/blog だけ）。
 */

/** images … そのページの主な画像（画像の sitemap に載せる。機種のページの製品写真と、施工事例の当社の現場の写真） */
export type RouteEntry = { path: string; lastModified: string; priority?: number; images?: string[] };

const SITE_UPDATED = "2026-10-14";

/**
 * 固定のページの、中身を実際に直した日（直したときだけ書き換える）。
 * 2026-12-26：トップ・種類別のページ・地域のページに、当社の標準工事費込み価格の一覧を足した。/guide には3ページを足した。
 */
const PAGE_UPDATED: Record<string, string> = {
  "/": "2026-12-26",
  "/gas-water-heater": "2026-12-26",
  "/eco-jozu": "2026-12-26",
  "/ecocute": "2026-12-26",
  "/guide": "2026-12-26",
};
/** 地域のページの共通の区画（価格の欄）を足した日 */
const AREA_TEMPLATE_UPDATED = "2026-12-26";

/** 固定のページ（種類・案内・会社） */
const STATIC_PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/products", priority: 0.9 },
  ...categories.map((c) => ({ path: c.path, priority: 0.9 })),
  { path: "/ene-farm", priority: 0.7 },
  { path: "/subsidy", priority: 0.9 },
  { path: "/guide", priority: 0.7 },
  { path: "/trouble", priority: 0.7 },
  { path: "/area", priority: 0.7 },
  { path: "/flow", priority: 0.6 },
  { path: "/faq", priority: 0.6 },
  { path: "/company", priority: 0.5 },
  { path: "/contact", priority: 0.6 },
  { path: "/contact/photo", priority: 0.6 },
  { path: "/privacy", priority: 0.2 },
];

/** 施工事例の区画を出しているページは、事例を足したときに中身が変わる（その日を lastModified に入れる） */
const latestWork = (list: typeof works) => list.reduce((a, w) => max(a, workUpdatedAt(w)), "");
const WORKS_ON_PAGE: Record<string, typeof works> = {
  "/": works,
  "/flow": works,
  "/ecocute": worksOfGroup("ecocute"),
  "/gas-water-heater": worksOfGroup("gas"),
};

/** 商品のカード（当社の価格つき）を並べているページは、商品データか価格を直したときに中身が変わる（その日を lastModified に入れる） */
function latestProductOnPage(path: string): string {
  if (path === "/" || path === "/products") return latestProductUpdate();
  const cat = categories.find((c) => c.path === path);
  return cat ? latestProductUpdate(products.filter((p) => p.category === cat.id)) : "";
}

/** sitemap.xml に載せる URL（検索結果に出してよいページだけ） */
export function sitemapRoutes(posts: Pick<Post, "slug" | "category" | "updatedAt">[] = getLocalPosts()): RouteEntry[] {
  const latestPost = posts.reduce((a, p) => (p.updatedAt > a ? p.updatedAt : a), SITE_UPDATED);
  const entries: RouteEntry[] = [
    ...STATIC_PAGES.map((p) => ({
      path: p.path,
      priority: p.priority,
      lastModified: max(max(max(p.path === "/" ? latestPost : SITE_UPDATED, PAGE_UPDATED[p.path] ?? SITE_UPDATED), latestProductOnPage(p.path)), latestWork(WORKS_ON_PAGE[p.path] ?? [])),
    })),
    ...brands
      .filter((b) => products.some((p) => p.brand === b.id))
      .map((b) => ({ path: `/products/${b.id}`, priority: 0.8, lastModified: max(latestProductUpdate(products.filter((p) => p.brand === b.id)), latestWork(worksOfBrand(b.id))) })),
    ...products.map((p) => ({ path: productPath(p), priority: 0.7, lastModified: productUpdatedAt(p), images: p.images.map((i) => i.src) })),
    // 古い型番から後継の機種を探すページ（入口と、メーカーごとの一覧。メーカーの案内が1件以上あるときだけ）
    ...(successorBrands().length
      ? [
          { path: SUCCESSOR_PATH, priority: 0.7, lastModified: successorsUpdatedAt(SITE_UPDATED) },
          ...successorBrands().map((b) => ({ path: successorBrandPath(b.id), priority: 0.6, lastModified: successorsUpdatedAt(SITE_UPDATED, b.id) })),
        ]
      : []),
    ...allContentPages().map((p) => ({ path: contentPagePath(p), priority: p.cluster === "subsidy" ? 0.8 : 0.7, lastModified: p.updatedAt })),
    // メーカーごとのエラーコードの一覧（入口の /trouble/error-codes は allContentPages にある）
    ...errorCodeBrands().map((b) => ({ path: errorCodesBrandPath(b.id), priority: 0.6, lastModified: errorCodesUpdatedAt(SITE_UPDATED, b.id) })),
    ...publishedAreas.map((a) => ({ path: `/area/${a.slug}`, priority: a.priority === "A" ? 0.8 : 0.6, lastModified: max(a.updatedAt, AREA_TEMPLATE_UPDATED) })),
  ];
  if (works.length) {
    entries.push({ path: "/works", priority: 0.6, lastModified: works.map(workUpdatedAt).sort().at(-1)!, images: works.map((w) => img(w.cover.image).src) });
    // 施工事例のページは、当社の現場の写真も画像の sitemap に載せる
    for (const w of works) entries.push({ path: `/works/${w.slug}`, priority: 0.6, lastModified: workUpdatedAt(w), images: [...new Set([w.cover.image, ...w.photos.map((p) => p.image)])].map((k) => img(k).src) });
  }
  // コラムは、一覧が index できる本数（MIN_POSTS_TO_INDEX）になってから載せる
  if (posts.length >= MIN_POSTS_TO_INDEX) {
    entries.push({ path: "/blog", priority: 0.6, lastModified: latestPost });
    for (let page = 2; page <= pageCount(posts.length); page++) entries.push({ path: `/blog/page/${page}`, priority: 0.3, lastModified: latestPost });
    // 記事が MIN_POSTS_TO_INDEX 本に満たないカテゴリは noindex（app/blog/category/[slug]）なので、sitemap に入れない
    for (const { cluster, count } of activeClusters(posts)) if (count >= MIN_POSTS_TO_INDEX) entries.push({ path: `/blog/category/${cluster.id}`, priority: 0.4, lastModified: latestPost });
  }
  for (const p of posts) entries.push({ path: `/blog/${p.slug}`, priority: 0.5, lastModified: p.updatedAt });
  return entries;
}

/** サイトに実在するパス（内部リンクの検査用。検索結果に出さないページも含む） */
export function knownPaths(posts: Pick<Post, "slug" | "category" | "updatedAt">[] = getLocalPosts()): Set<string> {
  const set = new Set(sitemapRoutes(posts).map((r) => r.path));
  for (const p of ["/compare", "/works", "/blog", "/contact/thanks", "/feed.xml", "/products/successor"]) set.add(p);
  // 記事の少ないカテゴリ（noindex で sitemap に入れない）も、ページはある
  for (const { cluster } of activeClusters(posts)) set.add(`/blog/category/${cluster.id}`);
  return set;
}

function max(a: string, b: string): string {
  return a > b ? a : b;
}
