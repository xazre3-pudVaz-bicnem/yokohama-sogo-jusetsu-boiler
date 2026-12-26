import { priceApprovals } from "@/data/pricing/approvals";
import { competitorObservations } from "@/data/pricing/competitor-observations";
import { pricingPolicy } from "@/data/pricing/policy";
import type { CompetitorObservation, PriceApproval, PriceCost, PricingPolicy } from "@/data/pricing/types";
import { normalizeModel } from "@/lib/model-number";

/**
 * 価格の候補の計算と、価格データの点検（2026-12-15 の依頼）。
 *   候補 ＝ 比べられる競合の最低価格（工事費込み・税込） − 1,000円
 * 画面に出すのは、会社が承認した価格（approvedPrice）だけ。候補・競合の価格・原価は画面に出さない。
 * サーバー側とスクリプトで使う（"use client" から読み込まない）。
 *
 * 原価はリポジトリに入れない（リポジトリは公開されている。仕入れ・粗利が競合に見えてしまう）。
 * 原価を使う計算は、スクリプト（scripts/pricing-report.ts）が Git に入らないファイル（private/pricing-costs.json）から読み、引数で渡す。
 * 原価を渡さないときは、どの機種も「下限が分からない」（needs-cost）になり、候補は公開できる扱いにならない。
 */

const DAY = 24 * 60 * 60 * 1000;
const same = (a: string, b: string) => normalizeModel(a) === normalizeModel(b);

/** 暦にある日付か（YYYY-MM-DD の形で、2026-00-15・2026-02-30 のような日は通さない） */
export function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / DAY);
}

export function staleLimit(model: string, policy: PricingPolicy = pricingPolicy): number {
  return policy.bestsellers.some((m) => same(m, model)) ? policy.staleDays.bestseller : policy.staleDays.default;
}

/**
 * 運営会社の名前のそろえ方（「株式会社」・空白・全角半角の違いで、同じ会社を2社と数えない）。
 * 同じ会社の別のサイトは、記録の operator を同じ名前にして1社として数える。
 */
export function operatorKey(name: string): string {
  return name
    .normalize("NFKC")
    .replace(/株式会社|有限会社|合同会社|\(株\)|（株）|\(有\)|（有）/g, "")
    .replace(/[\s・]/g, "")
    .toLowerCase();
}

/**
 * 総額に含むものの言い方（競合のページの言い方はさまざま：「商品代」「取付工事費」「既設品の取り外し」「廃棄費」など）。
 * inc：含むものの1件に、この言い方があれば「含む」。syn：含まないもの（excludes）に、この言い方が単独で「別途・別売・含まない」と
 * 書かれていれば「含まない」とする（「リモコン変更…は別途」「追加工事費は別途」のような、条件つきの追加は「含まない」に数えない）。
 */
const PARTS = {
  本体: { inc: /本体|商品代|貯湯ユニット|^機器$|^商品$/, syn: "本体|商品代?|機器代?" },
  リモコン: { inc: /リモコン/, syn: "リモコン" },
  標準工事: { inc: /(標準|基本|取付|取り付け|交換|取替|取り替え|据付|設置)(工事|費)|工事費|工事パック|工事セット/, syn: "標準工事|基本工事|取付工事|取り付け工事|交換工事|工事費|取付費" },
  撤去: { inc: /撤去|取り外し|取外し|取りはずし|回収/, syn: "撤去|取り外し|取外し" },
  処分: { inc: /処分|廃棄|廃材|回収/, syn: "処分|廃棄" },
} as const;
type Part = keyof typeof PARTS;

/** 含まないものの1件が、その部分を「含まない」と書いているか（前に漢字・カタカナが続く語＝「追加工事費」などは別の物） */
function excludedBy(item: string, part: Part): boolean {
  const syn = PARTS[part].syn;
  const tail = "(代|費|費用|代金|料金?)?(は|が)?";
  const no = "(別途|別売|別料金|含まない|含まず|含まれない|含まれず|付属しない|付属なし|なし)";
  const head = "(?<![一-龥ァ-ヶー])(標準|台所|浴室|専用|既存の?|既設の?)?";
  return new RegExp(`^${head}(${syn})${tail}${no}?$|${head}(${syn})${tail}${no}`).test(item.replace(/[（(][^）)]*[）)]/g, "").trim());
}

