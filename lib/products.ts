import { phrases } from "@/components/ui/Phrase";
import { brands } from "@/data/brands";
import { categories, functionLabels, getCategory, housingLabels, installationLabels } from "@/data/categories";
import { PRICE_SCOPE_DECIDED_AT, remoteSeparate, type SeparateNote } from "@/data/pricing/scope";
import { products as allData } from "@/data/products";
import type { Brand, BrandId, BrandLogo, CategoryId, Product } from "@/data/products/types";
import { kyutouShoene2026 } from "@/data/subsidy/programs";
import { formatYen, textWidth } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { approvedPrice } from "@/lib/pricing";
import { kyutouPhase, manYen, plan2027Amount, type AidKind } from "@/lib/subsidy";

/**
 * 商品カタログの引き当て・表示用の文字列・価格の計算。
 * サーバー側で使う（商品データ全体を読み込むので、"use client" のコンポーネントから import しない。
 * 画面側へは、toCard() で必要な項目だけにしたものを渡す）。
 */

/** 掲載する商品（公式で現行品と確かめたものだけ。生産終了・販売の状態が分からないものは載せない） */
export const products: Product[] = allData.filter((p) => p.availableStatus === "current");

export function getBrand(id: BrandId): Brand {
  const b = brands.find((x) => x.id === id);
  if (!b) throw new Error(`メーカーが見つかりません: ${id}`);
  return b;
}

export function productPath(p: Pick<Product, "brand" | "slug">): string {
  return `/products/${p.brand}/${p.slug}`;
}

export function getProduct(brand: string, slug: string): Product | undefined {
  return products.find((p) => p.brand === brand && p.slug === slug);
}

export function productsByBrand(brand: BrandId): Product[] {
  return products.filter((p) => p.brand === brand);
}

export function productsByCategory(category: CategoryId): Product[] {
  return products.filter((p) => p.category === category);
}

/** 掲載している商品があるメーカー（並びは data/brands.ts の順） */
export function activeBrands(): Brand[] {
  return brands.filter((b) => products.some((p) => p.brand === b.id));
}

/** 号数・容量の表記（例：24号／370L／160L・24号） */
export function capacityLabel(p: Pick<Product, "capacity">): string {
  const parts: string[] = [];
  if (p.capacity.tankLiters) parts.push(`${p.capacity.tankLiters}L`);
  if (p.capacity.gou) parts.push(`${p.capacity.gou}号`);
  return parts.join("・");
}

/** 一覧やタイトルに使う、機種の短い説明（例：エコジョーズ 24号 フルオート 屋外壁掛） */
export function productTagline(p: Product): string {
  const c = getCategory(p.category);
  return [c.shortName, capacityLabel(p), p.functions.label, p.installationType.label].filter(Boolean).join(" ");
}

/**
 * 検索結果のタイトル用。メーカー名と型番を先頭に置く（型番で探す人が多いため）。
 *   例：リンナイ RUF-E240EAW｜特徴・仕様・交換見積もり｜ヨコジュウ（2026-10-15 の依頼の形）
 * 検索結果で切れにくい長さ（全角32字＝幅64）に収まる形を、前から順に選ぶ。
 * 長い型番（ハイブリッドの組み合わせなど）は、末尾の「｜ヨコジュウ」や後ろの語を減らす。
 * 種類（エコジョーズなど）は、説明文（description）と、ページの見出しの近くに入れている。
 */
const PRODUCT_TITLE_MAX_WIDTH = 64;
export function productTitle(p: Product): string {
  const c = getCategory(p.category);
  const head = `${getBrand(p.brand).name} ${p.modelNumber}｜`;
  const tail = `｜${siteConfig.nickname}`;
  const candidates = [
    `${head}${c.shortName}の特徴・仕様・交換見積もり${tail}`,
    `${head}特徴・仕様・交換見積もり${tail}`,
    `${head}特徴・仕様・交換見積もり`,
    `${head}${c.name}・交換見積もり`,
    `${head}${c.name}`,
  ];
  return candidates.find((t) => textWidth(t) <= PRODUCT_TITLE_MAX_WIDTH) ?? candidates[candidates.length - 1];
}

/**
 * 「この商品で見積もり」の行き先。お見積もりのフォームに、メーカー・型番・商品名と、見ていたページを引き継ぐ
 * （フォームの「気になっている機種」に入り、メールにページの URL が載る）。
 */
