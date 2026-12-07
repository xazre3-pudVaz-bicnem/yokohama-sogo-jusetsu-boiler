import { unstable_cache } from "next/cache";
import bundled from "@/data/subsidy/budget.generated.json";
import { kyutouShoene2026 as k } from "@/data/subsidy/programs";
import { SUBSIDY_PREFIX, SUBSIDY_TAG, isBlobConfigured, subsidyBudgetPath, vercelBlobOps, type BlobOps } from "@/lib/blog-blob";

/**
 * 給湯省エネ2026事業の「予算に対する申請額の割合」（公式ページの値）の取り直しと置き場所。
 *
 * - 2026-12-05 まで：GitHub Actions（daily-blog.yml、12-07 からは subsidy-budget.yml）が毎日 npm run subsidy:budget で取り直し、
 *   data/subsidy/budget.generated.json をコミットして push → Vercel が本番を作り直していた。
 * - 2026-12-07 から：GitHub のアカウントの制限で Actions も push を受けた本番の更新も止まったため、Vercel Cron
 *   （/api/cron/daily-post?slot=subsidy。毎日 11:47 日本時間）が同じ公式ページを同じ読み方で取り直し、時点が新しければ
 *   Vercel Blob の blog/state/subsidy/budget-<時点>.json に置く（前の値は消さない＝これまでのコミットの履歴の代わり）。
 *   画面（components/sections/BudgetMeter）は loadBudget で、同梱のファイルと Blob の新しい方を読む（1時間のキャッシュ。置いたら描き直す）。
 * - 読み方（parseBudgetGraph）は scripts/check-subsidy.ts（npm run subsidy:budget・subsidy:check）と共通。
 * - 予算が 100％ に達したら、BudgetMeter は「受付終了」に切り替わる。ほかの表示（機種の補助金の札・補助金のページの題名など）は
 *   同梱の値で判定しているため、Cron の記録に「programs.ts の status と closed を直して公開し直す」の知らせ（warning）を出す
 *   （npm run subsidy:check が前から出していた指示と同じ）。
 */
export type BudgetData = { percent: number; removalBonusPercent: number; asOf: string; fetchedAt: string; source: string };

/** 同梱の値（ビルドのときの data/subsidy/budget.generated.json） */
export const bundledBudget: BudgetData = bundled;

const UA = "Mozilla/5.0 (compatible; yokoju-boiler-site-check/1.0; +https://www.yokohama-sogo-jusetsu.com/)";

export const stripTags = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ");

/** 「予算に対する申請額の割合」のページから、割合（％）と「◯年◯月◯日0時時点」を読む（読めなければ例外） */
export function parseBudgetGraph(html: string): { percent: number; asOf: string } {
  const m = /<span class="number">\s*(\d{1,3}(?:\.\d+)?)\s*<\/span>\s*<span class="symbol">\s*[%％]/.exec(html);
  const d = /(\d{4})年(\d{1,2})月(\d{1,2})日\s*0時時点/.exec(stripTags(html));
  if (!m || !d) throw new Error("割合か時点の表記が見つかりません（ページの作りが変わった可能性）");
  const percent = Number(m[1]);
  if (!(percent >= 0 && percent <= 100)) throw new Error(`割合の値が範囲外です：${m[1]}`);
  const asOf = `${d[1]}-${d[2].padStart(2, "0")}-${d[3].padStart(2, "0")}`;
  return { percent, asOf };
}

