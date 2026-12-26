import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MakerLogo } from "@/components/brand/MakerLogo";
import { CompareToggle } from "@/components/product/CompareControls";
import { ModelNumber, ModelNumberFit } from "@/components/product/ModelNumber";
import { OffBadge } from "@/components/product/OffBadge";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGallery } from "@/components/product/ProductGallery";
import { CtaBand } from "@/components/sections/CtaBand";
import { NextYearNotice } from "@/components/sections/NextYearNotice";
import { JsonLd } from "@/components/seo/JsonLd";
import { isContactFormShown } from "@/lib/contact";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { FaqList } from "@/components/ui/FaqList";
import { Icon } from "@/components/ui/Icon";
import { LineIcon } from "@/components/ui/LineIcon";
import { Phrase } from "@/components/ui/Phrase";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getCategory, gouGuide, housingLabels, installationLabels } from "@/data/categories";
import { allFaqs } from "@/data/faq";
import { PRICE_INCLUDES } from "@/data/pricing/scope";
import { chintaiShoene2026, kyutouShoene2026 as k, yokohamaYgrep2026 as y } from "@/data/subsidy/programs";
import { worksOfProduct } from "@/data/works";
import { extraCostItems, productNotes } from "@/lib/product-notes";
import { capacityLabel, discountView, getBrand, getProduct, manufacturerPriceLabel, priceView, productPath, products, productTitle, quoteHref, relatedProducts, subsidyView, toCard } from "@/lib/products";
import { productSchema } from "@/lib/schema";
import { buildMetadata, formatDateJa, formatYen } from "@/lib/seo";
import { lineUrl, primaryPhone, telHref } from "@/lib/site";
import { kyutouPhase, manYen, operatorStatement, ygrepEnded } from "@/lib/subsidy";
import { predecessorsOf, RELATION_LABEL, successorBrandPath } from "@/lib/successors";

/**
 * 機種のページ（/products/<メーカー>/<型番>）。
 *
 * - 型番・仕様・特徴は、メーカーの公式の情報だけ（data/products）。確かめた日と、メーカーの公式ページへのリンクを出す。
 * - 当社の価格が入っていない項目は「お見積もり」。ほかの販売店の価格は使わない。
 * - 製品写真は、メーカーの公式サイトの写真（data/products/images.json）。型番に合う写真が無い機種は、設置タイプの図を出す。
 * - 補助金の対象かどうかは、国の対象製品リストで確かめた結果と日付を出す。補助金を引いた金額は、
 *   当社の標準工事費込み価格が決まっていて、対象を確認できた機種だけに出す。
 * - 当社の価格はリモコンを含まない（2026-12-26 から。data/pricing/scope.ts）。「リモコンは別」を、価格のすぐ下に書く（price.separate）。
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return products.map((p) => ({ brand: p.brand, slug: p.slug }));
}

type Params = { params: Promise<{ brand: string; slug: string }> };

/**
 * 仕様表のうち、商品データの specifications から出す行。上の決まった行（型番・ユニット・タンクの容量など）と重ねない。
 * - タンクの容量と同じ値の「タンク容量」は出さない。
 * - ユニットの型番の行と同じ名前（「ヒートポンプユニット」など）の行は、「〜の仕様」として出す。
 */
function specRows(p: NonNullable<ReturnType<typeof getProduct>>): { label: string; value: string }[] {
  const unitLabels = new Set((p.units ?? []).map((u) => u.label));
  return p.specifications
    .filter((s) => !(/^タンクの?容量$/.test(s.label) && p.capacity.tankLiters && s.value === `${p.capacity.tankLiters}L`))
    .map((s) => (unitLabels.has(s.label) ? { ...s, label: `${s.label}の仕様` } : s));
}

/** 出典のリンクの名前（URL をそのまま見せず、どこの、どんな資料かを書く） */
const SOURCE_SITES: [RegExp, string][] = [
  [/(^|\.)rkids\.rinnai\.jp$/, "リンナイの技術資料"],
  [/(^|\.)rinnai\.(jp|co\.jp)$/, "リンナイ"],
  [/(^|\.)n-techdocs\.com$/, "ノーリツの技術資料"],
  [/^noritz\.mediapress-net\.com$/, "ノーリツのデジタルカタログ"],
  [/(^|\.)noritz\.co\.jp$/, "ノーリツ"],
  [/^paloma\.icata\.net$/, "パロマのデジタルカタログ"],
  [/(^|\.)paloma\.co\.jp$/, "パロマ"],
  [/(^|\.)mitsubishielectric\.co\.jp$/, "三菱電機"],
  [/^esctlg\.panasonic\.biz$/, "パナソニックのデジタルカタログ"],
  [/^www2\.panasonic\.biz$/, "パナソニックの図面・仕様書"],
  [/(^|\.)panasonic\.(jp|biz)$/, "パナソニック"],
  [/(^|\.)daikin(aircon)?\.(co\.jp|com)$/, "ダイキン"],
  [/(^|\.)corona\.co\.jp$/, "コロナ"],
  [/(^|\.)catalabo\.org$/, "デジタルカタログ（カタらぼ）"],
  [/^jutaku-shoene2026\.mlit\.go\.jp$/, "住宅省エネ2026キャンペーン（国）"],
];
/** 同じ名前が並ぶときは、番号を付けて見分けられるようにする */
function sourceLinks(urls: string[]): { url: string; label: string }[] {
  const labels = urls.map(sourceLabel);
  const seen = new Map<string, number>();
  return urls.map((url, i) => {
    const label = labels[i];
    if (labels.filter((l) => l === label).length < 2) return { url, label };
    const n = (seen.get(label) ?? 0) + 1;
    seen.set(label, n);
    return { url, label: `${label}（${n}）` };
  });
}
function sourceLabel(url: string): string {
  let host = "";
  let file = "";
  try {
    const u = new URL(url);
    host = u.hostname;
    file = decodeURIComponent(u.pathname.split("/").pop() ?? "");
  } catch {
    return url;
  }
  const owner = SOURCE_SITES.find(([re]) => re.test(host))?.[1] ?? host;
  // 「〜の技術資料」「〜のデジタルカタログ」などは、それ自体が資料の名前になっている
  const named = /資料|カタログ|仕様書|キャンペーン/.test(owner);
  if (/\.pdf$/i.test(file)) return `${named ? owner : `${owner}の資料`}（PDF・${file.length > 32 ? `${file.slice(0, 30)}…` : file}）`;
  return named ? owner : `${owner}のページ`;
}