export function quoteHref(p: Product): string {
  const q = new URLSearchParams({ product: `${getBrand(p.brand).name} ${p.modelNumber}（${p.name}）`.slice(0, 120), page: productPath(p) });
  return `/contact?${q.toString()}`;
}

/* ------------------------------------------------------------------ */
/* 価格                                                                */
/* ------------------------------------------------------------------ */
export type PriceLine = { label: string; value: string; known: boolean };

export type PriceView = {
  /** 当社の販売価格が1つでも入っているか */
  hasPrice: boolean;
  /** 内訳（本体・リモコン・標準工事・撤去処分） */
  lines: PriceLine[];
  /** 4つがすべて入っているときだけ、合計（税込）を出す */
  totalInTax: number | null;
  /** 税の扱いの注記 */
  taxNote: string;
  /** 金額の出どころ：内訳の4つ（lines）／会社が承認した標準工事費込み価格（package）／無し */
  source: "lines" | "package" | null;
  /** 価格に含まないもの（「リモコンは別」。data/pricing/scope.ts）。画面では、価格のすぐそばに必ず書く。リモコンの金額まで入った内訳の合計（lines）では null */
  separate: SeparateNote | null;
};

const QUOTE = "お見積もり";

const IN_PACKAGE = "この価格に含みます";
const NOT_IN_PACKAGE = "含みません（別にお見積もり）";

/**
 * 価格の表示。当社の金額が入っていない項目は「お見積もり」と出す（金額を作らない）。
 * 合計は、本体・リモコン・標準工事・撤去処分の4つがすべて入っているときだけ計算する。
 * 内訳が無く、会社が標準工事費込み価格を承認している機種（data/pricing/approvals.ts）は、その価格を出す。
 * 承認した価格はリモコンを含まない（data/pricing/scope.ts。2026-12-26 から）。
 */
export function priceView(p: Product): PriceView {
  const items: [string, number | null][] = [
    ["本体", p.salesPrice],
    ["リモコン", p.remotePrice],
    ["標準工事", p.installationPrice],
    ["既存の機器の撤去・処分", p.disposalPrice],
  ];
  const all = items.every(([, v]) => v !== null);
  const sum = all ? items.reduce((a, [, v]) => a + (v as number), 0) : null;
  const totalInTax = sum === null ? null : p.taxStatus === "included" ? sum : Math.round(sum * 1.1);
  const approved = items.every(([, v]) => v === null) ? approvedPrice(p.modelNumber) : null;
  if (approved) {
    return {
      hasPrice: true,
      lines: items.map(([label]) => (label === "リモコン" && remoteSeparate ? { label, value: NOT_IN_PACKAGE, known: false } : { label, value: IN_PACKAGE, known: true })),
      totalInTax: approved.priceTaxIn,
      taxNote: `金額は税込です。本体・${remoteSeparate ? "" : "リモコン・"}標準工事（取り外し・取り付け・配管とリモコンの接続・試運転）・既存の機器の撤去と処分を含みます。${remoteSeparate?.text ?? ""}${approved.includesNote ? `${approved.includesNote}。` : ""}設置の条件によって追加の工事が要るときは、現地を確かめてから、内訳の分かる見積書でお知らせします。`,
      source: "package",
      separate: remoteSeparate,
    };
  }
  return {
    source: sum !== null ? "lines" : null,
    hasPrice: items.some(([, v]) => v !== null),
    lines: items.map(([label, v]) => ({ label, value: v === null ? QUOTE : formatYen(v), known: v !== null })),
    totalInTax,
    taxNote: p.taxStatus === "included" ? "金額は税込です。" : "内訳は税抜、合計は消費税（10％）を含めた金額です。",
    separate: null,
  };
}

/** メーカー希望小売価格の表記（例：478,500円（税込）） */
export function manufacturerPriceLabel(p: Product): string | null {
  const m = p.manufacturerPrice;
  if (!m) return null;
  return `${formatYen(m.amount)}（${m.tax === "included" ? "税込" : "税抜"}）`;
}

/**
 * メーカー希望小売価格がリモコンを含む機種か（コロナのエコキュートは、リモコンのセット付きの希望小売価格だけが公表されている）。
 * 「リモコンは別売」「リモコン別」と書いてある機種は、含まない。
 */
