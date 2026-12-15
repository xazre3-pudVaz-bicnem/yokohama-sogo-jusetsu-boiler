/**
 * 価格のスクリプト（pricing-report・pricing-watch）が使う、Git に入らないデータの読み込み。
 * リポジトリは公開されているので、原価と、必要なら競合の価格の記録は private/（.gitignore 済み）に置く。
 *   private/pricing-costs.json            … 原価（形は docs/seo-growth/pricing/pricing-costs.example.json）。環境変数 PRICING_COSTS_FILE でも指定できる
 *   private/competitor-observations.json  … 競合の価格の記録（CompetitorObservation の配列）。環境変数 PRICING_OBSERVATIONS_FILE でも指定できる
 * どちらも無ければ、無いものとして進む（原価が無い機種は「下限が分からない」になり、候補は公開できる扱いにならない）。
 */
import fs from "node:fs";
import path from "node:path";
import { competitorObservations } from "@/data/pricing/competitor-observations";
import type { CompetitorObservation, PriceCost } from "@/data/pricing/types";

export const PRIVATE_DIR = path.join(process.cwd(), "private");

function readJsonArray(file: string, what: string): Record<string, unknown>[] {
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
  if (!Array.isArray(raw)) throw new Error(`${what}のファイルが配列ではありません：${file}`);
  return raw as Record<string, unknown>[];
}

export function loadCosts(): { costs: PriceCost[]; from: string | null } {
  const file = process.env.PRICING_COSTS_FILE || path.join(PRIVATE_DIR, "pricing-costs.json");
  if (!fs.existsSync(file)) return { costs: [], from: null };
  const num = (v: unknown) => (v === null || (typeof v === "number" && Number.isFinite(v) && v >= 0) ? v : NaN);
  const costs = readJsonArray(file, "原価").map((r, i) => {
    // 税込・税抜の書き間違いや抜けを、税込として扱わない（下限が税の分だけ低く出て、原価割れを見逃すため）
    if (r.taxStatus !== "included" && r.taxStatus !== "excluded") throw new Error(`原価のファイルの ${i + 1} 件目：taxStatus は "included"（税込）か "excluded"（税抜）`);
    const c = { ourModel: String(r.ourModel ?? ""), purchase: num(r.purchase), installation: num(r.installation), disposal: num(r.disposal), travel: num(r.travel), warranty: num(r.warranty), minGrossProfit: num(r.minGrossProfit), taxStatus: r.taxStatus, receivedAt: String(r.receivedAt ?? ""), source: String(r.source ?? "") } as PriceCost;
    if (!c.ourModel || [c.purchase, c.installation, c.disposal, c.travel, c.warranty, c.minGrossProfit].some((v) => Number.isNaN(v))) throw new Error(`原価のファイルの ${i + 1} 件目が正しくありません（金額は 0 以上の数か null）`);
    return c;
  });
  return { costs, from: file };
}

const REQUIRED_OBS: (keyof CompetitorObservation)[] = ["ourModel", "catalog", "operator", "site", "url", "observedAt", "listedModel", "modelMatch", "priceTaxIn", "includes", "excludes", "yokohamaService", "subsidyBasis", "comparable", "reason"];

/** リポジトリの記録と、private/ の記録を合わせる（private/ は後ろ＝同じ会社・同じ日なら private/ の行を使う） */
export function loadObservations(): { observations: CompetitorObservation[]; privateFrom: string | null; privateCount: number } {
  const file = process.env.PRICING_OBSERVATIONS_FILE || path.join(PRIVATE_DIR, "competitor-observations.json");
  if (!fs.existsSync(file)) return { observations: competitorObservations, privateFrom: null, privateCount: 0 };
  const extra = readJsonArray(file, "競合の価格の記録").map((r, i) => {
    const missing = REQUIRED_OBS.filter((k) => !(k in r));
    if (missing.length) throw new Error(`競合の価格の記録の ${i + 1} 件目に、${missing.join("・")} がありません（${file}）`);
    if (!Array.isArray(r.includes) || !Array.isArray(r.excludes)) throw new Error(`競合の価格の記録の ${i + 1} 件目：includes・excludes は配列`);
    return r as unknown as CompetitorObservation;
  });
  return { observations: [...competitorObservations, ...extra], privateFrom: file, privateCount: extra.length };
}