/**
 * リモコンの型番の欄が、リモコンが含まれることを示しているか（「unknown」「なし」「別売」などは示していない）。
 * かっこの中の補足（「台所のみ。浴室リモコン別売」）は見ない（台所のリモコンは含まれている）。台所だけのときは caveats が知らせる
 */
function remoteIncluded(remoteModel: string | null | undefined): boolean {
  const m = (remoteModel ?? "").replace(/[（(][^）)]*[）)]/g, "").trim();
  return !!m && !/unknown|不明|未確認|なし|無し|別売|別途|含まない|含まれない|付属しない/i.test(m);
}

/**
 * 比べる条件（本体・リモコン・標準工事・既存の機器の撤去と処分）のうち、競合の価格に含まれると確かめられないもの。
 * 2026-12-26 から、当社の価格はリモコンを含まない（data/pricing/scope.ts）。リモコンを含む競合の価格とは、そのままでは比べられない
 * （比べるときは、当社の価格にリモコンの金額を足す）。
 */
export function coverageGaps(o: Pick<CompetitorObservation, "includes" | "excludes"> & { remoteModel?: string | null }): string[] {
  const listed = (part: Part) => o.includes.some((x) => PARTS[part].inc.test(x));
  const excluded = (part: Part) => o.excludes.some((x) => excludedBy(x, part));
  const ok: Record<Part, boolean> = {
    本体: listed("本体") && !excluded("本体"),
    リモコン: (listed("リモコン") || remoteIncluded(o.remoteModel)) && !excluded("リモコン"),
    標準工事: listed("標準工事") && !excluded("標準工事"),
    処分: listed("処分") && !excluded("処分"),
    撤去: false,
  };
  // 既存の機器の処分が含まれるなら、取り外しも含まれる（取り外さずに処分はできない）。撤去が別と書かれていれば含まない
  ok.撤去 = (listed("撤去") || ok.処分) && !excluded("撤去");
  return (Object.keys(PARTS) as Part[]).filter((p) => !ok[p]);
}

/**
 * 決める前に確かめること（記録を比べる材料から外すほどではないが、同じ条件かどうかに関わること）。
 * 出張費・交通費の扱い（遠方の追加・記載なし）、リモコンが台所だけか、商品保証の年数。
 */
export function caveats(o: Pick<CompetitorObservation, "includes" | "excludes" | "remoteModel" | "warrantyProductYears">): string[] {
  const out: string[] = [];
  const travel = o.excludes.filter((x) => /出張|交通費|(?<!再)訪問費|遠方|遠隔地/.test(x));
  if (travel.length) out.push(`出張費・交通費：${travel.join("／")}`);
  if ([o.remoteModel ?? "", ...o.includes].some((x) => /台所(リモコン)?のみ|浴室リモコン(は)?別/.test(x))) out.push(`リモコンは台所だけ（${o.remoteModel ?? "型番の記載なし"}）`);
  if (typeof o.warrantyProductYears === "number" && o.warrantyProductYears < 10) out.push(`商品保証 ${o.warrantyProductYears} 年`);
  return out;
}

/** 在庫切れ・販売終了と書かれた記録か（その価格では買えない） */
export function isUnavailable(o: Pick<CompetitorObservation, "stockNote">): boolean {
  return !!o.stockNote && /在庫(なし|切れ|無し)|品切れ|欠品|売り?切れ|sold ?out|販売(終了|中止)|生産終了|取り扱い終了|取扱終了|受付(終了|停止)/i.test(o.stockNote);
}

