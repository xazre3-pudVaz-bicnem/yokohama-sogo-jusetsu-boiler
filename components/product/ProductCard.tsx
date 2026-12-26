import Link from "next/link";
import type { ReactNode } from "react";
import { MakerLogo } from "@/components/brand/MakerLogo";
import { ModelNumberFit } from "@/components/product/ModelNumber";
import { OffBadge } from "@/components/product/OffBadge";
import { ProductImage } from "@/components/product/ProductImage";
import type { ProductCardData } from "@/lib/products";
import { Chunks } from "@/components/ui/Chunks";

/**
 * 機能の札（給湯・追いだき・フルオート・暖房・省エネ）。商品データの機能の区分から決める（推測で足さない）。
 *   追いだき … オート・フルオート・暖房つき（給湯専用には無い）
 *   フルオート … フルオート・暖房つき（フルオート）
 *   暖房 … 温水暖房に対応（heating）
 *   省エネ … エコジョーズ・エコキュート・ハイブリッド
 */
export function featureFlags(item: Pick<ProductCardData, "functionKey" | "heating" | "category">): { label: string; on: boolean }[] {
  const reheat = ["auto", "fullauto", "heating"].includes(item.functionKey);
  const full = ["fullauto", "heating"].includes(item.functionKey);
  return [
    { label: "給湯", on: true },
    { label: "追いだき", on: reheat },
    { label: "フルオート", on: full },
    { label: "暖房", on: item.heating },
    { label: "省エネ", on: item.category !== "gas" },
  ];
}

/** 札の文字の区切り（札が狭いとき、語の途中ではなく、ここで折り返す） */
const CHIP_PARTS: Record<string, string[]> = { 追いだき: ["追い", "だき"], フルオート: ["フル", "オート"] };

/**
 * 機能の札。幅の狭いカード（トップの横に送る並び・4列の一覧）では、5つ並べると札が狭すぎて「フルオー／ト」「省エ／ネ」と
 * 語の途中で折れるので、3列にする（カードの中身の幅が 13rem 未満のとき。外側の箱に @container を付ける。2026-12-22）。
 */
