import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { getLocalPosts, mergePosts, parsePost, readBlobPosts, type Post } from "@/lib/blog";
import { LOCKS_PREFIX, POSTS_PREFIX, RUNS_PREFIX, lockPath, parseRunPath, postPath, runPath, slugFromPath, vercelBlobOps, type BlobOps } from "@/lib/blog-blob";
import { auditPost } from "@/lib/blog-generator/audit";
import { FACTS_PATH, loadFactSheet } from "@/lib/blog-generator/facts";
import { extractGeneratedBlock, generatedFacts } from "@/lib/blog-generator/facts-source";
import { generatePost, REVIEW_MODEL, todayJst, toMarkdown, WRITER_MODEL, type GenerateOptions, type GenerateResult } from "@/lib/blog-generator/generate";
import type { Fetcher } from "@/lib/blog-generator/live";
import type { ArticleDraft } from "@/lib/blog-generator/validate";

/**
 * 毎日のコラムの自動投稿を、Vercel の中で行う（2026-12-07 から本番。Vercel Cron → app/api/cron/daily-post → ここ）。
 * 書く・検査・読み直しは、これまでの GitHub Actions と同じ generatePost（lib/blog-generator/generate.ts）。違うのは保存先と前後の手順：
 *
 *   1. 記事の一覧 … content/blog（Git）＋ Vercel Blob（blog/posts/<日付>/<slug>.md）。同じ slug は updatedAt の新しい方（lib/blog.ts の mergePosts）
 *   2. 1日1本 … 今日（日本時間）公開・更新した記事が Git にも Blob にも無いこと（generatePost の判定と同じ）→ その日の鍵 blog/locks/<日付>.json を
 *              「無いときだけ作る」（15分より古い鍵は、止まった実行の残りとして ETag が同じときだけ引き継ぐ）→ 鍵を取ったあと・保存の直前にもう一度確かめる
 *   3. 公開の前の点検（GitHub Actions の blog:audit --strict・build に当たる）… 保存する Markdown をサイトと同じ読み方で読めること（parsePost）、
 *      公開済みの記事の点検（auditPost）に、今回の記事が合格すること。ビルド・site:check・seo:audit は Cron の中では動かせない
 *      （記事のページは同じ部品で描かれ、記事ごとの部分〔題名・説明文の長さ・リンク先・検索語の重なり〕は 3 と generatePost の検査で確かめている）
 *   4. 保存 … Blob に「無いときだけ作る」（上書きしない）。見直し（リライト）も、その日のフォルダに同じ slug で置く
 *   5. 鍵は、公開・見送り・不合格・失敗のどれでも消す（予備の回がすぐやり直せる）
 *   6. 実行の記録 … blog/runs/<日付>/<時刻>-<回>-<結果>[-<題材>].json（不合格は原稿と指摘も）。route.ts が書く
 */
export const LOCK_STALE_MS = 15 * 60 * 1000;

export type LockResult = { ok: true; ref: string; reused: boolean } | { ok: false; reason: string };

/** その日の記事（公開・更新）。予備の回の公開の確認と、二重投稿の防止に使う */
export type TodaysPost = { slug: string; title: string; updatedAt: string; source: "blob" | "git" };

export class BlobPostStore {
  private readonly runId = randomUUID();
  /** ops・gitPosts は試験用（既定は本物の Vercel Blob と content/blog） */
  constructor(
    private readonly ops: BlobOps = vercelBlobOps(),
    private readonly gitPosts: () => Post[] = getLocalPosts,
  ) {}

  /** 公開中の記事（Git と Blob を合わせた一覧。サイトの getAllPosts と同じ合わせ方。Next.js のキャッシュは通さない） */
  async allPosts(today: string = todayJst()): Promise<Post[]> {
    const fromBlob = await readBlobPosts(await this.ops.list(POSTS_PREFIX), (e) => this.ops.read(e.pathname));
    return mergePosts(this.gitPosts(), fromBlob, today);
  }

