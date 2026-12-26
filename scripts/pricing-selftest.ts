/**
 * 価格の候補の計算の試験（作り物のデータで、規則どおりに動くかを確かめる）。 npm run pricing:selftest
 * 本物の競合の価格・原価・承認は使わない。
 */
import assert from "node:assert/strict";
import { pricingPolicy } from "@/data/pricing/policy";
import type {
  CompetitorObservation,
  PriceApproval,
  PriceCost,
} from "@/data/pricing/types";
import { priceApprovals } from "@/data/pricing/approvals";
import { PRICE_INCLUDES, remoteSeparate } from "@/data/pricing/scope";
import {
  candidateFor,
  caveats,
  coverageGaps,
  floorPrice,
  invalidReason,
  isIsoDate,
  latestPerOperator,
  pricingIssues,
} from "@/lib/pricing";
import { discountView, getProduct, msrpIncludesRemote, priceView, products, toCard } from "@/lib/products";
import { productSchema } from "@/lib/schema";
import { observationShapeErrors } from "./pricing-data";
import { allowedBy, judge, parseRobots } from "./pricing-watch";

const today = "2026-12-15";
const M = "GT-2470SAW-1 BL"; // 売れ筋（2日で古くなる）
const N = "GT-2470AW-1 BL"; // その他（8日で古くなる）
const ob = (o: Partial<CompetitorObservation>): CompetitorObservation => ({
  ourModel: M,
  catalog: true,
  operator: "A社",
  site: "a.example",
  url: "https://a.example/p",
  observedAt: today,
  listedModel: M,
  modelMatch: "exact",
  priceTaxIn: 140000,
  includes: ["本体", "リモコン", "標準工事", "撤去", "処分"],
  excludes: [],
  yokohamaService: "yes",
  subsidyBasis: "n/a",
  comparable: true,
  reason: "同じ型番・工事費込み・税込",
  ...o,
});
const cost = (o: Partial<PriceCost> = {}): PriceCost => ({
  ourModel: M,
  purchase: 60000,
  installation: 30000,
  disposal: 5000,
  travel: 3000,
  warranty: 2000,
  minGrossProfit: 20000,
  taxStatus: "included",
  receivedAt: today,
  source: "試験",
  ...o,
});
const appr = (o: Partial<PriceApproval> = {}): PriceApproval => ({
  ourModel: M,
  priceTaxIn: 138000,
  approvedAt: today,
  approvedBy: "代表",
  basis: "competitor-minus",
  competitorRef: {
    priceTaxIn: 140000,
    observedAt: today,
    url: "https://a.example/p",
  },
  floorCheckedAt: today,
  ...o,
});
let n = 0;
const t = (name: string, fn: () => void) => {
  fn();
  n++;
  console.log(`○ ${name}`);
};