/** 比べる材料として使える記録か（理由つき）。使えない理由が無ければ null */
export function invalidReason(o: CompetitorObservation, today: string, policy: PricingPolicy = pricingPolicy): string | null {
  if (!o.comparable) return `比べられない：${o.reason}`;
  if (o.modelMatch !== "exact") return "型番が完全には同じでない";
  if (o.priceTaxIn === null) return "工事費込み・税込の総額が確かめられていない";
  if (o.subsidyBasis === "after") return "補助金を引いた後の金額";
  if (o.yokohamaService !== "yes") return "横浜市で工事できるか確かめられていない";
  if (o.campaign) return `条件つきの価格（${o.campaign}）`;
  if (isUnavailable(o)) return `在庫・販売の記載（${o.stockNote}）`;
  const gaps = coverageGaps(o);
  if (gaps.length) return `総額に含まれると確かめられないもの：${gaps.join("・")}`;
  const age = daysBetween(o.observedAt, today);
  // 暦に無い日付（2026-00-15 など）は日数が計算できず、古さの判定をすり抜けるので使わない
  if (!isIsoDate(o.observedAt) || !Number.isFinite(age)) return `調べた日が正しくない（${o.observedAt}）`;
  if (age < 0) return "調べた日が未来になっている";
  if (age > staleLimit(o.ourModel, policy)) return `調べてから ${age} 日たっている（${staleLimit(o.ourModel, policy)} 日まで）`;
  return null;
}

export function observationsFor(model: string, list: CompetitorObservation[] = competitorObservations): CompetitorObservation[] {
  return list.filter((o) => same(o.ourModel, model));
}

/**
 * 同じ会社の記録は、いちばん新しい1件だけを使う（同じ会社の古い価格で最低価格を作らない）。
 * 同じ日の記録が2件あれば、後の行（あとで足した記録）を使う
 */
export function latestPerOperator(list: CompetitorObservation[]): CompetitorObservation[] {
  const byOp = new Map<string, CompetitorObservation>();
  for (const o of list) {
    const key = operatorKey(o.operator);
    const prev = byOp.get(key);
    if (!prev || o.observedAt >= prev.observedAt) byOp.set(key, o);
  }
  return [...byOp.values()];
}

/** 機種の原価。同じ型番の原価が2つあるときは使わない（どちらが正しいか分からない。pricingIssues が誤りにする） */
export function costFor(model: string, list: PriceCost[] = []): PriceCost | undefined {
  const rows = list.filter((c) => same(c.ourModel, model));
  return rows.length === 1 ? rows[0] : undefined;
}

/** 下限（原価＋必要な粗利益。税込）。原価が1つでも欠けていれば null（下限が分からない） */
export function floorPrice(c: PriceCost | undefined): number | null {
  if (!c) return null;
  const parts = [c.purchase, c.installation, c.disposal, c.travel, c.warranty, c.minGrossProfit];
  if (parts.some((v) => v === null)) return null;
  const sum = (parts as number[]).reduce((a, v) => a + v, 0);
  // 税抜なら 10％ を足す（整数で計算する。sum * 1.1 は小数の誤差で1円上がることがある）
  return c.taxStatus === "included" ? sum : Math.ceil((sum * 110) / 100);
}

export function approvalFor(model: string, list: PriceApproval[] = priceApprovals): PriceApproval | undefined {
  return list.find((a) => same(a.ourModel, model));
}

export type CandidateStatus =
  /** 比べられる競合の価格が無い（最安値を作らない。お見積もりのまま） */
  | "no-competitor"
  /** 候補はあるが、原価を受け取っていないので下限が分からない（公開できない） */
  | "needs-cost"
  /** 候補が下限を下回る（原価割れ。公開しない・報告する） */
  | "below-floor"
  /** 候補が、いまの承認済みの価格より高い（値上げしない） */
  | "keep-current"
  /** いまの承認済みの価格が、すでに候補以下 */
  | "already-lower"
  /** 下限以上の候補。会社の承認を待つ */
  | "awaiting-approval";