export function msrpIncludesRemote(p: Product): boolean {
  const t = p.manufacturerPrice?.includes ?? "";
  return /リモコン/.test(t) && !/リモコン[^。]*?(別|含まない)/.test(t);
}

/** 「本体〇％OFF」の割合。出さない機種は null */
export type DiscountView = {
  /** 割合（％・整数。小数点以下は切り捨て） */
  rate: number;
  /** 札の1行目：希望小売価格が本体だけのものは「本体」、本体とリモコンなどのセットの価格は「機器」 */
  basis: "本体" | "機器";
  /** 比べた希望小売価格の範囲の短い言い方（「本体のみ」「機器のセット」） */
  scope: string;
  /** 比べたメーカー希望小売価格（税込） */
  msrpTaxIn: number;
  /** 比べた当社の標準工事費込み価格（税込） */
  totalInTax: number;
};

/**
 * 「本体〇％OFF」（2026-12-16 に依頼者が「価格のところ本体〇％OFFって感じで価格も赤字で安さをアピールするようにして」）。
 * 割合 ＝（メーカー希望小売価格 − 当社の標準工事費込み価格）÷ メーカー希望小売価格。どちらも税込。小数点以下は切り捨て（多めに見せない）。
 * - 比べるのは、メーカーが公表している希望小売価格（`manufacturerPrice`。出典の URL つき）だけ。
 *   希望小売価格を公表していない機種・当社の価格を載せていない機種には出さない。
 * - 当社の価格には、本体のほかに標準工事・撤去処分も入っている。本体だけの値段で比べれば、割合はこれより小さくならない。
 * - 当社の価格がリモコンを含まず、希望小売価格がリモコンを含む機種（コロナのエコキュート。リモコンだけの希望小売価格が公表されていない）には出さない。
 *   当社の価格に無いものの分まで「安い」と見せることになるため（2026-12-26）。
 * - 希望小売価格が本体だけのもの（`includes` が「本体のみ」で始まる）は「本体」。複数の機器のセットの価格（ハイブリッドのシステムの価格など）は
 *   「機器」と書く（セットの価格と比べた割合を「本体」と書くと、本体だけで比べたときより大きく見えることがあるため）。
 * - 割合のすぐ近くに、比べた希望小売価格と、標準工事費込み価格と比べたことを書く（消費者庁の価格表示の考え方。「定価」「最大」「最安」とは書かない）。
 */
export function discountView(p: Product): DiscountView | null {
  const m = p.manufacturerPrice;
  const price = priceView(p);
  const total = price.totalInTax;
  if (!m || total === null) return null;
  if (price.separate && msrpIncludesRemote(p)) return null;
  const msrpTaxIn = m.tax === "included" ? m.amount : Math.round((m.amount * 11) / 10);
  if (!(msrpTaxIn > 0) || !(total > 0) || total >= msrpTaxIn) return null;
  // 整数のまま計算する（小数の誤差で、64 が 63 にならないように）
  const rate = Math.floor(((msrpTaxIn - total) * 100) / msrpTaxIn);
  if (rate < 1) return null;
  const bodyOnly = m.includes.startsWith("本体のみ");
  return { rate, basis: bodyOnly ? "本体" : "機器", scope: bodyOnly ? "本体のみ" : "機器のセット", msrpTaxIn, totalInTax: total };
}

/** 商品カード・比較の表に渡す、割合の軽い形 */
export type CardDiscount = Pick<DiscountView, "rate" | "basis" | "scope">;

/* ------------------------------------------------------------------ */
/* 補助金                                                              */
/* ------------------------------------------------------------------ */
export type SubsidyView = {
  /** 札に出す表記。出さないときは null */
  badge: string | null;
  /** 商品カードの札に出す、さらに短い表記（例：補助金対象 12万円） */
  short: string | null;
  tone: "sun" | "mute";
  /** 機種のページに出す説明 */
  text: string;
  /** 補助額（基本額＋性能加算）。対象を確認できた機種だけ */
  amount: number | null;
  eligible: boolean;
};

/** 種類から決まる、給湯省エネ2026事業の額（基本額と、性能加算を含めた額） */
export function kyutouAmountFor(category: CategoryId, withBonus: boolean): number | null {
  if (category !== "ecocute" && category !== "hybrid") return null;
  const k = kyutouShoene2026;
  return k.base[category] + (withBonus ? k.performanceBonus[category] : 0);
}