  /**
   * その日に公開・更新した記事（Blob のその日のフォルダ → 合わせた一覧の順に探す）。
   * Blob のその日のフォルダに物があれば、読めなくても「ある」とみなす（二重投稿にしない）
   */
  async todaysPost(today: string, posts?: Post[]): Promise<TodaysPost | null> {
    const entries = (await this.ops.list(`${POSTS_PREFIX}${today}/`)).filter((e) => e.pathname.endsWith(".md"));
    for (const e of entries) {
      const raw = await this.ops.read(e.pathname).catch(() => null);
      let title = "";
      let updatedAt = today;
      try {
        if (raw) ({ title, updatedAt } = parsePost(raw, `${slugFromPath(e.pathname)}.md`));
      } catch {
        // 読めない記事でも「その日の記事がある」には数える
      }
      return { slug: slugFromPath(e.pathname), title, updatedAt, source: "blob" };
    }
    const list = posts ?? (await this.allPosts(today));
    const p = list.find((x) => x.publishedAt === today || x.updatedAt === today);
    return p ? { slug: p.slug, title: p.title, updatedAt: p.updatedAt, source: "git" } : null;
  }

  /** その日に基準を満たさなかった題材・記事（実行の記録の名前。予備の回はこれを選ばない） */
  async rejectedToday(today: string): Promise<Set<string>> {
    const out = new Set<string>();
    for (const e of await this.ops.list(`${RUNS_PREFIX}${today}/`)) {
      const r = parseRunPath(e.pathname);
      if (r?.status === "draft" && r.topicId) out.add(r.topicId);
    }
    return out;
  }

  async acquireLock(today: string, force = false): Promise<LockResult> {
    if (!force) {
      const done = await this.todaysPost(today);
      if (done) return { ok: false, reason: `今日（${today}）は、すでに記事を公開または更新しています（${done.slug}）` };
    }
    const lock = await this.takeLock(today, force);
    if (!lock.ok || force) return lock;
    // 鍵を取る間に、ほかの実行が公開を終えて鍵を消していた場合
    const done = await this.todaysPost(today);
    if (done) {
      await this.release(lock.ref);
      return { ok: false, reason: `今日（${today}）は、すでに記事を公開または更新しています（${done.slug}）` };
    }
    return lock;
  }

  private async takeLock(today: string, force: boolean): Promise<LockResult> {
    const p = lockPath(today);
    const body = JSON.stringify({ runId: this.runId, startedAt: new Date().toISOString() });
    if ((await this.ops.create(p, body, "application/json")) === "created") return { ok: true, ref: p, reused: false };
    const held = await this.ops.head(p);
    if (!held) {
      // ちょうど前の実行が終わって消した
      if ((await this.ops.create(p, body, "application/json")) === "created") return { ok: true, ref: p, reused: false };
      return { ok: false, reason: "同じ時刻に別の実行が始まったため、こちらは止めました" };
    }
    if (Date.now() - Date.parse(held.uploadedAt) < LOCK_STALE_MS && !force) {
      // 自分が置いた鍵が、送り直しで「すでにある」と返った場合は、自分の鍵
      const raw = await this.ops.read(p, { fresh: true }).catch(() => null);
      if (raw?.includes(this.runId)) return { ok: true, ref: p, reused: false };
      return { ok: false, reason: "今日の自動投稿が実行中です" };
    }
    if ((await this.ops.replace(p, body, "application/json", held.etag)) === "replaced") return { ok: true, ref: p, reused: true };
    return { ok: false, reason: "同じ時刻に別の実行が始まったため、こちらは止めました" };
  }

  /** 記事を Blob に置く（上書きしない）。保存の直前に、その日の記事がほかの実行で公開されていないかをもう一度確かめる */
  async save(markdown: string, slug: string, today: string, force = false): Promise<string> {
    if (!force) {
      const done = (await this.ops.list(`${POSTS_PREFIX}${today}/`)).find((e) => e.pathname.endsWith(".md"));
      if (done) throw new Error(`保存の直前に、同じ日の記事が見つかりました（${done.pathname}）。ほかの実行が先に公開したため、こちらは保存しません`);
    }
    const p = postPath(today, slug);
    if ((await this.ops.create(p, markdown, "text/markdown; charset=utf-8")) === "exists") throw new Error(`同じ名前の記事がすでにあります（${p}）`);
    return p;
  }