/** 公式ページを取る（20 秒で打ち切る。scripts/check-subsidy.ts と同じ名乗り） */
export async function fetchOfficialText(url: string): Promise<string> {
  const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "ja" }, signal: AbortSignal.timeout(20_000), cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}（${url}）`);
  return res.text();
}

const isBudget = (v: unknown): v is BudgetData => {
  const b = v as Partial<BudgetData> | null;
  return !!b && typeof b.percent === "number" && typeof b.removalBonusPercent === "number" && typeof b.asOf === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.asOf);
};

/** Blob にある、いちばん新しい時点の値（無ければ null） */
export async function latestStoredBudget(ops: BlobOps): Promise<BudgetData | null> {
  const entries = (await ops.list(SUBSIDY_PREFIX)).filter((e) => /\/budget-\d{4}-\d{2}-\d{2}\.json$/.test(e.pathname)).sort((a, b) => a.pathname.localeCompare(b.pathname));
  for (const e of entries.reverse()) {
    const raw = await ops.read(e.pathname);
    try {
      const v = raw ? (JSON.parse(raw) as unknown) : null;
      if (isBudget(v)) return v;
    } catch {
      // 壊れた値は飛ばして、1つ前の時点を使う
    }
  }
  return null;
}

/** 時点の新しい方（同じなら a） */
export const newerBudget = (a: BudgetData, b: BudgetData | null): BudgetData => (b && b.asOf > a.asOf ? b : a);

export type BudgetRefresh = {
  status: "saved" | "unchanged" | "failed";
  percent?: number;
  removalBonusPercent?: number;
  asOf?: string;
  /** 取り直す前の、いちばん新しい値の時点（同梱のファイルか Blob） */
  previousAsOf?: string;
  path?: string;
  reason?: string;
  /** 人の対応が要る知らせ（予算の上限に達した など） */
  warning?: string;
};

/**
 * 公式ページを取り直して、時点が新しければ Blob に置く（npm run subsidy:budget と同じ公式ページ・同じ読み方・同じ確かめ）。
 *   - 割合が 0〜100 の数字で、「◯年◯月◯日0時時点」が読めること（読めなければ置かずに failed）
 *   - 公式の時点が保存済み（同梱のファイル・Blob）より古いときは置かない（スクリプトと同じ「注意」）。同じ時点なら置かない
 * get と pauseMs は試験用（既定は本物の取得と、2つの取得のあいだの 1 秒の間）。
 */
export async function refreshSubsidyBudget(ops: BlobOps = vercelBlobOps(), get: (url: string) => Promise<string> = fetchOfficialText, pauseMs = 1000): Promise<BudgetRefresh> {
  try {
    const main = parseBudgetGraph(await get(k.urls.graph));
    if (pauseMs > 0) await new Promise((r) => setTimeout(r, pauseMs));
    const removal = parseBudgetGraph(await get(k.urls.removalGraph));
    const prev = newerBudget(bundledBudget, await latestStoredBudget(ops));
    const base = { percent: main.percent, removalBonusPercent: removal.percent, asOf: main.asOf, previousAsOf: prev.asOf };
    if (main.asOf < prev.asOf) return { status: "unchanged", ...base, reason: `公式の時点（${main.asOf}）が、保存済みの時点（${prev.asOf}）より古いため、置きませんでした` };
    if (main.asOf === prev.asOf) return { status: "unchanged", ...base, reason: `保存済みの時点（${prev.asOf}）と同じです` };
    const next: BudgetData = { percent: main.percent, removalBonusPercent: removal.percent, asOf: main.asOf, fetchedAt: new Date().toISOString(), source: k.urls.graph };
    const p = subsidyBudgetPath(main.asOf);
    if ((await ops.create(p, `${JSON.stringify(next, null, 2)}\n`, "application/json")) === "exists") {
      return { status: "unchanged", ...base, path: p, reason: "同じ時点の値を、ほかの実行が先に置いていました" };
    }
    return {
      status: "saved",
      ...base,
      path: p,
      ...(main.percent >= 100
        ? { warning: "予算の上限（100％）に達しました。BudgetMeter は「受付終了」に切り替わります。data/subsidy/programs.ts の status と closed を直し、npm run blog:facts のあと公開し直してください（機種の札・補助金のページの題名は、同梱の値で判定しているため）" }
        : {}),
    };
  } catch (e) {
    return { status: "failed", reason: e instanceof Error ? e.message : String(e) };
  }
}

const cachedStored = unstable_cache(async (): Promise<BudgetData | null> => latestStoredBudget(vercelBlobOps()), ["yb-subsidy-budget-v1"], { tags: [SUBSIDY_TAG], revalidate: 3600 });

/** 画面に出す値：同梱のファイルと Blob の新しい方。Blob を読めないときは同梱のファイル（古ければ BudgetMeter が数値を出さない） */
export async function loadBudget(): Promise<BudgetData> {
  if (!isBlobConfigured()) return bundledBudget;
  try {
    return newerBudget(bundledBudget, await cachedStored());
  } catch (e) {
    if (!String(e).includes("incrementalCache missing")) console.error("[subsidy] Vercel Blob の予算の割合を読めませんでした（同梱の値を使います）", e);
    return bundledBudget;
  }
}
