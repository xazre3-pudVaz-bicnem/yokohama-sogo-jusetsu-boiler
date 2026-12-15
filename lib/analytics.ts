import { siteConfig } from "@/lib/site";
import { SITE_URL, IS_PUBLIC } from "@/lib/seo";

/**
 * アクセス解析（Google アナリティクス 4）の設定と、イベントを送る関数。
 * 送るイベントの一覧と、GA4 の管理画面での設定は docs/analytics.md。公式サイト（総合）と同じしくみ・同じイベントの名前。
 *
 * このファイルはクライアントコンポーネントからも読み込まれる。サーバー専用のモジュールを import しないこと。
 */

/** 測定 ID。環境変数 NEXT_PUBLIC_GA_ID があれば、そちらを使う（無ければ lib/site.ts の値） */
export const GA_MEASUREMENT_ID: string = process.env.NEXT_PUBLIC_GA_ID || siteConfig.analytics.ga4MeasurementId;

/** 計測してよいホスト名（本番のドメイン）。本番の出力でなければ空 */
export const GA_HOST: string = SITE_URL ? new URL(SITE_URL).hostname : "";

/**
 * 計測のタグを HTML に出すか。本番の出力（IS_PUBLIC：Vercel の本番デプロイと、NEXT_PUBLIC_SITE_URL を付けたビルド）だけ。
 * 出したタグも、本番のドメイン（GA_HOST）で開いたときだけ動く。手元で本番と同じ出力を確かめても、データは送られない。
 */
export const GA_ENABLED: boolean = IS_PUBLIC && Boolean(GA_HOST) && /^G-[A-Z0-9]+$/.test(GA_MEASUREMENT_ID);

/** 押されたリンクの置き場所（link_location） */
export type LinkLocation = "header" | "hero" | "body" | "footer" | "sticky";

export const LINK_LOCATIONS: readonly LinkLocation[] = ["header", "hero", "body", "footer", "sticky"];

export type AnalyticsEvent = "tel_click" | "line_click" | "contact_cta_click" | "generate_lead";

type Gtag = (command: "event", name: AnalyticsEvent, params: Record<string, string>) => void;

/**
 * イベントを送る。計測のタグが動いていないとき（本番のドメイン以外・本番の出力でないとき）は、何もしない。
 * 送る値に、お名前・電話番号・メールアドレス・ご住所・型番・相談の内容など、入力された内容は入れないこと（選択肢の短い名前だけ）。
 */
export function track(name: AnalyticsEvent, params: Record<string, string>): void {
  if (typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  if (typeof gtag === "function") gtag("event", name, params);
}

/** ページの種別（contact_cta_click の service）。トップは home、それ以外は URL の最初の階層（products・ecocute・guide・blog など） */
export function pageType(pathname: string): string {
  const seg = pathname.split("/").filter(Boolean);
  return seg[0] ?? "home";
}

/**
 * フォームの「ご希望の給湯器の種類」（選択肢）→ generate_lead の service の短い名前。
 * 選ばなかったときは unknown。入力された文字は送らない（ここにある選択肢だけ）。
 */
const DESIRED_TYPE_KEYS: Record<string, string> = {
  いまと同じ種類: "same",
  エコジョーズ: "eco-jozu",
  エコキュート: "ecocute",
  ハイブリッド給湯器: "hybrid",
  相談して決めたい: "undecided",
};

export function desiredTypeKey(value: string): string {
  return DESIRED_TYPE_KEYS[value] ?? "unknown";
}

/**
 * 送信の成功（generate_lead）の数え方：フォームは、送信に成功すると /contact/thanks に移る（Server Action の redirect）。
 * 送信を押したときに、どちらのフォームか・種類の短い名前だけをタブの中（sessionStorage）に覚え、
 * 完了の画面（components/contact/LeadEvent.tsx）で1回だけ送って消す。入力エラーで戻ったときは消す。
 * 完了の画面を直接開いた・再読み込みしたときは、覚えたものが無いので数えない。
 */
const LEAD_KEY = "yokoju-boiler:lead";
/** 送信を押してから完了の画面に移るまでの、待つ上限（写真の送信に時間がかかることがある） */
const LEAD_TTL_MS = 10 * 60 * 1000;

export type LeadFormId = "estimate" | "photo";

export function rememberLead(form_id: LeadFormId, service: string): void {
  try {
    sessionStorage.setItem(LEAD_KEY, JSON.stringify({ form_id, service, at: Date.now() }));
  } catch {
    // 保存できない環境（プライベートブラウズの一部など）では数えない
  }
}

export function forgetLead(): void {
  try {
    sessionStorage.removeItem(LEAD_KEY);
  } catch {
    // 何もしない
  }
}

/** 覚えた送信を取り出して消す。無い・古い・形が違うときは null */
export function takeLead(): { form_id: LeadFormId; service: string } | null {
  try {
    const raw = sessionStorage.getItem(LEAD_KEY);
    sessionStorage.removeItem(LEAD_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { form_id?: unknown; service?: unknown; at?: unknown };
    if ((v.form_id !== "estimate" && v.form_id !== "photo") || typeof v.service !== "string" || typeof v.at !== "number") return null;
    if (Date.now() - v.at > LEAD_TTL_MS) return null;
    return { form_id: v.form_id, service: v.service };
  } catch {
    return null;
  }
}
