import { chintaiShoene2026 as c, kyutouShoene2026 as k } from "@/data/subsidy/programs";
import { isContactFormShown } from "@/lib/contact";
import { formatDateJa } from "@/lib/seo";
import { lineUrl, primaryPhone, receptionHours, siteConfig } from "@/lib/site";
import { manYen, nationalAid } from "@/lib/subsidy";

/**
 * よくある質問（/faq とトップページ）。
 *
 * 答えに書いてよいのは、資料で確かめられたことだけ。
 * - 会社のこと（見積もり・現地調査が無料、写真での相談、対応エリア、連絡の方法、マンションの規約の確認）は、
 *   コーポレートサイト（www.yokohama-sogo-jusetsu.com）の記載と同じ内容にする。
 * - 給湯器と補助金のことは、メーカーと国・横浜市の公式の情報にもとづく（各ページの出典を参照）。
 * - 保証の年数・工事の日数・当日の対応など、会社から聞いていないことは書かない。
 * 答えは、構造化データ（FAQPage）にもそのまま入るので、リンクや強調の記号は使わない。
 */
/** shared：ほかのページ（種類のページ・補助金のページ）にも同じ問いがあり、そちらで構造化データを出しているもの */
export type Faq = { q: string; a: string; pickup?: boolean; shared?: boolean };
/** related … そのまとまりを、くわしく説明しているページ（答えにはリンクを置けないので、まとまりの下に並べる） */
export type FaqGroup = { id: string; title: string; faqs: Faq[]; related?: { label: string; href: string }[] };

const hybridMax = manYen(k.base.hybrid + k.performanceBonus.hybrid);
const ecocuteMax = manYen(k.base.ecocute + k.performanceBonus.ecocute);
/** 国の補助の額。2026年の事業の受付が終わったら、2027年度の予定の額に切り替わる */
const aid = nationalAid();

function contactAnswer(): string {
  const phone = primaryPhone();
  const hours = receptionHours();
  const ways = [`お電話${phone ? `（${phone}）` : ""}`, lineUrl() ? "LINE" : "", isContactFormShown() ? "お見積もりのフォーム" : ""].filter(Boolean);
  return `${ways.join("・")}でお受けしています。${hours ? `電話の受付時間は${hours}です。` : ""}フォームとLINEでは、給湯器の写真もお送りいただけます。`;
}

