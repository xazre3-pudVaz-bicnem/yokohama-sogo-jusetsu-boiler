import { functionLabels, installationLabels } from "@/data/categories";
import { priceApprovals } from "@/data/pricing/approvals";
import { PRICE_SCOPE_DECIDED_AT } from "@/data/pricing/scope";
import type { CategoryId, FunctionKey, InstallationKey, Product } from "@/data/products/types";
import { capacityLabel, getBrand, priceView, products } from "@/lib/products";

/**
 * 種類別の標準工事費込み価格の一覧（2026-12-26。トップ・費用のページ・種類のページで使う）。
 *
 * - 金額は、会社が承認した販売価格（data/pricing/approvals.ts → lib/products.ts の priceView）から計算する。リモコンは含まない（data/pricing/scope.ts）。
 *   機種のページ・商品カードと同じ値を読むので、一覧と機種のページで金額が食い違わない（ここに金額を手で書かない）。
 * - 1つの欄に出すのは、条件に合う機種のうち、価格が決まっている機種の、いちばん安い価格（「◯◯円〜」）。
 *   どの機種の価格かを必ず添える（「〜」の価格だけを大きく見せない）。
 * - 条件に合う機種が無い欄は null（画面では「—」）。機種はあっても価格が無ければ cheapest が null（画面では「無料お見積もり」）。
 * - 行の分け方（号数・機能・置き場所）は、交換の相談で聞く順。ガス給湯器の行には、暖房の機能の付いた熱源機を入れない（機能で絞る）。
 */

type Match = {
  categories: CategoryId[];
  gou?: number[];
  funcs?: FunctionKey[];
  installs?: InstallationKey[];
  tank?: number[];
};

export type PriceCell = {
  /** 条件に合う機種の数 */
  count: number;
  /** いちばん安い機種と、その標準工事費込み価格（税込・円） */
  cheapest: { product: Product; yen: number } | null;
  /** 商品の一覧を、この条件で絞り込み、標準工事費込みの安い順に並べた URL */
  href: string;
};

export type PriceListRow = {
  id: string;
  /** 行の見出し（例：16号・給湯専用） */
  label: string;
  /** 行の補足（置き場所など） */
  note: string;
  /** ガス給湯器の行は、従来型とエコジョーズの2つの欄。エコキュート・ハイブリッドは1つ */
  cells: { key: "gas" | "eco-jozu" | "single"; cell: PriceCell | null }[];
};

const OUTDOOR: InstallationKey[] = ["wall", "floor"];
const PS: InstallationKey[] = ["ps-door", "ps-standard"];
const REHEAT: FunctionKey[] = ["auto", "fullauto"];

/** ガス給湯器の行（従来型・エコジョーズの2つの欄） */
const GAS_ROWS: { id: string; label: string; note: string; match: Omit<Match, "categories"> }[] = [
  { id: "16-hot", label: "16号・給湯専用", note: "追いだきの無い給湯器（屋外）", match: { gou: [16], funcs: ["hot-water-only"], installs: OUTDOOR } },
  { id: "20-hot", label: "20号・給湯専用", note: "追いだきの無い給湯器（屋外）", match: { gou: [20], funcs: ["hot-water-only"], installs: OUTDOOR } },
  { id: "24-hot", label: "24号・給湯専用", note: "追いだきの無い給湯器（屋外）", match: { gou: [24], funcs: ["hot-water-only"], installs: OUTDOOR } },
  { id: "16-reheat", label: "16号・追いだき付き", note: "オート・フルオート（屋外）", match: { gou: [16], funcs: REHEAT, installs: OUTDOOR } },
  { id: "20-reheat", label: "20号・追いだき付き", note: "オート・フルオート（屋外）", match: { gou: [20], funcs: REHEAT, installs: OUTDOOR } },
  { id: "24-reheat", label: "24号・追いだき付き", note: "オート・フルオート（屋外）", match: { gou: [24], funcs: REHEAT, installs: OUTDOOR } },
  { id: "ps", label: "マンションのPS設置", note: "玄関の横のパイプスペース（扉の内側・扉なし）", match: { funcs: [...REHEAT, "hot-water-only"], installs: PS } },
];

/** エコキュート・ハイブリッド給湯器の行（1つの欄） */
const ELECTRIC_ROWS: { id: string; label: string; note: string; match: Match }[] = [
  { id: "ecocute-370", label: "エコキュート 370L", note: "4人家族で一般的とされる容量（日本冷凍空調工業会）", match: { categories: ["ecocute"], tank: [370] } },
  { id: "ecocute-460", label: "エコキュート 460L", note: "370Lより大きいタンク（人数の目安はメーカーで違います）", match: { categories: ["ecocute"], tank: [460] } },
  { id: "hybrid", label: "ハイブリッド給湯器", note: "ヒートポンプのタンクと、ガスの給湯器の組み合わせ", match: { categories: ["hybrid"] } },
];