  async release(ref: string) {
    if (!ref.startsWith(LOCKS_PREFIX)) return;
    await this.ops.remove(ref).catch((e) => console.warn("[blog] 鍵を消せませんでした（15分たつと、次の実行が古い鍵として引き継ぎます）", e));
  }

  /** 実行の記録を置く（失敗しても本体は止めない） */
  async record(today: string, time: string, slot: string, status: string, topicId: string | undefined, body: unknown) {
    await this.ops.create(runPath(today, time, slot, status, topicId), JSON.stringify(body, null, 2), "application/json").catch((e) => console.warn("[blog] 実行の記録を残せませんでした", e));
  }
}

/**
 * 公開の前の点検（GitHub Actions の「blog:audit --strict <slug>」と、ビルドでの記事の読み込みに当たる）。
 * 今回の記事を入れた一覧で、サイトと同じ読み方で読めること・公開済みの記事の点検に合格することを確かめる
 */
export function prePublishCheck(draft: ArticleDraft, markdown: string, posts: Post[], today: string): string[] {
  let post: Post;
  try {
    post = parsePost(markdown, `${draft.slug}.md`);
  } catch (e) {
    return [`サイトで記事として読めません：${e instanceof Error ? e.message : String(e)}`];
  }
  const all = mergePosts(posts.filter((p) => p.slug !== post.slug), [post], today);
  const audit = auditPost(post, all, loadFactSheet(undefined, today));
  return audit.ok ? [] : audit.errors.map((e) => `点検（blog:audit と同じ検査）：${e}`);
}

/**
 * 書く前の自己検査のうち、データを直したときに崩れうるもの（GitHub Actions では、書く前の blog:selftest が毎日これで止めていた）：
 * 事実シート（docs/VERIFIED_FACTS.md）の自動生成の部分が、いまのデータ（programs.ts・site.ts・areas.ts・商品データ・施工事例）と同じこと。
 * 違えば、その日は書かない（npm run blog:facts で作り直して公開し直す）。blog:selftest のほかの検査は、仕組みのコードの検査なので、公開の前に手元で行う
 */
export function factsSheetProblem(): string | null {
  let raw: string;
  try {
    raw = fs.readFileSync(FACTS_PATH, "utf8");
  } catch (e) {
    return `事実シート（docs/VERIFIED_FACTS.md）を読めません：${e instanceof Error ? e.message : String(e)}`;
  }
  const block = extractGeneratedBlock(raw);
  if (block === null) return "事実シート（docs/VERIFIED_FACTS.md）に、自動生成の目印が1組だけある状態になっていません";
  if (block !== generatedFacts()) return "事実シートの自動生成の部分が、いまのデータと違います（npm run blog:facts で作り直してから公開し直してください）";
  return null;
}

/** 1回の実行の結果（route.ts が記録と応答に使う） */
export type DailyResult = {
  status: "published" | "skipped" | "draft" | "failed" | "dry-run";
  mode?: "new" | "refresh";
  slug?: string;
  title?: string;
  location?: string;
  reason?: string;
  problems?: string[];
  attempts?: number;
  cost?: number;
  durationMs: number;
  model: string;
  reviewModel: string;
  log?: string[];
  /** 不合格の日の原稿（Markdown。人が読んで直せるように、記録に残す） */
  article?: string;
};

export type DailyOptions = Pick<GenerateOptions, "topic" | "refresh" | "mode" | "force"> & {
  dryRun?: boolean;
  slot?: string;
  store?: BlobPostStore;
  fetcher?: Fetcher;
  /** 試験用：確認用の原稿（DRY_RUN_FIXTURE）でも保存する（メモリーの中の Blob に置くときだけ使う） */
  allowFixtureSave?: boolean;
  /** 試験用：今日の日付（既定は日本時間の今日） */
  today?: string;
  /** 新しい試行を始めてよい時間（ms。既定 560 秒）と、API の呼び出しを打ち切る時間（既定 740 秒）。関数の上限は 800 秒 */
  budgetMs?: number;
  hardBudgetMs?: number;
};