export type Candidate = {
  model: string;
  status: CandidateStatus;
  competitorMin: CompetitorObservation | null;
  /** 比べられる競合の数（会社ごとに1件） */
  comparableCount: number;
  candidate: number | null;
  floor: number | null;
  current: number | null;
  /** 候補 − いまの価格（いまの価格が無ければ null） */
  diffVsCurrent: number | null;
};

export function candidateFor(
  model: string,
  today: string,
  data: { observations?: CompetitorObservation[]; costs?: PriceCost[]; approvals?: PriceApproval[]; policy?: PricingPolicy } = {},
): Candidate {
  const policy = data.policy ?? pricingPolicy;
  const valid = latestPerOperator(observationsFor(model, data.observations)).filter((o) => invalidReason(o, today, policy) === null);
  const min = valid.reduce<CompetitorObservation | null>((m, o) => (m === null || (o.priceTaxIn as number) < (m.priceTaxIn as number) ? o : m), null);
  const floor = floorPrice(costFor(model, data.costs));
  const current = approvalFor(model, data.approvals)?.priceTaxIn ?? null;
  const candidate = min ? (min.priceTaxIn as number) - policy.undercutYen : null;
  const base = { model, competitorMin: min, comparableCount: valid.length, candidate, floor, current, diffVsCurrent: candidate !== null && current !== null ? candidate - current : null };
  if (candidate === null) return { ...base, status: "no-competitor" };
  if (current !== null && current <= candidate) return { ...base, status: current < candidate ? "keep-current" : "already-lower" };
  if (floor === null) return { ...base, status: "needs-cost" };
  if (candidate < floor) return { ...base, status: "below-floor" };
  return { ...base, status: "awaiting-approval" };
}

export const candidateLabels: Record<CandidateStatus, string> = {
  "no-competitor": "比べられる競合なし（お見積もりのまま）",
  "needs-cost": "原価の受け取り待ち（下限が分からない）",
  "below-floor": "原価割れ（公開しない）",
  "keep-current": "いまの価格のまま（値上げしない）",
  "already-lower": "いまの価格が候補以下",
  "awaiting-approval": "会社の承認待ち",
};

/** 商品のページ・比較表・構造化データに出す、承認済みの価格（工事費込み・税込）。無ければ null */
export function approvedPrice(model: string, list: PriceApproval[] = priceApprovals): PriceApproval | null {
  return approvalFor(model, list) ?? null;
}

