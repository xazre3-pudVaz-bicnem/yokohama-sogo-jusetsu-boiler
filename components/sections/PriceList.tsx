import type { CSSProperties } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Phrase } from "@/components/ui/Phrase";
import { PRICE_INCLUDES, includesText, remoteSeparate, separateSuffix } from "@/data/pricing/scope";
import type { Product } from "@/data/products/types";
import { approvedPrice } from "@/lib/pricing";
import { priceListAsOf, priceListRows, type PriceCell, type PriceListPart, type PriceListRow } from "@/lib/price-list";
import { discountView, getBrand } from "@/lib/products";
import { formatDateJa, formatYen } from "@/lib/seo";

/**
 * 種類別の標準工事費込み価格の一覧（2026-12-26）。トップ・費用のページ・種類のページに置く。
 * 金額は lib/price-list.ts が、会社が承認した販売価格から計算する（ここに金額を書かない。機種のページと同じ金額になる）。
 *
 * - 1つの欄は、その条件でいちばん安い機種の価格。どの機種の価格かを、価格のすぐ下に書く。押すと、同じ条件の機種を安い順に並べた一覧へ。
 * - 価格に含むものと「リモコンは別」は、一覧のすぐ上と、下の注記に書く（2026-12-26 から、価格はリモコンを含まない。data/pricing/scope.ts）。
 * - 赤い丸の「本体◯%OFF」は、discountView（lib/products.ts）で計算したもの。比べたメーカー希望小売価格と、その範囲（本体のみ／機器のセット）を、同じ欄に書く。
 *   取り消し線・「定価」・「最安」は使わない（CLAUDE.md）。希望小売価格を公表していない機種と、リモコンを含む希望小売価格だけが公表されている機種には、丸を出さない。
 * - 価格に注記がある機種（approvals の includesNote）は、その注記を欄に出す。
 */
export function PriceList({
  parts = ["gas", "eco-jozu", "ecocute", "hybrid"],
  headingLevel = "h3",
  idPrefix,
  headings = true,
}: {
  parts?: PriceListPart[];
  headingLevel?: "h2" | "h3" | "h4";
  /** 見出しの id の頭（1つのページに2つ置くときに、重ならないように） */
  idPrefix: string;
  /** 「ガス給湯器・エコジョーズ」などの小見出しを出すか（種類のページでは、区画の見出しと重なるので出さない） */
  headings?: boolean;
}) {
  const all = priceListRows();
  const wantGas = parts.includes("gas") || parts.includes("eco-jozu");
  // エコジョーズだけのページでは、エコジョーズの欄だけにする（逆も同じ）
  const gas = wantGas
    ? all.gas
        .map((r) => ({ ...r, cells: r.cells.filter((c) => parts.includes(c.key as PriceListPart)) }))
        .filter((r) => r.cells.some((c) => c.cell))
    : [];
  const electric = all.electric.filter((r) => parts.includes(r.id.startsWith("ecocute") ? "ecocute" : "hybrid"));
  const H = headingLevel;
  const headingClass = "font-heading text-[1.0625rem] font-black text-ink sm:text-[1.25rem]";
  const gasName = !parts.includes("gas") ? "エコジョーズ" : !parts.includes("eco-jozu") ? "ガス給湯器" : "ガス給湯器・エコジョーズ";
  const electricName = [parts.includes("ecocute") && "エコキュート", parts.includes("hybrid") && "ハイブリッド給湯器"].filter(Boolean).join("・");
  return (
    <div data-ga-location="price_list">
      <p className="mb-4 text-[0.875rem] font-bold leading-[1.8] text-ink">
        {[...PRICE_INCLUDES, "消費税"].map((w, i, list) => (
          <span key={w} className="ib">
            {w}
            {i < list.length - 1 ? "＋" : "の価格です"}
          </span>
        ))}
        {separateSuffix && <span className="ib text-cta-700">{separateSuffix}</span>}
      </p>
      {gas.length > 0 && (
        <>
          {headings && (
            <H id={`${idPrefix}-gas`} className={headingClass}>
              <Phrase>{gasName}</Phrase>
            </H>
          )}
          <PriceRows rows={gas} label={`${gasName}の標準工事費込み価格`} />
        </>
      )}
      {electric.length > 0 && (
        <>
          {headings && (
            <H id={`${idPrefix}-electric`} className={`${gas.length ? "mt-8 " : ""}${headingClass}`}>
              <Phrase>{electricName}</Phrase>
            </H>
          )}
          <PriceRows rows={electric} label={`${electricName}の標準工事費込み価格`} />
        </>
      )}
      <PriceNotes />
    </div>
  );
}