function matches(p: Product, m: Match): boolean {
  if (!m.categories.includes(p.category)) return false;
  if (m.gou && !(p.capacity.gou && m.gou.includes(p.capacity.gou))) return false;
  if (m.tank && !(p.capacity.tankLiters && m.tank.includes(p.capacity.tankLiters))) return false;
  if (m.funcs && !m.funcs.includes(p.functions.key)) return false;
  if (m.installs && !m.installs.includes(p.installationType.key)) return false;
  return true;
}

/** 商品の一覧（/products）の絞り込みの URL。条件は ProductExplorer が読む（cat・gou・tank・func・install・sort） */
function listHref(m: Match): string {
  const sp: string[] = [`cat=${m.categories.join(",")}`];
  if (m.gou) sp.push(`gou=${m.gou.join(",")}`);
  if (m.tank) sp.push(`tank=${m.tank.join(",")}`);
  if (m.funcs) sp.push(`func=${m.funcs.join(",")}`);
  if (m.installs) sp.push(`install=${m.installs.join(",")}`);
  sp.push("sort=total-asc");
  return `/products?${sp.join("&")}`;
}

function priceCell(m: Match, list: Product[] = products): PriceCell | null {
  const hit = list.filter((p) => matches(p, m));
  if (!hit.length) return null;
  const priced = hit
    .map((p) => ({ product: p, yen: priceView(p).totalInTax }))
    .filter((x): x is { product: Product; yen: number } => x.yen !== null)
    // 同じ価格なら、型番の順（並びが毎回変わらないように）
    .sort((a, b) => a.yen - b.yen || a.product.modelNumber.localeCompare(b.product.modelNumber));
  return { count: hit.length, cheapest: priced[0] ?? null, href: listHref(m) };
}

export type PriceListPart = "gas" | "eco-jozu" | "ecocute" | "hybrid";

/** 一覧の行（ガス給湯器の7行＋エコキュート・ハイブリッドの3行） */
export function priceListRows(): { gas: PriceListRow[]; electric: PriceListRow[] } {
  const gas = GAS_ROWS.map((r) => ({
    id: r.id,
    label: r.label,
    note: r.note,
    cells: [
      { key: "gas" as const, cell: priceCell({ categories: ["gas"], ...r.match }) },
      { key: "eco-jozu" as const, cell: priceCell({ categories: ["eco-jozu"], ...r.match }) },
    ],
  }));
  const electric = ELECTRIC_ROWS.map((r) => ({ id: r.id, label: r.label, note: r.note, cells: [{ key: "single" as const, cell: priceCell(r.match) }] }));
  return { gas, electric };
}

/** 置き場所まで書いた仕様（例：16号・給湯専用。屋外壁掛・地面に置く形のほかは、置き場所も足す） */
function cheapestSpec(p: Product): string {
  const spec = [capacityLabel(p), functionLabels[p.functions.key]].filter(Boolean).join("・");
  const place = p.installationType.key === "wall" || p.installationType.key === "ground" ? "" : `・${installationLabels[p.installationType.key]}`;
  return `${spec}${place}`;
}

export type HeroPrice = { label: string; category: CategoryId; yen: number; spec: string; maker: string; model: string };

/**
 * トップの最初の画面に出す、種類ごとの「◯◯円〜」（ガス給湯器〈従来型〉・エコジョーズ・エコキュート）。
 * 種類の中でいちばん安い機種の価格。どの機種の価格か（spec・maker・model）を必ず添える。
 */
export function heroPrices(): HeroPrice[] {
  const groups: { label: string; category: CategoryId }[] = [
    { label: "ガス給湯器", category: "gas" },
    { label: "エコジョーズ", category: "eco-jozu" },
    { label: "エコキュート", category: "ecocute" },
  ];
  return groups.flatMap((g) => {
    const c = priceCell({ categories: [g.category] })?.cheapest;
    if (!c) return [];
    return [{ label: g.label, category: g.category, yen: c.yen, spec: cheapestSpec(c.product), maker: getBrand(c.product.brand).name, model: c.product.modelNumber }];
  });
}

/** 販売価格と、価格に含むものを決めた日（いちばん新しい日。一覧の下に「◯年◯月◯日時点」と出す） */
export function priceListAsOf(): string | null {
  return priceApprovals.length ? ([...priceApprovals.map((a) => a.approvedAt), PRICE_SCOPE_DECIDED_AT].sort().at(-1) ?? null) : null;
}