export function FeatureChips({ item, className = "" }: { item: Pick<ProductCardData, "functionKey" | "heating" | "category">; className?: string }) {
  return (
    <ul className={`grid grid-cols-5 gap-1 @max-[13rem]:grid-cols-3 ${className}`} aria-label="機能">
      {featureFlags(item).map((f) => (
        <li
          key={f.label}
          className={`grid min-h-9 place-items-center rounded-md px-0.5 text-center text-[0.6563rem] font-bold leading-tight ${f.on ? "bg-[var(--cat-deep,#2b2b2b)] text-white" : "bg-silver-100 text-silver-600"}`}
        >
          <span>
            <Chunks parts={CHIP_PARTS[f.label] ?? [f.label]} />
          </span>
          <span className="sr-only">{f.on ? "：あり" : "：なし"}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * 商品カード（商品の一覧・メーカー別・種類別・トップ・関連する機種）。2026-10-15 の依頼で、キンライサーのような作りに変えた。
 *
 * 並び：種類の色の帯（メーカーのロゴ・種類）→ 製品写真 → 機能の札 → 型番・商品名・主な仕様 → 価格 → 見積もりのボタン。
 * - 枠と帯の色は種類で変わる（ガス：緑・エコキュート：水色・ハイブリッド：紫。app/globals.css の .pcard[data-cat]）。
 * - 価格：当社の標準工事費込みの価格（税込）が決まっていれば、赤で大きく出す。決まっていなければ「無料お見積もり」を主に出す。
 *   メーカー希望小売価格は、小さく出す（当社の販売価格と誤解されないように）。
 * - 「本体〇％OFF」の札（2026-12-16 の依頼）：discountView で計算したものだけ。札を出すときは、比べた希望小売価格の範囲
 *   （本体のみ／機器のセット）と、標準工事費込み価格で比べたことを、札と同じ枠の中に書く。
 * - 「リモコンは別」（item.separate。data/pricing/scope.ts）は、金額のすぐ下に書く（2026-12-26 から、価格はリモコンを含まない）。
 * - ボタンは「この商品で見積もり」（赤）と「詳細を見る」。どのカードでも、カードの下端にそろえる。
 * - 写真・型番・「詳細を見る」は同じページへのリンク。読み上げで3回続かないよう、写真のリンクは読み上げから外す。
 *
 * 画面側（絞り込みの一覧）からも使うので、サーバー専用のものを import しない。
 * action … 「比較に追加」など、カードの下に置く操作
 */
export function ProductCard({
  item,
  sizes = "(min-width: 1280px) 300px, (min-width: 640px) 45vw, 92vw",
  action,
  headingLevel = "h3",
  priority = false,
}: {
  item: ProductCardData;
  sizes?: string;
  action?: ReactNode;
  headingLevel?: "h2" | "h3" | "h4";
  priority?: boolean;
}) {
  const Heading = headingLevel;
  return (
    <article className="pcard" data-cat={item.category}>
      <div className="pcard-head">
        <span className="inline-flex min-h-8 min-w-0 items-center rounded-md bg-white px-2 py-1">
          <MakerLogo logo={item.brandLogo} name={item.brandName} height={17} />
        </span>
        <span className="shrink-0 whitespace-nowrap font-heading text-[0.8125rem] font-black tracking-wider text-white">{item.categoryName}</span>
      </div>
      <Link href={item.href} tabIndex={-1} aria-hidden="true" className="mx-3 mt-3 block">
        <ProductImage image={item.image} shared={item.imageShared} category={item.category} installKey={item.installKey} sizes={sizes} priority={priority} />
      </Link>
      <div className="@container flex flex-1 flex-col px-4 pb-4 pt-3">
        <FeatureChips item={item} />
        {item.subsidyBadge && (
          <p className="mt-3">
            <span className={`badge ${item.subsidyEligible ? "badge-eco" : "badge-mute"}`}>{item.subsidyBadge}</span>
          </p>
        )}
        <Heading className="mt-2">
          <Link href={item.href} className="num block text-[1.1875rem] font-bold leading-[1.3] tracking-wide text-navy-900 hover:text-cta-700">
            {/* 型番は途中で割らず、カードの幅に収まる大きさまで小さくする（外側の箱の @container の幅で測る） */}
            <ModelNumberFit value={item.modelNumber} />
          </Link>
        </Heading>
        {/* 商品名は、カードでは2行まで（全文は機種のページと、title で読める）。文節（サーバー側で区切った nameParts）の間で折り返す */}
        <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-[1.65] text-ink-mute" title={item.name}>
          {item.nameParts.length > 1 ? <Chunks parts={item.nameParts} /> : item.name}
        </p>
        <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="主な仕様">
          {item.capacity && <li className="badge">{item.capacity}</li>}
          <li className="badge !whitespace-normal">
            {/* 「PS標準・アルコーブ設置」などは「・」「（」の前後で折り返す（語の途中で切らない。画面側の一覧からも使うので Phrase は使わない） */}
            <span><Chunks parts={item.installGroup.split(/(?<=・)|(?=（)/)} /></span>
          </li>
        </ul>

        {/* 価格とボタンは、カードの下端にそろえる（説明の行数がカードごとに違っても、横に並んだときに位置がそろう） */}
        <div className="mt-auto pt-4">
          <div className="price-box">
            {/* 札・見出し・金額の並びは、枠の幅で変わる（app/globals.css の .price-box-main） */}
            <div className="price-box-main">
              {item.discount && <OffBadge discount={item.discount} />}
              <p className="price-box-label text-[0.6875rem] font-bold leading-snug text-ink-body"><Chunks parts={item.total !== null ? ["標準工事費", "込み・税込"] : ["標準工事費", "込み価格"]} /></p>
              <p className="price-box-amount whitespace-nowrap font-heading font-black leading-none text-cta-700">
                {item.total !== null ? (
                  <>
                    <span className="num font-bold">{item.total.toLocaleString("ja-JP")}</span>
                    <span className="ml-0.5 text-[0.55em]">円</span>
                    {item.separate && <span className="mt-1 block text-right font-sans text-[0.75rem] font-bold leading-snug text-ink">（{item.separate}）</span>}
                  </>
                ) : (
                  <span className="text-[1rem]">無料お見積もり</span>
                )}
              </p>
            </div>
            {item.msrp && (
              <dl className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-[0.6875rem] leading-relaxed text-ink-mute">
                {/* 幅の狭いカードでは「メーカー希望小売価格」と「（本体のみ）」の間で折り返す（語の途中で切らない） */}
                <dt>
                  <span className="whitespace-nowrap">メーカー希望小売価格</span>
                  <span className="whitespace-nowrap">（{item.discount ? item.discount.scope : "参考"}）</span>
                </dt>
                <dd className="num ml-auto whitespace-nowrap">{item.msrp}</dd>
              </dl>
            )}
            {item.discount && <p className="text-[0.6875rem] leading-relaxed text-ink-mute"><Chunks parts={["※割合は", "標準工事費", "込みの", "価格で", "計算"]} /></p>}
          </div>
          <Link href={item.quoteHref} className="btn btn-cta btn-xs mt-3 w-full">
            <span><Chunks parts={["この商品で", "見積もり"]} /></span>
          </Link>
          <div className="mt-2 flex items-center justify-between gap-2">
            <Link href={item.href} className="inline-flex min-h-11 items-center gap-1 text-[0.8125rem] font-bold text-ink underline-offset-4 hover:text-cta-700 hover:underline">
              <svg viewBox="0 0 16 16" className="size-4 rounded-full bg-cta-700 p-0.5 text-white" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
              詳細を見る<span className="sr-only">（{item.modelNumber}）</span>
            </Link>
            {action}
          </div>
        </div>
      </div>
    </article>
  );
}
