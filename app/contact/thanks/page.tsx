import type { Metadata } from "next";
import Link from "next/link";
import { LeadEvent } from "@/components/contact/LeadEvent";
import { Icon } from "@/components/ui/Icon";
import { LineIcon } from "@/components/ui/LineIcon";
import { Illust } from "@/components/ui/Photo";
import { isAutoReplyOn } from "@/lib/contact";
import { NEXT_STEPS, prepItems } from "@/lib/contact-fields";
import { buildMetadata } from "@/lib/seo";
import { siteConfig, primaryPhone, telHref, lineUrl, receptionHours } from "@/lib/site";
import { Phrase } from "@/components/ui/Phrase";

/** 送信完了の画面。検索結果には出さない（noindex）。フォームの送信後に、ここへ移る */
export const metadata: Metadata = buildMetadata({
  title: "お見積もりのご依頼を受け付けました",
  description: "お見積もりのご依頼を受け付けました。内容を確認のうえ、担当者よりご連絡します。",
  path: "/contact/thanks",
  noindex: true,
});

export default function ThanksPage() {
  const phone = primaryPhone();
  const hours = receptionHours();
  const line = lineUrl();
  return (
    <div className="bg-white">
      {/* フォームから移ってきたときだけ、送信の完了を GA4 に1回送る（入力された内容は送らない） */}
      <LeadEvent />
      <div className="container-narrow section">
        <div className="card-pop border border-silver-200 px-6 py-10 sm:px-12 sm:py-12">
          <div className="flex items-start gap-5">
            <div className="flex-1">
              <p className="mb-5 flex">
                <span className="pill">送信が完了しました</span>
              </p>
              <h1 className="h-page">
                <Phrase>お見積もりのご依頼を受け付けました</Phrase>
              </h1>
              <p className="mt-5 text-[0.9688rem] leading-[2]">{siteConfig.contact.formNote}お急ぎの場合は、お電話でもご連絡ください。</p>
              {isAutoReplyOn() && (
                <p className="mt-2 text-[0.875rem] leading-[1.9]">
                  メールアドレスを入力された方には、受付の控えのメールを自動でお送りします。届かないときは、迷惑メールのフォルダもご確認ください。
                </p>
              )}
            </div>
            <Illust image="illust/pose-ok" width={112} className="hidden h-auto w-28 shrink-0 sm:block" />
          </div>

          <div className="mt-8 rounded-2xl bg-paper-2 px-5 py-5">
            <h2 className="font-heading text-[0.9688rem] font-black text-navy-900">このあとの流れ</h2>
            <ol className="steps mt-4">
              {NEXT_STEPS.map((s) => (
                <li key={s.title}>
                  <p className="pt-1.5 text-[0.9375rem] font-bold leading-[1.6] text-navy-900">
                    <Phrase>{s.title}</Phrase>
                  </p>
                  <p className="mt-1 text-[0.875rem] leading-[1.9]">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8">
            <h2 className="font-heading text-[0.9688rem] font-black text-navy-900">
              <Phrase>お手元にあると、お話が早いもの</Phrase>
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[0.875rem] leading-[1.85] marker:text-brand-600">
              {prepItems("estimate").map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p className="mt-2.5 text-[0.8125rem] leading-[1.85] text-ink-mute">なくても、そのままご相談いただけます。すでにお送りいただいたものは、もう一度お送りいただく必要はありません。</p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            {line && (
              <a href={line} target="_blank" rel="noopener noreferrer" className="btn btn-outline" data-cv="line">
                <LineIcon className="size-6" />
                <span><Phrase>追加の写真を LINE で送る</Phrase></span>
              </a>
            )}
            {phone && (
              <a href={telHref(phone)} className="btn btn-outline" data-cv="tel">
                <Icon name="phone" className="size-5" />
                <span className="num text-base font-semibold tracking-wider">{phone}</span>
              </a>
            )}
          </div>
          {hours && <p className="mt-2 text-[0.8125rem] text-ink-mute">電話受付 {hours}</p>}

          <p className="mt-9 flex flex-wrap gap-x-7 gap-y-2 border-t-2 border-dotted border-silver-300 pt-6">
            <Link href="/" className="link-arrow">
              <span><Phrase>トップページへ</Phrase></span>
              <Icon name="arrowRight" className="size-4" />
            </Link>
            <Link href="/subsidy" className="link-arrow">
              <span><Phrase>補助金を確かめる</Phrase></span>
              <Icon name="arrowRight" className="size-4" />
            </Link>
            <Link href="/flow" className="link-arrow">
              <span><Phrase>交換工事の流れ</Phrase></span>
              <Icon name="arrowRight" className="size-4" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