/** 1回の実行。鍵を取り、書いて検査し、通れば Blob に置く。鍵は必ず消す */
export async function runDailyPost(opts: DailyOptions = {}): Promise<DailyResult> {
  const started = Date.now();
  const today = opts.today ?? todayJst();
  const store = opts.store ?? new BlobPostStore();
  const done = (r: Omit<DailyResult, "durationMs" | "model" | "reviewModel">): DailyResult => ({ ...r, durationMs: Date.now() - started, model: WRITER_MODEL, reviewModel: REVIEW_MODEL });

  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN && !process.env.DRY_RUN_FIXTURE) {
    // GitHub Actions の旧方式と同じ：キーが無いあいだは、失敗にせず何もしない
    return done({ status: "skipped", reason: "ANTHROPIC_API_KEY が Vercel の環境変数にありません（記事は書きません）" });
  }

  const factsProblem = factsSheetProblem();
  if (factsProblem) return done({ status: "failed", reason: `書く前の自己検査で止めました：${factsProblem}` });

  // 題材・記事を指定した実行は、今日の記事があっても書く（GitHub Actions の手動の実行と同じ）
  const forced = Boolean(opts.force || opts.topic || opts.refresh);
  let ref: string | null = null;
  if (!opts.dryRun) {
    const lock = await store.acquireLock(today, forced);
    if (!lock.ok) return done({ status: "skipped", reason: lock.reason });
    ref = lock.ref;
  }
  try {
    const existing = await store.allPosts(today);
    const avoid = opts.slot === "backup" ? await store.rejectedToday(today).catch(() => new Set<string>()) : new Set<string>();
    const result: GenerateResult = await generatePost({
      existing,
      fetcher: opts.fetcher,
      dryRun: opts.dryRun,
      topic: opts.topic,
      refresh: opts.refresh,
      mode: opts.mode,
      force: opts.force,
      avoid,
      today,
      deadline: started + (opts.budgetMs ?? 560_000),
      hardDeadline: started + (opts.hardBudgetMs ?? 740_000),
      gate: async (draft, markdown) => prePublishCheck(draft, markdown, existing, today),
      save: async (draft, markdown) => store.save(markdown, draft.slug, today, forced),
      allowFixtureSave: opts.allowFixtureSave,
    });
    const common = { log: result.log };
    switch (result.status) {
      case "published":
        return done({ status: "published", mode: result.mode, slug: result.draft.slug, title: result.draft.title, location: result.file, attempts: result.attempts, cost: result.cost, ...common });
      case "dry-run":
        return done({ status: "dry-run", mode: result.mode, slug: result.draft.slug, title: result.draft.title, attempts: result.attempts, cost: result.cost, ...common });
      case "skipped":
        return done({ status: "skipped", reason: result.reason, ...common });
      case "blocked":
        // 人の対応が要る（題材が尽きた など）。GitHub Actions では失敗として通知していた
        return done({ status: "failed", reason: result.reason, ...common });
      default: {
        // "rejected"（基準を満たさなかった。try の中の switch は、すべての場合を挙げても TypeScript が終わりに届くとみなすため default にしている）
        return done({
          status: "draft",
          mode: result.mode,
          slug: result.slug,
          title: result.lastDraft?.title,
          reason: result.reason,
          problems: result.problems,
          attempts: result.attempts,
          cost: result.cost,
          article: result.lastDraft ? toMarkdown(result.lastDraft) : undefined,
          ...common,
        });
      }
    }
  } catch (e) {
    return done({ status: "failed", reason: e instanceof Error ? `${e.name}: ${e.message}` : String(e) });
  } finally {
    if (ref) await store.release(ref);
  }
}
