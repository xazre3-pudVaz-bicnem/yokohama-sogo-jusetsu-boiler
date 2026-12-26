/**
 * 価格の調査・決定のデータの型（2026-12-15 の依頼「同じ機種・同じ工事の条件で、競合の最低価格より 1,000 円安く」）。
 *
 * 守ること
 * - 競合の価格は、公開のページで確かめた事実だけ（型番・含むもの・調べた日・URL）。ページの文章は写さない。
 * - 当社の販売価格は、会社が承認したもの（approvals.ts）だけが画面に出る。候補（競合の最低価格−1,000円）は画面に出さない。
 * - 原価（PriceCost）はリポジトリに入れない（公開のリポジトリのため）。Git に入らない private/pricing-costs.json に置き、
 *   scripts/pricing-report.ts だけが読む。原価が無いあいだは「下限が分からない」として、候補を公開できる扱いにしない。
 */

/** 型番の一致の度合い。exact だけを比べる（-1・BL・(A)・設置の記号・ガスの種類が違えば別の製品） */
export type ModelMatch = "exact" | "variant" | "no";

/**
 * 競合の掲載価格の1件（調べた日ごと）。
 * 記録は data/pricing/competitor-observations.ts（公開のリポジトリ）か、Git に入らない private/competitor-observations.json に置く
 * （スクリプトは両方を合わせて使う。どちらに置くかは会社が決める。docs/seo-growth/pricing/README.md）
 */
export type CompetitorObservation = {
  /** 当社のカタログの型番（data/products の modelNumber と一字一句同じ）。カタログに無い機種は catalog: false */
  ourModel: string;
  /** カタログに載っている機種か（依頼者が挙げた、カタログに無い機種の記録にも使う） */
  catalog: boolean;
  /** 運営会社（同じ会社の複数のサイトは1社として数える） */
  operator: string;
  /** サイト名 */
  site: string;
  url: string;
  /** 調べた日（YYYY-MM-DD・日本時間） */
  observedAt: string;
  /** ページに載っている型番の表記 */
  listedModel: string;
  modelMatch: ModelMatch;
  /** 工事費込み・税込の総額（円）。総額として確かめられないときは null */
  priceTaxIn: number | null;
  /** 価格に含まれるもの（本体・リモコン・標準工事・撤去・処分・出張など） */
  includes: string[];
  /** 価格に含まれないもの（別料金と書かれているもの） */
  excludes: string[];
  remoteModel?: string | null;
  warrantyProductYears?: number | null;
  warrantyWorkYears?: number | null;
  /** 横浜市で工事できると確かめられたか（根拠は notes に） */
  yokohamaService: "yes" | "unknown";
  /** 補助金を引いた後の金額なら after（比べない） */
  subsidyBasis: "before" | "after" | "n/a";
  /** 期間・数量・会員などの条件つきの価格なら、その条件 */
  campaign?: string | null;
  /** 在庫・販売終了の記載 */
  stockNote?: string | null;
  /** 同じ条件として比べられるか（調べた人の判定） */
  comparable: boolean;
  /** 比べられない・比べられる理由 */
  reason: string;
  notes?: string;
};

/** 原価（会社から受け取る。未受領は null）。private/pricing-costs.json の1件の形 */
export type PriceCost = {
  ourModel: string;
  /** 仕入れの価格（本体＋リモコン） */
  purchase: number | null;
  /** 標準工事の原価 */
  installation: number | null;
  /** 撤去・処分の原価 */
  disposal: number | null;
  /** 交通費・駐車場など */
  travel: number | null;
  /** 保証の費用（延長保証の掛け金など） */
  warranty: number | null;
  /** 1件あたりに必要な粗利益（円） */
  minGrossProfit: number | null;
  /** 原価の金額が税込か税抜か */
  taxStatus: "included" | "excluded";
  /** 受け取った日・誰から */
  receivedAt: string;
  source: string;
};

/** 会社が承認した販売価格（標準工事費込み・税込）。これだけが画面と構造化データに出る */
export type PriceApproval = {
  ourModel: string;
  /** 標準工事費込み・税込の価格（本体・標準工事・既存の機器の撤去と処分を含む。リモコンは含まない。含むものは scope.ts） */
  priceTaxIn: number;
  /** 承認した日（YYYY-MM-DD） */
  approvedAt: string;
  /** 承認した人の役割（例：代表）。個人名・連絡先は書かない */
  approvedBy: string;
  /** 決め方：競合の最低価格−1,000円／承認済みの下限の規則／個別に決めた */
  basis: "competitor-minus" | "floor-rule" | "manual";
  /** basis が competitor-minus のとき、根拠にした競合の価格（調べた日・URL）。競合の価格の記録の1件と、URL・調べた日・金額が同じであること */
  competitorRef?: { priceTaxIn: number; observedAt: string; url: string };
  /**
   * 原価のファイルがある端末で npm run pricing:check を走らせ、この金額が下限（原価＋必要な粗利益）を下回らないと確かめた日。
   * 下限の金額そのものは書かない（原価が分かるため）。確かめていなければ null（点検で誤りになる）
   */
  floorCheckedAt: string | null;
  /**
   * 原価を確かめないまま公開した理由（誰の指示か・いつ）。floorCheckedAt が null で、これがあるときは、点検は誤りではなく注意にする
   * （公開したことを隠さず、原価を受け取って確かめるまで注意を出し続ける）。原価を確かめたら消して floorCheckedAt を書く
   */
  floorWaiver?: string;
  /** 価格に含むものの補足（画面の価格の注記に出す） */
  includesNote?: string;
  note?: string;
};

/** 価格の決め方の規則 */
export type PricingPolicy = {
  /** 競合の最低価格から引く額（円） */
  undercutYen: number;
  /** 調べた日から、比べる材料として使える日数（売れ筋・その他） */
  staleDays: { bestseller: number; default: number };
  /** 売れ筋の型番（毎日調べる対象） */
  bestsellers: string[];
  /** 前回の最低価格からの下がり幅が、この割合を超えたら「異常な値下げ」として確かめる */
  abnormalDropRate: number;
  /** 競合の最低価格−1,000円 が、いまの承認済みの価格より高いときは、値上げしない */
  neverAutoRaise: true;
  /** 候補を自動で公開しない（会社の承認が要る） */
  autoPublish: false;
  /** 会社が承認した「この額以上なら、候補をそのまま承認してよい」下限の規則。未承認は null */
  approvedFloorRule: null | { approvedAt: string; approvedBy: string; description: string };
};