/**
 * 商品ごとの、給湯省エネ2026事業の対象の状況。
 * 制度が終わったあと（期限を過ぎた・status が closed）は、対象の札を出さず、終了したことを書く。
 */
export function subsidyView(p: Product): SubsidyView {
  const k = kyutouShoene2026;
  const ended = kyutouPhase() === "ended";
  const cat = getCategory(p.category);

  if (!cat.kyutouShoeneTarget || p.subsidyEligibility === "not-target") {
    return {
      badge: null,
      short: null,
      tone: "mute",
      eligible: false,
      amount: null,
      text: `${cat.name}は、${k.name}の対象機器ではありません（対象は、エコキュート・ハイブリッド給湯機・エネファームの3種類です）。`,
    };
  }
  if (ended) {
    return {
      badge: null,
      short: null,
      tone: "mute",
      eligible: false,
      amount: null,
      text: `${k.name}は、受付を終了しました。2027年度の予算案では、従来型の給湯器から${cat.name}に取り替える場合、1台${plan2027Amount(p.category as AidKind)}の予定です。この機種が対象に入るかどうかは、国が対象製品のリストを出したあとに確かめます。`,
    };
  }
  const eligible = p.subsidyEligibility === "eligible" || p.subsidyEligibility === "bonus";
  if (eligible) {
    const bonus = p.subsidyEligibility === "bonus";
    const amount = p.subsidyAmount ?? kyutouAmountFor(p.category, bonus);
    return {
      badge: amount ? `補助金の対象機種（${manYen(amount)}）` : "補助金の対象機種",
      short: amount ? `補助金対象 ${manYen(amount)}` : "補助金対象",
      tone: "sun",
      eligible: true,
      amount,
      text: `${k.name}の対象製品リストに、登録を確認しました${bonus ? "（性能加算の要件にも適合）" : ""}。`,
    };
  }
  if (p.subsidyEligibility === "not-listed") {
    return {
      badge: "補助金：登録を確認できず",
      short: "補助金：未確認",
      tone: "mute",
      eligible: false,
      amount: null,
      text: `${k.name}の対象製品リストで、この型番の登録を確認できませんでした。型番の書き方が違うだけの場合もあるため、対象かどうかはお見積もりの際に確かめます。`,
    };
  }
  return {
    badge: "補助金：確認中",
    short: "補助金：確認中",
    tone: "mute",
    eligible: false,
    amount: null,
    text: `${k.name}の対象かどうかは、まだ確認できていません。お見積もりの際に、国の対象製品リストで確かめてお伝えします。`,
  };
}

/* ------------------------------------------------------------------ */
/* 画面側（絞り込み・比較）へ渡す、軽い形                              */
/* ------------------------------------------------------------------ */
export type ProductCardData = {
  id: string;
  href: string;
  brand: BrandId;
  brandName: string;
  category: CategoryId;
  categoryName: string;
  modelNumber: string;
  name: string;
  /** 商品名を文節に区切ったもの（カードで語の途中で折り返さないため。画面側の部品は budoux を読めないので、ここで区切って渡す） */
  nameParts: string[];
  series: string;
  capacity: string;
  gou: number | null;
  tankLiters: number | null;
  functionKey: string;
  functionLabel: string;
  installKey: string;
  installLabel: string;
  installGroup: string;
  housing: string[];
  heating: boolean;
  msrp: string | null;
  msrpAmount: number | null;
  /** 当社の標準工事費込み価格（税込）。載せていない機種は null */
  total: number | null;
  /** 価格のすぐそばに書く「リモコンは別」（data/pricing/scope.ts。リモコンを含む価格・価格の無い機種は null） */
  separate: string | null;
  /** 「本体〇％OFF」（discountView。出さない機種は null） */
  discount: CardDiscount | null;
  subsidyBadge: string | null;
  subsidyEligible: boolean;
  /** 代表の製品写真（無ければ null。画面では設置タイプの図を出す） */
  image: { src: string; alt: string; width: number; height: number } | null;
  /** メーカーが複数の型番に使っている写真か（「シリーズ共通イメージ」と添える） */
  imageShared: boolean;
  brandLogo: BrandLogo | null;
  /** 「この商品で見積もり」の行き先 */
  quoteHref: string;
};