/** 価格データの点検。errors が1件でもあれば、ビルドの前の検査を止める */
export function pricingIssues(
  catalogModels: string[],
  today: string,
  data: {
    observations?: CompetitorObservation[];
    costs?: PriceCost[];
    /** 原価のファイルを読めたか（読めた端末では、承認した機種の原価が無いことを誤りにする） */
    costsLoaded?: boolean;
    /** 内訳の価格（本体・リモコン・標準工事・撤去処分）が1つでも入っている機種（承認があっても、内訳の表示が優先され、承認は使われない） */
    linePricedModels?: string[];
    approvals?: PriceApproval[];
    policy?: PricingPolicy;
  } = {},
): { errors: string[]; warnings: string[] } {
  const observations = data.observations ?? competitorObservations;
  const costs = data.costs ?? [];
  const costsLoaded = data.costsLoaded ?? costs.length > 0;
  const linePriced = data.linePricedModels ?? [];
  const approvals = data.approvals ?? priceApprovals;
  const policy = data.policy ?? pricingPolicy;
  const errors: string[] = [];
  const warnings: string[] = [];
  const isDate = (s: string) => isIsoDate(s) && s <= today;
  const inCatalog = (m: string) => catalogModels.some((c) => same(c, m));

  if (policy.autoPublish !== false) errors.push("価格の規則：候補を自動で公開しない（autoPublish は false）");
  for (const m of policy.bestsellers) if (!inCatalog(m)) errors.push(`価格の規則：売れ筋の型番がカタログに無い：${m}`);

  observations.forEach((o, i) => {
    const at = `競合の価格 ${i + 1}（${o.operator}・${o.ourModel}）`;
    if (!isDate(o.observedAt)) errors.push(`${at}：調べた日が正しくない（${o.observedAt}）`);
    if (!/^https:\/\//.test(o.url)) errors.push(`${at}：URL が https で始まらない`);
    if (o.catalog && !inCatalog(o.ourModel)) errors.push(`${at}：カタログに無い型番（catalog: false にするか、型番を直す）`);
    if (!o.catalog && inCatalog(o.ourModel)) errors.push(`${at}：カタログにある型番なのに catalog: false`);
    if (o.comparable) {
      if (o.modelMatch !== "exact") errors.push(`${at}：型番が完全に同じでないのに、比べられる（comparable）になっている`);
      if (o.priceTaxIn === null) errors.push(`${at}：総額が無いのに、比べられる（comparable）になっている`);
      if (o.subsidyBasis === "after") errors.push(`${at}：補助金を引いた後の金額を、比べられる（comparable）にしている`);
      if (o.yokohamaService !== "yes") errors.push(`${at}：横浜市で工事できるか確かめていないのに、比べられる（comparable）になっている`);
      if (o.campaign) errors.push(`${at}：条件つきの価格を、比べられる（comparable）にしている`);
      if (isUnavailable(o)) errors.push(`${at}：在庫切れ・販売終了の記載（${o.stockNote}）があるのに、比べられる（comparable）になっている`);
      const gaps = coverageGaps(o);
      if (gaps.length) errors.push(`${at}：総額に ${gaps.join("・")} が含まれると確かめられないのに、比べられる（comparable）になっている`);
      const age = daysBetween(o.observedAt, today);
      if (age > staleLimit(o.ourModel, policy) && o === latestPerOperator(observationsFor(o.ourModel, observations)).find((x) => operatorKey(x.operator) === operatorKey(o.operator))) {
        warnings.push(`${at}：調べてから ${age} 日（調べ直す）`);
      }
    }
    if (o.priceTaxIn !== null && (!Number.isInteger(o.priceTaxIn) || o.priceTaxIn < 10000 || o.priceTaxIn > 3000000)) errors.push(`${at}：金額が範囲外（${o.priceTaxIn}）`);
    if (!o.reason.trim()) errors.push(`${at}：判定の理由（reason）が無い`);
  });

  // 異常な値下げ：同じ会社の、ひとつ前の記録からの下がり幅
  const byKey = new Map<string, CompetitorObservation[]>();
  for (const o of observations) {
    if (o.priceTaxIn === null) continue;
    const key = `${normalizeModel(o.ourModel)}|${operatorKey(o.operator)}`;
    const list = byKey.get(key) ?? [];
    list.push(o);
    byKey.set(key, list);
  }
  for (const list of byKey.values()) {
    const s = [...list].sort((a, b) => a.observedAt.localeCompare(b.observedAt));
    for (let i = 1; i < s.length; i++) {
      const drop = ((s[i - 1].priceTaxIn as number) - (s[i].priceTaxIn as number)) / (s[i - 1].priceTaxIn as number);
      if (drop > policy.abnormalDropRate) warnings.push(`競合の価格（${s[i].operator}・${s[i].ourModel}）：${s[i - 1].observedAt} から ${Math.round(drop * 100)}％ 下がった（条件が変わっていないか確かめる）`);
    }
  }

  const costSeen = new Set<string>();
  costs.forEach((c) => {
    // 同じ型番の原価が2つあると、古い原価で下限を確かめてしまうことがある（原価を直すときは、行を足さずに書き換える）
    const costKey = normalizeModel(c.ourModel);
    if (costSeen.has(costKey)) errors.push(`原価（${c.ourModel}）：同じ型番の原価が2つある（新しい原価だけを残す）`);
    costSeen.add(costKey);
    if (!inCatalog(c.ourModel)) errors.push(`原価（${c.ourModel}）：カタログに無い型番`);
    if (!isDate(c.receivedAt)) errors.push(`原価（${c.ourModel}）：受け取った日が正しくない`);
  });

  const seen = new Set<string>();
  approvals.forEach((a) => {
    const at = `承認済みの価格（${a.ourModel}）`;
    const key = normalizeModel(a.ourModel);
    if (seen.has(key)) errors.push(`${at}：同じ型番の承認が2つある`);
    seen.add(key);
    if (!inCatalog(a.ourModel)) errors.push(`${at}：カタログに無い型番`);
    if (!Number.isInteger(a.priceTaxIn) || a.priceTaxIn < 10000) errors.push(`${at}：金額が正しくない（${a.priceTaxIn}）`);
    // 販売価格の下4桁は 8000 円にそろえる（例：298,000円。2026-12-25 の依頼）
    if (a.priceTaxIn % 10000 !== 8000) warnings.push(`${at}：下4桁が 8000 円にそろっていない（${a.priceTaxIn}円。会社が別の額に決めたときは note に書く）`);
    if (!isDate(a.approvedAt)) errors.push(`${at}：承認した日が正しくない`);
    if (!a.approvedBy.trim()) errors.push(`${at}：承認した人の役割が無い`);
    if (linePriced.some((m) => same(m, a.ourModel))) errors.push(`${at}：この機種には内訳の価格が入っていて、承認した総額は画面に出ない（どちらかにそろえる）`);
    if (a.basis === "competitor-minus") {
      const ref = a.competitorRef;
      if (!ref) errors.push(`${at}：競合の価格を根拠にしたのに、根拠（competitorRef）が無い`);
      else {
        const mine = observationsFor(a.ourModel, observations);
        const found = mine.find((o) => o.url === ref.url && o.observedAt === ref.observedAt && o.priceTaxIn === ref.priceTaxIn);
        // 記録を private/ に置いていて、この端末に無いときは、確かめられないだけ（注意）。記録があるのに合わないときは誤り
        if (!mine.length) warnings.push(`${at}：この端末には、この機種の競合の価格の記録が無く、根拠（competitorRef）を確かめていない`);
        else if (!found) errors.push(`${at}：根拠（competitorRef）に合う競合の価格の記録が無い（URL・調べた日・金額）`);
        else if (invalidReason(found, ref.observedAt, policy) !== null) errors.push(`${at}：根拠にした記録が、比べる材料に使えない（${invalidReason(found, ref.observedAt, policy)}）`);
        if (a.priceTaxIn > ref.priceTaxIn - policy.undercutYen) warnings.push(`${at}：根拠にした競合の価格 −${policy.undercutYen}円 より高い`);
      }
    }
    // 下限（原価割れ）の確かめ：原価はリポジトリに無いので、承認には「原価のある端末で確かめた日」だけを残す
    if (!a.floorCheckedAt || !isDate(a.floorCheckedAt)) {
      if (!a.floorCheckedAt && a.floorWaiver?.trim()) warnings.push(`${at}：下限（原価＋必要な粗利益）を確かめないまま公開している（${a.floorWaiver}）。原価を受け取って確かめる`);
      else errors.push(`${at}：下限（原価＋必要な粗利益）を下回らないことを確かめた日（floorCheckedAt）が無い`);
    }
    const floor = floorPrice(costFor(a.ourModel, costs));
    if (floor !== null && a.priceTaxIn < floor) errors.push(`${at}：下限（原価＋必要な粗利益）を下回る`);
    if (floor === null) {
      if (costsLoaded) errors.push(`${at}：原価のファイルに、この機種の原価が無いか欠けている（下限を確かめられない）`);
      else warnings.push(`${at}：この端末には原価のファイルが無く、下限を確かめていない（原価のある端末で npm run pricing:check）`);
    }
    const c = candidateFor(a.ourModel, today, { observations, costs, approvals, policy });
    if (c.candidate !== null && a.priceTaxIn > c.candidate) warnings.push(`${at}：いまの競合の最低価格 −${policy.undercutYen}円（${c.candidate}円）より高い（下げるかどうかを会社に確かめる）`);
  });

  return { errors, warnings };
}

/** CSV の1つの値（カンマ・改行・引用符を含むときは囲む） */
export function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
