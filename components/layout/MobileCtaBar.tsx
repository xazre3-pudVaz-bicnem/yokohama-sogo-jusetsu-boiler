"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LineIcon } from "@/components/ui/LineIcon";

/**
 * スマホ下部の固定ボタン（電話・LINE・無料見積もり）。1024px 未満でだけ表示する。
 * 「無料見積もり」は、写真でかんたん見積もり（/contact/photo）へ（スマホなら、その場で給湯器を撮って送れる）。
 * 機種のページでは、代わりに赤の「この商品で見積もり」（機種を引き継ぐフォーム）を出す。行き先は、ページの見積もりの枠の data-quote-href。
 * - LINE の設定があるときは3つ並べる。幅 360px でも1行に収まるよう、文字を短くする（読み上げ用の名前は aria-label に書く）。
 * - 問い合わせのボタンがページの上の方にあるページ（[data-hero-cta]：トップの冒頭の黄色のボタン・機種のページの見積もりの枠）では、
 *   そのボタンが画面に見えているあいだだけ隠す（同じボタンが、画面に二重に並ばないように）。見えていなければ、開いてすぐでも出す
 *   （2026-12-14 まで、トップでは冒頭のまとまり全体が画面の上に抜けるまで出さなかったため、スマホの最初の画面に見積もりのボタンが無かった）。
 *   ないページでは、少しスクロールしたら出す。
 * - ページ末尾の問い合わせ案内のボタンの並び（data-cta-zone）が見えているときは隠す（同じ案内が二重に並ばないように）。
 * - お問い合わせページでは出さない（フォームの送信ボタンと重なるため）。
 * 表示の切り替えは data 属性で行い、React の再描画を起こさない。
 */
export function MobileCtaBar({ phone, telHref, line }: { phone: string; telHref: string; line: string }) {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  const hidden = pathname.startsWith("/contact");
  // 機種のページの「この商品で見積もり」の行き先。読んだページの URL と組にして持つ（ページを移った直後に、前の機種を使わない）
  const [quote, setQuote] = useState({ path: "", href: "" });
  const quoteHref = quote.path === pathname ? quote.href : "";

  useEffect(() => {
    // 新しいページが描かれたあとに、その見積もりの枠を読む
    const id = window.setTimeout(() => setQuote({ path: pathname, href: document.querySelector<HTMLElement>("[data-quote-href]")?.dataset.quoteHref ?? "" }), 0);
    return () => window.clearTimeout(id);
  }, [pathname]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      const zone = document.querySelector<HTMLElement>("[data-cta-zone]");
      const inZone = zone ? zone.getBoundingClientRect().top < window.innerHeight - 64 : false;
      const hero = document.querySelector<HTMLElement>("[data-hero-cta]");
      let heroOff = window.scrollY > 160;
      if (hero) {
        // 上はヘッダー（64px）の下に隠れたとき、下はこの固定ボタンの高さ（64px）にかかるとき、見えていないとみなす
        const r = hero.getBoundingClientRect();
        heroOff = r.bottom < 64 || r.top > window.innerHeight - 64;
      }
      const show = heroOff && !inZone;
      el.dataset.show = show ? "1" : "0";
      el.inert = !show;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    // スマホのブラウザは、スクロールでアドレスバーが出入りして、画面の高さが変わる
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  if (hidden) return null;

  return (
    <aside
      ref={ref}
      aria-label="ご相談・お見積もり"
      data-show="0"
      data-ga-location="sticky"
      className="no-print fixed inset-x-0 bottom-0 z-40 translate-y-full border-t border-silver-300 bg-white px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2.5 transition-transform duration-300 data-[show='1']:translate-y-0 lg:hidden"
    >
      <div className="mx-auto flex max-w-lg gap-2">
        {phone && (
          <a href={telHref} className={`btn btn-outline btn-sm min-h-12 min-w-0 !px-2 ${line ? "flex-[0.9]" : "flex-1"}`} data-cv="tel" aria-label={`電話で相談する（${phone}）`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="size-[1.125rem] shrink-0" aria-hidden="true">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span>{line ? "電話" : "電話で相談"}</span>
          </a>
        )}
        {line && (
          <a href={line} target="_blank" rel="noopener noreferrer" className="btn btn-line btn-sm min-h-12 min-w-0 flex-[0.9] !gap-1 !px-2" data-cv="line" aria-label="LINE で相談する">
            <LineIcon className="size-[1.125rem]" />
            {/* 幅 320px でも「LINE」を割らない */}
            <span className="whitespace-nowrap">LINE</span>
          </a>
        )}
        {quoteHref ? (
          <Link href={quoteHref} className={`btn btn-cta btn-sm min-h-12 min-w-0 !gap-1 !px-2 ${line ? "flex-[1.3]" : "flex-1"}`} aria-label="この商品で見積もりを依頼する">
            <span>
              <span className="ib">この商品で</span>
              <span className="ib">見積もり</span>
            </span>
          </Link>
        ) : (
          <Link href="/contact/photo" className={`btn btn-yellow btn-sm min-h-12 min-w-0 !gap-1 !px-2 ${line ? "flex-[1.3]" : "flex-1"}`} aria-label="写真を送ってかんたん無料見積もり">
            {/* 文字を大きくしている人の画面では、区切りで2行に折り返す（画面の外にはみ出さないように） */}
            <span>
              <span className="ib">写真で</span>
              <span className="ib">見積もり</span>
            </span>
          </Link>
        )}
      </div>
    </aside>
  );
}