/**
 * meta description（120字以内）。文の途中では切らない。
 * 型番の長い機種（ハイブリッド給湯器の組み合わせなど）は、収まるまで仕様の語（設置方式 → 機能 → 号数・容量）を減らし、
 * それでも長ければ、後ろの文を外す。
 */
const DESCRIPTION_MAX = 120;
function describe(p: NonNullable<ReturnType<typeof getProduct>>): string {
  const brand = getBrand(p.brand);
  const cat = getCategory(p.category);
  const sub = subsidyView(p);
  const tails = [sub.eligible && sub.amount ? `給湯省エネ2026事業の対象（${manYen(sub.amount)}）。` : "", "横浜市・戸塚区の交換工事は無料見積もりで。"].filter(Boolean);
  const head = (spec: string) => `${brand.name}の${cat.shortName}「${p.modelNumber}」${spec ? `（${spec}）` : ""}の仕様・設置の条件・価格の内訳。`;
  const specs = [
    [capacityLabel(p), p.functions.label, p.installationType.label],
    [capacityLabel(p), p.functions.label],
    [capacityLabel(p)],
    [],
  ].map((words) => words.filter(Boolean).join("・"));
  for (const spec of specs) {
    const text = head(spec) + tails.join("");
    if (text.length <= DESCRIPTION_MAX) return text;
  }
  let text = head("");
  for (const t of tails) if ((text + t).length <= DESCRIPTION_MAX) text += t;
  return text;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { brand, slug } = await params;
  const p = getProduct(brand, slug);
  if (!p) return {};
  return buildMetadata({
    title: productTitle(p),
    description: describe(p),
    path: productPath(p),
    keywords: [p.modelNumber, `${p.modelNumber} 交換`, `${getBrand(p.brand).name} ${getCategory(p.category).shortName}`],
    ...(p.images[0] ? { image: { src: p.images[0].src, width: p.images[0].width, height: p.images[0].height, alt: p.images[0].alt } } : {}),
  });
}

/** この機種に合う「こんなご家庭に」（設置方式・号数や容量・機能から決まる目安。人気や順位ではない） */
function suitedFor(p: NonNullable<ReturnType<typeof getProduct>>, brandName: string): string[] {
  const out: string[] = [];
  const place: Partial<Record<string, string>> = {
    wall: "建物の外壁に給湯器が付いている住まいの、同じ場所での交換",
    floor: "給湯器を地面や台の上に置いている住まいの、同じ場所での交換",
    "ps-door": "マンションの玄関横の扉の中（パイプスペース）に給湯器がある住まい",
    "ps-standard": "マンションの廊下側の壁のくぼみ（パイプスペース・アルコーブ）に給湯器がある住まい",
    ground: "タンクとヒートポンプを置く場所を、屋外にとれる住まい",
  };
  if (place[p.installationType.key]) out.push(place[p.installationType.key]!);
  if (p.capacity.gou && gouGuide[p.capacity.gou] && p.category !== "hybrid") {
    const g = gouGuide[p.capacity.gou];
    out.push(`${g.people}（同時にお湯を使う場所：${g.places}）が目安（リンナイの号数の目安）`);
  }
  if (p.capacity.familySize) out.push(`家族の人数の目安は${p.capacity.familySize}（${brandName}の表記）`);
  const fn: Partial<Record<string, string>> = {
    fullauto: "お湯はりから保温・たし湯・追いだき配管の洗浄まで、自動にしたいご家庭",
    auto: "お湯はり・追いだき・保温を自動にしたいご家庭",
    "hot-water-only": "浴槽の追いだきを使わない（台所・洗面・シャワーにお湯を送る）住まい",
  };
  if (fn[p.functions.key]) out.push(fn[p.functions.key]!);
  if (p.heating) out.push("床暖房や浴室暖房乾燥機など、温水の暖房を使っている住まい");
  return out;
}

/** 機種のページに出す、よくある質問（表示だけ。構造化データは /faq だけに出す） */
function productFaqs(p: NonNullable<ReturnType<typeof getProduct>>) {
  const want = [
    "見積もりのあとで、金額が変わることはありますか。",
    "写真を送れば、おおよその内容を教えてもらえますか。",
    ...(p.category === "gas" || p.category === "eco-jozu" ? ["号数は、どう選べばよいですか。", "エコジョーズにすると、何が変わりますか。"] : ["ハイブリッド給湯器とエコキュートの補助額はいくらですか。", "補助金の申請は、自分でするのですか。"]),
    ...(p.housing.includes("apartment") ? ["マンションでも、給湯器の交換を頼めますか。"] : []),
  ];
  return want.map((q) => allFaqs.find((f) => f.q === q)).filter((f): f is NonNullable<typeof f> => !!f).slice(0, 4);
}