t("比べられる競合が無ければ候補を作らない", () => {
  assert.equal(
    candidateFor(M, today, { observations: [] }).status,
    "no-competitor",
  );
});
t("最低価格−1,000円が候補。原価が無ければ公開できない（needs-cost）", () => {
  const c = candidateFor(M, today, {
    observations: [ob({}), ob({ operator: "B社", priceTaxIn: 139000 })],
    costs: [],
    approvals: [],
  });
  assert.equal(c.candidate, 138000);
  assert.equal(c.comparableCount, 2);
  assert.equal(c.status, "needs-cost");
});
t("型番違い・補助金後・横浜未確認・条件つき・総額なしは比べない", () => {
  const bad = [
    ob({
      modelMatch: "variant",
      comparable: false,
      priceTaxIn: 90000,
      reason: "BL なし",
    }),
    ob({
      subsidyBasis: "after",
      comparable: false,
      priceTaxIn: 90000,
      reason: "補助金後",
    }),
    ob({
      yokohamaService: "unknown",
      comparable: false,
      priceTaxIn: 90000,
      reason: "横浜不明",
    }),
    ob({
      campaign: "先着10台",
      comparable: false,
      priceTaxIn: 90000,
      reason: "条件つき",
    }),
    ob({ priceTaxIn: null, comparable: false, reason: "本体のみ" }),
  ].map((o, i) => ({ ...o, operator: `X${i}` }));
  const c = candidateFor(M, today, {
    observations: [...bad, ob({})],
    costs: [],
    approvals: [],
  });
  assert.equal(c.candidate, 139000);
  assert.equal(c.comparableCount, 1);
});
t("売れ筋は2日、その他は8日で古くなり、比べない", () => {
  assert.match(
    invalidReason(ob({ observedAt: "2026-12-12" }), today) ?? "",
    /日たっている/,
  );
  assert.equal(
    invalidReason(
      ob({ ourModel: N, listedModel: N, observedAt: "2026-12-08" }),
      today,
    ),
    null,
  );
  assert.match(
    invalidReason(
      ob({ ourModel: N, listedModel: N, observedAt: "2026-12-06" }),
      today,
    ) ?? "",
    /日たっている/,
  );
  assert.equal(pricingPolicy.staleDays.bestseller, 2);
});
t("同じ会社は最新の記録だけを使う（古い安値で候補を作らない）", () => {
  const c = candidateFor(M, today, {
    observations: [
      ob({ observedAt: "2026-12-14", priceTaxIn: 120000 }),
      ob({ observedAt: today, priceTaxIn: 140000 }),
    ],
    costs: [],
    approvals: [],
  });
  assert.equal(c.candidate, 139000);
});
t("下限を下回る候補は原価割れ（公開しない）", () => {
  assert.equal(floorPrice(cost()), 120000);
  assert.equal(floorPrice(cost({ taxStatus: "excluded" })), 132000);
  assert.equal(floorPrice(cost({ disposal: null })), null);
  const c = candidateFor(M, today, {
    observations: [ob({ priceTaxIn: 125000 })],
    costs: [cost({ taxStatus: "excluded" })],
    approvals: [],
  });
  assert.equal(c.status, "below-floor");
});
t("下限以上の候補は承認待ち。自動で公開しない", () => {
  const c = candidateFor(M, today, {
    observations: [ob({})],
    costs: [cost()],
    approvals: [],
  });
  assert.equal(c.status, "awaiting-approval");
  assert.equal(pricingPolicy.autoPublish, false);
});
t("候補がいまの価格より高ければ値上げしない", () => {
  const c = candidateFor(M, today, {
    observations: [ob({ priceTaxIn: 150000 })],
    costs: [cost()],
    approvals: [appr({ priceTaxIn: 138000 })],
  });
  assert.equal(c.status, "keep-current");
  assert.equal(c.diffVsCurrent, 11000);
});
t("点検：承認が下限を下回れば誤り、根拠より高ければ注意", () => {
  const catalog = [M, N, ...pricingPolicy.bestsellers];
  const r1 = pricingIssues(catalog, today, {
    observations: [ob({})],
    costs: [cost()],
    approvals: [appr({ priceTaxIn: 110000 })],
  });
  assert.ok(r1.errors.some((e) => /下限/.test(e)));
  const r2 = pricingIssues(catalog, today, {
    observations: [ob({})],
    costs: [cost()],
    approvals: [appr({ priceTaxIn: 139500 })],
  });
  assert.deepEqual(r2.errors, []);
  assert.equal(r2.errors.length, 0);
  assert.ok(r2.warnings.some((w) => /根拠にした競合の価格/.test(w)));
});
t("点検：比べられないはずの記録を comparable にしたら誤り", () => {
  const catalog = [M, N, ...pricingPolicy.bestsellers];
  const r = pricingIssues(catalog, today, {
    observations: [
      ob({ modelMatch: "variant" }),
      ob({ operator: "B", subsidyBasis: "after" }),
    ],
    costs: [],
    approvals: [],
  });
  assert.ok(r.errors.some((e) => /型番が完全に同じでない/.test(e)));
  assert.ok(r.errors.some((e) => /補助金を引いた後/.test(e)));
});
t("点検：同じ会社で15％を超える値下げは注意", () => {
  const catalog = [M, N, ...pricingPolicy.bestsellers];
  const r = pricingIssues(catalog, today, {
    observations: [
      ob({ observedAt: "2026-12-14", priceTaxIn: 150000 }),
      ob({ priceTaxIn: 120000 }),
    ],
    costs: [],
    approvals: [],
  });
  assert.ok(r.warnings.some((w) => /下がった/.test(w)));
});
t("点検：カタログに無い型番の扱い", () => {
  const catalog = [M, N, ...pricingPolicy.bestsellers];
  const r = pricingIssues(catalog, today, {
    observations: [
      ob({
        ourModel: "RUX-A1616W(A)-E",
        listedModel: "RUX-A1616W(A)-E",
        catalog: true,
      }),
    ],
    costs: [],
    approvals: [],
  });
  assert.ok(r.errors.some((e) => /カタログに無い型番/.test(e)));
  const r2 = pricingIssues(catalog, today, {
    observations: [
      ob({
        ourModel: "RUX-A1616W(A)-E",
        listedModel: "RUX-A1616W(A)-E",
        catalog: false,
      }),
    ],
    costs: [],
    approvals: [],
  });
  assert.equal(r2.errors.length, 0);
});
t("総額に含むもの・在庫・同じ会社の表記ゆれ・同じ日の2件", () => {
  assert.deepEqual(coverageGaps(ob({})), []);
  assert.deepEqual(
    coverageGaps(ob({ includes: ["本体", "標準工事", "撤去", "処分"] })),
    ["リモコン"],
  );
  assert.deepEqual(coverageGaps(ob({ excludes: ["処分"] })), ["処分"]);
  assert.match(invalidReason(ob({ excludes: ["撤去"] }), today) ?? "", /撤去/);
  assert.match(
    invalidReason(ob({ stockNote: "在庫切れ" }), today) ?? "",
    /在庫/,
  );
  assert.equal(invalidReason(ob({ stockNote: "在庫あり" }), today), null);
  const catalog = [M, N, ...pricingPolicy.bestsellers];
  const r = pricingIssues(catalog, today, {
    observations: [
      ob({ stockNote: "販売終了" }),
      ob({ operator: "B社", includes: ["本体"] }),
    ],
    costs: [],
    approvals: [],
  });
  assert.ok(r.errors.some((e) => /販売終了/.test(e)));
  assert.ok(r.errors.some((e) => /リモコン・標準工事・撤去・処分/.test(e)));
  // 「株式会社」・空白の違いは同じ会社。同じ日の2件は、後の行
  const latest = latestPerOperator([
    ob({ operator: "株式会社 A社", priceTaxIn: 120000 }),
    ob({ operator: "A社", priceTaxIn: 140000 }),
  ]);
  assert.equal(latest.length, 1);
  assert.equal(latest[0].priceTaxIn, 140000);
  assert.equal(
    floorPrice(
      cost({
        purchase: 100000,
        installation: 0,
        disposal: 0,
        travel: 0,
        warranty: 0,
        minGrossProfit: 0,
        taxStatus: "excluded",
      }),
    ),
    110000,
  );
});
t("点検：承認の根拠・下限を確かめた日・原価の有無・内訳の価格", () => {
  const catalog = [M, N, ...pricingPolicy.bestsellers];
  const has = (r: { errors: string[] }, re: RegExp) =>
    r.errors.some((e) => re.test(e));
  assert.ok(
    has(
      pricingIssues(catalog, today, {
        observations: [ob({})],
        costs: [cost()],
        approvals: [
          appr({
            competitorRef: {
              priceTaxIn: 139000,
              observedAt: today,
              url: "https://a.example/p",
            },
          }),
        ],
      }),
      /合う競合の価格の記録が無い/,
    ),
  );
  assert.ok(
    has(
      pricingIssues(catalog, today, {
        observations: [ob({})],
        costs: [cost()],
        approvals: [appr({ floorCheckedAt: null })],
      }),
      /floorCheckedAt/,
    ),
  );
  // 原価を確かめないまま公開した理由（floorWaiver）があれば、誤りではなく注意（公開していることは出し続ける）
  const waived = pricingIssues(catalog, today, {
    observations: [ob({})],
    costs: [],
    approvals: [appr({ floorCheckedAt: null, floorWaiver: "試験の指示" })],
  });
  assert.ok(!waived.errors.some((e) => /floorCheckedAt/.test(e)));
  assert.ok(waived.warnings.some((w) => /確かめないまま公開/.test(w)));
  // 理由が空なら、誤りのまま
  assert.ok(pricingIssues(catalog, today, { observations: [ob({})], costs: [], approvals: [appr({ floorCheckedAt: null, floorWaiver: " " })] }).errors.some((e) => /floorCheckedAt/.test(e)));
  // 原価のファイルがある端末で、承認した機種の原価が無ければ誤り。ファイルが無い端末では注意
  const noCost = pricingIssues(catalog, today, {
    observations: [ob({})],
    costs: [cost({ ourModel: N })],
    costsLoaded: true,
    approvals: [appr({})],
  });
  assert.ok(has(noCost, /原価が無いか欠けている/));
  const noFile = pricingIssues(catalog, today, {
    observations: [ob({})],
    costs: [],
    costsLoaded: false,
    approvals: [appr({})],
  });
  assert.equal(noFile.errors.length, 0);
  assert.ok(noFile.warnings.some((w) => /原価のファイルが無く/.test(w)));
  assert.ok(
    has(
      pricingIssues(catalog, today, {
        observations: [ob({})],
        costs: [cost()],
        linePricedModels: [M],
        approvals: [appr({})],
      }),
      /内訳の価格/,
    ),
  );
});
t(
  "表示：承認が無ければ「お見積もり」、承認があれば価格を出し、構造化データも同じ金額。リモコンは別と書く",
  () => {
    const p = products.find((x) => x.modelNumber === M)!;
    assert.ok(p, "試験の機種がカタログにある");
    // 本物の承認があっても試験できるよう、いったん外して、最後に戻す
    const saved = priceApprovals.splice(0);
    try {
      const before = priceView(p);
      assert.equal(before.totalInTax, null);
      assert.equal(before.source, null);
      const opts = {
        brandName: "ノーリツ",
        brandCompany: "株式会社ノーリツ",
        categoryName: "ガス給湯器",
        description: "試験",
        path: "/products/x/y",
      };
      assert.equal(
        (
          productSchema(p, {
            ...opts,
            totalInTax: before.totalInTax,
          }) as Record<string, unknown>
        ).offers,
        undefined,
      );
      priceApprovals.push(appr({ priceTaxIn: 138000 }));
      try {
        const after = priceView(getProduct(p.brand, p.slug)!);
        assert.equal(after.totalInTax, 138000);
        assert.equal(after.source, "package");
        assert.deepEqual(
          after.lines.map((l) => [l.label, l.known]),
          [["本体", true], ["リモコン", false], ["標準工事", true], ["既存の機器の撤去・処分", true]],
          "リモコンは価格に含まない（2026-12-26 の指示）",
        );
        assert.equal(after.separate?.short, "リモコンは別");
        assert.match(after.taxNote, /リモコン（台所・浴室）は、この価格に含みません/);
        assert.doesNotMatch(after.taxNote, /本体・リモコン/);
        const offer = (
          productSchema(p, { ...opts, totalInTax: after.totalInTax }) as {
            offers: {
              price: number;
              priceCurrency: string;
              description: string;
              availability?: string;
            };
          }
        ).offers;
        assert.equal(offer.price, 138000);
        assert.equal(offer.priceCurrency, "JPY");
        assert.match(offer.description, /リモコンは別/);
        assert.doesNotMatch(offer.description, /総額|本体・リモコン/);
        assert.equal(offer.availability, undefined, "在庫を作らない");
      } finally {
        priceApprovals.pop();
      }
    } finally {
      priceApprovals.push(...saved);
    }
  },
);
t("総額に含むものの言い方のゆれ・条件つきの追加・確かめること", () => {
  // 競合のページの言い方（商品代・取付工事費・既設品の取り外し・廃棄費）でも、含むと分かる
  assert.deepEqual(
    coverageGaps(ob({ includes: ["商品代(工事セット特別価格)＋ガス給湯器交換工事（既設品の取り外し;機器の処分;取付工事）"], remoteModel: "RC-J101E" })),
    [],
  );
  assert.deepEqual(coverageGaps(ob({ includes: ["本体", "リモコン", "取付工事費", "廃棄処分費"] })), [], "処分が含まれるなら、取り外しも含まれる");
  // リモコンの型番の欄が「unknown」「別売」なら、リモコンは含まれると分からない
  assert.deepEqual(coverageGaps(ob({ includes: ["本体", "標準工事", "処分"], remoteModel: "別売" })), ["リモコン"]);
  // 条件つきの追加（「リモコン変更…は別途」「追加工事費は別途」）は、含まないものに数えない。単独の「リモコン別売」「撤去費は別途」は数える
  assert.deepEqual(coverageGaps(ob({ excludes: ["リモコン変更・設置方法変更・配管作り直し等は別途", "追加工事費は別途", "電気温水器の処分費11,000円（税込）別途"] })), []);
  assert.deepEqual(coverageGaps(ob({ excludes: ["リモコン別売"] })), ["リモコン"]);
  assert.deepEqual(coverageGaps(ob({ excludes: ["撤去費は別途"] })), ["撤去"]);
  assert.deepEqual(coverageGaps(ob({ includes: ["本体", "リモコン", "標準工事"] })), ["撤去", "処分"]);
  // 売り切れは、その価格では買えない。「完売の表示なし」は買える
  assert.match(invalidReason(ob({ stockNote: "売り切れ（SALE 売り切れ）" }), today) ?? "", /在庫/);
  assert.equal(invalidReason(ob({ stockNote: "在庫・完売の表示なし" }), today), null);
  // 決める前に確かめること
  const c = caveats(ob({ excludes: ["遠方出張費（「一部地域」と記載）"], remoteModel: "MC-150V（台所のみ）", warrantyProductYears: 3 }));
  assert.equal(c.length, 3);
  assert.deepEqual(caveats(ob({ warrantyProductYears: 10 })), []);
});
t("見張り：robots.txt の読み方（まとめた節・* と $・一番長い規則・自分の名前の節）", () => {
  const r1 = parseRobots("User-agent: *\nUser-agent: other\nDisallow: /a\n");
  assert.equal(allowedBy(r1, "/a/b"), false, "連続する User-agent は1つの節");
  const r2 = parseRobots("User-agent: *\nDisallow: /*?\n");
  assert.equal(allowedBy(r2, "/item?id=1"), false);
  assert.equal(allowedBy(r2, "/item"), true);
  const r3 = parseRobots("User-agent: *\nDisallow: /p\nAllow: /p/ok\nDisallow: /*.pdf$\n");
  assert.equal(allowedBy(r3, "/p/ok/1"), true, "長い規則が勝つ");
  assert.equal(allowedBy(r3, "/p/ng"), false);
  assert.equal(allowedBy(r3, "/x.pdf"), false);
  assert.equal(allowedBy(r3, "/x.pdf?y"), true, "$ は末尾");
  const r4 = parseRobots("User-agent: price-check\nDisallow: /\n\nUser-agent: *\nAllow: /\n");
  assert.equal(allowedBy(r4, "/item"), false, "自分の名前の節があれば、そちらだけ");
});
t("暦に無い日付は使わない・点検で誤りにする（2026-12-16 の Codex のレビュー）", () => {
  const catalog = [M, N, ...pricingPolicy.bestsellers];
  assert.equal(isIsoDate("2026-12-15"), true);
  for (const d of ["2026-00-15", "2026-02-30", "2026-13-01", "2026-1-5", ""]) assert.equal(isIsoDate(d), false, d);
  assert.match(invalidReason(ob({ observedAt: "2026-00-15" }), today) ?? "", /調べた日が正しくない/);
  assert.equal(candidateFor(M, today, { observations: [ob({ observedAt: "2026-00-15" })], costs: [], approvals: [] }).status, "no-competitor");
  assert.ok(pricingIssues(catalog, today, { observations: [ob({ observedAt: "2026-02-30" })], costs: [], approvals: [] }).errors.some((e) => /調べた日が正しくない/.test(e)));
});
t("同じ型番の原価が2つあれば誤り・どちらも使わない（2026-12-16 の Codex のレビュー）", () => {
  const catalog = [M, N, ...pricingPolicy.bestsellers];
  const c = (purchase: number): PriceCost => ({ ourModel: M, purchase, installation: 10000, disposal: 5000, travel: 0, warranty: 0, minGrossProfit: 10000, taxStatus: "included", receivedAt: today, source: "試験" });
  const r = pricingIssues(catalog, today, { observations: [], costs: [c(60000), c(90000)], approvals: [] });
  assert.ok(r.errors.some((e) => /同じ型番の原価が2つ/.test(e)));
  const k = candidateFor(M, today, { observations: [ob({})], costs: [c(60000), c(90000)], approvals: [] });
  assert.equal(k.status, "needs-cost", "古い原価で下限を作らない");
});
t("記録のファイルの値の形（文字列の真偽値・決まりに無い値を通さない。2026-12-16 の Codex のレビュー）", () => {
  const good = { ...ob({}) } as unknown as Record<string, unknown>;
  assert.deepEqual(observationShapeErrors(good), []);
  assert.ok(observationShapeErrors({ ...good, comparable: "false" }).some((e) => /comparable/.test(e)));
  assert.ok(observationShapeErrors({ ...good, catalog: 1 }).some((e) => /catalog/.test(e)));
  assert.ok(observationShapeErrors({ ...good, modelMatch: "same" }).some((e) => /modelMatch/.test(e)));
  assert.ok(observationShapeErrors({ ...good, yokohamaService: true }).some((e) => /yokohamaService/.test(e)));
  assert.ok(observationShapeErrors({ ...good, priceTaxIn: "130100" }).some((e) => /priceTaxIn/.test(e)));
  assert.ok(observationShapeErrors({ ...good, includes: ["本体", 1] }).some((e) => /includes/.test(e)));
  assert.deepEqual(observationShapeErrors({ ...good, priceTaxIn: null, campaign: null, notes: "メモ" }), []);
});
t("見張り：一覧のページでは、型番ごとの範囲で金額を探す（2026-12-16 の Codex のレビュー）", () => {
  const A = { listedModel: "GT-2470SAW-1 BL", priceTaxIn: 131100 };
  const B = { listedModel: "GT-2070SAW-1 BL", priceTaxIn: 127700 };
  const flatText = (s: string) => s.replace(/\s+/g, "");
  const both = [A.listedModel, B.listedModel];
  // 1機種だけのページ：型番と金額があれば変わりなし
  assert.equal(judge(A, flatText("GT-2470SAW-1BL 工事費込み 131,100円"), [A.listedModel]), "same");
  assert.equal(judge(A, flatText("GT-2470SAW-1BL 工事費込み 129,800円"), [A.listedModel]), "price-not-found");
  // 一覧：A の金額が変わり、B の欄に A の古い金額と同じ数字がある → A は「対応が確かめられない」（変わりなしにしない）
  const list = flatText("GT-2470SAW-1BL 129,800円 GT-2070SAW-1BL 127,700円 ポイント131,100円分");
  assert.equal(judge(A, list, both), "unclear");
  assert.equal(judge(B, list, both), "same");
  // 一覧で、どちらも自分の範囲に金額がある
  assert.equal(judge(A, flatText("GT-2470SAW-1BL 131,100円 GT-2070SAW-1BL 127,700円"), both), "same");
  // 長い型番の中の短い型番は、その型番の出現に数えない
  assert.equal(judge({ listedModel: "GT-2470SAW-1", priceTaxIn: 120000 }, flatText("GT-2470SAW-1BL 120,000円"), ["GT-2470SAW-1", "GT-2470SAW-1 BL"]), "model-not-found");
});
t("価格に含むもの：リモコンは含まない。どの機種にも「リモコンは別」が添えられ、リモコンを含む希望小売価格とは比べない（2026-12-26 の指示）", () => {
  assert.ok(!PRICE_INCLUDES.includes("リモコン") && remoteSeparate !== null);
  const priced = products.filter((p) => priceView(p).totalInTax !== null);
  assert.ok(priced.length > 0);
  for (const p of priced) {
    const v = priceView(p);
    if (v.source !== "package") continue;
    assert.equal(v.separate, remoteSeparate, p.modelNumber);
    assert.equal(toCard(p).separate, "リモコンは別", p.modelNumber);
  }
  const withRemote = products.filter(msrpIncludesRemote);
  assert.ok(withRemote.length > 0, "リモコンを含む希望小売価格の機種（コロナのエコキュート）がある");
  for (const p of withRemote) assert.equal(discountView(p), null, `${p.modelNumber}：比べる中身がそろわないのに、割合を出している`);
  // 「リモコンは別売」と書いてある希望小売価格は、含まないと読む
  for (const p of products) if (/リモコン[^。]*別売|リモコン別/.test(p.manufacturerPrice?.includes ?? "")) assert.equal(msrpIncludesRemote(p), false, p.modelNumber);
});
t("「本体〇％OFF」：希望小売価格と標準工事費込み価格から、切り捨てで計算する（多めに見せない。2026-12-16 の依頼）", () => {
  let shown = 0;
  for (const p of products) {
    const d = discountView(p);
    const total = priceView(p).totalInTax;
    const m = p.manufacturerPrice;
    if (!m || total === null) {
      assert.equal(d, null, `${p.modelNumber}：希望小売価格か当社の価格が無いのに、割合を出している`);
      assert.equal(toCard(p).discount, null);
      continue;
    }
    if (!d) continue;
    shown++;
    const msrpIn = m.tax === "included" ? m.amount : Math.round((m.amount * 11) / 10);
    const exact = ((msrpIn - total) * 100) / msrpIn;
    assert.ok(d.rate <= exact && exact - d.rate < 1, `${p.modelNumber}：${d.rate}％（実際は ${exact}％）`);
    assert.ok(d.rate >= 1 && d.rate <= 99);
    assert.equal(d.totalInTax, total);
    assert.equal(d.msrpTaxIn, msrpIn);
    assert.equal(d.basis, m.includes.startsWith("本体のみ") ? "本体" : "機器", p.modelNumber);
    assert.deepEqual(toCard(p).discount, { rate: d.rate, basis: d.basis, scope: d.scope });
  }
  assert.ok(shown > 0, "割合を出す機種が1つも無い");
  // 作った機種で：割り切れる値（小数の誤差で 64 が 63 にならない）・税抜の希望小売価格・セットの価格・当社の価格のほうが高いとき
  const base = products.find((x) => x.manufacturerPrice)!;
  const make = (amount: number, tax: "included" | "excluded", includes: string, lines: [number, number, number, number] | null) => ({
    ...base,
    modelNumber: "TEST-0000",
    manufacturerPrice: { ...base.manufacturerPrice!, amount, tax, includes },
    salesPrice: lines?.[0] ?? null,
    remotePrice: lines?.[1] ?? null,
    installationPrice: lines?.[2] ?? null,
    disposalPrice: lines?.[3] ?? null,
    taxStatus: "included" as const,
  });
  assert.equal(discountView(make(100000, "included", "本体のみ。リモコン別売", [30000, 2000, 2000, 2000]))?.rate, 64);
  assert.equal(discountView(make(100000, "excluded", "本体のみ。リモコン別売", [30000, 2000, 2000, 2000]))?.rate, 67);
  assert.equal(discountView(make(100000, "included", "ヒートポンプユニット＋貯湯ユニット＋リモコン", [30000, 2000, 2000, 2000]))?.basis, "機器");
  assert.equal(discountView(make(36000, "included", "本体のみ", [30000, 2000, 2000, 2000])), null);
  assert.equal(discountView(make(36300, "included", "本体のみ", [30000, 2000, 2000, 2000])), null, "1％に満たないときは出さない");
  assert.equal(discountView(make(100000, "included", "本体のみ", null)), null, "価格が無い機種には出さない");
  assert.equal(discountView({ ...make(100000, "included", "本体のみ", [30000, 2000, 2000, 2000]), manufacturerPrice: null }), null);
});
console.log(`価格の計算の試験：${n} 件すべて合格`);