export function toCard(p: Product): ProductCardData {
  const c = getCategory(p.category);
  const s = subsidyView(p);
  const price = priceView(p);
  const d = discountView(p);
  return {
    id: p.id,
    href: productPath(p),
    brand: p.brand,
    brandName: getBrand(p.brand).name,
    category: p.category,
    categoryName: c.shortName,
    modelNumber: p.modelNumber,
    name: p.name,
    nameParts: phrases(p.name),
    series: p.series,
    capacity: capacityLabel(p),
    gou: p.capacity.gou,
    tankLiters: p.capacity.tankLiters,
    functionKey: p.functions.key,
    functionLabel: p.functions.label,
    installKey: p.installationType.key,
    installLabel: p.installationType.label,
    installGroup: installationLabels[p.installationType.key],
    housing: p.housing,
    heating: !!p.heating,
    msrp: manufacturerPriceLabel(p),
    msrpAmount: p.manufacturerPrice?.amount ?? null,
    total: price.totalInTax,
    separate: price.separate?.short ?? null,
    discount: d ? { rate: d.rate, basis: d.basis, scope: d.scope } : null,
    subsidyBadge: s.short,
    subsidyEligible: s.eligible,
    image: p.images[0] ? { src: p.images[0].src, alt: p.images[0].alt, width: p.images[0].width, height: p.images[0].height } : null,
    imageShared: p.imageMatchType === "officially-shared-series",
    brandLogo: getBrand(p.brand).logo,
    quoteHref: quoteHref(p),
  };
}

/** 関連する機種：同じ種類で、設置方式か号数が同じものを優先（自分は除く） */
export function relatedProducts(p: Product, limit = 4): Product[] {
  const score = (x: Product) =>
    (x.category === p.category ? 4 : 0) +
    (x.installationType.key === p.installationType.key ? 2 : 0) +
    (x.capacity.gou === p.capacity.gou && x.capacity.tankLiters === p.capacity.tankLiters ? 2 : 0) +
    (x.brand === p.brand ? 1 : 0) +
    (x.functions.key === p.functions.key ? 1 : 0);
  return products
    .filter((x) => x.id !== p.id)
    .map((x) => ({ x, s: score(x) }))
    .filter(({ s }) => s >= 4)
    .sort((a, b) => b.s - a.s || a.x.modelNumber.localeCompare(b.x.modelNumber))
    .slice(0, limit)
    .map(({ x }) => x);
}

/**
 * 記事やページの話題（パスの手がかり）に合う種類の機種を、メーカーごとに1つずつ選ぶ（人気や販売の順位ではない）。
 * 写真のある機種を先にする。コラムの記事が機種を挙げていないときの「記事に関係する機種」に使う。
 */
export function suggestProducts(pathHint: string, limit = 4): Product[] {
  const cats: CategoryId[] = /ecocute/.test(pathHint)
    ? ["ecocute"]
    : /hybrid|eco-one/.test(pathHint)
      ? ["hybrid"]
      : /subsidy/.test(pathHint)
        ? ["hybrid", "ecocute"]
        : ["eco-jozu", "gas"];
  const list = products.filter((p) => cats.includes(p.category)).sort((a, b) => Number(b.images.length > 0) - Number(a.images.length > 0));
  return brands
    .map((b) => list.find((p) => p.brand === b.id))
    .filter((p): p is Product => !!p)
    .slice(0, limit);
}

/** 商品の更新日のうち、いちばん新しいもの（一覧ページの lastmod 用） */
export function latestProductUpdate(list: Product[] = products): string {
  return list.reduce((a, p) => (productUpdatedAt(p) > a ? productUpdatedAt(p) : a), "2026-10-14");
}

/**
 * 機種のページの更新日（sitemap の lastmod 用）：商品データの更新日と、販売価格を決めた日（data/pricing/approvals.ts の approvedAt）・
 * 価格に含むものを決めた日（data/pricing/scope.ts）の、いちばん新しいもの。
 * 価格を改定したら、検索エンジンに早く取り直してもらう（検索結果に前の価格を残さない）。
 */
export function productUpdatedAt(p: Product): string {
  const at = approvedPrice(p.modelNumber)?.approvedAt;
  const priced = at ? (at > PRICE_SCOPE_DECIDED_AT ? at : PRICE_SCOPE_DECIDED_AT) : "";
  return priced > p.lastUpdatedAt ? priced : p.lastUpdatedAt;
}

export { categories, functionLabels, housingLabels, installationLabels };
