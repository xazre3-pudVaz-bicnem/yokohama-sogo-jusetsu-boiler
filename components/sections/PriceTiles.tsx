import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Phrase } from "@/components/ui/Phrase";
import { includesText, separateSuffix } from "@/data/pricing/scope";
import { heroPrices } from "@/lib/price-list";

/**
 * 種類ごとの標準工事費込み価格の小さな欄（ガス給湯器・エコジョーズ・エコキュートの、いちばん安い機種の価格。lib/price-list.ts の heroPrices）。
 * トップの最初の画面・地域のページ・故障と選び方のページで使う。金額のすぐ下に、どの機種の価格かを書く。含むもの・リモコンは別であること（data/pricing/scope.ts）・追加の工事も、同じ欄に書く。
 * href … 押したときの行き先（トップでは同じページの一覧、ほかのページでは費用のページの一覧）
 */
export function PriceTiles({ href = "/guide/cost#price-list", className = "" }: { href?: string; className?: string }) {
  const prices = heroPrices();
  if (!prices.length) return null;
  return (
    <div data-ga-location="price_tiles" className={`mx-auto max-w-[46rem] rounded-[1.25rem] border-2 border-cta-700 bg-white px-1.5 pb-2.5 pt-2 text-center shadow-[0_4px_0_rgba(165,12,31,0.25)] sm:px-5 sm:pb-4 sm:pt-3 ${className}`}>
      <p className="font-heading text-[0.8125rem] font-black tracking-[0.06em] text-cta-700 sm:text-[1rem]">標準工事費込み価格（税込）</p>
      <ul className="mt-1.5 grid grid-cols-3 divide-x divide-cta-100" aria-label="種類ごとの標準工事費込み価格（いちばん安い機種）">
        {prices.map((p) => (
          <li key={p.label} className="min-w-0">
            <Link prefetch={false} href={href} className="block rounded-lg px-1 py-0.5 max-[359px]:px-0 sm:px-3">
              <span className="block text-[0.75rem] font-bold leading-tight text-ink sm:text-[0.9375rem]">{p.label}</span>
              <span className="num mt-0.5 block whitespace-nowrap text-[clamp(1rem,0.7rem+1.6vw,1.875rem)] font-black leading-tight text-cta-700 max-[359px]:text-[0.875rem]">
                {p.yen.toLocaleString("ja-JP")}
                <span className="text-[0.6em]">円〜</span>
              </span>
              <span className="mt-0.5 block text-[0.625rem] leading-snug text-ink-body max-[359px]:text-[0.5625rem] sm:text-[0.75rem]">
                <span className="block">{p.spec}</span>
                <span className="block">
                  <span className="whitespace-nowrap">{p.maker}</span> <span className="whitespace-nowrap">{p.model}</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 px-1 text-[0.6875rem] leading-snug text-ink-body sm:text-[0.8125rem]">
        {includesText}を含みます{separateSuffix && <span className="whitespace-nowrap font-bold text-ink">{separateSuffix}</span>}。種類ごとの、いちばん安い機種の価格です。設置の形を変えるなどの追加の工事は、別にお見積もりします。
      </p>
    </div>
  );
}

/** 本文の途中に置く「交換するときの費用」の区画（故障・選び方・地域のページ）。見出しと、価格の欄と、費用のページへのリンク */
export function PriceTilesSection({ id = "price", title = "交換するときの費用", lead }: { id?: string; title?: string; lead?: string }) {
  return (
    <section aria-labelledby={`${id}-title`} className="bg-white">
      <div className="container-narrow pb-10 pt-2 sm:pb-14">
        <h2 id={`${id}-title`} className="h-sub mb-2">
          <Phrase>{title}</Phrase>
        </h2>
        {lead && <p className="mb-4 text-[0.9375rem] leading-[1.9]">{lead}</p>}
        <PriceTiles />
        <p className="mt-4 flex flex-wrap gap-x-7 gap-y-1">
          <Link href="/guide/cost#price-list" className="link-arrow">
            <span>
              <Phrase>号数・機能ごとの価格の一覧</Phrase>
            </span>
            <Icon name="arrowRight" className="size-4" />
          </Link>
          <Link href="/contact/photo" className="link-arrow">
            <span>
              <Phrase>写真を送って、わが家の総額を聞く</Phrase>
            </span>
            <Icon name="arrowRight" className="size-4" />
          </Link>
        </p>
      </div>
    </section>
  );
}
