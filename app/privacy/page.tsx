import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/ui/PageHero";
import { buildMetadata, formatDateJa } from "@/lib/seo";
import { siteConfig, primaryPhone, corporateLink } from "@/lib/site";
import { Phrase } from "@/components/ui/Phrase";
import { OfficeAddress } from "@/components/ui/OfficeAddress";

/**
 * プライバシーポリシー
 * コーポレートサイトの方針と同じ考え方で、このサイト（お見積もりフォーム・写真の添付）に合わせて書いてある。
 * サイトの運営のしかた（フォーム・アクセス解析・広告の有無）が変わったら、内容を見直すこと。
 * 制定日・改定日は下の ENACTED / REVISED を書き換える。公開の前に、会社で内容を確認すること（docs/TODO.md）。
 */
export const metadata: Metadata = buildMetadata({
  title: "プライバシーポリシー",
  description: "株式会社 横浜総合住設の給湯器専門サイトにおける、個人情報の取り扱いについての方針です。お見積もりフォームで取得する情報と写真、利用の目的、安全管理、開示などのご請求の窓口を定めています。",
  path: "/privacy",
});

const ENACTED = "2026-10-14";
const REVISED: string | null = "2026-12-27";

export default function PrivacyPage() {
  const phone = primaryPhone();
  const email = siteConfig.contact.contactEmail;

  const sections: { title: string; body: React.ReactNode }[] = [
    {
      title: "1. 基本的な考え方",
      body: (
        <p>
          {siteConfig.name}（以下「当社」）は、お客様からお預かりする個人情報の大切さを認識し、個人情報の保護に関する法律その他の法令を守って、適切に取り扱います。この方針は、当社が運営する「{siteConfig.siteName}」（以下「このサイト」）に適用します。
        </p>
      ),
    },
    {
      title: "2. 取得する情報",
      body: (
        <>
          <p>当社は、このサイトのお見積もりフォーム、お電話、LINE などを通じて、次の情報を取得します。</p>
          <ul>
            <li>お名前、電話番号、メールアドレス、ご住所</li>
            <li>ご相談の内容（いまお使いの給湯器のメーカー・型番・設置の形、交換の理由、ご希望の機種や時期など）</li>
            <li>お送りいただいた写真（給湯器の本体、型番のシール、リモコン、設置場所、ほかの会社の見積書。見積書に載っているお名前・ご住所なども含みます）</li>
            <li>現地調査や工事の際に確認した、設置場所や設備に関する情報</li>
          </ul>
        </>
      ),
    },
    {
      title: "3. 利用の目的",
      body: (
        <>
          <p>取得した個人情報は、次の目的のために利用します。</p>
          <ul>
            <li>お問い合わせへの回答、ご連絡、受付の控えのメールの送信</li>
            <li>機種の選定、現地調査、お見積もりの作成、ご提案</li>
            <li>工事の実施、機器の手配、工事後のご連絡</li>
            <li>補助金・支援制度の申請に必要な手続き（お客様のご依頼がある場合）</li>
            <li>当社のサービスに関するご案内</li>
          </ul>
        </>
      ),
    },
    {
      title: "4. お見積もりフォームの写真と、自動応答チャットの取り扱い",
      body: (
        <>
          <p>
            お見積もりフォームと「写真でかんたん見積もり」に添えていただいた写真は、送信の前に、お使いの端末の中で小さくしてから送られます（このとき、写真に記録されている撮影場所などの付属の情報は取り除かれます）。写真は、メールの添付として当社に届きます。このサイトのサーバーには保存しません。お見積もりと工事のため以外には使用しません。
          </p>
          <p>
            フォームに入力している途中の文字は、画面が読み直されても消えないよう、お使いのブラウザの中に一時的に残します（写真は残しません）。送信するまで当社には届かず、送信が終わったとき、またはそのタブを閉じたときに消えます。
          </p>
          <p>
            「写真でかんたん見積もり」で「写真から型番を読み取る」を押した場合は、型番のシールの写真だけを、読み取りのために、当社のサーバーを通して Anthropic, PBC（米国）が提供する AI のサービスに送ります。読み取った型番・メーカー・製造年月は、入力欄に入れてお客様に確かめていただくためだけに使い、写真は当社のサーバーに保存しません。この読み取りは任意で、押さなければ写真は送られません。同社での取り扱いは、同社の
            <a href="https://www.anthropic.com/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-link mx-0.5">
              プライバシーポリシー
            </a>
            をご覧ください。
          </p>
          <p>
            画面の右下の「自動応答チャット（ゆげまる）」に書き込んだご質問は、AI で答えを作る設定にしている場合、答えを作るために、当社のサーバーを通して Anthropic, PBC（米国）が提供する AI のサービスに送ります。AI を使わない設定のときは、このサイトの「よくある質問」から近い答えを探すだけで、外部には送りません。会話の内容は、お使いのブラウザの中（そのタブを閉じるまで）にだけ残り、当社のサーバーには保存しません。チャットには、お名前・ご住所・電話番号などの個人情報を書き込まないでください。
          </p>
        </>
      ),
    },
    {
      title: "5. 第三者への提供",
      body: (
        <>
          <p>当社は、次の場合を除き、ご本人の同意なく個人情報を第三者に提供しません。</p>
          <ul>
            <li>法令にもとづく場合</li>
            <li>人の生命、身体または財産を守るために必要で、ご本人の同意を得ることが難しい場合</li>
            <li>機器の手配、メーカーの保証登録、補助金の申請など、ご依頼の工事を行うために必要な範囲で、メーカー・事務局などへ提供する場合</li>
          </ul>
        </>
      ),
    },
    {
      title: "6. 業務の委託",
      body: (
        <>
          <p>当社は、利用の目的の達成に必要な範囲で、個人情報の取り扱いを外部に委託することがあります（お見積もりフォームの送信に使うメール配信サービス、型番の読み取りと自動応答チャットに使う AI のサービス、サイトの配信サービスなど）。委託先は適切に選び、必要な監督を行います。</p>
          <p>
            フォームにメールアドレスを入力された方には、受付の控えのメールを、同じメール配信サービスから自動でお送りします。このメールに載せるのは、受付の日時・写真の枚数・選択肢からお選びいただいた内容と、当社のご案内だけです。お名前・電話番号・ご住所・型番・ご相談の文章は載せません。
          </p>
        </>
      ),
    },
    {
      title: "7. 安全管理",
      body: <p>当社は、個人情報の漏えい、紛失、き損を防ぐために、必要かつ適切な安全管理の措置を講じます。利用の目的を達成し、保管の必要がなくなった個人情報は、適切な方法で消去します。</p>,
    },
    {
      title: "8. アクセス情報の取り扱い",
      body: (
        <>
          <p>
            このサイトでは、利用の状況を把握してサイトを改善するために、Google LLC のアクセス解析ツール「Google アナリティクス」を利用しています。Google アナリティクスは、Cookie（クッキー）を使って、次の情報を取得します。お名前・電話番号・メールアドレス・ご住所・写真・型番など、フォームに入力した内容や個人を特定する情報は送りません。
          </p>
          <ul>
            <li>閲覧したページ、閲覧した日時、どのサイトや検索から来たか</li>
            <li>利用している端末やブラウザの種類、おおよその地域</li>
            <li>電話・LINE・お見積もりのボタンを押したこと、お見積もりフォームの送信が完了したこと（どちらのフォームか、選んだ給湯器の種類だけ）</li>
          </ul>
          <p>
            取得した情報は、Google の方針にもとづいて管理されます。くわしくは、Google の「
            <a href="https://policies.google.com/technologies/partner-sites?hl=ja" target="_blank" rel="noopener noreferrer" className="text-link">
              Google のサービスを使用するサイトやアプリから収集した情報の Google による使用
            </a>
            」をご覧ください。情報の取得を止めたい場合は、ブラウザの設定で Cookie を無効にするか、Google の「
            <a href="https://tools.google.com/dlpage/gaoptout?hl=ja" target="_blank" rel="noopener noreferrer" className="text-link">
              Google アナリティクス オプトアウト アドオン
            </a>
            」をご利用ください。
          </p>
          <p>「比較に追加」した機種は、お使いのブラウザの中にだけ保存され、当社には送られません。</p>
        </>
      ),
    },
    {
      title: "9. 開示・訂正・利用停止などのご請求",
      body: <p>ご本人から、個人情報の開示、訂正、追加、削除、利用の停止などのご請求があった場合は、ご本人であることを確認したうえで、法令に従って対応します。下記の窓口までご連絡ください。</p>,
    },
    {
      title: "10. 施工事例の写真の掲載について",
      body: <p>施工事例として掲載する写真は、お住まいが特定されないよう配慮して使用します。掲載している写真について、削除や修正のご希望がある場合は、下記の窓口までご連絡ください。</p>,
    },
    {
      title: "11. この方針の変更",
      body: <p>当社は、法令の改正やサイトの運営の変更に合わせて、この方針を見直すことがあります。変更した場合は、このページでお知らせします。</p>,
    },
    {
      title: "12. お問い合わせの窓口",
      body: (
        <>
          <p>個人情報の取り扱いについてのお問い合わせは、次の窓口までお願いします。</p>
          <dl className="not-prose mt-4 rounded-2xl bg-paper-2 p-5 text-[0.9375rem] leading-[1.9]">
            <dt className="font-bold text-ink">{siteConfig.name}</dt>
            <dd><OfficeAddress office="head" /></dd>
            {phone && <dd className="num">電話：{phone}</dd>}
            {email && <dd>メール：{email}</dd>}
            <dd>
              <Link href="/contact" className="text-link">
                お見積もり・お問い合わせ
              </Link>
              <span className="mx-2 text-silver-400">／</span>
              <a href={corporateLink("/privacy")} target="_blank" rel="noopener" className="text-link">
                コーポレートサイトのプライバシーポリシー
              </a>
            </dd>
          </dl>
        </>
      ),
    },
  ];

  return (
    <>
      <PageHero title="プライバシーポリシー" lead="このサイトでの、個人情報の取り扱いについての方針です。" crumbs={[{ name: "プライバシーポリシー", href: "/privacy" }]} />
      <div className="section bg-white">
        <div className="container-narrow">
          <div className="prose-jp">
            {sections.map((s) => (
              <section key={s.title}>
                <h2>
                  <Phrase>{s.title}</Phrase>
                </h2>
                {s.body}
              </section>
            ))}
            <p className="!mt-12 text-sm text-ink-mute">
              制定日：<time dateTime={ENACTED}>{formatDateJa(ENACTED)}</time>
              {REVISED && (
                <>
                  ／最終改定日：<time dateTime={REVISED}>{formatDateJa(REVISED)}</time>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
