import { BlobError, BlobNotFoundError, BlobPreconditionFailedError, del, get, head, list, put } from "@vercel/blob";

/**
 * 自動投稿のコラムの置き場所：Vercel Blob（非公開のストア。プロジェクトにつなぐと BLOB_READ_WRITE_TOKEN が入る）。
 *
 * 2026-12-07 から（依頼者の方針）：GitHub のアカウントの制限で Actions も Vercel への push の通知も止まったため、
 * 毎日のコラムを content/blog に書いて push する方式をやめ、Vercel の中で完結させる
 * （Vercel Cron → app/api/cron/daily-post → 書く・検査 → ここへ保存 → ISR で表示）。
 * 手書きの記事と 12/5 までの自動投稿は、これまでどおり content/blog（Git）にある。サイトは両方を読む（lib/blog.ts の getAllPosts）。
 *
 * 置き方（pathname。ほかのサイトと同じ形）
 *   blog/posts/<日本時間の YYYY-MM-DD>/<slug>.md … 公開した記事（新しい記事・見直した記事）。content/blog と同じ前付けつきの Markdown
 *                                                 （そのまま content/blog/<slug>.md に移せる）。上書きしない。
 *                                                 見直し（リライト）は、その日のフォルダに同じ slug で置く。同じ slug は updatedAt の新しい方を出す
 *   blog/locks/<YYYY-MM-DD>.json                 … その日の実行の鍵（同時に2つ動かさない。終われば消す。15分より古い鍵は止まった実行の残り）
 *   blog/runs/<YYYY-MM-DD>/<時刻>-<回>-<結果>[-<題材>].json … 毎回の実行の記録（公開・見送り・不合格・失敗の理由。不合格は原稿も）
 *                                                 題材の補充は <時刻>-topics-<added|skipped|failed>.json、
 *                                                 補助金の予算の割合は <時刻>-subsidy-<saved|unchanged|failed>.json
 *   blog/state/topics-auto.json                  … 自動で足した題材（2026-12-07 から。lib/blog-generator/auto-topics.ts。足すだけで、消さない）
 *   blog/locks/topics.json                       … 題材の補充の鍵（同時に2つ動かさない。終われば消す）
 *   blog/state/subsidy/budget-<YYYY-MM-DD>.json  … 給湯省エネ2026事業の予算に対する申請額の割合（公式ページの「◯月◯日0時時点」ごと。
 *                                                 data/subsidy/budget.generated.json と同じ形。lib/subsidy-budget.ts）
 */
export const BLOB_TAG = "blob-posts";
export const POSTS_PREFIX = "blog/posts/";
export const LOCKS_PREFIX = "blog/locks/";
export const RUNS_PREFIX = "blog/runs/";
export const STATE_PREFIX = "blog/state/";
/** 自動で足した題材（{ version: 1, topics: [...] }） */
export const AUTO_TOPICS_PATH = `${STATE_PREFIX}topics-auto.json`;
export const TOPICS_LOCK_PATH = `${LOCKS_PREFIX}topics.json`;
/** 補助金の予算の割合（Cron が置く。画面は同梱の data/subsidy/budget.generated.json と新しい方を出す） */
export const SUBSIDY_PREFIX = `${STATE_PREFIX}subsidy/`;
export const SUBSIDY_TAG = "subsidy-budget";
export const subsidyBudgetPath = (asOf: string) => `${SUBSIDY_PREFIX}budget-${asOf}.json`;

export type BlobEntry = { pathname: string; etag: string; uploadedAt: string; size: number };

/** Blob の操作（本物は vercelBlobOps、試験は memoryBlobOps） */
export interface BlobOps {
  list(prefix: string): Promise<BlobEntry[]>;
  /** 中身（無ければ null）。fresh は CDN のキャッシュを通さずに読む（鍵を読むとき） */
  read(pathname: string, opts?: { fresh?: boolean }): Promise<string | null>;
  head(pathname: string): Promise<BlobEntry | null>;
  /** 無いときだけ作る。すでにあれば "exists"（上書きしない） */
  create(pathname: string, body: string, contentType: string): Promise<"created" | "exists">;
  /** ETag が同じときだけ書き換える。ほかの実行が先に書き換えていれば "conflict" */
  replace(pathname: string, body: string, contentType: string, ifMatch: string): Promise<"replaced" | "conflict">;
  remove(pathname: string): Promise<void>;
}