/** ガス給湯器の行の2つの価格の名前（エコキュート・ハイブリッドの行は1つなので、名前を出さない） */
const VARIANT: Record<PriceListRow["cells"][number]["key"], string> = { gas: "従来型", "eco-jozu": "エコジョーズ", single: "" };

function PriceRows({ rows, label }: { rows: PriceListRow[]; label: string }) {
  return (
    <ul aria-label={label} className="mt-3 rounded-[1.25rem] border-4 border-pop-yellow bg-white px-2.5 sm:px-6">
      {rows.map((r) => (
        <li key={r.id} style={{ "--cells": r.cells.length } as CSSProperties} className="cv-row border-b-2 border-dotted border-silver-300 py-3.5 last:border-b-0 sm:grid sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-center sm:gap-5 sm:py-5">
          <p className="px-1 leading-snug sm:px-0">
            <span className="font-heading text-[1rem] font-black text-ink sm:block sm:text-[1.125rem]">
              <Phrase>{r.label}</Phrase>
            </span>
            <span className="ml-2 inline-block text-[0.6875rem] text-ink-body sm:ml-0 sm:mt-0.5 sm:block sm:text-[0.75rem]">
              <Phrase>{r.note}</Phrase>
            </span>
          </p>
          <div className={`mt-2 grid gap-2 sm:mt-0 sm:gap-3 ${r.cells.length > 1 ? "lg:grid-cols-2" : ""}`}>
            {r.cells.map((c) => (
              <PriceItem key={c.key} variant={r.cells.length > 1 ? VARIANT[c.key] : ""} cell={c.cell} />
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

const CELL = "rounded-xl bg-white px-2.5 py-2 ring-1 ring-silver-200 sm:px-4 sm:py-3";

function PriceItem({ variant, cell }: { variant: string; cell: PriceCell | null }) {
  const chip = variant ? <span className="inline-block rounded-full bg-paper-2 px-2 py-0.5 text-[0.6875rem] font-bold leading-snug text-ink sm:text-[0.75rem]">{variant}</span> : null;
  if (!cell) {
    return (
      <div className={`${CELL} flex items-center gap-2 text-[0.8125rem] text-ink-body`}>
        {chip}
        <span aria-hidden="true">—</span>
        <span className="sr-only">掲載している機種はありません</span>
      </div>
    );
  }
  const more = cell.count > 1 ? `${cell.count}機種を安い順に見る` : "この機種を見る";
  if (!cell.cheapest) {
    return (
      <Link prefetch={false} href={cell.href} className={`${CELL} group flex items-center gap-2 transition hover:ring-2 hover:ring-cta-600`}>
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5">
          {chip}
          <span className="font-bold text-cta-700">
            <Phrase>標準工事費込み価格：無料お見積もり</Phrase>
          </span>
          <span className="text-[0.75rem] text-ink-body">{cell.count}機種を見る</span>
        </span>
        <Icon name="chevronRight" className="size-4 shrink-0 text-cta-700" />
      </Link>
    );
  }
  const p: Product = cell.cheapest.product;
  const d = discountView(p);
  const remark = approvedPrice(p.modelNumber)?.includesNote;
  return (
    <Link prefetch={false} href={cell.href} className={`${CELL} group flex items-center gap-2.5 transition hover:ring-2 hover:ring-cta-600 sm:gap-3.5`}>
      {d && (
        <span className="grid size-[3rem] shrink-0 place-items-center rounded-full bg-cta-700 text-center font-heading font-black leading-none text-white shadow-[0_3px_0_var(--color-cta-800)] sm:size-[4rem]">
          <span aria-hidden="true">
            <span className="block text-[0.5625rem] tracking-[0.06em] sm:text-[0.6875rem]">{d.basis}</span>
            <span className="block">
              <span className="num text-[1.125rem] sm:text-[1.5rem]">{d.rate}</span>
              <span className="text-[0.5625rem] sm:text-[0.6875rem]">%</span>
            </span>
            <span className="block text-[0.5625rem] tracking-[0.06em] sm:text-[0.6875rem]">OFF</span>
          </span>
          <span className="sr-only">
            {d.basis}のメーカー希望小売価格より{d.rate}％安い
          </span>
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          {chip}
          <span className="whitespace-nowrap font-heading font-black leading-none text-cta-700">
            <span className="num text-[1.5rem] tracking-[-0.01em] sm:text-[1.875rem]">{cell.cheapest.yen.toLocaleString("ja-JP")}</span>
            <span className="text-[0.875rem] sm:text-base">円</span>
            {cell.count > 1 && <span className="text-[0.8125rem] sm:text-[0.9375rem]">〜</span>}
          </span>
        </span>
        <span className="mt-1 block text-[0.6875rem] leading-snug text-ink-body sm:mt-1.5 sm:text-[0.75rem]">
          {getBrand(p.brand).name} <span className="ib">{p.modelNumber}</span>
          {cell.count > 1 && (
            <>
              {" "}
              <span className="ib">の価格</span>
            </>
          )}
        </span>
        {d && (
          <span className="mt-0.5 block text-[0.6875rem] leading-snug text-ink-mute sm:text-[0.75rem]">
            メーカー希望小売価格（{d.scope}） <span className="ib">{formatYen(d.msrpTaxIn)}</span>
          </span>
        )}
        {remark && <span className="mt-0.5 block text-[0.6875rem] leading-snug text-ink-body sm:text-[0.75rem]">※{remark}</span>}
        <span className="sr-only">。{more}</span>
        <span aria-hidden="true" className="hidden sm:mt-1.5 sm:block sm:text-[0.75rem] sm:font-bold sm:text-cta-700 sm:underline-offset-2 sm:group-hover:underline">
          {more}
        </span>
      </span>
      <Icon name="chevronRight" className="size-4 shrink-0 text-cta-700" />
    </Link>
  );
}

function PriceNotes() {
  const asOf = priceListAsOf();
  return (
    <div className="cv mt-4 space-y-2.5 text-[0.8125rem] leading-[1.9] text-ink-body [contain-intrinsic-size:auto_460px] sm:[contain-intrinsic-size:auto_250px]">
      <p>
        価格は、{includesText}を含む、税込の標準工事費込み価格です{asOf ? `（${formatDateJa(asOf)}時点）` : ""}。{remoteSeparate?.text}各行は、その条件でいちばん安い機種の価格で、押すと同じ条件の機種を安い順に見られます。
      </p>
      <p>標準工事は、いまと同じ設置の形での交換です（古い機器の取り外し・新しい機器の取り付け・配管とリモコンの接続・試運転）。設置の形を変える、配管を延ばす、エコジョーズの排水の配管を足す、エコキュートの基礎や電源を用意するといった工事は、現地を確かめてから、分けてお見積もりします。</p>
      <p>
        「%OFF」は、欄の中に書いたメーカー希望小売価格（税込・工事費は含みません）と、当社の標準工事費込み価格（税込{remoteSeparate ? `・${remoteSeparate.short}` : ""}）を比べた割合です（小数点以下は切り捨て）。希望小売価格が公表されていない機種
        {remoteSeparate ? "と、リモコンを含む希望小売価格だけが公表されている機種" : ""}には、割合を出していません。
      </p>
    </div>
  );
}