/** 機種のページから案内する解説（種類ごと） */
function relatedGuides(p: NonNullable<ReturnType<typeof getProduct>>): { href: string; label: string }[] {
  const common = [{ href: "/guide/cost", label: "給湯器の交換費用の内訳" }];
  switch (p.category) {
    case "gas":
    case "eco-jozu":
      return [...common, { href: "/guide/capacity", label: "号数の選び方" }, { href: "/guide/installation-types", label: "設置タイプの見分け方" }, { href: "/guide/auto-fullauto", label: "オートとフルオートの違い" }, { href: "/guide/model-label", label: "型番の調べ方" }];
    case "ecocute":
      return [...common, { href: "/ecocute", label: "エコキュートの選び方" }, { href: "/subsidy/ecocute", label: "エコキュートの補助金" }, { href: "/subsidy/eligible-models", label: "補助金の対象機種の確かめ方" }];
    case "hybrid":
      return [...common, { href: "/hybrid", label: "ハイブリッド給湯器の特集" }, { href: p.brand === "rinnai" ? "/subsidy/eco-one" : "/subsidy/hybrid", label: p.brand === "rinnai" ? "ECO ONE の補助金" : "ハイブリッド給湯器の補助金" }, { href: "/subsidy/eligible-models", label: "補助金の対象機種の確かめ方" }];
  }
}