export const isBlobConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim() || process.env.BLOB_STORE_ID?.trim());

export const postPath = (date: string, slug: string) => `${POSTS_PREFIX}${date}/${slug}.md`;
export const lockPath = (date: string) => `${LOCKS_PREFIX}${date}.json`;
export const slugFromPath = (p: string) => p.slice(p.lastIndexOf("/") + 1).replace(/\.md$/, "");
export const dateFromPath = (p: string) => p.slice(POSTS_PREFIX.length, POSTS_PREFIX.length + 10);

export type RunName = { date: string; time: string; slot: string; status: string; topicId?: string };
/** 実行の記録の置き場所。topicId は題材（記事）の slug（英小文字・数字・ハイフン） */
export const runPath = (date: string, time: string, slot: string, status: string, topicId?: string) =>
  `${RUNS_PREFIX}${date}/${time}-${slot}-${status}${topicId && /^[a-z0-9-]+$/.test(topicId) ? `-${topicId}` : ""}.json`;
/** 実行の記録の名前を読む（形が違えば null） */
export function parseRunPath(p: string): RunName | null {
  const m = p.slice(RUNS_PREFIX.length).match(/^(\d{4}-\d{2}-\d{2})\/(\d{6})-([a-z]+)-(published|skipped|draft|failed)(?:-([a-z0-9-]+))?\.json$/);
  return m && p.startsWith(RUNS_PREFIX) ? { date: m[1], time: m[2], slot: m[3], status: m[4], topicId: m[5] } : null;
}

const toEntry = (b: { pathname: string; etag: string; uploadedAt: Date | string; size?: number | null }): BlobEntry => ({
  pathname: b.pathname,
  etag: b.etag,
  uploadedAt: new Date(b.uploadedAt).toISOString(),
  size: b.size ?? 0,
});

/** 本物の Vercel Blob（非公開）。記事は上書きしないので、キャッシュの時間は既定のまま。鍵だけ 60 秒 */
export function vercelBlobOps(): BlobOps {
  const access = "private" as const;
  const headOf = async (pathname: string): Promise<BlobEntry | null> => {
    try {
      return toEntry(await head(pathname));
    } catch (e) {
      if (e instanceof BlobNotFoundError) return null;
      throw e;
    }
  };
  return {
    async list(prefix) {
      const out: BlobEntry[] = [];
      let cursor: string | undefined;
      do {
        const r = await list({ prefix, cursor, limit: 1000 });
        out.push(...r.blobs.map(toEntry));
        cursor = r.hasMore ? r.cursor : undefined;
      } while (cursor);
      return out;
    },
    async read(pathname, opts) {
      const r = await get(pathname, { access, useCache: !opts?.fresh });
      if (!r || r.statusCode !== 200) return null;
      return await new Response(r.stream).text();
    },
    head: headOf,
    async create(pathname, body, contentType) {
      try {
        await put(pathname, body, { access, contentType, allowOverwrite: false, ...(pathname.startsWith(LOCKS_PREFIX) ? { cacheControlMaxAge: 60 } : {}) });
        return "created";
      } catch (e) {
        // 「This blob already exists」は bad_request の BlobError で返る（2026-12-07 に白岩Works で確かめた）。
        // 文言に頼り切らず、ほかの誤りでも、そこに物があれば「ある」と答える（送った直後に通信が切れて、SDK が再送したときなど）
        if (e instanceof BlobError && /already exists/i.test(e.message)) return "exists";
        if (await headOf(pathname).catch(() => null)) return "exists";
        throw e;
      }
    },
    async replace(pathname, body, contentType, ifMatch) {
      try {
        await put(pathname, body, { access, contentType, ifMatch, cacheControlMaxAge: 60 });
        return "replaced";
      } catch (e) {
        if (e instanceof BlobPreconditionFailedError) return "conflict";
        throw e;
      }
    },
    async remove(pathname) {
      await del(pathname);
    },
  };
}

