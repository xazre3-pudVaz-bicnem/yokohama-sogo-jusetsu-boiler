// お見積もりのメールの試験（ネットにはつながない・メールは送らない）。
//   npx tsx scripts/contact-selftest.ts
// 確かめること：会社に届くお知らせに入力の全部と「お電話で伺うこと」が入る・お客様への控えに個人の情報と書かれた文章が入らない・控えを送る回数の上限。
import assert from "node:assert/strict";
import { ESTIMATE_FIELDS, estimateLabels, NEXT_STEPS, PHOTO_ESTIMATE_FIELDS, photoEstimateLabels, prepItems } from "../lib/contact-fields";
import { estimateSchema, photoEstimateSchema, type Estimate, type PhotoEstimate } from "../lib/contact";
import { callChecklist, createSendLimiter, customerMail, oneLine, staffEstimateMail, staffPhotoMail } from "../lib/contact-mail";
import { lineUrl, primaryPhone, siteConfig } from "../lib/site";

let n = 0;
const test = (name: string, fn: () => void) => {
  fn();
  n++;
  console.log(`ok ${n} - ${name}`);
};

const now = new Date("2026-12-27T01:05:00Z");
const estimate: Estimate = {
  name: "試験 太郎",
  tel: "045-000-0000",
  email: "customer@example.com",
  area: "横浜市戸塚区深谷町のひみつ荘",
  housing: "マンション・集合住宅",
  currentMaker: "リンナイ",
  currentModel: "RUX-SECRET-24",
  currentInstall: "屋外の壁に付いている",
  currentGou: "24号",
  reason: "お湯が出ない・故障した",
  desiredType: "エコジョーズ",
  desiredProduct: "ひみつの機種",
  timing: "できるだけ早く",
  subsidy: "補助金を使えるか相談したい",
  message: "ここは自由に書いた文章です。https://spam.example.com",
  productPage: "/products/rinnai/ruf-e2407saw",
};
const photo: PhotoEstimate = {
  name: "試験 花子",
  tel: "090-0000-0000",
  email: "hanako@example.com",
  area: "横浜市泉区のひみつ町",
  housing: "戸建て",
  condition: "使えない（お湯が出ない・エラーで止まる）",
  gasType: "都市ガス",
  currentModel: "GT-SECRET-16",
  currentMaker: "ノーリツ",
  manufactured: "2010年8月のひみつ",
  desiredType: "相談して決めたい",
  desiredProduct: "ひみつの製品",
  contactPref: "メール",
  message: "ここも自由に書いた文章です。",
  productPage: "",
};
const PRIVATE = [estimate.name, estimate.tel, estimate.email, estimate.area, estimate.currentModel, estimate.desiredProduct, estimate.message, estimate.productPage, photo.name, photo.tel, photo.email, photo.area, photo.currentModel, photo.manufactured, photo.desiredProduct, photo.message, "ひみつ", "SECRET"];

test("試験用の入力は、入力の検査を通る", () => {
  assert.ok(estimateSchema.safeParse(estimate).success);
  assert.ok(photoEstimateSchema.safeParse(photo).success);
});

test("会社へのお知らせ（フォーム）：入力のすべての項目と、お電話で伺うことが入る", () => {
  const m = staffEstimateMail(estimate, 2, now);
  for (const k of ESTIMATE_FIELDS) if (k !== "productPage") assert.ok(m.text.includes(`■ ${estimateLabels[k]}\n${estimate[k]}`), estimateLabels[k]);
  assert.ok(m.text.includes(estimate.productPage) && m.text.includes("■ 添付の写真\n2枚") && m.text.includes("お電話で伺うこと"), m.text);
  assert.ok(m.text.includes("2026年12月27日") && m.text.includes("10:05"), m.text);
  assert.equal(m.subject, `【給湯器のお見積もり依頼】試験 太郎 様（${estimate.area}／24号／エコジョーズ）`);
});