export default async function ProductPage({ params }: Params) {
  const { brand: brandId, slug } = await params;
  const p = getProduct(brandId, slug);
  if (!p) notFound();

  const brand = getBrand(p.brand);
  const cat = getCategory(p.category);
  const price = priceView(p);
  const msrp = manufacturerPriceLabel(p);
  const discount = discountView(p);
  const sub = subsidyView(p);
  const notes = productNotes(p);
  const related = relatedProducts(p, 4);
  const works = worksOfProduct(p.id);
  const ended = kyutouPhase() === "ended";
  const operator = operatorStatement();
  const path = productPath(p);
  const netAfterSubsidy = price.totalInTax !== null && sub.eligible && sub.amount ? price.totalInTax - sub.amount : null;
  const quote = quoteHref(p);
  const phone = primaryPhone();
  const line = lineUrl();
  const shared = p.imageMatchType === "officially-shared-series";
  const suited = suitedFor(p, brand.name);
  const faqs = productFaqs(p);
  const guides = relatedGuides(p);
  const predecessors = predecessorsOf(p);

  return (
    <>
      {/* 冒頭：写真（左）と、型番・仕様の要点・見積もり（右）。data-section はヘッダーの帯の色（種類の色） */}
      <div data-section={p.category === "ecocute" ? "ecocute" : p.category === "hybrid" ? "hybrid" : "gas"} className="border-b border-silver-200 bg-white">
        <div className="container-x pb-10 pt-4 sm:pb-14 lg:pt-5">
          <Breadcrumbs
            items={[
              { name: "商品一覧", href: "/products" },
              { name: brand.name, href: `/products/${brand.id}` },
              { name: p.modelNumber, href: path },
            ]}
          />
          {/* タブレット（768px 以上）から、写真と機種の情報を横に並べる（写真だけで画面が埋まり、型番・価格・見積もりが下に押し出されないように） */}
          <div className="mt-5 grid gap-x-8 gap-y-8 sm:mt-7 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-12">
            <figure className="md:sticky md:top-20 md:self-start lg:top-32">
              <ProductGallery images={p.images.map(({ src, alt, width, height, caption }) => ({ src, alt, width, height, caption }))} category={p.category} installKey={p.installationType.key} shared={shared} />
              <figcaption className="mt-3 text-xs leading-relaxed text-ink-mute">
                {p.images.length
                  ? `写真：${brand.name}の公式サイトより。${shared ? `メーカーが同じシリーズの型番に共通で使っているイメージです${p.imageRecord?.sharedGroup ? `（${p.imageRecord.sharedGroup}）` : ""}。容量・号数・設置方式によって、大きさや細部は写真と異なります。` : "この型番の製品写真です。色や細部は、実物と異なることがあります。"}`
                  : "この型番の外観が分かるメーカーの公式写真を確認できなかったため、設置タイプを表した図を出しています（この機種の外観ではありません）。"}
              </figcaption>
            </figure>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link href={`/products/${brand.id}`} className="inline-flex min-h-11 items-center" aria-label={`${brand.name}の給湯器の一覧`}>
                  <MakerLogo logo={brand.logo} name={brand.name} height={30} decorative />
                </Link>
                <Link href={cat.path} className="badge badge-solid min-h-8 hover:bg-navy-700">
                  {cat.name}
                </Link>
              </div>
              <h1 className="@container mt-3">
                {/* 組み合わせの型番（ハイブリッド）は長いので、1つの型番が途中で割れないよう、少し小さくする。
                    それでも収まらない型番（768px の2列で「GT-CV2072SAW-T-1 BL」など）は、ModelNumberFit で h1 の幅まで小さくする */}
                <span className={`num block ${p.modelNumber.includes(" + ") ? "text-[clamp(1.5rem,1rem+2vw,2.125rem)]" : "text-[clamp(1.75rem,1.2rem+2.4vw,2.5rem)]"} font-semibold leading-[1.2] tracking-wide text-navy-900`}>
                  <ModelNumberFit value={p.modelNumber} />
                </span>
                <span className="mt-2 block text-[1.0625rem] font-bold leading-[1.6] text-navy-900">
                  <Phrase>{`${brand.name} ${p.name}`}</Phrase>
                </span>
              </h1>

              {/* 組み合わせ（ユニット）の型番は、役割ごとに分けて出す */}
              {p.units && p.units.length > 0 && (
                <dl className="mt-4 grid gap-1.5 rounded-lg bg-paper-2 px-4 py-3 text-[0.875rem]">
                  {p.units.map((u) => (
                    <div key={u.label} className="grid grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)] gap-3">
                      <dt className="text-ink-mute">
                        <Phrase>{u.label}</Phrase>
                      </dt>
                      <dd className="num font-semibold text-navy-900 [overflow-wrap:anywhere]">{u.model}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-silver-200 bg-silver-200 text-[0.875rem] sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4">
                {[
                  ["種類", cat.shortName],
                  [p.capacity.tankLiters ? "容量" : "号数", capacityLabel(p) || "—"],
                  ["機能", p.functions.label],
                  ["設置方式", installationLabels[p.installationType.key]],
                ].map(([k2, v]) => (
                  <div key={k2} className="bg-white px-3 py-2.5">
                    <dt className="text-xs font-bold text-ink-mute">{k2}</dt>
                    <dd className="mt-0.5 font-bold leading-snug text-navy-900"><Phrase>{v}</Phrase></dd>
                  </div>
                ))}
              </dl>
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="住まいと機能">
                {p.housing.map((h) => (
                  <li key={h} className="badge badge-mute">
                    {housingLabels[h]}
                  </li>
                ))}
                {p.heating && <li className="badge badge-blue">温水暖房</li>}
              </ul>

              {/* 補助金の要点（くわしくは下の「補助金」） */}
              {sub.eligible && sub.amount && !ended && (
                <div className="callout callout-eco mt-5 !text-[0.875rem]">
                  <p className="font-heading font-bold text-eco-800">
                    <Phrase>{`国の補助金（${k.name}）の対象機種：`}</Phrase>
                    <span className="whitespace-nowrap">
                      1台 <span className="num text-base">{manYen(sub.amount)}</span>
                    </span>
                    {p.subsidyEligibility === "bonus" ? <Phrase>（性能加算を含む）</Phrase> : ""}
                  </p>
                  <p className="text-ink-body">
                    国の対象製品リストで確かめた機種です。補助金を受けるには、申請の条件を満たす必要があり、予算の上限に達すると受付が終わります。
                    <a href="#subsidy" className="text-link ml-1">
                      補助金の注意点
                    </a>
                  </p>
                </div>
              )}

              {/* 価格と見積もり。data-hero-cta：この枠が見えているあいだは、スマホの下部の固定ボタンを隠す（同じボタンを二重に並べない）。
                  data-quote-href：見えていないあいだ、固定ボタンに「この商品で見積もり」を出す（components/layout/MobileCtaBar.tsx） */}
              <div data-hero-cta data-quote-href={quote} className="mt-5 rounded-xl border border-silver-200 bg-white px-5 py-5 shadow-[var(--shadow-card)] sm:px-6">
                {/* 当社の価格は赤。「本体〇％OFF」の札は discountView で計算したものだけ（2026-12-16 の依頼）。
                    札のすぐ下に、比べた希望小売価格と、標準工事費込み価格と比べたことを書く */}
                {discount ? (
                  <div className="flex items-center gap-4">
                    <OffBadge discount={discount} size="lg" />
                    <div className="min-w-0 flex-1 text-right">
                      <p className="text-sm font-bold text-navy-900">
                        標準工事費込み価格<span className="text-xs font-normal">（税込）</span>
                      </p>
                      <p className="mt-1.5 whitespace-nowrap font-heading font-bold leading-none text-cta-700">
                        <span className="num text-[2.125rem]">{discount.totalInTax.toLocaleString("ja-JP")}</span>
                        <span className="ml-0.5 text-lg">円</span>
                      </p>
                      {price.separate && <p className="mt-1.5 text-[0.8125rem] font-bold leading-none text-navy-900">（{price.separate.short}）</p>}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-sm font-bold text-navy-900">
                      標準工事費込み価格{price.totalInTax !== null && <span className="text-xs font-normal">（税込）</span>}
                    </p>
                    <p className="font-heading text-[1.375rem] font-bold text-cta-700">
                      {price.totalInTax !== null ? <span className="num text-[1.75rem] font-semibold">{formatYen(price.totalInTax)}</span> : "無料お見積もり"}
                      {price.totalInTax !== null && price.separate && <span className="ib font-sans text-[0.8125rem] text-navy-900">（{price.separate.short}）</span>}
                    </p>
                  </div>
                )}
                {msrp && (
                  <p className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 text-xs text-ink-mute">
                    <span>
                      <Phrase>{discount ? `メーカー希望小売価格（${discount.scope}）` : "メーカー希望小売価格（参考・当社の販売価格ではありません）"}</Phrase>
                    </span>
                    <span className="num ml-auto">{msrp}</span>
                  </p>
                )}
                {discount && (
                  <p className="mt-1 text-xs leading-relaxed text-ink-mute">
                    ※「{discount.basis}
                    {discount.rate}％OFF」は、上のメーカー希望小売価格と、当社の標準工事費込み価格を比べた割合です（小数点以下は切り捨て）。
                    <a href="#price" className="text-link">
                      くわしく
                    </a>
                  </p>
                )}
                <p className="mt-3 text-[0.8125rem] leading-[1.85] text-ink-mute">
                  {price.totalInTax !== null ? price.taxNote : "設置の形・配管・撤去する機器で工事の内容が変わるため、現地を確かめてから、内訳の分かる見積書をお出しします。お見積もりと現地調査は無料です。"}
                </p>
                <div className="mt-4 grid gap-2.5">
                  <Link href={quote} className="btn btn-cta btn-lg w-full">
                    <span><Phrase>この商品で見積もりを依頼する</Phrase></span>
                    <Icon name="arrowRight" className="btn-arrow size-4" />
                  </Link>
                  <div className={`grid gap-2.5 ${line && phone ? "sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2" : ""}`}>
                    {line && (
                      <a href={line} target="_blank" rel="noopener noreferrer" className="btn btn-line" data-cv="line">
                        <LineIcon className="size-5" />
                        <span><Phrase>LINE で相談</Phrase></span>
                      </a>
                    )}
                    {phone && (
                      <a href={telHref(phone)} className="btn btn-outline" data-cv="tel">
                        <Icon name="phone" className="size-4" />
                        <span className="num">{phone}</span>
                      </a>
                    )}
                  </div>
                  {/* ほかの会社の見積書をお持ちの方の入口（2026-12-15 の依頼）。フォームで理由を選んだ状態にし、見積書の写真を送れるようにする。
                      写真の欄はフォームにあるので、フォームを出していないとき（メール送信の設定が無い本番）は出さない */}
                  {isContactFormShown() && (
                    <p className="text-[0.8125rem] leading-[1.8] text-ink-mute">
                      ほかの会社の見積書をお持ちなら、
                      <Link href={`${quote}&reason=compare`} className="text-link">
                        写真を添えてご相談ください
                      </Link>
                      。同じ機種・同じ工事の内容で、内訳の分かる見積書をお出しします。
                    </p>
                  )}
                  <CompareToggle id={p.id} model={p.modelNumber} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white">
        <div className="container-narrow section-tight space-y-16">
          {/* 特徴・注意 */}
          <section aria-labelledby="features">
            <SectionHeading id="features" eyebrow="特徴" title="この機種の特徴と、選ぶ前の注意" className="mb-6" />
            <div className="grid gap-5 md:grid-cols-2">
              <div className="card card-line px-5 py-5 sm:px-6">
                <h3 className="h-sub">
                  <Phrase>{`特徴（${brand.name}の説明より）`}</Phrase>
                </h3>
                <ul className="dash-list mt-3 space-y-2 text-[0.9063rem] leading-[1.9]">
                  {p.features.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                {/* メーカーの説明とは分けて、種類・機能に共通する説明を置く（このサイトの説明） */}
                {notes.merits.length > 0 && (
                  <>
                    <h3 className="mt-6 text-[0.9375rem] font-bold text-navy-900">
                      <Phrase>{`${cat.shortName}・${p.functions.label}とは`}</Phrase>
                    </h3>
                    <ul className="dash-list mt-2 space-y-2 text-[0.875rem] leading-[1.9] text-ink-body">
                      {notes.merits.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              <div className="card card-line px-5 py-5 sm:px-6">
                <h3 className="h-sub">注意すること</h3>
                <ul className="dash-list mt-3 space-y-2 text-[0.9063rem] leading-[1.9]">
                  {notes.cautions.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* こんなご家庭に */}
          {suited.length > 0 && (
            <section aria-labelledby="suited" className="cv">
              <SectionHeading id="suited" eyebrow="選ぶ目安" title="この機種が合う住まい・ご家庭" lead="設置方式・号数や容量・機能から決まる目安です。お住まいの条件は、現地調査で確かめます。" className="mb-6" />
              <ul className="rows">
                {suited.map((t) => (
                  <li key={t} className="flex gap-3 py-3.5 text-[0.9375rem] leading-[1.85]">
                    <Icon name="check" className="mt-1 size-4 shrink-0 text-brand-700" />
                    {t}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 前のモデル（メーカーが、この機種への取り替えを案内している古い型番。data/products/successors.ts） */}
          {predecessors.length > 0 && (
            <section aria-labelledby="predecessors" className="cv">
              <SectionHeading
                id="predecessors"
                eyebrow="前のモデルから"
                title="この機種への取り替えを、メーカーが案内している型番"
                lead={`${brand.name}は、次の古い型番からの取り替えに、この機種を案内しています。いまの給湯器の型番が下にあれば、この機種が交換の候補になります。`}
                className="mb-6"
              />
              <ul className="rows">
                {predecessors.map((v) => (
                  <li key={v.key} className="py-3.5">
                    <p className="flex flex-wrap gap-1.5">
                      {v.oldModels.map((m) => (
                        <span key={m} className="num rounded-md bg-paper-2 px-2 py-0.5 text-[0.875rem] font-semibold text-navy-900 [overflow-wrap:anywhere]">
                          {m}
                        </span>
                      ))}
                    </p>
                    <p className="mt-1.5 text-[0.8125rem] leading-[1.8] text-ink-body">
                      <span className="font-bold text-brand-700">{RELATION_LABEL[v.relation]}</span>
                      {v.successors.length > 1 && `（この機種を含む${v.successors.length}機種のどれか）`}
                    </p>
                    {v.note && <p className="mt-1 text-[0.8125rem] leading-[1.8] text-ink-body">{v.note}</p>}
                    <p className="mt-1 text-xs text-ink-mute">
                      出典：
                      <a href={v.source.url} target="_blank" rel="noopener noreferrer" className="text-link !font-normal">
                        {v.source.label}
                      </a>
                      {v.where ? `（${v.where}）` : ""}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[0.8125rem] leading-[1.85] text-ink-mute">配管の位置やリモコンの種類によって、使う部材や工事が変わることがあります。現地調査で確かめます。</p>
              <p className="mt-2">
                <Link href={successorBrandPath(p.brand)} className="link-arrow !text-sm">
                  <span><Phrase>{brand.name}のほかの古い型番から探す</Phrase></span>
                  <Icon name="arrowRight" className="size-4" />
                </Link>
              </p>
            </section>
          )}

          {/* 取り付けに必要な条件 */}
          <section aria-labelledby="requirements" className="cv">
            <SectionHeading id="requirements" eyebrow="設置の条件" title="取り付けに必要な条件" lead="現地調査で、次の点を確かめます。条件が合わない場合は、同じ場所に収まる別の機種をご提案します。" className="mb-6" />
            <ul className="rows">
              {notes.requirements.map((t) => (
                <li key={t} className="flex gap-3 py-3.5 text-[0.9375rem] leading-[1.85]">
                  <Icon name="check" className="mt-1 size-4 shrink-0 text-brand-700" />
                  {t}
                </li>
              ))}
            </ul>
          </section>

          {/* 仕様 */}
          <section aria-labelledby="spec" className="cv">
            {/* 型番が途中で割れないよう、型番だけを見出しの幅に合わせる（ModelNumberFit） */}
            <SectionHeading
              id="spec"
              eyebrow="仕様"
              title={
                <>
                  <ModelNumberFit value={p.modelNumber} suffix="の" />
                  <span className="ib">仕様</span>
                </>
              }
              className="mb-6 @container"
            />
            <div className="table-wrap border border-silver-200" tabIndex={0} role="region" aria-label="仕様の一覧">
              <table className="table-spec">
                <tbody>
                  <tr>
                    <th scope="row">メーカー</th>
                    <td>{brand.company}</td>
                  </tr>
                  <tr>
                    <th scope="row">シリーズ</th>
                    <td>{p.series}</td>
                  </tr>
                  <tr>
                    <th scope="row">型番</th>
                    <td className="num">
                      <ModelNumber value={p.modelNumber} />
                    </td>
                  </tr>
                  {p.units?.map((u) => (
                    <tr key={u.label}>
                      <th scope="row"><Phrase>{u.label}</Phrase></th>
                      <td className="num">{u.model}</td>
                    </tr>
                  ))}
                  <tr>
                    <th scope="row">種類</th>
                    <td>{cat.name}</td>
                  </tr>
                  <tr>
                    <th scope="row">設置方式</th>
                    <td>{p.installationType.label}</td>
                  </tr>
                  {p.capacity.gou && (
                    <tr>
                      <th scope="row">号数</th>
                      <td className="num">{p.capacity.gou}号</td>
                    </tr>
                  )}
                  {p.capacity.tankLiters && (
                    <tr>
                      <th scope="row"><Phrase>タンクの容量</Phrase></th>
                      <td className="num">{p.capacity.tankLiters}L</td>
                    </tr>
                  )}
                  {p.capacity.familySize && (
                    <tr>
                      <th scope="row"><Phrase>家族の人数の目安</Phrase></th>
                      <td>{p.capacity.familySize}（メーカーの表記）</td>
                    </tr>
                  )}
                  <tr>
                    <th scope="row">機能</th>
                    <td>{p.functions.label}</td>
                  </tr>
                  {p.gasTypes && (
                    <tr>
                      <th scope="row"><Phrase>ガスの種類</Phrase></th>
                      <td>{p.gasTypes.join("・")}</td>
                    </tr>
                  )}
                  {specRows(p).map((s) => (
                    <tr key={s.label}>
                      <th scope="row"><Phrase>{s.label}</Phrase></th>
                      <td>{s.value}</td>
                    </tr>
                  ))}
                  {p.remotes.length > 0 && (
                    <tr>
                      <th scope="row"><Phrase>対応するリモコン</Phrase></th>
                      <td>
                        <ul className="space-y-1">
                          {p.remotes.map((r) => (
                            <li key={r.model}>
                              <span className="num font-bold text-navy-900">{r.model}</span>
                              {r.note && <span className="block text-[0.8125rem] text-ink-mute"><Phrase>{r.note}</Phrase></span>}
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[0.8125rem] leading-[1.85] text-ink-mute">
              {formatDateJa(p.dataVerifiedAt)}に、{brand.name}の公式サイト・公式カタログで確かめた内容です。仕様は予告なく変わることがあるため、ご契約の前に最新の仕様をお見積もりで確認します。
            </p>
          </section>

          {/* 価格の内訳 */}
          <section aria-labelledby="price" className="cv">
            <SectionHeading id="price" eyebrow="工事費" title="標準工事費込み価格の内訳" className="mb-6" />
            <div className="table-wrap border border-silver-200" tabIndex={0} role="region" aria-label="価格の内訳">
              <table className="table-spec">
                <thead>
                  <tr>
                    <th scope="col">項目</th>
                    <th scope="col"><Phrase>当社の価格</Phrase></th>
                  </tr>
                </thead>
                <tbody>
                  {price.lines.map((l) => (
                    <tr key={l.label}>
                      <th scope="row"><Phrase>{l.label}</Phrase></th>
                      <td className={l.known ? "num" : ""}><Phrase>{l.value}</Phrase></td>
                    </tr>
                  ))}
                  <tr>
                    <th scope="row"><Phrase>標準工事費込み価格</Phrase></th>
                    <td className="font-bold text-cta-700">{price.totalInTax !== null ? <span className="num">{formatYen(price.totalInTax)}（税込）</span> : "お見積もり"}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="mt-5 space-y-4 text-[0.9375rem] leading-[1.95]">
              {msrp && p.manufacturerPrice && (
                <p>
                  メーカー希望小売価格は<span className="num font-bold text-navy-900">{msrp}</span>です（{p.manufacturerPrice.includes}）。{brand.name}が公表している参考の価格で、当社の販売価格ではありません。
                  <a href={p.manufacturerPrice.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-link ml-1 inline-flex items-center gap-1 text-[0.8125rem]">
                    メーカーの価格の掲載ページ
                    <Icon name="external" className="size-3.5" />
                  </a>
                </p>
              )}
              {discount && (
                <p>
                  「{discount.basis}
                  {discount.rate}％OFF」は、このメーカー希望小売価格と、当社の標準工事費込み価格（<span className="num">{formatYen(discount.totalInTax)}</span>・税込{price.separate ? `・${price.separate.short}` : ""}）を比べた割合です（小数点以下は切り捨て）。標準工事費込み価格には、
                  {discount.basis}のほかに、標準工事・既存の機器の撤去と処分も含みます。
                </p>
              )}
              {!msrp && p.category === "ecocute" && <p className="text-[0.875rem] text-ink-mute">{brand.name}は、この機種のメーカー希望小売価格を公表していません。</p>}
              <div>
                <p className="font-bold text-navy-900"><Phrase>設置の条件によって、追加の費用がかかる工事</Phrase></p>
                <ul className="dash-list mt-2 space-y-1 text-[0.9063rem]">
                  {extraCostItems(p, { disposalIncluded: price.source === "package" && PRICE_INCLUDES.includes("既存の機器の撤去と処分") }).map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <p className="mt-2 text-[0.8438rem] text-ink-mute">
                  追加の工事が要るかどうかは、現地調査で確かめて、見積書に分けて書きます。
                  <Link href="/guide/cost" className="text-link ml-1">
                    交換費用の考え方
                  </Link>
                </p>
              </div>
            </div>
          </section>

          {/* 補助金 */}
          {(cat.kyutouShoeneTarget || p.category === "eco-jozu") && (
            <section aria-labelledby="subsidy" className="cv">
              <SectionHeading id="subsidy" eyebrow="補助金" color="sun" title="補助金の対象かどうかと、注意点" className="mb-6" />
              <div className={`callout ${sub.eligible ? "callout-eco" : "callout-plain"}`}>
                <p className="font-heading font-bold text-navy-900">{k.name}</p>
                <p>{sub.text}</p>
                {sub.eligible && sub.amount && (
                  <p>
                    補助額は、1台 <strong className="num text-navy-900">{manYen(sub.amount)}</strong>
                    {p.subsidyEligibility === "bonus" ? `（基本額＋性能加算）` : "（基本額）"}です。
                    {p.subsidyListedModel && p.subsidyListedModel !== p.modelNumber && <>国のリストでは「{p.subsidyListedModel}」の型番で登録されています。</>}
                    {p.subsidyNote && <>国のリストの注記では、{p.subsidyNote}。</>}
                  </p>
                )}
                {p.subsidyVerifiedAt && (
                  <p className="text-[0.8125rem] text-ink-mute">
                    {formatDateJa(p.subsidyVerifiedAt)}に、
                    <a href={p.category === "hybrid" ? k.urls.productSearchHybrid : k.urls.productSearchEcocute} target="_blank" rel="noopener noreferrer" className="text-link !font-normal">
                      国の「補助対象製品の検索」
                    </a>
                    で確かめました。
                  </p>
                )}
              </div>
              {sub.eligible && !ended && (
                <div className="mt-5 space-y-3 text-[0.9375rem] leading-[1.95]">
                  {netAfterSubsidy !== null ? (
                    <p>
                      標準工事費込み価格から補助額を引いた、参考の負担額は <strong className="num text-navy-900">{formatYen(netAfterSubsidy)}</strong> です（補助金の交付が決まった場合。予算の上限に達すると受付が終わります）。{price.separate ? "リモコンの費用は、別にかかります。" : ""}
                    </p>
                  ) : (
                    <p>補助額を引いた負担額は、標準工事費込み価格が決まってから、お見積もりでお示しします（価格が決まっていないため、ここには出していません）。</p>
                  )}
                  <ul className="dash-list space-y-1 text-[0.9063rem]">
                    <li>{operator.text}</li>
                    <li>対象機種であっても、補助金を必ず受け取れるわけではありません。申請の条件と、予算の残りによります。</li>
                    <li>着工の前の写真が申請に必要です。先に古い給湯器を外すと、原則として対象になりません。</li>
                    <li>予算の上限に達した時点で、期限（{formatDateJa(k.applicationDeadline)}）の前でも受付が終わります。</li>
                    {p.category === "ecocute" && <li>横浜市のポイント還元（{manYen(y.points.ecocute)}分・太陽光発電が条件）は、{ygrepEnded() ? "2026年度の申請の受付期間が過ぎました。" : "エコキュートからの買い替えは対象外です。"}</li>}
                  </ul>
                  <p>
                    <Link href={p.category === "hybrid" ? (p.brand === "rinnai" ? "/subsidy/eco-one" : "/subsidy/hybrid") : "/subsidy/ecocute"} className="link-arrow">
                      {p.category === "hybrid" ? (p.brand === "rinnai" ? "ECO ONE の補助金" : "ハイブリッド給湯器の補助金") : "エコキュートの補助金"}
                      <Icon name="arrowRight" className="size-4" />
                    </Link>
                  </p>
                </div>
              )}
              {(p.category === "ecocute" || p.category === "hybrid") && <NextYearNotice category={p.category} className="mt-5" />}
              {p.category === "eco-jozu" && (
                <p className="mt-4 text-[0.9375rem] leading-[1.95]">
                  {chintaiShoene2026.status === "closed"
                    ? `エコジョーズは、窓などの断熱の改修と一緒に行う場合に、国の別の制度（みらいエコ住宅2026事業）の対象になることがあります。賃貸の集合住宅のオーナー向けの賃貸集合給湯省エネ2026事業は、${formatDateJa(chintaiShoene2026.closedAt)}に予算の上限に達し、受付を終了しました。`
                    : "エコジョーズは、窓などの断熱の改修と一緒に行う場合（みらいエコ住宅2026事業）と、賃貸の集合住宅のオーナーが替える場合（賃貸集合給湯省エネ2026事業）に、国の別の制度の対象になることがあります。"}
                  <Link href="/subsidy/mirai-eco-jutaku" className="text-link ml-1">
                    制度の違い
                  </Link>
                </p>
              )}
            </section>
          )}

          {/* よくある質問（表示だけ。構造化データは /faq に出す） */}
          {faqs.length > 0 && (
            <section aria-labelledby="product-faq" className="cv">
              <SectionHeading id="product-faq" eyebrow="よくある質問" title="お見積もりと工事についての質問" className="mb-6" />
              <FaqList faqs={faqs} />
              <p className="mt-4 text-right">
                <Link href="/faq" className="link-arrow">
                  <span><Phrase>よくある質問をすべて見る</Phrase></span>
                  <Icon name="arrowRight" className="size-4" />
                </Link>
              </p>
            </section>
          )}

          {/* 関連する解説 */}
          <section aria-labelledby="guides" className="cv">
            <h2 id="guides" className="h-sub mb-4">
              あわせて確かめたい解説
            </h2>
            <ul className="rows rows-2">
              {guides.map((g) => (
                <li key={g.href}>
                  <Link href={g.href} className="group flex min-h-14 items-center justify-between gap-4 py-3 text-[0.9375rem] font-bold text-navy-900">
                    <span className="group-hover:text-brand-700">
                      <Phrase>{g.label}</Phrase>
                    </span>
                    <span className="arrow-dot">
                      <Icon name="arrowRight" className="size-3.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* 公式の情報 */}
          <section aria-labelledby="official" className="cv rounded-xl bg-paper-2 px-5 py-6 sm:px-7">
            <h2 id="official" className="text-sm font-bold text-navy-900">
              メーカーの公式情報
            </h2>
            <ul className="mt-3 space-y-1.5 text-[0.8125rem] leading-[1.8]">
              <li className="flex gap-2">
                <Icon name="external" className="mt-1 size-3.5 shrink-0 text-ink-mute" />
                <a href={p.manufacturerUrl} target="_blank" rel="noopener noreferrer" className="text-link !font-normal [overflow-wrap:anywhere]">
                  {brand.name}の製品ページ
                </a>
              </li>
              {sourceLinks(p.sources.filter((u) => u !== p.manufacturerUrl).slice(0, 5)).map(({ url: u, label }) => (
                <li key={u} className="flex gap-2">
                  <Icon name="external" className="mt-1 size-3.5 shrink-0 text-ink-mute" />
                  <a href={u} target="_blank" rel="noopener noreferrer" className="text-link !font-normal [overflow-wrap:anywhere]">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </section>

          {works.length > 0 && (
            <section aria-labelledby="works" className="cv">
              <SectionHeading id="works" eyebrow="施工事例" title="この機種の施工事例" className="mb-6" />
              <ul className="rows">
                {works.map((w) => (
                  <li key={w.slug}>
                    <Link href={`/works/${w.slug}`} className="text-link flex min-h-12 items-center py-2">
                      {w.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {/* 類似機種との比較 */}
      {related.length > 0 && (
        <section aria-labelledby="related" className="cv band band-paper section-tight">
          <div className="container-x">
            <SectionHeading id="related" eyebrow="比べたい機種" title="同じ種類・近い条件の機種と比べる" className="mb-8" />
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r) => (
                <li key={r.id}>
                  <ProductCard item={toCard(r)} sizes="(min-width: 1024px) 260px, (min-width: 640px) 45vw, 92vw" />
                </li>
              ))}
            </ul>
            <p className="mt-6 flex flex-wrap gap-x-7 gap-y-2">
              <Link href={`/compare?ids=${[p.id, ...related.slice(0, 3).map((r) => r.id)].map(encodeURIComponent).join(",")}`} className="link-arrow">
                <span><Phrase>この機種と並べて、仕様を比較する</Phrase></span>
                <Icon name="arrowRight" className="size-4" />
              </Link>
              <Link href={cat.path} className="link-arrow">
                <span><Phrase>{cat.name}のページ</Phrase></span>
                <Icon name="arrowRight" className="size-4" />
              </Link>
            </p>
          </div>
        </section>
      )}

      <CtaBand
        id="cta-product"
        title={
          <>
            <ModelNumberFit value={p.modelNumber} suffix="の" />
            <span className="ib">お見積もり</span>
          </>
        }
        query={quote.split("?")[1]}
      />

      <JsonLd data={productSchema(p, { brandName: brand.name, brandCompany: brand.company, categoryName: cat.name, description: describe(p), path, totalInTax: price.totalInTax })} />
    </>
  );
}