/** 試験用（メモリーの中）。age で「止まった実行の古い鍵」を作れる */
export function memoryBlobOps(): BlobOps & { files: Map<string, { body: string; etag: string; uploadedAt: string }>; age(pathname: string, ms: number): void } {
  const files = new Map<string, { body: string; etag: string; uploadedAt: string }>();
  let n = 0;
  const entry = (pathname: string): BlobEntry | null => {
    const f = files.get(pathname);
    return f ? { pathname, etag: f.etag, uploadedAt: f.uploadedAt, size: Buffer.byteLength(f.body) } : null;
  };
  const write = (pathname: string, body: string) => files.set(pathname, { body, etag: `"m${++n}"`, uploadedAt: new Date().toISOString() });
  return {
    files,
    age(pathname, ms) {
      const f = files.get(pathname);
      if (f) f.uploadedAt = new Date(Date.parse(f.uploadedAt) - ms).toISOString();
    },
    async list(prefix) {
      return [...files.keys()]
        .filter((p) => p.startsWith(prefix))
        .sort()
        .map((p) => entry(p)!);
    },
    async read(pathname) {
      return files.get(pathname)?.body ?? null;
    },
    async head(pathname) {
      return entry(pathname);
    },
    async create(pathname, body) {
      if (files.has(pathname)) return "exists";
      write(pathname, body);
      return "created";
    },
    async replace(pathname, body, _type, ifMatch) {
      if (files.get(pathname)?.etag !== ifMatch) return "conflict";
      write(pathname, body);
      return "replaced";
    },
    async remove(pathname) {
      files.delete(pathname);
    },
  };
}

/** 鍵の結果（取れたら ref に消すときの pathname） */
export type BlobLock = { ok: true; ref: string; reused: boolean } | { ok: false; reason: string };
/** これより古い鍵は、止まった実行の残りとして引き継ぐ */
export const BLOB_LOCK_STALE_MS = 15 * 60 * 1000;

/**
 * 鍵（pathname）を「無いときだけ作る」で取る（その日の自動投稿の鍵と、題材の補充の鍵で同じ取り方）。
 * 15分より古い鍵は、止まった実行の残りとして、ETag が同じときだけ引き継ぐ。送り直しで「すでにある」と返った自分の鍵は、自分のものとして扱う。
 * force は、新しい鍵でも引き継ぐ（題材・記事を指定した手動の実行）。
 */
export async function takeBlobLock(ops: BlobOps, p: string, runId: string, opts: { force?: boolean; busy?: string } = {}): Promise<BlobLock> {
  const body = JSON.stringify({ runId, startedAt: new Date().toISOString() });
  if ((await ops.create(p, body, "application/json")) === "created") return { ok: true, ref: p, reused: false };
  const held = await ops.head(p);
  if (!held) {
    // ちょうど前の実行が終わって消した
    if ((await ops.create(p, body, "application/json")) === "created") return { ok: true, ref: p, reused: false };
    return { ok: false, reason: "同じ時刻に別の実行が始まったため、こちらは止めました" };
  }
  if (Date.now() - Date.parse(held.uploadedAt) < BLOB_LOCK_STALE_MS && !opts.force) {
    const raw = await ops.read(p, { fresh: true }).catch(() => null);
    if (raw?.includes(runId)) return { ok: true, ref: p, reused: false };
    return { ok: false, reason: opts.busy ?? "ほかの実行が鍵を持っています" };
  }
  if ((await ops.replace(p, body, "application/json", held.etag)) === "replaced") return { ok: true, ref: p, reused: true };
  return { ok: false, reason: "同じ時刻に別の実行が始まったため、こちらは止めました" };
}

/** 少しずつ並べて読む（記事が数百本になっても、一度に数百の要求を出さない） */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}