export const faqGroups: FaqGroup[] = [
  {
    id: "estimate",
    title: "ご相談・お見積もり",
    related: [
      { label: "写真でかんたん見積もり", href: "/contact/photo" },
      { label: "交換費用の考え方", href: "/guide/cost" },
      { label: "交換工事の流れ", href: "/flow" },
    ],
    faqs: [
      {
        q: "見積もりは無料ですか。",
        a: "無料です。現地調査に伺い、設置場所や配管の状態を確かめたうえで、機器と工事の内訳が分かる見積書をお出しします。",
        pickup: true,
      },
      {
        q: "写真を送れば、おおよその内容を教えてもらえますか。",
        a: "給湯器の型番のシール（銘板）と、設置場所の全体が分かる写真をいただければ、必要になりそうな工事の内容をお伝えできます。正式なお見積もりは、現地調査のあとにお出しします。",
        pickup: true,
      },
      {
        q: "どうやって連絡すればよいですか。",
        a: contactAnswer(),
      },
      {
        q: "見積もりのあとで、金額が変わることはありますか。",
        a: "見積書は、現地調査で確かめた内容をもとにお出しします。工事を始めてから、見えなかった配管の傷みなどが見つかった場合は、内容と費用をご説明し、ご了承をいただいてから進めます。",
      },
      {
        q: "給湯器と一緒に、ほかの工事も相談できますか。",
        a: "まとめてご相談いただけます。当社は、給湯器のほか、浴室暖房乾燥機・コンロ・エアコンなどの住宅設備から、リフォームまで承っています。関係する工事をまとめて見て、順番と段取りをご提案します。",
      },
    ],
  },
  {
    id: "choose",
    title: "機種の選び方",
    related: [
      { label: "号数の選び方", href: "/guide/capacity" },
      { label: "設置タイプの見分け方", href: "/guide/installation-types" },
      { label: "機種を比較する", href: "/compare" },
    ],
    faqs: [
      {
        q: "いまと同じメーカーの給湯器にしないといけませんか。",
        shared: true,
        a: "設置の形と号数が合えば、メーカーを替えることもできます。リモコンは本体と同じメーカーのものに替えるので、台所と浴室のリモコンも一緒に交換します。",
        pickup: true,
      },
      {
        q: "号数は、どう選べばよいですか。",
        a: "同時にお湯を使う場所の数と、家族の人数で選びます。号数は、水温より25℃高いお湯を、1分間に何リットル出せるかを表す数字です。いまの号数で不便がなければ、同じ号数にするのが基本です。",
      },
      {
        q: "エコジョーズにすると、何が変わりますか。",
        a: "排気の熱を回収してお湯づくりに使うため、ガスの使用量を減らせます。運転中にドレン水が出るので、その水を流す先の配管が要ります。流し先が取れない場所では、従来型を選びます。",
      },
      {
        q: "マンションでも、給湯器の交換を頼めますか。",
        a: "承っています。マンションでは、管理規約で工事の届け出や作業できる時間、機器の種類が決められていることがあります。計画の段階で、規約の内容を確かめさせてください。",
      },
    ],
  },
  {
    id: "subsidy",
    title: "補助金",
    related: [
      { label: "給湯器の補助金", href: "/subsidy" },
      { label: "給湯省エネ2026事業", href: "/subsidy/kyutou-shoene-2026" },
      { label: "2027年度の補助金（予定）", href: "/subsidy/2027" },
      { label: "横浜市の補助金・支援制度", href: "/subsidy/yokohama" },
    ],
    faqs: [
      {
        q: "ガス給湯器の交換に、補助金は出ますか。",
        shared: true,
        a: aid.ended ? "ガス給湯器だけの交換に使える国の補助は、持ち家にはありません。国の2027年度の予算案でも、対象はエコキュート・ハイブリッド給湯器・エネファームの3種類です。賃貸の集合住宅のオーナーが、従来型をエコジョーズに替える工事には、別の枠の補助が予定されています。" : `国の${k.name}の対象は、エコキュート・ハイブリッド給湯機・エネファームの3種類で、従来型のガス給湯器とエコジョーズは対象ではありません。${c.status === "closed" ? `エコジョーズは、窓などの断熱の改修と一緒に替える場合に、別の制度（みらいエコ住宅2026事業）で対象になります（賃貸の集合住宅のオーナー向けの${c.name}は、${formatDateJa(c.closedAt)}に受付を終了しました）。` : "エコジョーズは、窓などの断熱の改修と一緒に替える場合と、賃貸の集合住宅のオーナーが交換する場合に、別の制度で対象になります。"}`,
        pickup: true,
      },
      {
        q: "ハイブリッド給湯器とエコキュートの補助額はいくらですか。",
        a: aid.ended ? `2026年の事業は、受付が終わりました。2027年度の予定の額は、ハイブリッド給湯器が1台${aid.amount("hybrid")}、エコキュートが1台${aid.amount("ecocute")}です。${aid.premise}` : `${k.name}で、ハイブリッド給湯器は1台${manYen(k.base.hybrid)}（性能加算の要件を満たす機種は${hybridMax}）、エコキュートは1台${manYen(k.base.ecocute)}（同じく${ecocuteMax}）です。対象は、国の対象製品リストに登録された機種です。予算の上限に達すると、期限の前でも受付が終わります。`,
      },
      {
        q: "2027年度の給湯器の補助金を、待ったほうがよいですか。",
        a: "お湯が出ない・水が漏れているときは、待たずに交換します。自宅のガス給湯器やエコジョーズは、2027年度の国の予算案でも対象の機器に入っていないので、待つ理由にはなりません。いま動いているガス給湯器から、エコキュートやハイブリッド給湯器に替えたい場合は、2027年4月以降に完了する工事が対象になる予定です。先に現地調査とお見積もりを済ませておけます。",
      },
      {
        q: "補助金の申請は、自分でするのですか。",
        a: "制度によって違います。国の給湯省エネ2026事業は、登録された事業者が申請する仕組みです。横浜市のポイント還元の制度は、ご本人が設置の前に申請する決まりです（2026年度の受付期間は、12月25日で過ぎました）。",
      },
    ],
  },
  {
    id: "trouble",
    title: "故障・交換の時期",
    related: [
      { label: "故障・トラブル", href: "/trouble" },
      { label: "エラーコードの調べ方", href: "/trouble/error-codes" },
      { label: "交換時期の目安", href: "/guide/timing" },
    ],
    faqs: [
      {
        q: "給湯器は、何年くらいで交換するものですか。",
        a: "ノーリツは、家庭用の給湯機器の設計上の標準使用期間を10年としています。使い方や設置の環境で変わるため、10年は寿命の約束ではありませんが、交換を考えはじめるひとつの目安になります。",
      },
      {
        q: "リモコンに「888」や「88」が出ています。故障ですか。",
        a: "リンナイ・ノーリツ・パロマとも、10年相当使った機器の点検の時期を知らせる表示で、故障ではないとしています。そのまま使えますが、各社とも点検を勧めています。",
      },
      {
        q: "ガスのにおいがするときは、どうすればよいですか。",
        a: "給湯器もほかのガス機器も使わず、火を付けたり、換気扇や電灯のスイッチに触れたりしないでください。窓を開け、ガス栓を閉めて、ご契約のガス会社の緊急の窓口へ連絡してください。",
      },
    ],
  },
  {
    id: "area",
    title: "対応エリア・会社",
    related: [
      { label: "対応エリア", href: "/area" },
      { label: "戸塚区の給湯器交換", href: "/area/totsuka" },
      { label: "運営会社", href: "/company" },
    ],
    faqs: [
      {
        q: "対応エリアはどこですか。",
        a: "横浜市戸塚区を中心に、横浜市内と周辺の地域へ伺っています。神奈川県・東京都のエリアで工事を行っていますので、対応できるかどうかは、ご住所をお知らせいただければお答えします。",
        pickup: true,
      },
      {
        q: "会社はどこにありますか。",
        a: `本社は${siteConfig.offices.head.prefecture}${siteConfig.offices.head.city}、戸塚オフィスは${siteConfig.offices.totsuka.prefecture}${siteConfig.offices.totsuka.city}${siteConfig.offices.totsuka.town}にあります。`,
      },
    ],
  },
];

export const allFaqs: Faq[] = faqGroups.flatMap((g) => g.faqs);
export const pickupFaqs: Faq[] = allFaqs.filter((f) => f.pickup);
/** /faq で構造化データ（FAQPage）に入れる問い */
export const markupFaqs: Faq[] = allFaqs.filter((f) => !f.shared);
