import { chintaiShoene2026, kyutou2027Plan as n, kyutouShoene2026 as k, miraiEco2026, yokohamaYgrep2026 as y } from "@/data/subsidy/programs";
import { formatDateJa } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { ecoJozuAidSentence, manYen } from "@/lib/subsidy";

/**
 * 本文の中の {{名前}} を、データの値に置き換える。
 *
 * 補助金の金額・期限は、本文に数字を直接書かず、ここにある名前で書く（例：「{{hybridBase}}が補助されます」）。
 * こうしておくと、制度が変わったときに data/subsidy/programs.ts を直すだけで、全ページの数字がそろって変わる。
 * 無い名前を書くと、ビルド時にエラーになる（書き間違いに気づけるように）。
 */
const TOKENS: Record<string, string | (() => string)> = {
  // 給湯省エネ2026事業：基本額・加算額
  ecocuteBase: manYen(k.base.ecocute),
  ecocuteBonus: manYen(k.performanceBonus.ecocute),
  ecocuteMax: manYen(k.base.ecocute + k.performanceBonus.ecocute),
  hybridBase: manYen(k.base.hybrid),
  hybridBonus: manYen(k.performanceBonus.hybrid),
  hybridMax: manYen(k.base.hybrid + k.performanceBonus.hybrid),
  enefarmBase: manYen(k.base.enefarm),
  removeHeater: manYen(k.removalBonus.storageHeater.amount),
  removeElectric: manYen(k.removalBonus.electricWaterHeater.amount),
  // 期限・予算
  kyutouStart: formatDateJa(k.constructionFrom),
  kyutouReserveDeadline: formatDateJa(k.reservationDeadline),
  kyutouApplyDeadline: formatDateJa(k.applicationDeadline),
  kyutouBudget: `${k.budget.totalOkuYen}億円`,
  kyutouRemovalBudget: `${k.budget.removalBonusOkuYen}億円`,
  kyutouVerifiedAt: formatDateJa(k.verifiedAt),
  hybridEffBase: `${k.hybridEfficiency.base}％`,
  hybridEffBonus: `${k.hybridEfficiency.bonus}％`,
  dispositionYears: `${k.dispositionLimitYears}年`,
  // みらいエコ住宅2026事業
  miraiHeater: manYen(miraiEco2026.waterHeater.ecocuteOrHybrid),
  miraiEcoJozu: manYen(miraiEco2026.waterHeater.ecoJozuOrEcoFeel),
  // 持ち家のエコジョーズと国の補助の関係（日付で文が替わるので、置き換えるときに作る）
  ecoJozuAid: () => ecoJozuAidSentence(),
  // 賃貸集合給湯省エネ2026事業
  chintaiBase: manYen(chintaiShoene2026.base.withoutReheat),
  chintaiBaseReheat: manYen(chintaiShoene2026.base.withReheat),
  chintaiBonus: manYen(chintaiShoene2026.bonus),
  // 受付を終えた日と、それを確かめた日（地域のページ・解説ページの本文で使う。受付が続いている間は、この2つを本文に書かない）
  chintaiClosedAt: formatDateJa(chintaiShoene2026.closedAt),
  chintaiStatusVerifiedAt: formatDateJa(chintaiShoene2026.statusVerifiedAt),
  // 横浜市（ポイントなどの還元）
  ygrepEcocute: `${manYen(y.points.ecocute)}分`,
  ygrepEnefarm: `${manYen(y.points.enefarm)}分`,
  ygrepFrom: formatDateJa(y.applicationFrom),
  ygrepDeadline: formatDateJa(y.applicationDeadline),
  ygrepVerifiedAt: formatDateJa(y.verifiedAt),
  // 国と横浜市の制度の確認日（同じ日なら、日付を1回だけ書く）
  bothVerifiedAt: (k.verifiedAt as string) === y.verifiedAt ? `国の制度・横浜市の制度とも${formatDateJa(k.verifiedAt)}` : `国の制度は${formatDateJa(k.verifiedAt)}、横浜市の制度は${formatDateJa(y.verifiedAt)}`,
  // 国の2027年度の予算案（予定の額。本文では必ず「予定」「予算案」と添える）
  n27Decided: formatDateJa(n.decidedOn),
  n27VerifiedAt: formatDateJa(n.verifiedAt),
  n27Budget: `${n.budgetOkuYen}億円`,
  n27EcoUp: manYen(n.upgrade.ecocute),
  n27HybUp: manYen(n.upgrade.hybrid),
  n27EneUp: manYen(n.upgrade.enefarm),
  n27EcoA: manYen(n.replace.ecocute.base),
  n27EcoB: manYen(n.replace.ecocute.high),
  n27HybA: manYen(n.replace.hybrid.base),
  n27HybB: manYen(n.replace.hybrid.high),
  n27EneB: manYen(n.replace.enefarm.high),
  n27Start: formatDateJa(n.constructionFrom),
  n27Complete: formatDateJa(n.completionFrom),
  n27Chintai: manYen(n.chintai.withoutReheat),
  n27ChintaiReheat: manYen(n.chintai.withReheat),
  n27ChintaiBonus: manYen(n.chintai.bonus),
  // 会社
  company: siteConfig.name,
  nickname: siteConfig.nickname,
  phone: siteConfig.contact.companyPhone,
  // 事業所の場所（市区町村と町名まで。番地は lib/site.ts の住所の表示で出す）
  headOfficeArea: `${siteConfig.offices.head.city}${siteConfig.offices.head.town}`,
  totsukaOfficeArea: `${siteConfig.offices.totsuka.city}${siteConfig.offices.totsuka.town}`,
};

export function fillTokens(text: string): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
    const v = TOKENS[name];
    if (v === undefined) throw new Error(`本文の {{${name}}} に対応する値がありません（lib/tokens.ts）`);
    return typeof v === "function" ? v() : v;
  });
}

export function tokenNames(): string[] {
  return Object.keys(TOKENS);
}
