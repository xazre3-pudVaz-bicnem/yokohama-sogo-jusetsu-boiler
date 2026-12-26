import {
  ESTIMATE_FIELDS,
  estimateLabels,
  estimateOptions,
  NEXT_STEPS,
  PHOTO_ESTIMATE_FIELDS,
  photoEstimateLabels,
  photoEstimateOptions,
  prepItems,
  type FormKind,
} from "@/lib/contact-fields";
import type { Estimate, PhotoEstimate } from "@/lib/contact";
import { remoteSeparate } from "@/data/pricing/scope";
import { lineUrl, officeAddressWithPostal, primaryPhone, receptionHours, siteConfig } from "@/lib/site";

/**
 * お見積もりのメールの文（会社に届くお知らせと、お客様に送る受付の控え）。送る処理は app/contact/actions.ts。
 * ここは文を組み立てるだけ（ネットにつながない・時刻は引数で受け取る）。`npx tsx scripts/contact-selftest.ts` が確かめる。
 * 公式サイト・エアコンの専門サイトの lib/contact-mail.ts と同じ考え方（2026-12-27 に、控えの文から入力の写しを外した）。
 *
 * - 会社に届くお知らせの「お電話で伺うこと」：最初のお電話で、そのまま順番に聞ける控え。
 *   お知らせへの返信はお客様に届く（reply_to）ので、引用されても困らない言い方だけにする。
 * - お客様への控え：入力された文章・お名前・電話番号・ご住所・型番は入れない（まちがったアドレスに届いても、個人の情報が渡らないように。
 *   第三者のアドレスを入れて、文章を送りつける使い方もできないように）。載せるのは、用意した選択肢から選んだものと、枚数・日時だけ。
 */
export type Mail = { subject: string; text: string };

/** 1行に入る文字から、改行などの制御文字を除く（件名に入るもの） */
export function oneLine(s: string): string {
  return s.replace(/[\u0000-\u001f\u007f\u0085\u2028\u2029]+/g, " ").trim();
}

export function receivedAt(now: Date): string {
  return now.toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "long", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" });
}

/** 見ていた機種のページを、メールで開ける形にする（本番の URL が決まっていなければ、パスのまま） */
function pageUrl(path: string): string {
  if (!path) return "（なし）";
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");
  return base ? `${base}${path}` : path;
}

/* ------------------------------------------------------------------ */
/* 最初のお電話で伺うこと                                                */
/* ------------------------------------------------------------------ */

/** 入力で分かっているものは聞き直さず、足りないものだけを並べる。最後は現地調査の日を決めるところまで */
export function callChecklist(d: Partial<Record<string, string>>): string[] {
  const broken = /出ない|使えない|故障|調子/.test(`${d.reason ?? ""}${d.condition ?? ""}`);
  const rental = (d.housing ?? "").startsWith("マンション");
  return [
    broken ? "いつから・どんな症状か（お湯が出ない・ぬるい・水漏れ・エラー番号）と、いま入浴ができているか" : "交換のきっかけと、いつごろまでに工事をしたいか",
    ...(d.currentModel ? [] : ["いまの給湯器の型番（前面か側面のシール）と、使い始めた年"]),
    ...(d.currentInstall ? [] : ["設置の場所（屋外の壁・地面・玄関横の扉の中・ベランダなど）"]),
    "お湯の使い方（ご家族の人数・追いだき・床暖房・同時に使うところ）",
    `リモコンの台数（台所・浴室）と、替えるか${remoteSeparate ? "（標準工事費込みの価格には入っていないので、分けてお見積もり）" : ""}`,
    ...(d.gasType ? [] : ["ガスの種類（都市ガス・LPガス）"]),
    rental ? "持ち家か賃貸か（賃貸は貸主の了承・分譲は管理規約の工事のきまり）" : "持ち家か賃貸か",
    "補助金を使うか（工事の前の手続きが要るものがある）",
    "現地調査のご希望の日（2〜3日）と、当日お話を伺う方",
  ];
}

const callBlock = (d: Partial<Record<string, string>>, byEmail: boolean) => `────────\n${byEmail ? "メールで伺うこと" : "お電話で伺うこと"}\n${callChecklist(d).map((c) => `□ ${c}`).join("\n")}`;

/* ------------------------------------------------------------------ */
/* 会社に届くお知らせ                                                    */
/* ------------------------------------------------------------------ */

export function staffEstimateMail(d: Estimate, photoCount: number, now: Date): Mail {
  const head = [d.area, d.currentGou, d.desiredType].filter(Boolean).map(oneLine).join("／");
  return {
    subject: `【給湯器のお見積もり依頼】${oneLine(d.name)} 様${head ? `（${head}）` : ""}`,
    text: [
      "給湯器専門サイトのお見積もりフォームから、ご依頼がありました。",
      ESTIMATE_FIELDS.map((k) => `■ ${estimateLabels[k]}\n${k === "productPage" ? pageUrl(d.productPage) : d[k] || "（未入力）"}`).join("\n\n"),
      `■ 添付の写真\n${photoCount ? `${photoCount}枚` : "なし"}`,
      callBlock(d, false),
      `────────\n受付日時：${receivedAt(now)}`,
    ].join("\n\n"),
  };
}