test("会社へのお知らせ（写真）：すべての項目・写真の名前・型番の出どころ・メールでの返信のご希望が入る", () => {
  const m = staffPhotoMail(photo, ["1-kataban.jpg", "2-zentai.jpg"], { labelMissing: true, modelSource: "reader" }, now);
  for (const k of PHOTO_ESTIMATE_FIELDS) if (k !== "productPage") assert.ok(m.text.includes(`■ ${photoEstimateLabels[k]}\n${photo[k]}`), photoEstimateLabels[k]);
  for (const s of ["写真から読み取った値（お客様が確認）", "2枚（1-kataban.jpg、2-zentai.jpg）", "型番のシールが無い・読めない", "メールでの返信をご希望です。", "メールで伺うこと", "（なし）"]) assert.ok(m.text.includes(s), s);
});

test("件名に改行が入らない（差出人・宛先を足す細工を通さない）", () => {
  assert.equal(oneLine("山田\r\nBcc: x@example.com"), "山田 Bcc: x@example.com");
  assert.ok(!/[\r\n]/.test(staffEstimateMail({ ...estimate, name: "山田\r\n太郎", area: "横浜\n市" }, 0, now).subject));
  assert.ok(!/[\r\n]/.test(staffPhotoMail({ ...photo, name: "山田\r\n太郎", currentModel: "A\nB" }, [], { labelMissing: false, modelSource: "" }, now).subject));
});

test("お客様への控え：書かれた文章・個人の情報・型番・受け取り先のアドレスが入らない", () => {
  process.env.CONTACT_TO_EMAIL = "staff-only@example.com";
  const mails = [customerMail("estimate", estimate, 2, now), customerMail("photo", photo, 3, now)];
  for (const m of mails) {
    for (const s of [...PRIVATE, "staff-only@example.com"]) assert.ok(!`${m.subject}\n${m.text}`.includes(s), `入ってはいけない：${s}`);
    for (const s of [siteConfig.name, primaryPhone(), lineUrl(), "このあとの流れ", "お手元にあると", "自動でお送りしています", "破棄してください"]) assert.ok(s && m.text.includes(s), s);
    assert.ok(!/[\r\n]/.test(m.subject));
  }
  assert.ok(mails[0].text.includes("・ご希望の給湯器の種類：エコジョーズ") && mails[0].text.includes("・工事のご希望時期：できるだけ早く") && mails[0].text.includes("お電話かメールで"));
  assert.ok(mails[1].text.includes("■ 添付の写真\n3枚") && !mails[1].text.includes("お電話かメールで") && !mails[1].text.includes("型番のシール"), mails[1].text);
});

test("控えに載せる項目は、用意した選択肢の言葉だけ（検査を通っていない値が来ても載せない）", () => {
  const m = customerMail("estimate", { ...estimate, desiredType: "https://spam.example.com を見て", timing: "" }, 0, now);
  assert.ok(!m.text.includes("spam.example.com") && !m.text.includes("工事のご希望時期"), m.text);
  assert.ok(m.text.includes("ご入力の内容を確認し") && !m.text.includes("内容と写真"), "写真が無いときは、写真を確かめるとは書かない");
});

test("お電話で伺うこと：入力で分かっているものは聞き直さない・最後は現地調査の日", () => {
  const known = callChecklist(estimate).join("\n");
  const blank = callChecklist({}).join("\n");
  assert.ok(!known.includes("型番（前面") && blank.includes("型番（前面"));
  assert.ok(known.includes("水漏れ") && known.includes("管理規約") && !blank.includes("管理規約"));
  for (const c of [callChecklist(estimate), callChecklist(photo), callChecklist({})]) assert.ok(c.length >= 5 && c.length <= 9 && c.at(-1)!.includes("現地調査"), String(c.length));
});

test("流れと、手元にあると早いものがそろっている", () => {
  assert.equal(NEXT_STEPS.length, 3);
  assert.ok(prepItems("estimate").length > prepItems("photo").length && prepItems("photo").length >= 3);
});

test("控えは、同じ相手に続けて送らない", () => {
  const allow = createSendLimiter(2, 1000);
  assert.deepEqual([allow("a", 0), allow("a", 10), allow("a", 20), allow("b", 20), allow("a", 2000)], [true, true, false, true, true]);
});

console.log(`\n${n}件すべて通りました。`);
