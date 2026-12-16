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

/**
 * 記録の1件の値の形を確かめる（JSON は型が無いので、"false" のような文字列の真偽値や、決まりに無い値がそのまま通らないように）。
 * 例：comparable が "false"（文字列）だと、真として扱われ、比べない記録で最低価格を作ってしまう。誤りの一覧を返す。
 */
export function observationShapeErrors(r: Record<string, unknown>): string[] {
  const errs: string[] = [];
  const str = (k: string, optional = false) => {
    const v = r[k];
    if (optional && (v === undefined || v === null)) return;
    if (typeof v !== "string") errs.push(`${k} は文字列`);
  };
  const oneOf = (k: string, values: string[]) => {
    if (!values.includes(r[k] as string)) errs.push(`${k} は ${values.map((v) => `"${v}"`).join("・")} のどれか（いまは ${JSON.stringify(r[k])}）`);
  };
  const bool = (k: string) => {
    if (typeof r[k] !== "boolean") errs.push(`${k} は true か false（いまは ${JSON.stringify(r[k])}）`);
  };
  const numOrNull = (k: string, optional = false) => {
    const v = r[k];
    if (optional && v === undefined) return;
    if (v !== null && !(typeof v === "number" && Number.isFinite(v))) errs.push(`${k} は数か null（いまは ${JSON.stringify(v)}）`);
  };
  for (const k of ["ourModel", "operator", "site", "url", "observedAt", "listedModel", "reason"]) str(k);
  for (const k of ["remoteModel", "campaign", "stockNote", "notes"]) str(k, true);
  bool("catalog");
  bool("comparable");
  oneOf("modelMatch", ["exact", "variant", "no"]);
  oneOf("yokohamaService", ["yes", "unknown"]);
  oneOf("subsidyBasis", ["before", "after", "n/a"]);
  numOrNull("priceTaxIn");
  numOrNull("warrantyProductYears", true);
  numOrNull("warrantyWorkYears", true);
  for (const k of ["includes", "excludes"]) {
    if (!Array.isArray(r[k]) || (r[k] as unknown[]).some((x) => typeof x !== "string")) errs.push(`${k} は文字列の配列`);
  }
  return errs;
}

const REQUIRED_OBS: (keyof CompetitorObservation)[] = ["ourModel", "catalog", "operator", "site", "url", "observedAt", "listedModel", "modelMatch", "priceTaxIn", "includes", "excludes", "yokohamaService", "subsidyBasis", "comparable", "reason"];

/** リポジトリの記録と、private/ の記録を合わせる（private/ は後ろ＝同じ会社・同じ日なら private/ の行を使う） */
export function loadObservations(): { observations: CompetitorObservation[]; privateFrom: string | null; privateCount: number } {
  const file = process.env.PRICING_OBSERVATIONS_FILE || path.join(PRIVATE_DIR, "competitor-observations.json");
  if (!fs.existsSync(file)) return { observations: competitorObservations, privateFrom: null, privateCount: 0 };
  const extra = readJsonArray(file, "競合の価格の記録").map((r, i) => {
    const missing = REQUIRED_OBS.filter((k) => !(k in r));
    if (missing.length) throw new Error(`競合の価格の記録の ${i + 1} 件目に、${missing.join("・")} がありません（${file}）`);
    const shape = observationShapeErrors(r);
    if (shape.length) throw new Error(`競合の価格の記録の ${i + 1} 件目（${String(r.operator)}・${String(r.ourModel)}）：${shape.join("／")}（${file}）`);
    return r as unknown as CompetitorObservation;
  });
  return { observations: [...competitorObservations, ...extra], privateFrom: file, privateCount: extra.length };
}