export function staffPhotoMail(d: PhotoEstimate, filenames: string[], meta: { labelMissing: boolean; modelSource: string }, now: Date): Mail {
  const head = [d.area, d.currentMaker, d.currentModel].filter(Boolean).map(oneLine).join("／");
  const byEmail = d.contactPref === "メール";
  const source =
    meta.modelSource === "reader"
      ? "写真から読み取った値（お客様が確認）"
      : meta.modelSource === "reader-edited"
        ? "写真から読み取ったあと、お客様が直した値"
        : d.currentModel
          ? "お客様の入力"
          : "";
  const body = PHOTO_ESTIMATE_FIELDS.map((k) => {
    const v = k === "productPage" ? pageUrl(d.productPage) : d[k] || "（未入力）";
    return `■ ${photoEstimateLabels[k]}\n${v}${k === "currentModel" && source ? `\n（${source}）` : ""}`;
  }).join("\n\n");
  return {
    subject: `【写真でかんたん見積もり】${oneLine(d.name)} 様${head ? `（${head}）` : ""}`,
    text: [
      `給湯器専門サイトの「写真でかんたん見積もり」から、ご依頼がありました。${byEmail ? "\nメールでの返信をご希望です。" : ""}`,
      body,
      `■ 添付の写真\n${filenames.length}枚（${filenames.join("、")}）${meta.labelMissing ? "\n※ 型番のシールが無い・読めない、と選ばれています" : ""}`,
      callBlock(d, byEmail),
      `────────\n受付日時：${receivedAt(now)}`,
    ].join("\n\n"),
  };
}

/* ------------------------------------------------------------------ */
/* お客様への受付の控え                                                  */
/* ------------------------------------------------------------------ */

/** 控えに載せる項目（どれも選択肢から選ぶもの。自由に書ける項目を足さない） */
const PICKS = {
  estimate: { labels: estimateLabels, options: estimateOptions, fields: ["reason", "desiredType", "timing", "subsidy"] },
  photo: { labels: photoEstimateLabels, options: photoEstimateOptions, fields: ["condition", "desiredType", "contactPref"] },
} as const satisfies Record<FormKind, { labels: Record<string, string>; options: Record<string, readonly string[]>; fields: readonly string[] }>;

/** 選択肢の中にある値だけを取り出す（検査を通った値でも、ここでもう一度、用意した言葉かを確かめる） */
function pickedLines(kind: FormKind, d: Record<string, string>): string[] {
  const p = PICKS[kind];
  return p.fields
    .filter((k) => (p.options as Record<string, readonly string[]>)[k]?.includes(d[k]))
    .map((k) => `・${(p.labels as Record<string, string>)[k]}：${d[k]}`);
}

export function customerMail(kind: FormKind, d: Record<string, string>, photoCount: number, now: Date): Mail {
  const phone = primaryPhone();
  const hours = receptionHours();
  const line = lineUrl();
  const picked = pickedLines(kind, d);
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");
  // 写真が無いとき・メールでの返信をご希望のときは、流れの文もそれに合わせる
  const stepBody = (s: string) => {
    const t = photoCount ? s : s.replace("ご入力の内容と写真", "ご入力の内容");
    return d.contactPref === "メール" ? t.replace("お電話かメール", "メール") : t;
  };
  const blocks = [
    `お見積もりのご依頼をいただき、ありがとうございます。\n${siteConfig.name}（給湯器の専門サイト）です。\n次の内容で受け付けました。`,
    [`■ 受付日時\n${receivedAt(now)}`, `■ 添付の写真\n${photoCount ? `${photoCount}枚` : "なし"}`, ...(picked.length ? [`■ お選びいただいた内容\n${picked.join("\n")}`] : [])].join("\n\n"),
    `────────\nこのあとの流れ\n${NEXT_STEPS.map((s, i) => `${i + 1}. ${s.title}：${stepBody(s.body)}`).join("\n")}`,
    `お手元にあると、お話が早いもの（なくても、ご相談いただけます）\n${prepItems(kind).map((p) => `・${p}`).join("\n")}`,
    ...(line ? [`写真は、LINE でもお送りいただけます（お名前を添えてください）。\n${line}${siteConfig.social.lineId ? `\nID：${siteConfig.social.lineId}` : ""}`] : []),
    ...(phone ? [`お湯が使えないなど、お急ぎの場合は、お電話でもご連絡ください。\n${phone}${hours ? `　受付 ${hours}` : ""}`] : []),
    [
      "────────",
      "このメールは、フォームに入力されたメールアドレスに、自動でお送りしています。",
      "送信専用のアドレスのため、ご返信いただいても届きません。",
      "お心当たりのない場合は、お手数ですが、このメールを破棄してください。",
      "",
      siteConfig.name,
      ...(site ? [site] : []),
      officeAddressWithPostal("totsuka"),
    ].join("\n"),
  ];
  return { subject: `【${siteConfig.name}】給湯器のお見積もりのご依頼を受け付けました`, text: blocks.join("\n\n") };
}

/* ------------------------------------------------------------------ */
/* 控えを送る回数の上限                                                   */
/* ------------------------------------------------------------------ */

/**
 * 同じ相手（メールアドレス・送信元）に、続けて何通も送らないための数え方。
 * 覚えておくのはサーバーの1つの実行環境の中だけ（Vercel では、環境が替わると数え直しになる）。会社へのお知らせは、この上限で止めない。
 */
export function createSendLimiter(max: number, windowMs: number): (key: string, now?: number) => boolean {
  const hits = new Map<string, number[]>();
  return (key, now = Date.now()) => {
    if (hits.size > 5000) for (const [k, t] of hits) if (t.every((x) => now - x > windowMs)) hits.delete(k);
    const recent = (hits.get(key) ?? []).filter((t) => now - t <= windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    hits.set(key, [...recent, now]);
    return true;
  };
}
