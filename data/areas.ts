import type { Section, SourceRef } from "@/data/content-types";
import type { CategoryId, Housing } from "@/data/products/types";
import type { ImageKey } from "@/lib/images";

/**
 * 地域のページ（/area/<slug>）。
 *
 * 地域名だけを差し替えたページにしないため、区ごとに、公的な統計と区・市の公式資料にある事実から、
 * 給湯器の交換にかかわること（戸建てと集合住宅の割合・住宅の古さ・地形と道・大規模な団地・海との位置）を書く。
 *
 * - 数字は、出典の統計のまま（令和5年住宅・土地統計調査、横浜市の推計人口）。割合は「住宅数」に対する値。
 * - 区の地形・まちの成り立ちは、区の公式ページ・都市計画マスタープラン（区プラン）の記述にもとづく。
 * - 当社の施工事例の無い地域で、施工実績があるような書き方をしない（施工事例は data/works.ts の area から自動で出る）。
 * - 対応している工事は、全地域で同じ（ページ側で共通に出す）。区ごとの本文（sections）には、その区にしか当てはまらないことを書く。
 * - 2026-10-14 に、区の公式ページと統計で確かめた（調査の記録は docs/VERIFIED_FACTS.md の「横浜市の区の住まい」）。
 *   鶴見区・神奈川区・西区・中区・港北区・緑区・青葉区・都筑区は 2026-10-16 に足した（18区がそろった）。
 *   同じ日に、18区で比べると成り立たなくなる文（「比べている10区の中でもっとも高い」など）を、18区か横浜市全体との比べ方に直した。
 * - 「18区でもっとも」と書くのは、2位との差が大きいものと、推計人口（全数）の値だけにする（住宅・土地統計調査は標本調査で、差の小さい順位は入れ替わりうる）。
 * - 2つの区の資料がどちらも区内の駅に挙げている駅（阪東橋駅は南区と中区）は、片方の区のページにだけ書く。
 */

export type AreaStats = {
  population: number;
  households: number;
  areaKm2: number;
  /** 一戸建の割合（％。住宅数） */
  detachedPercent: number;
  /** 共同住宅の割合（％。住宅数） */
  apartmentPercent: number;
  /** 共同住宅のうち、6階建以上の割合（％） */
  sixStoryPercent: number;
  /** 1980年以前に建てられた住宅の割合（％） */
  upTo1980Percent: number;
  /** 2001年以降に建てられた住宅の割合（％） */
  from2001Percent: number;
  /** 持ち家の割合（％） */
  ownedPercent: number;
  /** 太陽光を利用した発電機器のある住宅の割合（％） */
  solarPercent: number;
};

export type Area = {
  slug: string;
  /** 正式な名前（例：横浜市戸塚区） */
  name: string;
  /** 短い名前（例：戸塚区） */
  shortName: string;
  /** city＝横浜市全体、ward＝横浜市の区、neighbor＝横浜市の周辺の市（会社の対応エリアの神奈川県内） */
  kind: "city" | "ward" | "neighbor";
  priority: "A" | "B";
  title: string;
  h1: string;
  description: string;
  lead: string;
  /** このページが担当する検索語 */
  keyword: string;
  secondaryKeywords: string[];
  publishedAt: string;
  updatedAt: string;
  image?: ImageKey;
  imageAlt?: string;
  stats: AreaStats;
  /** 統計の出典（無ければ横浜市の出典 AREA_STAT_SOURCES）。横浜市の外の市は、国・県の出典を書く */
  statSources?: SourceRef[];
  /** 統計の時点と、人口の出典の呼び方（無ければ AREA_STAT_AS_OF） */
  statAsOf?: StatAsOf;
  /** 区内の主な駅（区の資料・横浜市統計書で確かめたもの） */
  stations: string[];
  /** 戸塚区と隣り合うか（戸塚区自身は null） */
  adjacentToTotsuka: boolean | null;
  /** 海に面しているか（区の公式の記述による） */
  coastal: boolean;
  /** 区の本文（その区にしか当てはまらないこと） */
  sections: Section[];
  faqs: { q: string; a: string }[];
  /** このページ固有の出典（統計の出典は共通で足す） */
  sources: SourceRef[];
  /** 関連する機種の出し方（住まいの割合に合わせて） */
  productFocus: { housing?: Housing; categories?: CategoryId[] };
  /** 近くの区（ページのある区の slug） */
  nearby: string[];
};

/** 統計の出典（どの地域のページにも出す） */
export const AREA_STAT_SOURCES: SourceRef[] = [
  { label: "横浜市「令和5年住宅・土地統計調査」の結果（総務省統計局の調査。住宅の建て方・建築の時期・所有の関係の区別の表）", url: "https://www.city.yokohama.lg.jp/city-info/yokohamashi/tokei-chosa/portal/kekka/jutaku/r05/jutaku-setai.html" },
  { label: "横浜市統計書 第10章 住宅（第22表 省エネルギー設備等別住宅数）", url: "https://www.city.yokohama.lg.jp/city-info/yokohamashi/tokei-chosa/portal/tokeisho/10.html" },
  { label: "横浜市 推計人口（行政区別の人口・世帯数・面積。令和8年10月1日現在）", url: "https://www.city.yokohama.lg.jp/city-info/yokohamashi/tokei-chosa/portal/opendata/suikei01.html" },
];

export type StatAsOf = { housing: string; population: string; populationSource: string };

/** 統計の時点（画面に出す） */
/**
 * 区の統計の数値を、出典（AREA_STAT_SOURCES）で確かめた日。事実シートの「横浜市の区の住まい（統計）」の確認日になる。
 * 地域のページの updatedAt とは別に持つ（本文だけを直した日に、確かめ直していない統計の確認日が進まないように。2026-12-15）
 */
export const AREA_STAT_VERIFIED_AT = "2026-10-16";

export const AREA_STAT_AS_OF: StatAsOf = { housing: "令和5年（2023年）10月1日現在", population: "令和8年（2026年）10月1日現在", populationSource: "横浜市の推計人口" };

const DANCHI_LIST: SourceRef = { label: "横浜市旭区大規模団地再生ビジョン（平成30年9月）《市内大規模団地一覧》", url: "https://www.city.yokohama.lg.jp/asahi/kurashi/machizukuri_kankyo/machizukuri/danntisaiseivision.files/0002_20190130.pdf" };
const DRAIN_RULE: SourceRef = { label: "横浜市 排水設備要覧（ドレン排水の扱い）", url: "https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/kasen-gesuido/gesuido/setsuzoku/haisui/youran.html" };

const D = "2026-10-14";
/** 鶴見区・神奈川区・西区・中区・港北区・緑区・青葉区・都筑区のページを足し、区の資料を確かめた日（ほかの区の文を直した日） */
const D2 = "2026-10-16";
const STAT_TERMS: SourceRef = { label: "総務省統計局「令和5年住宅・土地統計調査 用語の解説」", url: "https://www.stat.go.jp/data/jyutaku/2023/pdf/yougo.pdf" };

/** 横浜市の周辺の市（相模原市・大和市・藤沢市・鎌倉市）のページを足した日 */
const D3 = "2026-11-17";
/** 周辺の市の統計の出典（横浜市の外なので、国・県の資料。住宅の割合は e-Stat の表から計算した値） */
const NEIGHBOR_STAT_SOURCES: SourceRef[] = [
  { label: "総務省統計局「令和5年住宅・土地統計調査」住宅及び世帯に関する基本集計（e-Stat。第7-2表 住宅の建て方・階数、第5-3表 所有の関係・建築の時期、第29-2表 省エネルギー設備等）", url: "https://www.e-stat.go.jp/stat-search/files?page=1&layout=datalist&toukei=00200522&tstat=000001207800&cycle=0&tclass1=000001207808&tclass2=000001207809&tclass3val=0" },
  { label: "神奈川県人口統計調査「神奈川県の人口と世帯」（令和8年10月1日現在。令和7年国勢調査速報値を基準とした推計）", url: "https://www.pref.kanagawa.jp/docs/x6z/tc30/jinko/jimkotosetai.html" },
  { label: "国土地理院 令和8年全国都道府県市区町村別面積調（7月1日時点）", url: "https://www.gsi.go.jp/KOKUJYOHO/MENCHO/backnumber/GSI-menseki20260701.pdf" },
  STAT_TERMS,
];
const NEIGHBOR_STAT_AS_OF: StatAsOf = {
  housing: "令和5年（2023年）10月1日現在",
  population: "令和8年（2026年）10月1日現在",
  populationSource: "神奈川県人口統計調査。面積は国土地理院の令和8年7月1日時点の面積調",
};
export const areas: Area[] = [
  /* ------------------------------------------------------------------ */
  {
    slug: "yokohama",
    name: "横浜市",
    shortName: "横浜市",
    kind: "city",
    priority: "A",
    title: "横浜市の給湯器交換｜対応エリアと区ごとの住まいの事情",
    h1: "横浜市の給湯器交換と、区ごとの住まいの事情",
    description:
      "横浜市の給湯器交換の対応エリアと、18区の住まいの違い（戸建てと集合住宅の割合・住宅の古さ）を、公的な統計で比べました。エコジョーズの排水の決まり、横浜市のポイント還元にも触れています。",
    lead: "横浜市は、区によって住まいの形が大きく違います。泉区では住宅の半分以上が一戸建てで、西区では8割近くが集合住宅です。住まいの形が違えば、給湯器の設置の形も、交換で確かめることも変わります。",
    keyword: "横浜市 給湯器 対応エリア",
    secondaryKeywords: ["横浜市 給湯器 業者", "横浜市 給湯器 マンション", "横浜市 ドレン排水 エコジョーズ"],
    publishedAt: D,
    updatedAt: D2,
    image: "area/yokohama-minatomirai",
    imageAlt: "夕暮れのみなとみらいの街並み",
    stats: {
      population: 3753462,
      households: 1814279,
      areaKm2: 438.23,
      detachedPercent: 35.6,
      apartmentPercent: 62.5,
      sixStoryPercent: 43.6,
      upTo1980Percent: 16.3,
      from2001Percent: 40.5,
      ownedPercent: 58.1,
      solarPercent: 2.3,
    },
    stations: [],
    adjacentToTotsuka: null,
    coastal: true,
    sections: [
      {
        id: "wards",
        heading: "区ごとに、住まいの形はこれだけ違う",
        blocks: [
          {
            type: "p",
            text: "横浜市全体では、住宅のうち一戸建てが35.6％、共同住宅が62.5％です（令和5年住宅・土地統計調査）。ただし区ごとに見ると、一戸建ての割合は、もっとも高い泉区の56.6％から、もっとも低い西区の19.6％まで開きがあります。18区の数字は、下の表のとおりです。",
          },
          { type: "widget", name: "ward-compare" },
        ],
      },
      {
        id: "drain",
        heading: "エコジョーズのドレン排水は、横浜市の決まりに沿って流す",
        blocks: [
          {
            type: "p",
            text: "エコジョーズは、運転中にドレン水（排気の熱を回収するときに出る水）が出ます。ドレン水は、本体の中の中和器で中和してから流しますが、どこへ流してよいかは、自治体の下水道の決まりによります。",
          },
          {
            type: "p",
            text: "横浜市の排水設備要覧では、ドレン水は汚水の系統へ流すことを原則としたうえで、日本ガス機器検査協会（JIA）の認証を受けた機器であれば、雨水の系統の排水設備へ流すことを認めています。戸建てでは雨どいや雨水ますへつなげることが多く、マンションでは流し先が限られることがあります。流し先が取れるかどうかは、現地調査で確かめます。",
          },
          { type: "links", items: [{ href: "/eco-jozu", label: "エコジョーズの仕組みと、交換のときの注意", note: "ドレン水の流し先が取れない場合の考え方" }] },
        ],
      },
      {
        id: "city-program",
        heading: "横浜市の制度は、エコキュートとエネファームが対象",
        blocks: [
          {
            type: "p",
            text: "横浜市には、エコキュートやエネファームを新しく設置した市民に、キャッシュレスポイントなどを還元する制度（横浜グリーンエネルギーパートナーシップ事業）があります。エコキュートは、太陽光発電が設置済みか、同時に設置することが条件です。横浜市で太陽光発電のある住宅は、市全体で2.3％です（横浜市統計書）。ハイブリッド給湯器とガス給湯器は、この制度の対象ではありません。2026年度の申請の受付期間は、{{ygrepDeadline}}で過ぎました。",
          },
          { type: "links", items: [{ href: "/subsidy/yokohama", label: "横浜市で使える補助金・支援制度", note: "国の制度との併用と、申請の順番" }] },
        ],
      },
    ],
    faqs: [
      {
        q: "横浜市のどの区でも、交換をお願いできますか。",
        a: "横浜市戸塚区のオフィスを拠点に、横浜市のほかの区からもご相談をお受けしています。18区のそれぞれに、住まいの事情をまとめた地域のページがあります。お見積もりフォームかお電話でご相談ください。",
      },
      {
        q: "横浜市の区役所に、給湯器の補助金はありますか。",
        a: "給湯器の交換に使える制度として、当社が公式の情報で確かめているのは、国の給湯器の補助（給湯省エネ2026事業の交付申請は、遅くとも2026年12月31日まで）と、横浜市のポイント還元の制度（2026年度の受付期間は終了）です。国の2027年度の補助は、予算案の段階で予定が示されています。区独自の給湯器の補助は、案内を確認できていません。最新の情報は、横浜市と各区の公式ページでご確認ください。",
      },
    ],
    sources: [DRAIN_RULE],
    productFocus: {},
    nearby: ["totsuka", "izumi", "sakae", "konan", "asahi", "seya", "hodogaya", "minami", "isogo", "kanazawa", "tsurumi", "kanagawa", "nishi", "naka", "kohoku", "midori", "aoba", "tsuzuki"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "totsuka",
    name: "横浜市戸塚区",
    shortName: "戸塚区",
    kind: "ward",
    priority: "A",
    title: "戸塚区の給湯器交換｜深谷町のオフィスから伺います",
    h1: "戸塚区の給湯器交換",
    description:
      "横浜市戸塚区の給湯器交換は、区内の深谷町にオフィスのある横浜総合住設へ。戸塚区の住まいの統計、谷戸と丘陵の地形と道幅、昭和40〜50年代の団地で確かめることを、公的な資料にもとづいてまとめました。",
    lead: "当社の戸塚オフィスは、戸塚区深谷町にあります。戸塚区は、住宅のおよそ4割が一戸建て、6割近くが共同住宅で、谷戸と丘陵の入り組んだ地形に住宅地が広がっています。設置の形と、搬入の経路を確かめてから、機種をご提案します。",
    keyword: "戸塚区 給湯器交換",
    secondaryKeywords: ["戸塚区 給湯器", "戸塚区 給湯器 業者", "戸塚区 エコキュート 交換", "戸塚区 給湯器修理"],
    publishedAt: D,
    updatedAt: D,
    image: "area/totsuka-aerial",
    imageAlt: "戸塚駅の周辺を上空から見た街並み",
    stats: {
      population: 280403,
      households: 125163,
      areaKm2: 35.79,
      detachedPercent: 39.6,
      apartmentPercent: 58.3,
      sixStoryPercent: 47.7,
      upTo1980Percent: 17.6,
      from2001Percent: 42.3,
      ownedPercent: 68.2,
      solarPercent: 3.2,
    },
    stations: ["戸塚駅（JR・市営地下鉄ブルーライン）", "東戸塚駅（JR）", "舞岡駅（市営地下鉄ブルーライン）"],
    adjacentToTotsuka: null,
    coastal: false,
    sections: [
      {
        id: "homes",
        heading: "戸塚区の住まいと、給湯器の形",
        blocks: [
          {
            type: "p",
            text: "戸塚区の住宅は、一戸建てが39.6％、共同住宅が58.3％です（令和5年住宅・土地統計調査）。共同住宅のうち、6階建て以上が47.7％を占め、駅の周りには中高層のマンションが多くあります。区の都市計画マスタープランによると、市街化区域の中でもっとも割合が高い用途地域は、第一種低層住居専用地域で、丘陵の住宅地には一戸建ての並ぶ地域が広がっています。",
          },
          {
            type: "list",
            items: [
              "一戸建て：屋外の壁に付ける形（壁掛）か、地面に置く形（据置）が中心。エコキュートやハイブリッド給湯器への切り替えも、置き場所しだいで考えられます",
              "マンション：玄関の横の扉の中（パイプスペース）に収まる形が多く、扉の内側の寸法と、排気の向きに合う機種を選びます",
            ],
          },
        ],
      },
      {
        id: "terrain",
        heading: "谷戸と丘陵の地形、細い道",
        blocks: [
          {
            type: "p",
            text: "戸塚区プランは、区の地形を「境川と柏尾川の周辺の低地に、いくつもの川が谷戸を刻み、周辺部は複雑な丘陵地形」と説明しています。また、幅4メートル未満の狭い道路は区内の各所で見られる、とも書かれています。",
          },
          {
            type: "p",
            text: "給湯器の交換では、車を止める場所と、機器を運ぶ経路が工事の段取りを左右します。とくにエコキュートの貯湯タンクは、背が高く大きいので、門から設置場所までの通路の幅と段差を、現地調査で確かめます。",
          },
        ],
      },
      {
        id: "danchi",
        heading: "昭和40〜50年代に開発が始まった団地",
        blocks: [
          {
            type: "p",
            text: "区プランには、昭和30年代から、丘陵地の一部などで住宅地や大規模な住宅団地が開発されたとあります。横浜市の資料（市内大規模団地一覧）には、戸塚区の団地として、ドリームハイツ（1972年・分譲と賃貸）、大正（1969年・分譲）、平戸（1973年・賃貸）、柏陽台（1979年・賃貸）が載っています（年は開発の開始の時期）。",
          },
          {
            type: "p",
            text: "建てられてから年数のたつ団地では、浴室の中にふろ釜を置く形（バランス釜）や、壁を貫いて取り付ける形の給湯器が使われていることがあります。設置の形を替えられるかどうかは、建物の構造と、管理組合の決まりで変わります。分譲の団地は管理組合に、賃貸の団地は貸主に、先にご確認ください。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "戸塚区のどの町からでも、相談できますか。",
        a: "戸塚区内でしたら、町名を問わずご相談をお受けしています。当社の戸塚オフィスは、深谷町にあります。現地調査の日程は、お見積もりのご依頼のあとにご相談します。",
      },
      {
        q: "戸塚区で、給湯器の修理はお願いできますか。",
        a: "当社でお受けしているのは、給湯器の交換工事です。修理をご希望の場合は、メーカーの修理受付へご相談ください。修理か交換かで迷うときは、型番と症状をお知らせいただければ、交換する場合の機種とお見積もりをお出しします。",
      },
      {
        q: "戸塚区独自の、給湯器の補助金はありますか。",
        a: "戸塚区独自の給湯器の補助は、案内を確認できていません。当社が公式の情報で確かめている制度は、国の給湯器の補助（給湯省エネ2026事業の交付申請は、遅くとも2026年12月31日まで。2027年度は予算案の段階）と、横浜市のポイント還元の制度（2026年度の受付期間は終了）です。戸塚区の住まいに合わせた考え方を、補助金のページにまとめています。",
      },
    ],
    sources: [
      { label: "戸塚区「ようこそ戸塚区へ」（戸塚区の概要）", url: "https://www.city.yokohama.lg.jp/totsuka/shokai/rekishi/welcome.html" },
      { label: "横浜市都市計画マスタープラン 戸塚区プラン「戸塚のまちづくり」", url: "https://www.city.yokohama.lg.jp/totsuka/kurashi/machizukuri_kankyo/machizukuri/totsuka_machi/tosimasu.files/0005_20181018.pdf" },
      DANCHI_LIST,
    ],
    productFocus: {},
    nearby: ["izumi", "sakae", "konan", "asahi", "hodogaya", "minami", "fujisawa", "kamakura"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "izumi",
    name: "横浜市泉区",
    shortName: "泉区",
    kind: "ward",
    priority: "A",
    title: "泉区の給湯器交換｜一戸建てが多い区の機種の選び方",
    h1: "泉区の給湯器交換",
    description:
      "横浜市泉区の給湯器交換。泉区は住宅の56.6％が一戸建てで、横浜市の18区でもっとも高い割合です。屋外の設置の形、エコキュート・ハイブリッド給湯器への切り替え、太陽光発電と市の制度の関係をまとめました。",
    lead: "泉区は、住宅の56.6％が一戸建てで、横浜市の18区の中でもっとも高い割合です（令和5年住宅・土地統計調査）。屋外に置く給湯器が多く、置き場所に余裕があれば、エコキュートやハイブリッド給湯器も選べます。",
    keyword: "泉区 給湯器交換",
    secondaryKeywords: ["泉区 給湯器", "泉区 エコキュート", "横浜市泉区 給湯器"],
    publishedAt: D,
    updatedAt: D2,
    stats: {
      population: 149741,
      households: 64592,
      areaKm2: 23.58,
      detachedPercent: 56.6,
      apartmentPercent: 41.8,
      sixStoryPercent: 25.5,
      upTo1980Percent: 18.8,
      from2001Percent: 38.5,
      ownedPercent: 68.2,
      solarPercent: 4.1,
    },
    stations: ["緑園都市駅・弥生台駅・いずみ野駅・いずみ中央駅・ゆめが丘駅（相鉄いずみ野線）", "踊場駅・中田駅・立場駅・下飯田駅（市営地下鉄ブルーライン）"],
    adjacentToTotsuka: true,
    coastal: false,
    sections: [
      {
        id: "homes",
        heading: "一戸建てが半分を超える区",
        blocks: [
          {
            type: "p",
            text: "泉区プランによると、泉区は市街化調整区域の割合が48.7％と、18区の中でもっとも高く、第一種低層住居専用地域の割合も、市全体より高くなっています。昭和51年（1976年）に相鉄いずみ野線が開通してからは、沿線で土地区画整理による計画的なまちづくりが行われました。",
          },
          {
            type: "p",
            text: "一戸建ての給湯器は、外壁に付ける形か、地面に置く形がほとんどです。同じ形に入れ替えるなら、配管をつなぎ替える工事で済みます。敷地にタンクとヒートポンプを置ける広さがあれば、ガス給湯器からエコキュートやハイブリッド給湯器へ替えることもできます。",
          },
        ],
      },
      {
        id: "solar",
        heading: "太陽光発電のある家の割合が、18区でもっとも高い",
        blocks: [
          {
            type: "p",
            text: "泉区で太陽光発電の設備がある住宅は4.1％で、横浜市の18区の中でもっとも高い割合です（横浜市統計書）。横浜市のポイント還元の制度では、エコキュートは「太陽光発電が設置済みか、同時に設置すること」が条件です。市の制度の2026年度の受付期間は{{ygrepDeadline}}で過ぎました。国の2027年度の補助は、ガス給湯器など従来型からの取り替えの額が大きくなる予定です（予算案）。",
          },
          { type: "links", items: [{ href: "/subsidy/yokohama", label: "横浜市で使える制度と、申請の順番", note: "市の制度は、設置の前にご本人が申請します" }] },
        ],
      },
      {
        id: "danchi",
        heading: "上飯田地区の団地",
        blocks: [
          {
            type: "p",
            text: "泉区プランには、昭和39年（1964年）から昭和46年（1971年）ごろの人口急増期に、上飯田地区に市営・県営の大規模な住宅団地が形成されたとあります。横浜市の資料には、上飯田（1966年）、いちょう上飯田（1970年）、グリーンハイムいずみの（1977年・分譲）が載っています（年は開発の開始の時期）。公営の賃貸住宅の給湯器は、建物の設備として管理者が取り替えるのが通常です。まず管理者にご確認ください。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "泉区の一戸建てで、ガス給湯器からエコキュートに替えられますか。",
        a: "タンクとヒートポンプユニットの置き場所、タンクを載せる基礎、200Vの電源、搬入の経路がそろえば替えられます。現地調査で確かめてから、ガス給湯器のまま替える場合と比べられるよう、両方のお見積もりもお出しできます。",
      },
      {
        q: "泉区から、戸塚区のオフィスは近いですか。",
        a: "泉区は戸塚区と隣り合う区で、当社の戸塚オフィスは、泉区との境に近い深谷町にあります。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 泉区プラン（1. 泉区の概要）", url: "https://www.city.yokohama.lg.jp/izumi/kurashi/machizukuri_kankyo/machizukuri/kupurann.files/0005_20260918.pdf" },
      { label: "泉区「位置・地勢」", url: "https://www.city.yokohama.lg.jp/izumi/shokai/gaiyo/chisei.html" },
      DANCHI_LIST,
    ],
    productFocus: { housing: "detached", categories: ["ecocute", "hybrid", "eco-jozu"] },
    nearby: ["totsuka", "seya", "asahi", "sakae", "yamato", "fujisawa"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "sakae",
    name: "横浜市栄区",
    shortName: "栄区",
    kind: "ward",
    priority: "A",
    title: "栄区の給湯器交換｜丘陵の住宅地と古い住宅での確認点",
    h1: "栄区の給湯器交換",
    description:
      "横浜市栄区の給湯器交換。栄区は1980年以前に建てられた住宅が26.5％と、横浜市の中でも高い区です。丘陵の戸建て住宅地、低地の細い街路、公田町などの団地で、交換の前に確かめることをまとめました。",
    lead: "栄区は、昭和30年代の後半から50年代の前半に、丘陵地で大規模な住宅地の開発が進んだ区です。1980年以前に建てられた住宅が26.5％と、横浜市の中でも高い割合です。",
    keyword: "栄区 給湯器交換",
    secondaryKeywords: ["栄区 給湯器", "横浜市栄区 給湯器", "本郷台 給湯器"],
    publishedAt: D,
    updatedAt: D,
    stats: {
      population: 118383,
      households: 53460,
      areaKm2: 18.52,
      detachedPercent: 46.0,
      apartmentPercent: 51.5,
      sixStoryPercent: 31.3,
      upTo1980Percent: 26.5,
      from2001Percent: 39.1,
      ownedPercent: 66.7,
      solarPercent: 3.3,
    },
    stations: ["本郷台駅（JR根岸線）"],
    adjacentToTotsuka: true,
    coastal: false,
    sections: [
      {
        id: "hills",
        heading: "谷戸の里山が、戸建ての住宅街に変わった区",
        blocks: [
          {
            type: "p",
            text: "栄区プランは、昭和30年代後半から50年代前半にかけて、丘陵部で大規模な宅地開発が行われ、「谷戸が連なる里山は戸建てを中心とした住宅街に大きく変貌した」と書いています。市街化区域の88.7％は住居系の用途地域で、その大半が戸建ての住宅地です。",
          },
          {
            type: "p",
            text: "開発の時期がそろっている住宅地では、同じころに建てられた家が並び、給湯器の交換の時期も重なりがちです。いまの給湯器が、建てたときから数えて何台目か、設置からどれくらいたつかを、型番のシールの製造年で確かめると、交換の計画が立てやすくなります。",
          },
          { type: "links", items: [{ href: "/guide/timing", label: "給湯器の交換時期の目安", note: "設計上の標準使用期間と、前ぶれ" }] },
        ],
      },
      {
        id: "lowland",
        heading: "低地の細い街路と、搬入の経路",
        blocks: [
          {
            type: "p",
            text: "区プランには、いたち川と柏尾川沿いの低地に、狭い区画と細い街路の入り組んだ木造住宅の密集した地域がある、とも書かれています。こうした場所では、作業車を止める位置と、機器を運び込む道筋を、工事の日の前に決めておきます。据置の給湯器やエコキュートのタンクは、通路の幅と、門・塀との間の寸法が、運び込めるかどうかの分かれ目になります。",
          },
        ],
      },
      {
        id: "danchi",
        heading: "公田町・飯島・本郷台駅前の団地",
        blocks: [
          {
            type: "p",
            text: "横浜市の資料には、栄区の団地として、公田町（1964年・賃貸）、飯島（1968年・賃貸）、本郷台駅前（1973年）が載っています（年は開発の開始の時期）。年数のたつ集合住宅では、給湯器の形が建てたときの設計に合わせて決まっていることが多く、替えられる機種が限られます。賃貸の住まいは貸主に、分譲は管理組合に、先にご確認ください。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "築40年を超える家でも、エコジョーズに替えられますか。",
        a: "替えられることが多いですが、エコジョーズはドレン水の排水が要るので、流し先を取れるかを確かめます。配管が古い場合は、給湯器と一緒に、つなぎ部分の配管を交換することもあります。",
      },
      {
        q: "栄区で、エコキュートの補助金は使えますか。",
        a: "国の補助は、国のリストに登録された型番を、国に登録された事業者との契約で設置することが条件です（給湯省エネ2026事業の交付申請は、遅くとも2026年12月31日まで）。横浜市のポイント還元は、太陽光発電が設置済みか、同時に設置する場合が対象ですが、2026年度の受付期間は過ぎました。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 栄区プラン「栄区まちづくり方針」第1章", url: "https://www.city.yokohama.lg.jp/sakae/kurashi/machizukuri_kankyo/machizukuri/toshikeikaku/sakae-mplan.files/plan_chapter1.pdf" },
      { label: "栄区の沿革（位置・地勢）", url: "https://www.city.yokohama.lg.jp/sakae/shokai/gaiyo/ichi_chisei/enkaku.html" },
      DANCHI_LIST,
    ],
    productFocus: { housing: "detached" },
    nearby: ["totsuka", "konan", "kanazawa", "isogo", "izumi", "kamakura"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "konan",
    name: "横浜市港南区",
    shortName: "港南区",
    kind: "ward",
    priority: "A",
    title: "港南区の給湯器交換｜港南台・野庭の住まいで確かめること",
    h1: "港南区の給湯器交換",
    description:
      "横浜市港南区の給湯器交換。昭和40年代以降に住宅都市として発展し、1980年以前の住宅が25.7％の港南区で、港南台や野庭の集合住宅、谷と台地の入り組んだ住宅地での交換の確認点をまとめました。",
    lead: "港南区は、昭和40年代以降の急速な市街化で、住宅都市として発展した区です。区プランは、開発から40年以上がたち、建物の老朽化が進んでいる地域がある、と書いています。古い給湯器ほど、同じ型番の後継の機種が無いことがあり、機種の選び直しが要ります。",
    keyword: "港南区 給湯器交換",
    secondaryKeywords: ["港南区 給湯器", "横浜市港南区 給湯器", "港南台 給湯器 交換"],
    publishedAt: D,
    updatedAt: D,
    stats: {
      population: 208249,
      households: 95944,
      areaKm2: 19.9,
      detachedPercent: 42.3,
      apartmentPercent: 55.8,
      sixStoryPercent: 35.0,
      upTo1980Percent: 25.7,
      from2001Percent: 32.9,
      ownedPercent: 69.2,
      solarPercent: 2.6,
    },
    stations: ["上大岡駅（京急本線・市営地下鉄ブルーライン）", "港南中央駅・上永谷駅・下永谷駅（市営地下鉄ブルーライン）", "港南台駅（JR根岸線）"],
    adjacentToTotsuka: true,
    coastal: false,
    sections: [
      {
        id: "town",
        heading: "昭和40年代からの住宅都市",
        blocks: [
          {
            type: "p",
            text: "港南区の地形は、大岡川と、柏尾川の支流の平戸永谷川の上流の、谷と台地が細かく入り組んでいます（港南区の位置・地勢）。区プランによると、JR根岸線は1973年に全線が開通し、港南台駅の周辺の集合住宅は、1974年から入居が始まりました。住宅のうち、1980年以前に建てられたものは25.7％で、横浜市の中でも高い割合です（令和5年住宅・土地統計調査）。",
          },
          {
            type: "p",
            text: "建てられてから年数のたつ住まいの給湯器は、いまの型番の後継の機種が無いことがあります。その場合でも、設置の形・号数・機能が同じ機種を選べば、ほとんどの工事は配管のつなぎ替えで済みます。型番のシールの写真をお送りいただければ、合う機種をお調べします。",
          },
        ],
      },
      {
        id: "noba",
        heading: "野庭団地・港南台の集合住宅",
        blocks: [
          {
            type: "p",
            text: "横浜市の資料によると、野庭団地は、昭和47年に市営住宅の建設が始まり、翌年10月から入居が始まりました。市営住宅は88棟・3,294戸、分譲の団地は43棟・2,869戸の規模です。また、横浜市の団地の一覧には、日野団地（1969年・賃貸）も載っています。",
          },
          {
            type: "p",
            text: "分譲の団地で給湯器を替えるときは、管理組合の規約で、機器の種類・排気の向き・工事の届け出が決められていることがあります。エコジョーズに替える場合は、ドレン水の流し先が共用部分にかかることもあるので、管理組合への確認が先になります。",
          },
          { type: "links", items: [{ href: "/guide/apartment", label: "マンションの給湯器交換で確かめること", note: "パイプスペース・管理規約・ドレン排水" }] },
        ],
      },
    ],
    faqs: [
      {
        q: "野庭団地の分譲の住戸です。給湯器の交換に、管理組合の許可は要りますか。",
        a: "団地ごとの規約によります。工事の届け出や作業の時間、使える機器が決められていることがあるため、先に管理組合にご確認ください。当社からも、工事に必要な書類の内容をご説明します。",
      },
      {
        q: "港南区から依頼すると、現地調査に来てもらえますか。",
        a: "伺います。港南区は戸塚区と隣り合う区です。お見積もりのご依頼のあと、現地調査の日程をご相談します。お見積もりと現地調査は無料です。",
      },
    ],
    sources: [
      { label: "港南区の位置・地勢", url: "https://www.city.yokohama.lg.jp/konan/shokai/gaiyo/ichi_chisei/outlnmin.html" },
      { label: "横浜市都市計画マスタープラン 港南区プラン 第2章", url: "https://www.city.yokohama.lg.jp/konan/kurashi/machizukuri_kankyo/machizukuri/kuplan.files/0036_20190820.pdf" },
      { label: "横浜市「野庭住宅・野庭団地」の資料", url: "https://www.city.yokohama.lg.jp/kurashi/sumai-kurashi/jutaku/shiryo/noba20210427.files/0032_20211228.pdf" },
      DANCHI_LIST,
    ],
    productFocus: { housing: "apartment" },
    nearby: ["totsuka", "sakae", "minami", "isogo"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "asahi",
    name: "横浜市旭区",
    shortName: "旭区",
    kind: "ward",
    priority: "B",
    title: "旭区の給湯器交換｜若葉台・左近山など大規模団地の確認点",
    h1: "旭区の給湯器交換",
    description:
      "横浜市旭区の給湯器交換。一戸建てと共同住宅がほぼ半分ずつの旭区で、若葉台・左近山・ひかりが丘などの大規模団地、起伏の多い住宅地での交換の確認点を、区の資料にもとづいてまとめました。",
    lead: "旭区は、住宅の49.7％が一戸建て、48.4％が共同住宅と、ほぼ半分ずつの区です。若葉台・左近山・ひかりが丘・西ひかりが丘の4つの大規模団地には、区の資料で合計およそ3万人が暮らしています。",
    keyword: "旭区 給湯器交換",
    secondaryKeywords: ["旭区 給湯器", "横浜市旭区 給湯器", "若葉台 給湯器 交換"],
    publishedAt: D,
    updatedAt: D,
    stats: {
      population: 239188,
      households: 108772,
      areaKm2: 32.73,
      detachedPercent: 49.7,
      apartmentPercent: 48.4,
      sixStoryPercent: 34.2,
      upTo1980Percent: 21.5,
      from2001Percent: 34.5,
      ownedPercent: 67.2,
      solarPercent: 3.4,
    },
    stations: ["鶴ヶ峰駅・二俣川駅・希望ヶ丘駅（相鉄本線）", "南万騎が原駅（相鉄いずみ野線）"],
    adjacentToTotsuka: true,
    coastal: false,
    sections: [
      {
        id: "danchi",
        heading: "4つの大規模団地",
        blocks: [
          {
            type: "table",
            caption: "旭区の大規模団地（旭区大規模団地再生ビジョンの表から）",
            head: ["団地", "分譲・賃貸（戸数）", "開発の時期（設置者）"],
            rows: [
              ["若葉台団地", "分譲・賃貸など（6,302戸）", "昭和54年〜（神奈川県住宅供給公社）"],
              ["左近山団地", "分譲・賃貸（4,797戸）", "昭和43年〜（UR）"],
              ["ひかりが丘団地", "賃貸（2,325戸）", "昭和43年〜（横浜市）"],
              ["西ひかりが丘団地", "賃貸（961戸）", "昭和45年〜（UR）"],
            ],
            note: "区の資料では、4つの団地は、いずれも最寄りの駅まで15分以上かかる場所にあります（バスでの所要時間）。",
          },
          {
            type: "p",
            text: "賃貸の住戸の給湯器は、建物の設備として、UR・市・公社が取り替えるのが通常です。まず管理する窓口にご連絡ください。分譲の住戸は、管理組合の規約に沿って、ご自身で交換を手配することになります。規約で、機器の種類や工事の届け出が決められていないかを、先に確かめてください。",
          },
        ],
      },
      {
        id: "detached",
        heading: "起伏の多い住宅地の一戸建て",
        blocks: [
          {
            type: "p",
            text: "旭区プランは、区のほとんどが帷子川の流域で、起伏の多い複雑な地形で形成されている、と書いています。坂や階段の上の住まいでは、作業車から設置場所までの距離が長くなります。据置の給湯器やエコキュートのタンクを運ぶ経路は、現地調査で、段差と通路の幅を見て決めます。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "若葉台団地の分譲の住戸です。交換を頼めますか。",
        a: "ご相談をお受けしています。分譲の団地は、管理組合の規約で、機器の種類や工事の届け出が決められていることがあるため、規約の内容を合わせてお知らせください。賃貸の住戸は、管理する窓口へのご連絡が先になります。",
      },
      {
        q: "旭区で、マンションからエコキュートに替えられますか。",
        a: "マンションでは、タンクとヒートポンプを置く場所が取れないことが多く、管理組合の承認も要ります。置けない場合は、同じ形のガス給湯器か、エコジョーズへの交換を考えます。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 旭区プラン 3. まちづくりの方針", url: "https://www.city.yokohama.lg.jp/asahi/kurashi/machizukuri_kankyo/machizukuri/masterplan/toshi-master.files/3houshin.pdf" },
      { label: "横浜市旭区大規模団地再生ビジョン（平成30年9月）", url: "https://www.city.yokohama.lg.jp/asahi/kurashi/machizukuri_kankyo/machizukuri/danntisaiseivision.files/0002_20190130.pdf" },
    ],
    productFocus: {},
    nearby: ["seya", "izumi", "hodogaya", "totsuka", "midori"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "seya",
    name: "横浜市瀬谷区",
    shortName: "瀬谷区",
    kind: "ward",
    priority: "B",
    title: "瀬谷区の給湯器交換｜戸建てと低層の集合住宅が多い区",
    h1: "瀬谷区の給湯器交換",
    description:
      "横浜市瀬谷区の給湯器交換。一戸建てが52.6％、共同住宅のうち6階建て以上は14.4％と、低い建物の多い瀬谷区で、戸建てと低層の集合住宅の給湯器を替えるときの確認点をまとめました。",
    lead: "瀬谷区は、住宅の52.6％が一戸建てです。共同住宅も、6階建て以上の割合は14.4％で、横浜市の18区でもっとも低く、低い建物が中心の区です（令和5年住宅・土地統計調査）。",
    keyword: "瀬谷区 給湯器交換",
    secondaryKeywords: ["瀬谷区 給湯器", "横浜市瀬谷区 給湯器", "三ツ境 給湯器"],
    publishedAt: D,
    updatedAt: "2026-12-15", // 賃貸集合給湯省エネ2026事業の受付の終了を反映
    stats: {
      population: 120047,
      households: 54302,
      areaKm2: 17.17,
      detachedPercent: 52.6,
      apartmentPercent: 44.4,
      sixStoryPercent: 14.4,
      upTo1980Percent: 15.5,
      from2001Percent: 36.6,
      ownedPercent: 59.1,
      solarPercent: 3.4,
    },
    stations: ["瀬谷駅・三ツ境駅（相鉄本線）"],
    adjacentToTotsuka: false,
    coastal: false,
    sections: [
      {
        id: "town",
        heading: "台地に広がる、戸建てと低層の住宅地",
        blocks: [
          {
            type: "p",
            text: "瀬谷区プランは、瀬谷区の住宅市街地化は1950年代ごろから、台地の公営住宅などの住宅団地の開発で始まり、1970年代からは駅を中心に民間の住宅開発が南北へ広がった、と書いています。近年は、既にある住宅地のすき間を埋めるように、小規模な戸建ての開発が増えているとも書かれています。",
          },
          {
            type: "p",
            text: "低層のアパートや連続した住宅（長屋建て）では、給湯器が建物の外壁に並んで付いていることが多く、隣の住戸の給湯器との間隔や、排気が当たる向きを確かめて機種を選びます。瀬谷区の長屋建ての住宅の割合は2.9％で、横浜市全体の1.8％より高い割合です。",
          },
        ],
      },
      {
        id: "rental",
        heading: "借家の割合が35.3％",
        blocks: [
          {
            type: "p",
            text: "瀬谷区の住宅のうち、借家は35.3％です。借りている住まいの給湯器は、建物の設備なので、交換の判断と費用の負担は、貸主か管理会社が行うのが通常です。調子が悪いときは、まず貸主か管理会社にご連絡ください（[連絡の順番と費用の負担](/guide/rental)）。貸主・管理会社からのご依頼もお受けしています。",
          },
          {
            type: "p",
            text: "賃貸の集合住宅のオーナーが、従来型の給湯器をエコジョーズに替える工事は、国の賃貸集合給湯省エネ2026事業の対象でした。この事業は、{{chintaiClosedAt}}に予算の上限に達し、受付を終了しました（{{chintaiStatusVerifiedAt}}に公式ページで確認）。",
          },
          { type: "links", items: [{ href: "/subsidy/mirai-eco-jutaku", label: "エコジョーズを対象にした国の制度", note: "断熱の改修と一緒に替える場合の制度と、受付を終えた賃貸の集合住宅向けの制度" }] },
        ],
      },
    ],
    faqs: [
      {
        q: "瀬谷区のアパートのオーナーです。何台かまとめて交換を頼めますか。",
        a: "ご相談をお受けしています。住戸ごとの設置の形と号数を確かめて、まとめてお見積もりをお出しします。使える補助の制度があるかも、合わせて確かめます（賃貸集合給湯省エネ2026事業は、{{chintaiClosedAt}}に予算の上限に達し、受付を終了しました）。",
      },
      {
        q: "瀬谷区は、戸塚区から遠いですか。",
        a: "瀬谷区は戸塚区とは隣り合っていませんが、泉区・旭区をはさんだ位置にあります。瀬谷区からのご相談もお受けしています。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 瀬谷区プラン 1. 瀬谷区の概要", url: "https://www.city.yokohama.lg.jp/seya/kurashi/machizukuri_kankyo/machizukuri/masterplan/mplan.files/0005_20181119.pdf" },
      { label: "横浜市都市計画マスタープラン 瀬谷区プラン 2. 瀬谷区の現状", url: "https://www.city.yokohama.lg.jp/seya/kurashi/machizukuri_kankyo/machizukuri/masterplan/mplan.files/0006_20181119.pdf" },
    ],
    productFocus: { housing: "detached" },
    nearby: ["izumi", "asahi", "midori", "yamato"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "hodogaya",
    name: "横浜市保土ケ谷区",
    shortName: "保土ケ谷区",
    kind: "ward",
    priority: "B",
    title: "保土ケ谷区の給湯器交換｜坂の多い住宅地での搬入と設置",
    h1: "保土ケ谷区の給湯器交換",
    description:
      "横浜市保土ケ谷区の給湯器交換。低地と丘陵の標高差が30〜50メートルに達する起伏の多い区で、坂の上の一戸建てと、工場跡地の中高層マンションの給湯器を替えるときの確認点をまとめました。",
    lead: "保土ケ谷区は、帷子川と今井川に沿った低地と、それを囲む丘陵からなる、起伏の非常に多い区です。区プランによると、低地と丘陵の標高差は30〜50メートルに達します。住宅の61.9％は共同住宅です。",
    keyword: "保土ケ谷区 給湯器交換",
    secondaryKeywords: ["保土ケ谷区 給湯器", "横浜市保土ケ谷区 給湯器", "星川 給湯器"],
    publishedAt: D,
    updatedAt: D,
    stats: {
      population: 203618,
      households: 100723,
      areaKm2: 21.93,
      detachedPercent: 37.5,
      apartmentPercent: 61.9,
      sixStoryPercent: 44.3,
      upTo1980Percent: 17.1,
      from2001Percent: 34.5,
      ownedPercent: 58.0,
      solarPercent: 2.4,
    },
    stations: ["天王町駅・星川駅・和田町駅・上星川駅・西谷駅（相鉄本線）", "保土ケ谷駅（JR）"],
    adjacentToTotsuka: true,
    coastal: false,
    sections: [
      {
        id: "slope",
        heading: "坂の上の住まいでは、運び込む道筋から考える",
        blocks: [
          {
            type: "p",
            text: "保土ケ谷区の概要には、起伏に富んだ地形で山坂が多く、最も高い今井町は海抜97.0メートル、最も低い天王町は海抜0.1メートルとあります。丘陵の住宅地の開発は、横浜市の中では比較的早く、大正期に桜ケ丘の近くで始まりました（区プラン）。",
          },
          {
            type: "p",
            text: "階段や急な坂の上にある家では、給湯器を運び込む手段と人数が変わります。壁掛のガス給湯器は人の手で運べる大きさですが、エコキュートのタンクは背が高く、通路の幅と曲がり角で運べるかが決まります。坂の上の家で機種を替えるときは、現地調査で運び込む道筋を先に確かめます。",
          },
        ],
      },
      {
        id: "mansion",
        heading: "工場跡地のマンションと、古い団地",
        blocks: [
          {
            type: "p",
            text: "区プランは、工場跡地の再開発で、低地に業務ビルや中高層住宅が次々と建てられたこと、大規模団地の中には、築30年以上で今後の建て替えが見込まれるものもあることを書いています。横浜市の団地の一覧には、千丸台団地（1963年・賃貸）、くぬぎ台（1971年・賃貸）、天王町（1977年・賃貸）が載っています。",
          },
          {
            type: "p",
            text: "中高層のマンションでは、給湯器はパイプスペースに収まっていることが多く、交換できる機種は扉の内側の寸法と排気の形で決まります。いまの給湯器の型番が分かれば、同じ場所に収まる機種をお調べできます。",
          },
          { type: "links", items: [{ href: "/products?housing=apartment", label: "マンション向けの機種を見る", note: "パイプスペースに収まる形の給湯器" }] },
        ],
      },
    ],
    faqs: [
      {
        q: "階段の上の家で、車が家の前まで入れません。交換できますか。",
        a: "壁掛のガス給湯器は、人の手で運んで交換できることが多いです。作業車を止める場所と運ぶ道筋を、現地調査で確かめてから、工事の段取りをお伝えします。",
      },
      {
        q: "保土ケ谷区のマンションで、号数を上げられますか。",
        a: "パイプスペースの寸法と、ガスのメーターや配管が、大きい号数に対応しているかで決まります。管理組合の規約で機器が決められていることもあるので、合わせて確かめます。",
      },
    ],
    sources: [
      { label: "保土ケ谷区「区の地勢」", url: "https://www.city.yokohama.lg.jp/hodogaya/shokai/gaiyo/ichi_chisei/tisei.html" },
      { label: "横浜市都市計画マスタープラン 保土ケ谷区プラン「保土ケ谷区まちづくり計画」", url: "https://www.city.yokohama.lg.jp/hodogaya/kurashi/machizukuri_kankyo/machizukuri/keikaku/plan.files/0009_20190305.pdf" },
      DANCHI_LIST,
    ],
    productFocus: { housing: "apartment" },
    nearby: ["totsuka", "asahi", "minami", "nishi", "kanagawa", "midori"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "minami",
    name: "横浜市南区",
    shortName: "南区",
    kind: "ward",
    priority: "B",
    title: "南区の給湯器交換｜集合住宅が64％の区で確かめること",
    h1: "南区の給湯器交換",
    description:
      "横浜市南区の給湯器交換。南区は住宅の64.0％が共同住宅で、借家も40.2％と多い区です。マンションのパイプスペースの給湯器、賃貸の住まい、築年数の長い一戸建てで、交換の前に確かめることをまとめました。",
    lead: "南区は、住宅の64.0％が共同住宅で、共同住宅のうち6階建て以上が52.9％を占めます（令和5年住宅・土地統計調査）。区プランによると、住宅系の土地利用の割合は18区でもっとも高く、平地から丘陵まで区の全体に住宅が広がっています。",
    keyword: "南区 給湯器交換",
    secondaryKeywords: ["南区 給湯器", "横浜市南区 給湯器", "弘明寺 給湯器"],
    publishedAt: D,
    updatedAt: D2,
    stats: {
      population: 198987,
      households: 110044,
      areaKm2: 12.65,
      detachedPercent: 34.9,
      apartmentPercent: 64.0,
      sixStoryPercent: 52.9,
      upTo1980Percent: 16.3,
      from2001Percent: 40.6,
      ownedPercent: 55.0,
      solarPercent: 1.5,
    },
    stations: ["黄金町駅・南太田駅・井土ヶ谷駅・弘明寺駅（京急本線）", "阪東橋駅・吉野町駅・蒔田駅・弘明寺駅（市営地下鉄ブルーライン）"],
    adjacentToTotsuka: true,
    coastal: false,
    sections: [
      {
        id: "mansion",
        heading: "マンションの給湯器は、扉の中の寸法で機種が決まる",
        blocks: [
          {
            type: "p",
            text: "南区の住まいの多くは、集合住宅です。マンションの給湯器は、玄関の横の扉の中（パイプスペース）か、廊下やベランダの壁に付いていることが多く、交換できるのは、その場所の寸法と排気の形に合う機種です。扉の内側に収める形と、扉の無いくぼみに付ける形では、同じ号数でも型番が違います。",
          },
          {
            type: "p",
            text: "エコジョーズに替える場合は、ドレン水の流し先が必要です。マンションでは流し先が限られ、管理組合の決まりがあることもあります。流し先が取れないときは、従来型のガス給湯器のまま替える、という判断もあります。",
          },
          { type: "links", items: [{ href: "/guide/apartment", label: "マンションの給湯器交換で確かめること", note: "管理規約・届け出・ドレン排水" }] },
        ],
      },
      {
        id: "rental",
        heading: "借家が40.2％。賃貸の住まいは、まず貸主へ",
        blocks: [
          {
            type: "p",
            text: "南区の住宅のうち、借家は40.2％で、横浜市全体の37.1％より高い割合です（令和5年住宅・土地統計調査）。給湯器は建物の設備なので、借りている住まいでは、交換の判断と費用の負担は、貸主か管理会社が行うのが通常です。調子が悪いときは、まず貸主か管理会社にご連絡ください（[連絡の順番と費用の負担](/guide/rental)）。",
          },
        ],
      },
      {
        id: "detached",
        heading: "築年数の長い一戸建て",
        blocks: [
          {
            type: "p",
            text: "区プランには、区内の戸建て住宅の平均の築年数は45年、と書かれています（平成31年の区プランの時点）。1960年ごろからの住宅団地ブームで、永田・六ツ川・大岡など区の南西部の開発が行われたことも書かれています。築年数の長い家では、給湯器と一緒に、つなぎの配管の傷みも確かめます。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "南区の分譲マンションです。エコジョーズに替えられますか。",
        a: "ドレン水の流し先が取れれば替えられます。流し先は、マンションの構造と管理組合の決まりで変わるので、現地調査で確かめます。取れない場合は、同じ形の従来型の給湯器に替えます。",
      },
      {
        q: "賃貸に住んでいます。自分で業者を呼んでもよいですか。",
        a: "給湯器は建物の設備なので、まず貸主か管理会社にご連絡ください。貸主の承諾なく交換すると、費用の負担や原状回復で問題になることがあります。",
      },
    ],
    sources: [{ label: "横浜市都市計画マスタープラン 南区プラン 2. 南区の現状", url: "https://www.city.yokohama.lg.jp/minami/kurashi/machizukuri_kankyo/machizukuri/52kumasu.files/0052_20190121.pdf" }, DANCHI_LIST],
    productFocus: { housing: "apartment" },
    nearby: ["konan", "hodogaya", "isogo", "totsuka", "naka", "nishi"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "isogo",
    name: "横浜市磯子区",
    shortName: "磯子区",
    kind: "ward",
    priority: "B",
    title: "磯子区の給湯器交換｜洋光台・汐見台など丘陵の住宅地",
    h1: "磯子区の給湯器交換",
    description:
      "横浜市磯子区の給湯器交換。1980年以前に建てられた住宅が27.2％と、横浜市の中でも高い磯子区で、洋光台・汐見台などの丘陵の住宅地や、海に近い場所に給湯器を置くときの確認点をまとめました。",
    lead: "磯子区は、埋め立てでできた臨海部と、円海山を頂点とする丘陵部、その間の平地部からなる区です。住まいの多くは丘陵部と平地部にあり、1980年以前に建てられた住宅が27.2％と、横浜市の中でも高い割合です。",
    keyword: "磯子区 給湯器交換",
    secondaryKeywords: ["磯子区 給湯器", "横浜市磯子区 給湯器", "洋光台 給湯器"],
    publishedAt: D,
    updatedAt: D,
    stats: {
      population: 163522,
      households: 79351,
      areaKm2: 19.02,
      detachedPercent: 36.3,
      apartmentPercent: 62.7,
      sixStoryPercent: 37.3,
      upTo1980Percent: 27.2,
      from2001Percent: 32.3,
      ownedPercent: 63.8,
      solarPercent: 2.1,
    },
    stations: ["根岸駅・磯子駅・新杉田駅・洋光台駅（JR根岸線）", "屏風浦駅・杉田駅（京急本線）"],
    adjacentToTotsuka: false,
    coastal: true,
    sections: [
      {
        id: "town",
        heading: "根岸線の延伸とともに広がった住宅地",
        blocks: [
          {
            type: "p",
            text: "磯子区プランによると、昭和39年（1964年）から昭和48年（1973年）にかけて国鉄（現JR）根岸線が大船まで延びると、沿線の宅地造成が加速し、区の人口は昭和35年から昭和50年で2.1倍に増えました。区の歴史年表には、汐見台団地の入居開始が昭和38年5月、洋光台団地の入居開始が昭和45年6月とあります。",
          },
          {
            type: "p",
            text: "同じ時期に建てられた住宅地では、給湯器の交換の時期も重なります。入居のときから数えて何台目の給湯器か、いまの給湯器がいつ製造されたかは、本体のシールで確かめられます。",
          },
          { type: "links", items: [{ href: "/guide/model-label", label: "型番と製造年の調べ方", note: "本体のシール（銘板）の場所" }] },
        ],
      },
      {
        id: "sea",
        heading: "海に近い場所に置く給湯器",
        blocks: [
          {
            type: "p",
            text: "磯子区は海に面していますが、区プランでは、臨海部は昭和30年代以降に埋め立てられた工業地で、住宅地の多くは丘陵部と平地部にある、と整理されています。海の近くに屋外の機器を置く場合、メーカーは、潮風によるさびに備えた「耐塩害仕様」の機種を用意しています。どの仕様が要るかは、海からの距離などの設置の条件で、メーカーごとに目安が決められています。お住まいの場所に合う仕様を、機種を選ぶときに確かめます。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "磯子区の洋光台の一戸建てです。古い給湯器と同じ型番の機種はありますか。",
        a: "古い型番の多くは、後継の機種に替わっています。設置の形・号数・機能が同じ後継の機種を選べば、ほとんどの場合、同じ場所に取り付けられます。型番のシールの写真をお送りください。",
      },
      {
        q: "海が見える高台の家です。耐塩害仕様は要りますか。",
        a: "メーカーの目安は、海からの距離や、潮風が直接当たるかどうかで決められています。機種ごとに目安が違うので、お住まいの場所と設置の向きを伺ってから、お答えします。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 磯子区プラン「磯子区まちづくり方針」", url: "https://www.city.yokohama.lg.jp/isogo/kurashi/machizukuri_kankyo/machizukuri/toshimasu.files/0009_20181119.pdf" },
      { label: "磯子区 歴史年表", url: "https://www.city.yokohama.lg.jp/isogo/shokai/rekishi/nenpyo2.html" },
    ],
    productFocus: {},
    nearby: ["kanazawa", "konan", "minami", "sakae", "naka"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "kanazawa",
    name: "横浜市金沢区",
    shortName: "金沢区",
    kind: "ward",
    priority: "B",
    title: "金沢区の給湯器交換｜海と丘陵の住まいで確かめること",
    h1: "金沢区の給湯器交換",
    description:
      "横浜市金沢区の給湯器交換。東京湾に面し、区の大部分が起伏の激しい丘陵地の金沢区で、勾配の急な宅地、埋立地の金沢シーサイドタウン、海に近い場所での機種の選び方をまとめました。",
    lead: "金沢区は横浜市の南端にあり、東は東京湾に面しています。区の概要では、区の大部分は起伏の激しい丘陵地で、100メートル前後の山が入り組んだ地形です。海の近くの住まいと、丘の上の住まいでは、交換で確かめることが違います。",
    keyword: "金沢区 給湯器交換",
    secondaryKeywords: ["金沢区 給湯器", "横浜市金沢区 給湯器", "金沢文庫 給湯器"],
    publishedAt: D,
    updatedAt: D,
    stats: {
      population: 191530,
      households: 91124,
      areaKm2: 30.95,
      detachedPercent: 40.8,
      apartmentPercent: 57.2,
      sixStoryPercent: 36.9,
      upTo1980Percent: 17.8,
      from2001Percent: 33.0,
      ownedPercent: 65.0,
      solarPercent: 2.4,
    },
    stations: ["京急富岡駅・能見台駅・金沢文庫駅・金沢八景駅（京急本線）", "六浦駅（京急逗子線）"],
    adjacentToTotsuka: false,
    coastal: true,
    sections: [
      {
        id: "slope",
        heading: "勾配の急な宅地と、カーブの多い道",
        blocks: [
          {
            type: "p",
            text: "金沢区プランは、富岡西・長浜・六浦三丁目・柳町などの住宅地は、山や丘を大きく削らずに造成したため、宅地の勾配が急で、道路も元の地形の等高線の面影を残してカーブしたものが多い、と書いています。",
          },
          {
            type: "p",
            text: "こうした住宅地では、作業車を止める場所が限られ、給湯器を運ぶ距離が長くなることがあります。とくにエコキュートやハイブリッド給湯器に替える場合は、タンクを運び込む道筋と、置き場所の地面が平らかどうかを、現地調査で確かめます。",
          },
        ],
      },
      {
        id: "seaside",
        heading: "金沢シーサイドタウンと、海に近い住まい",
        blocks: [
          {
            type: "p",
            text: "横浜市の資料によると、金沢シーサイドタウン（並木1〜3丁目と、富岡東2丁目の一部）は、金沢臨海部の埋立地につくられた住宅地で、1978年に入居が始まり、およそ9,000世帯が暮らしています。集合住宅の給湯器は、住戸のパイプスペースやベランダに付いていることが多く、交換できる機種は設置の場所の寸法で決まります。",
          },
          {
            type: "p",
            text: "海の近くに屋外の機器を置く場合、メーカーは、潮風によるさびに備えた「耐塩害仕様」の機種を用意しています。どの仕様が要るかは、海からの距離などの条件で、メーカーごとに目安が決められています。お住まいの場所に合う仕様を、機種を選ぶときに確かめます。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "金沢シーサイドタウンの住戸です。給湯器を替えるとき、管理組合への届け出は要りますか。",
        a: "管理組合の規約によります。工事の届け出や作業の時間、機器の種類が決められていることがあるため、先にご確認ください。賃貸の住戸は、管理する窓口へのご連絡が先になります。",
      },
      {
        q: "金沢区にも、現地調査に来てもらえますか。",
        a: "伺います。金沢区からのご相談もお受けしています。金沢区は、戸塚区とは隣り合っていませんが、栄区をはさんだ位置にあります。",
      },
    ],
    sources: [
      { label: "金沢区「位置・地勢」", url: "https://www.city.yokohama.lg.jp/kanazawa/shokai/gaiyo/2-3.html" },
      { label: "横浜市都市計画マスタープラン 金沢区プラン「金沢区まちづくり方針」", url: "https://www.city.yokohama.lg.jp/kanazawa/kurashi/machizukuri_kankyo/machizukuri/masterplan/kaiteikuplan.files/0004_20181102.pdf" },
      { label: "かなすた（横浜市金沢区）「金沢シーサイドタウン」", url: "https://kanasuta.city.yokohama.lg.jp/living/1018/" },
    ],
    productFocus: {},
    nearby: ["isogo", "sakae", "kamakura"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "tsurumi",
    name: "横浜市鶴見区",
    shortName: "鶴見区",
    kind: "ward",
    priority: "B",
    title: "鶴見区の給湯器交換｜臨海部と丘陵の住宅地で確かめること",
    h1: "鶴見区の給湯器交換",
    description:
      "横浜市鶴見区の給湯器交換。東京湾に面し、平地部・丘陵地・臨海部からなる鶴見区で、住宅の約7割を占める共同住宅、丘陵部や川沿いの細い道の住宅地、海に近い場所で給湯器を替えるときの確認点をまとめました。",
    lead: "鶴見区は、横浜市の最東端にあり、東京湾に面した区です。区プランによると、多摩川と鶴見川に囲まれた平地部、下末吉台地の一部である北西部の丘陵地、埋立地の臨海部の3つの地形からなります。住宅の69.3％が共同住宅です（令和5年住宅・土地統計調査）。",
    keyword: "鶴見区 給湯器交換",
    secondaryKeywords: ["鶴見区 給湯器", "横浜市鶴見区 給湯器", "鶴見区 マンション 給湯器"],
    publishedAt: D2,
    updatedAt: D2,
    stats: {
      population: 296129,
      households: 149891,
      areaKm2: 33.21,
      detachedPercent: 29.7,
      apartmentPercent: 69.3,
      sixStoryPercent: 47.9,
      upTo1980Percent: 11.5,
      from2001Percent: 46.3,
      ownedPercent: 53.8,
      solarPercent: 1.6,
    },
    stations: ["鶴見駅（JR京浜東北線・鶴見線）", "京急鶴見駅・鶴見市場駅・花月総持寺駅・生麦駅（京急線）", "国道駅・鶴見小野駅・弁天橋駅・海芝浦駅（JR鶴見線）", "矢向駅（JR南武線）"],
    adjacentToTotsuka: false,
    coastal: true,
    sections: [
      {
        id: "town",
        heading: "工業のまちに、住宅が増えてきた区",
        blocks: [
          {
            type: "p",
            text: "区プランによると、鶴見の沿岸部では明治のころから埋立てが進みました。大正2年（1913年）には、浅野総一郎による工業地帯の造成のための埋立事業が始まっています。鶴見は、京浜工業地帯のまちとして発展してきました。",
          },
          {
            type: "p",
            text: "同じ区プランは、平成4年（1992年）からの推移で、区の住宅系の土地利用が約120万㎡増えたことを示しています。工業・供給処理施設の用地は、約35万㎡減りました。区の北東部では、工業系の土地利用が、住宅や商業の土地利用へ変わっています。住宅のうち、2001年以降に建てられたものは46.3％です（令和5年住宅・土地統計調査）。",
          },
          {
            type: "p",
            text: "マンションの給湯器は、玄関の横の扉の中（パイプスペース）か、廊下やベランダの壁に付いていることが多いです。替えられるのは、その場所の寸法と排気の形に合う機種です。いまの給湯器の型番が分かれば、同じ場所に収まる機種をお調べします。",
          },
          { type: "links", items: [{ href: "/guide/apartment", label: "マンションの給湯器交換で確かめること", note: "扉の中の寸法・管理規約・ドレン排水" }] },
        ],
      },
      {
        id: "hills",
        heading: "丘陵部と川沿いの、細い道の住宅地",
        blocks: [
          {
            type: "p",
            text: "区プランは、丘陵部や川沿いの一部の住宅地は、道路が狭く、老朽化した木造住宅が密集している、と書いています。潮田などの地域では、潮風大通りの西側に、戦災を免れた街並みが残り、行き止まりの路地が多いとも書かれています。区の最高地は馬場の海抜47.2メートルで、低地には海抜0メートルの地域が複数あります（鶴見区防災計画）。",
          },
          {
            type: "p",
            text: "路地の奥の家では、作業車を止める場所から、機器を手で運ぶことになります。運ぶ道筋と、給湯器を置く場所のまわりの広さを、現地調査で確かめてから、工事の段取りをお伝えします。",
          },
        ],
      },
      {
        id: "sea",
        heading: "東京湾に面した区の、屋外の給湯器",
        blocks: [
          {
            type: "p",
            text: "鶴見区のあらましでは、臨海部は工業地帯、中心部は商業・住宅地域が主体とされています。海の近くの屋外に機器を置く場合に備えて、メーカーは、潮風によるさびに強い「耐塩害仕様」の機種を用意しています。どの仕様が要るかは、海からの距離などの条件で、メーカーごとに目安が決められています。お住まいの場所に合う仕様を、機種を選ぶときに確かめます。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "鶴見区の新しいマンションで、初めて給湯器を替えます。何を用意すればよいですか。",
        a: "いまの給湯器の型番のシール（銘板）と、本体の全体の写真があれば、同じ場所に収まる機種をお調べできます。あわせて、マンションの管理規約で、工事の届け出や作業の時間が決められていないかを確かめてください。",
      },
      {
        q: "鶴見区から依頼すると、現地調査に来てもらえますか。",
        a: "伺います。鶴見区からのご相談もお受けしています。お見積もりのご依頼のあと、現地調査の日程をご相談します。お見積もりと現地調査は無料です。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 鶴見区プラン「鶴見区のまちづくり」第2章 現況と課題", url: "https://www.city.yokohama.lg.jp/tsurumi/kurashi/machizukuri_kankyo/machizukuri/tsurumiplan2018.files/0060_20200122.pdf" },
      { label: "横浜市都市計画マスタープラン 鶴見区プラン「鶴見区のまちづくり」第5章 地域別の方針", url: "https://www.city.yokohama.lg.jp/tsurumi/kurashi/machizukuri_kankyo/machizukuri/tsurumiplan2018.files/0064_20200122.pdf" },
      { label: "鶴見区防災計画（風水害対策編）第1章 総則", url: "https://www.city.yokohama.lg.jp/tsurumi/bosai_bohan/saigai/taisaku/husuigaitaisaku.files/0036_20200915.pdf" },
      { label: "鶴見区「鶴見区のあらまし」", url: "https://www.city.yokohama.lg.jp/tsurumi/shokai/gaiyo/aramashi.html" },
    ],
    productFocus: { housing: "apartment" },
    nearby: ["kanagawa", "kohoku"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "kanagawa",
    name: "横浜市神奈川区",
    shortName: "神奈川区",
    kind: "ward",
    priority: "B",
    title: "神奈川区の給湯器交換｜賃貸の住まいと坂の多い住宅地で確かめること",
    h1: "神奈川区の給湯器交換",
    description:
      "横浜市神奈川区の給湯器交換。住宅の47.8％が借家で、横浜市全体の37.1％を大きく上回る神奈川区で、賃貸の住まい、坂と細い道の多い内陸部の一戸建て、片倉台などの団地で、給湯器を替えるときの確認点をまとめました。",
    lead: "神奈川区は、海に面した臨海部、坂道の多い内陸部、緑や農地の残る丘陵部の3つの地域に分けられる区です（区プラン）。住宅の73.0％が共同住宅で、借家が47.8％と、持ち家の46.8％を上回ります（令和5年住宅・土地統計調査）。",
    keyword: "神奈川区 給湯器交換",
    secondaryKeywords: ["神奈川区 給湯器", "横浜市神奈川区 給湯器", "東神奈川 給湯器"],
    publishedAt: D2,
    updatedAt: "2026-12-15", // 賃貸集合給湯省エネ2026事業の受付の終了を反映
    stats: {
      population: 254307,
      households: 137460,
      areaKm2: 23.73,
      detachedPercent: 25.6,
      apartmentPercent: 73.0,
      sixStoryPercent: 41.6,
      upTo1980Percent: 15.4,
      from2001Percent: 44.0,
      ownedPercent: 46.8,
      solarPercent: 1.6,
    },
    stations: ["東神奈川駅・新子安駅・大口駅（JR）", "反町駅・東白楽駅・白楽駅（東急東横線）", "神奈川駅・京急東神奈川駅・神奈川新町駅・子安駅・京急新子安駅（京急線）", "三ッ沢下町駅・三ッ沢上町駅・片倉町駅（市営地下鉄ブルーライン）", "羽沢横浜国大駅（相鉄線）"],
    adjacentToTotsuka: false,
    coastal: true,
    sections: [
      {
        id: "rental",
        heading: "借家の多い区の、給湯器の交換",
        blocks: [
          {
            type: "p",
            text: "区プランによると、近年は都心回帰の影響を受けて、各駅の周辺を中心に集合住宅の建設などが進んでいます。沿岸の工場や事業所の跡地などでも、新たな開発が行われています。神奈川区の住宅のうち、借家は47.8％です（令和5年住宅・土地統計調査）。",
          },
          {
            type: "p",
            text: "給湯器は建物の設備なので、借りている住まいでは、交換の判断と費用の負担は、貸主か管理会社が行うのが通常です。調子が悪いときは、まず貸主か管理会社にご連絡ください（[連絡の順番と費用の負担](/guide/rental)）。貸主・管理会社からのご依頼もお受けしています。",
          },
          {
            type: "p",
            text: "賃貸の集合住宅の給湯器を、オーナーなどが従来型からエコジョーズに替える工事は、国の賃貸集合給湯省エネ2026事業の対象でした。この事業は、{{chintaiClosedAt}}に予算の上限に達し、受付を終了しました（{{chintaiStatusVerifiedAt}}に公式ページで確認）。",
          },
          { type: "links", items: [{ href: "/subsidy/mirai-eco-jutaku", label: "エコジョーズを対象にした国の制度", note: "断熱の改修と一緒に替える場合の制度と、受付を終えた賃貸の集合住宅向けの制度" }] },
        ],
      },
      {
        id: "inland",
        heading: "坂と細い道の多い、内陸部の住宅地",
        blocks: [
          {
            type: "p",
            text: "区プランによると、関東大震災のあと、震災復興の住宅地が区の内陸に広がりました。昭和の初めに開通した東急東横線などとあいまって、駅の周りに住宅地ができていきました。戦後の内陸部は、一部の団地開発を除いて小規模な開発が多く、道路の狭い住宅地が多くできた、と書かれています。",
          },
          {
            type: "p",
            text: "区プランは、内陸部や丘陵部を、戸建て住宅を中心とした住宅地としています。内陸部では、斜面の住宅地の高低差や、狭い道路での移動の不便さが課題になっている、とも書かれています。こうした場所では、作業車を止める位置と、機器を運び込む道筋を、工事の日の前に決めておきます。",
          },
        ],
      },
      {
        id: "danchi",
        heading: "片倉台・南神大寺などの団地",
        blocks: [
          {
            type: "p",
            text: "横浜市の資料（市内大規模団地一覧）には、神奈川区の団地が3つ載っています。片倉台（1968年・分譲）、宮向・西管田（1971年・分譲と賃貸）、南神大寺（1974年・賃貸）です（年は開発の開始の時期）。",
          },
          {
            type: "p",
            text: "年数のたつ団地では、浴室の中にふろ釜を置く形（バランス釜）や、壁を貫いて取り付ける形の給湯器が使われていることがあります。設置の形を替えられるかは、建物の構造と、管理組合の決まりで変わります。分譲の住戸は管理組合に、賃貸の住戸は管理する窓口に、先にご確認ください。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "神奈川区の賃貸アパートのオーナーです。入居者の給湯器を、エコジョーズに替えられますか。",
        a: "ドレン水の流し先が取れれば替えられます。既築の集合住宅では、排水の経路が取れずにエコジョーズを置けない場合もあるため（リンナイ）、建物ごとに確かめます。オーナー向けの国の賃貸集合給湯省エネ2026事業は、{{chintaiClosedAt}}に予算の上限に達し、受付を終了しました。ほかに使える制度があるかは、公式の情報で確かめてからお伝えします。",
      },
      {
        q: "片倉台の分譲の団地で、管理組合に給湯器の機種の決まりがあります。決まりに合う機種を探してもらえますか。",
        a: "お調べします。管理組合の決まり（機器の種類・排気の向き・号数など）と、いまの給湯器の型番をお知らせください。決まりに合う機種の中から、設置の場所に収まるものをご提案します。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 神奈川区プラン「神奈川区まちづくりプラン」第1章 まちづくりの目標", url: "https://www.city.yokohama.lg.jp/kanagawa/kurashi/machizukuri_kankyo/machizukuri/plan.files/0032_20190318.pdf" },
      { label: "横浜市都市計画マスタープラン 神奈川区プラン「神奈川区まちづくりプラン」第2章 分野別整備方針", url: "https://www.city.yokohama.lg.jp/kanagawa/kurashi/machizukuri_kankyo/machizukuri/plan.files/0019_20190318.pdf" },
      { label: "横浜市都市計画マスタープラン 神奈川区プラン「神奈川区まちづくりプラン」第3章 地域別整備方針", url: "https://www.city.yokohama.lg.jp/kanagawa/kurashi/machizukuri_kankyo/machizukuri/plan.files/0020_20190318.pdf" },
      DANCHI_LIST,
    ],
    productFocus: { housing: "apartment" },
    nearby: ["tsurumi", "kohoku", "nishi", "hodogaya", "midori"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "nishi",
    name: "横浜市西区",
    shortName: "西区",
    kind: "ward",
    priority: "B",
    title: "西区の給湯器交換｜横浜駅・みなとみらいのマンションと丘の住宅地",
    h1: "西区の給湯器交換",
    description:
      "横浜市西区の給湯器交換。住宅の79.3％が共同住宅で、共同住宅の7割以上が6階建て以上の西区で、横浜駅・みなとみらいのマンションと、坂や階段の多い丘陵部の住宅の給湯器を替えるときの確認点をまとめました。",
    lead: "西区は、面積・人口ともに横浜市の18区でもっとも小さな区です。住宅の79.3％が共同住宅で、共同住宅のうち6階建て以上が71.8％を占めます（令和5年住宅・土地統計調査）。南北の丘陵部には、木造住宅が密集した古くからの住宅地も多くあります（区プラン）。",
    keyword: "西区 給湯器交換",
    secondaryKeywords: ["西区 給湯器", "横浜市西区 給湯器", "みなとみらい 給湯器"],
    publishedAt: D2,
    updatedAt: D2,
    stats: {
      population: 108687,
      households: 61965,
      areaKm2: 7.03,
      detachedPercent: 19.6,
      apartmentPercent: 79.3,
      sixStoryPercent: 71.8,
      upTo1980Percent: 10.1,
      from2001Percent: 50.4,
      ownedPercent: 49.9,
      solarPercent: 0.9,
    },
    stations: ["横浜駅（JR・京急本線・相鉄本線・東急東横線・みなとみらい線・市営地下鉄ブルーライン）", "みなとみらい駅・新高島駅（みなとみらい線）", "戸部駅（京急本線）", "平沼橋駅・西横浜駅（相鉄本線）", "高島町駅（市営地下鉄ブルーライン）"],
    adjacentToTotsuka: false,
    coastal: true,
    sections: [
      {
        id: "mansion",
        heading: "横浜駅とみなとみらいの周りのマンション",
        blocks: [
          {
            type: "p",
            text: "西区プランは、区の地形を3つに分けています。帷子川の河口部に広がる平地部、南北の丘陵部、そして埋立てなどで発展した臨海部（横浜駅周辺とみなとみらい21地区）です。平地部では近年、共同住宅の立地が進み、みなとみらい21地区には高層の共同住宅も建っています。",
          },
          {
            type: "p",
            text: "西区の住宅のうち、2001年以降に建てられたものは50.4％です（令和5年住宅・土地統計調査）。マンションの給湯器は、玄関の横の扉の中（パイプスペース）か、廊下やベランダの壁に付いていることが多いです。替えられるのは、その場所の寸法と排気の形に合う機種です。管理規約で、工事の届け出や作業の時間が決められていることもあります。",
          },
          { type: "links", items: [{ href: "/guide/installation-types", label: "給湯器の設置タイプの見分け方", note: "パイプスペース・壁掛・据置" }] },
        ],
      },
      {
        id: "hills",
        heading: "坂と階段の多い、丘陵部の住宅地",
        blocks: [
          {
            type: "p",
            text: "区プランによると、南北の丘陵部は、おおむね海抜20メートル以上の地域です。都心に近い住宅地として早くから市街化が進み、木造住宅が密集した古くからの住宅地が今も多くみられます。南部の丘陵部は、斜面に沿って戸建て住宅が建ち並び、坂道や階段が多いうえに道も狭い、とも書かれています。",
          },
          {
            type: "p",
            text: "こうした住宅地では、作業車を止める場所から家まで、機器を手で運ぶことになります。壁掛のガス給湯器は人の手で運べる大きさですが、エコキュートのタンクは背が高く大きいので、階段や細い通路を通れるかを、現地調査で先に確かめます。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "みなとみらいの高層マンションです。給湯器を替える前に、管理会社に確かめることはありますか。",
        a: "管理規約で、工事の届け出や作業の時間、使える機器の種類が決められていることがあります。先に管理会社か管理組合にご確認ください。当社からも、工事に必要な書類の内容をご説明します。",
      },
      {
        q: "西区の丘陵部の家で、家の前の道が狭く、階段もあります。エコキュートに替えられますか。",
        a: "タンクを運び込める道筋があり、置き場所・基礎・単相200Vの電源がそろえば替えられます。階段や細い通路を通れないときは、同じ形のガス給湯器への交換や、タンクの小さいハイブリッド給湯器を考えます。現地調査で確かめてからお答えします。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 西区プラン「西区まちづくり方針」第1章 まちづくりの目標", url: "https://www.city.yokohama.lg.jp/nishi/kurashi/machizukuri_kankyo/machizukuri/toshimasu.files/0005_20181107.pdf" },
      { label: "横浜市都市計画マスタープラン 西区プラン「西区まちづくり方針」第3章 地区別方針", url: "https://www.city.yokohama.lg.jp/nishi/kurashi/machizukuri_kankyo/machizukuri/toshimasu.files/0007_20181107.pdf" },
      { label: "西区っていいね！データでみる西区 令和8年（2026年）版", url: "https://www.city.yokohama.lg.jp/nishi/kusei/tokei/tokeijoho/hakusho.files/0051_20260430.pdf" },
    ],
    productFocus: { housing: "apartment" },
    nearby: ["kanagawa", "hodogaya", "minami", "naka"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "naka",
    name: "横浜市中区",
    shortName: "中区",
    kind: "ward",
    priority: "B",
    title: "中区の給湯器交換｜関内・山手・本牧の住まいで確かめること",
    h1: "中区の給湯器交換",
    description:
      "横浜市中区の給湯器交換。共同住宅のうち6階建て以上が73.2％、1世帯あたりの人数が18区でもっとも少ない中区で、関内・関外のマンション、山手・本牧・根岸の丘陵地、海に近い場所での確認点をまとめました。",
    lead: "中区は、北・東・南の三方が海に面した区です。関内・関外などの埋立地の低地と、野毛山・山手・根岸などの台地状の丘陵地からなります（区プラン）。住宅の78.5％が共同住宅で、共同住宅のうち6階建て以上が73.2％を占めます（令和5年住宅・土地統計調査）。",
    keyword: "中区 給湯器交換",
    secondaryKeywords: ["中区 給湯器", "横浜市中区 給湯器", "本牧 給湯器"],
    publishedAt: D2,
    updatedAt: D2,
    stats: {
      population: 154572,
      households: 90841,
      areaKm2: 22.01,
      detachedPercent: 20.2,
      apartmentPercent: 78.5,
      sixStoryPercent: 73.2,
      upTo1980Percent: 12.3,
      from2001Percent: 49.4,
      ownedPercent: 49.0,
      solarPercent: 1.0,
    },
    stations: ["桜木町駅・関内駅（JR根岸線・市営地下鉄ブルーライン）", "石川町駅・山手駅（JR根岸線）", "馬車道駅・日本大通り駅・元町・中華街駅（みなとみらい線）", "伊勢佐木長者町駅（市営地下鉄ブルーライン）", "日ノ出町駅（京急本線）"],
    adjacentToTotsuka: false,
    coastal: true,
    sections: [
      {
        id: "mansion",
        heading: "関内・関外のマンションと、ひとり暮らしの住まい",
        blocks: [
          {
            type: "p",
            text: "中区プランによると、都心部では交通の便がよいため集合住宅の立地が増え、関内・関外に建つ集合住宅の棟数は増え続けています。中区の1世帯あたりの人数は1.70人で、18区でもっとも少なく（横浜市の推計人口）、借家の割合は45.6％です（令和5年住宅・土地統計調査）。",
          },
          {
            type: "p",
            text: "給湯器の号数は、家族の人数と、同時にお湯を使う場所の数で決めます。リンナイの目安では、ひとり暮らしは16号、2人家族は20号です。マンションでは、扉の中の寸法と排気の形、ガスの配管で選べる号数が決まるので、いまの給湯器の型番から、収まる機種をお調べします。借りている住まいは、まず貸主か管理会社にご連絡ください。",
          },
          { type: "links", items: [{ href: "/guide/capacity", label: "給湯器の号数の選び方", note: "16号・20号・24号の違い" }] },
        ],
      },
      {
        id: "hills",
        heading: "山手・本牧・根岸の丘陵地と、細い道",
        blocks: [
          {
            type: "p",
            text: "区プランは、中区の台地状の丘陵地を、野毛山・伊勢山、山手台地、根岸台地の3つに分けています。山手・本牧・根岸には、一戸建てなどの住宅と集合住宅が多く分布しています。幅4メートル未満の狭い道路は丘陵地に多く、丘陵地を中心とした一部の地域では、道路が狭く古い木造住宅が密集している、とも書かれています。",
          },
          {
            type: "p",
            text: "坂の上や細い道の奥の家では、作業車を止める場所と、機器を運ぶ道筋を先に決めます。据置の給湯器やエコキュートのタンクは、通路の幅と段差で運び込めるかが決まるので、現地調査で確かめます。",
          },
        ],
      },
      {
        id: "sea",
        heading: "三方が海に面した区の、屋外の給湯器",
        blocks: [
          {
            type: "p",
            text: "海の近くの屋外に機器を置く場合に備えて、メーカーは、潮風によるさびに強い「耐塩害仕様」の機種を用意しています。どの仕様が要るかは、海からの距離や、潮風が直接当たるかどうかで、メーカーごとに目安が決められています。マンションでは、ベランダや廊下など、給湯器を置く場所の向きも合わせて伺います。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "関内のマンションで、ひとり暮らしです。給湯器の号数を小さくできますか。",
        a: "扉の中の寸法と排気の形、ガスの配管が合えば、小さい号数の機種も選べます。リンナイの目安では、ひとり暮らしは16号です。シャワーと台所を同時に使うことが多い場合は、いまと同じ号数のほうが使いやすいこともあります。",
      },
      {
        q: "中区の海に近いマンションで、給湯器はベランダにあります。潮風への備えは要りますか。",
        a: "メーカーは、潮風によるさびに備えた耐塩害仕様の機種を用意しています。要るかどうかの目安は、海からの距離や潮風の当たり方で、メーカーごとに決められています。ベランダの向きと、海からの距離を伺ってから、お答えします。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 中区プラン「中区まちづくり方針」第1章 まちづくりの現状と今後の目標", url: "https://www.city.yokohama.lg.jp/naka/kurashi/machizukuri_kankyo/machizukuri/10toshimasu.files/0049_20200319.pdf" },
      { label: "横浜市都市計画マスタープラン 中区プラン「中区まちづくり方針」第2章 分野別方針", url: "https://www.city.yokohama.lg.jp/naka/kurashi/machizukuri_kankyo/machizukuri/10toshimasu.files/0057_20200324.pdf" },
    ],
    productFocus: { housing: "apartment" },
    nearby: ["nishi", "minami", "isogo"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "kohoku",
    name: "横浜市港北区",
    shortName: "港北区",
    kind: "ward",
    priority: "B",
    title: "港北区の給湯器交換｜日吉・綱島・新横浜の住まいで確かめること",
    h1: "港北区の給湯器交換",
    description:
      "横浜市港北区の給湯器交換。人口・世帯数ともに18区でもっとも多い港北区で、東横線沿いの古くからの住宅地、工場や大学のグラウンドの跡地に建った集合住宅、坂の多い丘の住宅で、給湯器を替えるときの確認点をまとめました。",
    lead: "港北区は、人口・世帯数ともに横浜市の18区でもっとも多い区です。明治41年にいまのJR横浜線、大正15年にいまの東急東横線が開通し、横浜市の内陸部ではいち早く市街化が始まりました（港北区の歴史概要）。住宅の71.7％が共同住宅です（令和5年住宅・土地統計調査）。",
    keyword: "港北区 給湯器交換",
    secondaryKeywords: ["港北区 給湯器", "横浜市港北区 給湯器", "日吉 給湯器"],
    publishedAt: D2,
    updatedAt: D2,
    stats: {
      population: 365647,
      households: 183010,
      areaKm2: 31.4,
      detachedPercent: 26.2,
      apartmentPercent: 71.7,
      sixStoryPercent: 38.4,
      upTo1980Percent: 12.1,
      from2001Percent: 45.7,
      ownedPercent: 48.5,
      solarPercent: 1.9,
    },
    stations: ["日吉駅・綱島駅・大倉山駅・菊名駅・妙蓮寺駅（東急東横線）", "新横浜駅（JR横浜線・東海道新幹線・市営地下鉄ブルーライン・相鉄・東急新横浜線）", "菊名駅・小机駅（JR横浜線）", "新綱島駅（東急新横浜線）", "日吉本町駅・高田駅（市営地下鉄グリーンライン）"],
    adjacentToTotsuka: false,
    coastal: false,
    sections: [
      {
        id: "town",
        heading: "東横線沿いの住宅地と、跡地に建った集合住宅",
        blocks: [
          {
            type: "p",
            text: "港北区プランによると、東急東横線沿線の開発にともない、大曽根・大倉山・菊名は同じ時期に市街化が進みました。昭和40年ごろまでには、すでに住宅地としての性格が強くなっています。区でもっとも割合の高い土地利用である住宅地は、主に日吉駅と綱島駅の間の西側一帯に広がっています。",
          },
          {
            type: "p",
            text: "区プランは、大倉山の準工業地域の多くが中層の集合住宅地になったこと、綱島の西部で大学のグラウンドの跡地が大規模な集合住宅に変わったことも書いています。横浜市の団地の一覧には、大倉山ハイム（1978年・分譲）が載っています（年は開発の開始の時期）。",
          },
          {
            type: "p",
            text: "古くからの一戸建てと、新しい集合住宅とでは、給湯器の設置の形が違います。型番のシールと、設置の場所の写真をお送りいただければ、同じ場所に収まる機種をお調べします。",
          },
          { type: "links", items: [{ href: "/guide/model-label", label: "型番の調べ方", note: "本体のシール（銘板）の場所と読み方" }] },
        ],
      },
      {
        id: "slope",
        heading: "鶴見川沿いの平地と、坂の多い丘",
        blocks: [
          {
            type: "p",
            text: "区プランによると、区の中央では鶴見川が西から東へ大きく蛇行して流れ、その蛇行が低地に平地部をつくりました。鶴見川へ合流する矢上川・早渕川・鳥山川などの支流が台地を浸食し、丘陵地ができています。区内には、急な坂などで行き来しにくい地域も一部残っている、とも書かれています。",
          },
          {
            type: "p",
            text: "丘の上の家や坂の途中の家では、作業車を止める場所と、機器を運ぶ距離で、工事の段取りが変わります。エコキュートやハイブリッド給湯器に替える場合は、タンクを置く地面と、運び込む道筋を現地調査で確かめます。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "大倉山の築年数の古い一戸建てです。給湯器と一緒に、配管も替えたほうがよいですか。",
        a: "いまの配管の状態によります。給湯器を外したときに、つなぎの部分の配管や保温材が傷んでいれば、その部分を交換します。必要な工事は、現地調査で確かめてからお見積もりに含めます。",
      },
      {
        q: "港北区の一戸建てで、いまは追いだきのできない給湯器です。追いだきのできる機種に替えられますか。",
        a: "替えられることがあります。追いだきは、浴槽と給湯器のあいだでお湯を循環させる仕組みなので、浴槽に循環口が無ければ、その工事も要ります。循環口の穴が1つか2つかで、選ぶ機種のタイプも変わるため、現地調査で浴槽と配管を確かめます。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 港北区プラン（平成27年3月改定）", url: "https://www.city.yokohama.lg.jp/kohoku/kurashi/machizukuri_kankyo/machizukuri/hajimeni.files/0071_20190220.pdf" },
      { label: "港北区「港北区の歴史概要」", url: "https://www.city.yokohama.lg.jp/kohoku/shokai/rekishi/rekisigaiyou.html" },
      { label: "港北区「港北区の位置・地勢」", url: "https://www.city.yokohama.lg.jp/kohoku/kusei/tokei/tokeijoho/tokei_chisei.html" },
      DANCHI_LIST,
    ],
    productFocus: { housing: "apartment" },
    nearby: ["tsurumi", "kanagawa", "tsuzuki", "midori"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "midori",
    name: "横浜市緑区",
    shortName: "緑区",
    kind: "ward",
    priority: "B",
    title: "緑区の給湯器交換｜丘陵の住宅地と、霧が丘・竹山などの団地",
    h1: "緑区の給湯器交換",
    description:
      "横浜市緑区の給湯器交換。鶴見川と恩田川に沿って東西に細長い緑区で、昭和30〜50年代に開発された丘陵の住宅地、霧が丘・竹山などの団地、坂の多い住宅地で、給湯器を替えるときの確認点をまとめました。",
    lead: "緑区は、鶴見川とその支流の恩田川に沿って、東西に細長く広がる区です。緑被率（区の面積に対する緑地の割合）は40.6％で、18区でもっとも高い数値です（令和元年度調査。緑区防災計画）。丘陵地には、昭和30年代から開発された住宅地が広がっています。",
    keyword: "緑区 給湯器交換",
    secondaryKeywords: ["緑区 給湯器", "横浜市緑区 給湯器", "長津田 給湯器"],
    publishedAt: D2,
    updatedAt: D2,
    stats: {
      population: 180137,
      households: 81609,
      areaKm2: 25.51,
      detachedPercent: 34.5,
      apartmentPercent: 63.4,
      sixStoryPercent: 37.5,
      upTo1980Percent: 14.6,
      from2001Percent: 40.1,
      ownedPercent: 58.3,
      solarPercent: 2.6,
    },
    stations: ["長津田駅・十日市場駅・中山駅・鴨居駅（JR横浜線）", "長津田駅（東急田園都市線・こどもの国線）", "中山駅（市営地下鉄グリーンライン）"],
    adjacentToTotsuka: false,
    coastal: false,
    sections: [
      {
        id: "town",
        heading: "昭和30〜50年代に開発された、丘陵の住宅地",
        blocks: [
          {
            type: "p",
            text: "緑区プランによると、明治41年（1908年）に、いまのJR横浜線が開通したのをきっかけに、緑区の都市形成が始まりました。昭和30年代には丘陵地が造成されて中小規模の団地開発が始まり、昭和40年代には大規模な土地区画整理事業などで、住宅市街地がさらに広がりました。",
          },
          {
            type: "p",
            text: "区プランは、昭和30〜50年代に開発された住宅地として、東本郷・竹山・白山・山下みどり台・霧が丘・いぶき野などを挙げています。こうした地域では、戸建て住宅は建て替えの時期を迎え、集合住宅ではバリアフリー化や設備の更新が課題になる、と書かれています（平成26年の区プランの時点）。年数のたつ住まいの給湯器は、後継の機種に替えるのが基本です。設置の形・号数・機能が同じ機種を選べば、多くの場合、同じ場所に取り付けられます。",
          },
          { type: "links", items: [{ href: "/guide/model-label", label: "型番と製造年の調べ方", note: "本体のシール（銘板）の場所" }] },
        ],
      },
      {
        id: "danchi",
        heading: "霧が丘・竹山・南長津田の団地",
        blocks: [
          {
            type: "p",
            text: "横浜市の資料（市内大規模団地一覧）には、緑区の団地が3つ載っています。竹山（1971年・分譲）、南長津田（1971年・分譲）、霧が丘グリーンタウン（1977年・分譲と賃貸）です（年は開発の開始の時期）。区プランは、団地では建物の老朽化と入居者の高齢化があわせて進み、エレベーターのない中層住宅では高齢者が住みづらくなっている、と書いています。",
          },
          {
            type: "p",
            text: "エレベーターのない住棟でも、壁掛のガス給湯器は、人の手で階段を運んで交換できることが多いです。分譲の住戸は管理組合の規約を、賃貸の住戸は管理する窓口を、先にご確認ください。",
          },
        ],
      },
      {
        id: "slope",
        heading: "谷戸の刻まれた丘陵地と、坂道",
        blocks: [
          {
            type: "p",
            text: "区プランによると、緑区は、鶴見川に流れ込む短い支流の流域の丘陵地と、鶴見川が流れる低地からなります。丘陵地には、谷戸と呼ばれる谷や沢が南北にいくつも刻まれています。丘陵地の住宅地の一部には、急な坂道がある地区があるとも書かれています。",
          },
          {
            type: "p",
            text: "坂の上の家では、作業車を止める場所から設置の場所までの距離と段差で、工事の段取りが変わります。エコキュートやハイブリッド給湯器に替える場合は、タンクを運び込む道筋も、現地調査で確かめます。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "緑区の団地の4階で、エレベーターがありません。給湯器を交換できますか。",
        a: "壁掛のガス給湯器は、人の手で階段を運んで交換できることが多いです。分譲の住戸は、管理組合の規約で工事の届け出や作業の時間が決められていることがあるので、先にご確認ください。賃貸の住戸は、管理する窓口へのご連絡が先になります。",
      },
      {
        q: "緑区の分譲の団地で、浴室にバランス釜があります。給湯器に替えられますか。",
        a: "バランス形のふろがまからは、壁を貫いて取り付ける形の給湯器に替えられる場合があります。替えられるかは、建物の構造と管理組合の決まりで変わるので、先に管理組合にご確認ください。現地調査で、壁と配管の状態を確かめます。",
      },
    ],
    sources: [
      { label: "緑区まちづくり計画（横浜市都市計画マスタープラン 緑区プラン）1-1 緑区の成り立ちと現在の様子", url: "https://www.city.yokohama.lg.jp/midori/kurashi/machizukuri_kankyo/machizukuri/keikaku/machizukuri/1-naritachi/kaitei1-1.html" },
      { label: "緑区まちづくり計画「改定に際して」", url: "https://www.city.yokohama.lg.jp/midori/kurashi/machizukuri_kankyo/machizukuri/keikaku/machizukuri/kaitei0-2.html" },
      { label: "緑区まちづくり計画 2-2-1 市街地整備の方針", url: "https://www.city.yokohama.lg.jp/midori/kurashi/machizukuri_kankyo/machizukuri/keikaku/machizukuri/2-plan/kaitei2-2-1.html" },
      { label: "緑区まちづくり計画 2-2-2 交通施設整備の方針", url: "https://www.city.yokohama.lg.jp/midori/kurashi/machizukuri_kankyo/machizukuri/keikaku/machizukuri/2-plan/kaitei2-2-2.html" },
      { label: "緑区防災計画（震災対策編）令和4年度版", url: "https://www.city.yokohama.lg.jp/midori/bosai_bohan/saigai/so-1-bousai10.files/0009_20220802.pdf" },
      DANCHI_LIST,
    ],
    productFocus: {},
    nearby: ["aoba", "tsuzuki", "kohoku", "kanagawa", "hodogaya", "asahi", "seya"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "aoba",
    name: "横浜市青葉区",
    shortName: "青葉区",
    kind: "ward",
    priority: "B",
    title: "青葉区の給湯器交換｜田園都市線沿線の住宅地と大規模団地",
    h1: "青葉区の給湯器交換",
    description:
      "横浜市青葉区の給湯器交換。東急田園都市線の開通を機に、計画的な開発で住宅地が広がった青葉区で、一戸建てのエコキュート・ハイブリッド給湯器への切り替え、築30年を超える大規模団地、坂の多い住宅地での確認点をまとめました。",
    lead: "青葉区は、昭和41年の東急田園都市線の開通をきっかけに、駅の周りから宅地開発が進んだ区です。区プランによると、市街化区域の約9割が土地区画整理事業などの計画的な開発で市街化され、低層住宅を中心とした住宅街が広がっています。",
    keyword: "青葉区 給湯器交換",
    secondaryKeywords: ["青葉区 給湯器", "横浜市青葉区 給湯器", "たまプラーザ 給湯器"],
    publishedAt: D2,
    updatedAt: D2,
    stats: {
      population: 306815,
      households: 136577,
      areaKm2: 35.22,
      detachedPercent: 39.4,
      apartmentPercent: 58.7,
      sixStoryPercent: 31.7,
      upTo1980Percent: 15.3,
      from2001Percent: 38.0,
      ownedPercent: 58.6,
      solarPercent: 2.4,
    },
    stations: ["たまプラーザ駅・あざみ野駅・江田駅・市が尾駅・藤が丘駅・青葉台駅・田奈駅（東急田園都市線）", "あざみ野駅（市営地下鉄ブルーライン）", "恩田駅・こどもの国駅（こどもの国線）"],
    adjacentToTotsuka: false,
    coastal: false,
    sections: [
      {
        id: "town",
        heading: "田園都市線の駅ごとに開発された住宅地",
        blocks: [
          {
            type: "p",
            text: "青葉区プランによると、青葉区のまちは、昭和41年の東急田園都市線（溝の口〜長津田）の開通を契機に形成されました。まず青葉台駅の周辺で、続いて各駅の周辺で宅地開発が進みました。土地区画整理事業による大規模な宅地開発は、平成8年におおむね完了しました。",
          },
          {
            type: "p",
            text: "区プランには、昭和30〜40年代に開発された住宅地では、住宅の老朽化にともなって建て替えなどが生じている、とも書かれています。青葉区の住宅は、一戸建てが39.4％です（令和5年住宅・土地統計調査）。一戸建ての屋外の給湯器は、置き場所に余裕があれば、エコキュートやハイブリッド給湯器への切り替えも考えられます。",
          },
          { type: "links", items: [{ href: "/hybrid", label: "ハイブリッド給湯器の仕組みと置き場所", note: "エコキュートより小さいタンクで置ける" }] },
        ],
      },
      {
        id: "slope",
        heading: "「丘の横浜」の坂道と、運び込む道筋",
        blocks: [
          {
            type: "p",
            text: "青葉区の位置・地勢には、「丘の横浜」と呼ばれるとおり丘陵が多い、とあります。区プランによると、区内の土地は起伏が多く、最高地点と最低地点の標高差は約80メートルです。",
          },
          {
            type: "p",
            text: "坂の上の家で、エコキュートやハイブリッド給湯器に替える場合は、タンクを運び込む道筋と、置き場所の地面が平らかどうかを、現地調査で確かめます。壁掛のガス給湯器を同じ形の機種に替える場合は、多くの場合、人の手で運べます。",
          },
        ],
      },
      {
        id: "danchi",
        heading: "すすき野・鴨志田・奈良などの大規模団地",
        blocks: [
          {
            type: "table",
            caption: "青葉区の大規模団地（横浜市の資料《市内大規模団地一覧》から）",
            head: ["団地", "分譲・賃貸", "開発の開始の時期"],
            rows: [
              ["公団たまプラーザ", "分譲", "1968年"],
              ["奈良北", "賃貸", "1971年"],
              ["公団すすき野", "分譲", "1974年"],
              ["公団あざみ野", "分譲", "1982年"],
              ["グリーンヒル鴨志田", "分譲", "1982年"],
            ],
            note: "区プランは、大規模な団地には築30年を超えるものが多い、と書いています（平成29年の区プランの時点）。",
          },
          {
            type: "p",
            text: "分譲の団地で給湯器を替えるときは、管理組合の規約で、機器の種類や排気の向き、工事の届け出が決められていることがあります。賃貸の住戸は、管理する窓口へのご連絡が先になります。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "青葉区の一戸建てで、ハイブリッド給湯器とエコキュートのどちらにするか迷っています。",
        a: "置き場所の広さと、ガスを残すかどうかで考えます。ハイブリッド給湯器は、エコキュートよりタンクが小さく、置き場所が小さくて済みます。エコキュートは、タンクとヒートポンプの置き場所、基礎、単相200Vの電源が要ります。現地調査で置き場所を確かめてから、両方のお見積もりをお出しできます。",
      },
      {
        q: "すすき野の分譲の団地です。給湯器を替えるとき、何を確かめればよいですか。",
        a: "管理組合の規約で、機器の種類や排気の向き、工事の届け出と作業の時間が決められていないかを、先に確かめてください。あわせて、いまの給湯器の型番のシールと、設置の場所の写真をお送りいただければ、同じ場所に収まる機種をお調べします。",
      },
    ],
    sources: [
      { label: "横浜市都市計画マスタープラン 青葉区プラン「青葉区まちづくり指針」第1章 青葉区のまちづくり", url: "https://www.city.yokohama.lg.jp/aoba/kurashi/machizukuri_kankyo/machizukuri/toshi.files/h29kumasu_1.pdf" },
      { label: "青葉区「位置・地勢」", url: "https://www.city.yokohama.lg.jp/aoba/shokai/gaiyo/location.html" },
      DANCHI_LIST,
    ],
    productFocus: {},
    nearby: ["midori", "tsuzuki"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "tsuzuki",
    name: "横浜市都筑区",
    shortName: "都筑区",
    kind: "ward",
    priority: "B",
    title: "都筑区の給湯器交換｜港北ニュータウンの集合住宅とテラスハウス",
    h1: "都筑区の給湯器交換",
    description:
      "横浜市都筑区の給湯器交換。区の約半分を港北ニュータウンが占め、長屋建て（テラスハウスなど）の割合が18区でもっとも高い都筑区で、集合住宅とテラスハウス、家族の多い住まいの給湯器を替えるときの確認点をまとめました。",
    lead: "都筑区は、区の面積の約半分を港北ニュータウンが占める区です（都筑区プラン）。1980年以前に建てられた住宅は6.7％で、18区でもっとも低い割合です（令和5年住宅・土地統計調査）。1世帯あたりの人数は2.39人で、18区でもっとも多くなっています（横浜市の推計人口）。",
    keyword: "都筑区 給湯器交換",
    secondaryKeywords: ["都筑区 給湯器", "横浜市都筑区 給湯器", "港北ニュータウン 給湯器"],
    publishedAt: D2,
    updatedAt: D2,
    stats: {
      population: 213500,
      households: 89451,
      areaKm2: 27.87,
      detachedPercent: 29.6,
      apartmentPercent: 63.4,
      sixStoryPercent: 56.3,
      upTo1980Percent: 6.7,
      from2001Percent: 44.0,
      ownedPercent: 56.5,
      solarPercent: 2.8,
    },
    stations: ["センター北駅・センター南駅（市営地下鉄ブルーライン・グリーンライン）", "仲町台駅・中川駅（市営地下鉄ブルーライン）", "北山田駅・都筑ふれあいの丘駅・川和町駅・東山田駅（市営地下鉄グリーンライン）"],
    adjacentToTotsuka: false,
    coastal: false,
    sections: [
      {
        id: "newtown",
        heading: "港北ニュータウンの集合住宅と、交換の時期",
        blocks: [
          {
            type: "p",
            text: "都筑区プランの年表によると、港北ニュータウンは、1974年に造成工事が始まり、1983年に集合住宅の第1次の入居が始まりました。土地区画整理事業は1996年に完了しています（都筑区の歴史）。台地の部分の土を削って平らにした住宅地には、主に高層の集合住宅が配置されています（都筑区「まちづくり方針の実現」）。",
          },
          {
            type: "p",
            text: "区プランは、集合住宅の建て替えが将来の課題になることを想定しています。横浜市の団地の一覧には、勝田（1967年・賃貸）、かしの木台・しいの木台（1981年・分譲）も載っています（年は開発の開始の時期）。同じ時期に入居が始まった住宅では、給湯器の交換の時期も重なりやすくなります。マンションの給湯器は、扉の中の寸法と排気の形に合う機種を選びます。",
          },
          { type: "links", items: [{ href: "/guide/apartment", label: "マンションの給湯器交換で確かめること", note: "扉の中の寸法・管理規約・ドレン排水" }] },
        ],
      },
      {
        id: "terrace",
        heading: "長屋建て（テラスハウスなど）の割合が18区でもっとも高い",
        blocks: [
          {
            type: "p",
            text: "都筑区の住宅のうち、長屋建ては6.9％で、横浜市全体の1.8％を大きく上回り、18区でもっとも高い割合です（令和5年住宅・土地統計調査）。長屋建ては、2つ以上の住宅を1棟に建て連ね、壁を共にした住宅で、いわゆる「テラスハウス」もここに含まれます（総務省統計局の用語の解説）。",
          },
          {
            type: "p",
            text: "テラスハウスでは、給湯器が建物の外壁に並んで付いていることが多く、となりの住戸の給湯器や窓との位置を確かめて機種を選びます。ノーリツは、燃焼の音と排気がとなりの家の寝室や居間に向くと、トラブルになるおそれがあるとしています。分譲のテラスハウスは、管理組合の決まりも先にご確認ください。",
          },
          { type: "links", items: [{ href: "/guide/installation-types", label: "給湯器の設置タイプと、排気の向き", note: "壁掛・据置・アルコーブ" }] },
        ],
      },
    ],
    faqs: [
      {
        q: "都筑区のテラスハウスです。給湯器がとなりの住戸の給湯器と近い場所にありますが、同じ場所で交換できますか。",
        a: "同じ形の機種に替えるなら、多くの場合は同じ場所に取り付けられます。排気の向きと、まわりの窓やとなりの住戸との位置は、現地調査で確かめます。分譲のテラスハウスでは、管理組合の決まりで、機器の種類や工事の届け出が決められていることもあります。",
      },
      {
        q: "都筑区の一戸建てで、家族が多いです。エコキュートの容量は、どう選べばよいですか。",
        a: "日本冷凍空調工業会は、4人家族なら370Lのタンクが一般的としています。メーカーも容量ごとに人数の目安を示しているので、その目安から選びます。シャワーを長く使う家、来客の多い家、二世帯の家では、ひとつ大きい容量を考えます。",
      },
    ],
    sources: [
      { label: "都筑区まちづくりプラン（横浜市都市計画マスタープラン 都筑区プラン）2章 都筑区の成り立ちと特色", url: "https://www.city.yokohama.lg.jp/tsuzuki/kurashi/machizukuri_kankyo/machizukuri/puran/toshimasu.files/0009_20181109.pdf" },
      { label: "都筑区まちづくりプラン 4章 テーマ別まちづくりの方針", url: "https://www.city.yokohama.lg.jp/tsuzuki/kurashi/machizukuri_kankyo/machizukuri/puran/toshimasu.files/0013_20181109.pdf" },
      { label: "都筑区「都筑区の歴史」", url: "https://www.city.yokohama.lg.jp/tsuzuki/shokai/gaiyo/1-03rekisi.html" },
      { label: "都筑区「まちづくり方針の実現4-2」（港北ニュータウン）", url: "https://www.city.yokohama.lg.jp/tsuzuki/kurashi/machizukuri_kankyo/machizukuri/naritachi/jitsugenshosai/nt-4-2.html" },
      STAT_TERMS,
      DANCHI_LIST,
    ],
    productFocus: {},
    nearby: ["kohoku", "midori", "aoba"],
  },

  /* ------------------------------------------------------------------ */
  /* 横浜市の周辺の市（kind: "neighbor"）。統計は国・県の資料（NEIGHBOR_STAT_SOURCES）、本文は各市の公式の資料 */
  {
    slug: "sagamihara",
    name: "相模原市",
    shortName: "相模原市",
    kind: "neighbor",
    priority: "B",
    title: "相模原市の給湯器交換｜団地・マンションと戸建ての給湯器",
    h1: "相模原市の給湯器交換",
    description:
      "相模原市の給湯器交換。住宅の51.5％が共同住宅で、市内には戸建ての団地を除いて102の住宅団地（30,274戸）があります。団地・マンションと戸建ての給湯器を替えるときの確認点を、市の資料と統計からまとめました。",
    lead: "相模原市は、神奈川県の北西部にある、県内で横浜市に次いで2番目に広い市です。住宅の46.6％が一戸建て、51.5％が共同住宅です（令和5年住宅・土地統計調査）。",
    keyword: "相模原市 給湯器交換",
    secondaryKeywords: ["相模原市 給湯器", "相模原市南区 給湯器", "相模大野 給湯器"],
    publishedAt: D3,
    updatedAt: D3,
    stats: {
      population: 712090,
      households: 347896,
      areaKm2: 328.91,
      detachedPercent: 46.6,
      apartmentPercent: 51.5,
      sixStoryPercent: 31.7,
      upTo1980Percent: 14.3,
      from2001Percent: 38.2,
      ownedPercent: 60.3,
      solarPercent: 3.1,
    },
    statSources: NEIGHBOR_STAT_SOURCES,
    statAsOf: NEIGHBOR_STAT_AS_OF,
    stations: [
      "相模大野駅（小田急小田原線・江ノ島線）",
      "小田急相模原駅（小田急小田原線）・東林間駅（小田急江ノ島線）",
      "橋本駅（JR横浜線・相模線、京王相模原線）",
      "相模原駅・淵野辺駅・古淵駅（JR横浜線）",
      "原当麻駅・下溝駅・相武台下駅（JR相模線）",
    ],
    adjacentToTotsuka: false,
    coastal: false,
    sections: [
      {
        id: "town",
        heading: "相模川の河岸段丘に広がる、住宅都市",
        blocks: [
          {
            type: "p",
            text: "相模原市の都市計画マスタープランは、市域の東部は相模川に沿った3つのなだらかな階段状の河岸段丘からなる、と書いています。市は昭和29年の市制施行のあと、内陸工業都市・住宅都市（ベッドタウン）として発展してきました。",
          },
          {
            type: "p",
            text: "平成22年に指定都市になり、緑区・中央区・南区の3つの区があります。南区の相模大野駅の周辺は、土地区画整理事業や米軍施設の跡地利用によって、商業・業務施設や高層住宅などが集まっています（南区のプロフィール）。",
          },
          {
            type: "p",
            text: "{{company}}の本社は、{{headOfficeArea}}にあります。相模原市からの給湯器の交換のご相談もお受けしています。",
          },
        ],
      },
      {
        id: "danchi",
        heading: "102の住宅団地と、築30年を超えるマンション",
        blocks: [
          {
            type: "p",
            text: "第3次相模原市住生活基本計画によると、市内には戸建ての住宅団地を除く住宅団地が102団地（30,274戸）あり、市の住宅の約10％近くを占めます。同じ計画は、計画をつくった時点で、マンションの29％（13,940戸）が築30年を過ぎている、と書いています。",
          },
          {
            type: "p",
            text: "団地やマンションの給湯器は、PS（パイプシャフト）の中や、廊下側の壁に付いていることが多く、設置の形と排気の向きで、選べる機種が決まります。管理組合の決まりがある場合は、交換の前に確かめます。",
          },
          {
            type: "p",
            text: "南区の基本計画は、相模大野駅や東林間駅の周辺には賃貸型の集合住宅が多い、と書いています。借りている住まいの給湯器は建物の設備なので、調子が悪いときは、まず貸主か管理会社にご相談ください。",
          },
          { type: "links", items: [{ href: "/products/successor", label: "古い型番から後継機種を探す", note: "メーカーが案内している後継・取り替えの機種" }] },
        ],
      },
      {
        id: "roads",
        heading: "渋滞や狭い道の多い地区での工事",
        blocks: [
          {
            type: "p",
            text: "南区の基本計画は、区内の車やバスでの移動について、渋滞や狭あい道路が多く、通行に支障がある、という課題を挙げています。給湯器の交換では、工事の車を停める場所と、本体を運ぶ道のりを、お見積もりのときに確かめます。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "相模原市の団地で、PSの中に付いている給湯器も交換できますか。",
        a: "多くの場合、交換できます。いまの給湯器の型番と、PSの扉の中か外か（設置の形）を確かめて、同じ形で付けられる機種をご案内します。型番が分かれば、メーカーが案内している後継の機種も調べられます。",
      },
      {
        q: "相模原市に会社がありますか。",
        a: "{{company}}の本社は、{{headOfficeArea}}にあります。{{totsukaOfficeArea}}には、戸塚オフィスがあります。",
      },
    ],
    sources: [
      { label: "相模原市 都市計画マスタープラン（1. 都市計画マスタープランの策定に当たって～3. 都市づくりの課題）", url: "https://www.city.sagamihara.kanagawa.jp/_res/projects/default_project/_page_/001/004/702/001.pdf" },
      { label: "相模原市文化財保存活用地域計画 第1章 相模原市の概況", url: "https://www.city.sagamihara.kanagawa.jp/_res/projects/default_project/_page_/001/034/396/01.pdf" },
      { label: "相模原市 南区のプロフィール", url: "https://www.city.sagamihara.kanagawa.jp/minamiku/1009531.html" },
      { label: "相模原市 南区基本計画（計画期間：令和2～9年度）", url: "https://www.city.sagamihara.kanagawa.jp/_res/projects/default_project/_page_/001/009/557/11.pdf" },
      { label: "第3次相模原市住生活基本計画 第2章 住生活の現状と課題", url: "https://www.city.sagamihara.kanagawa.jp/_res/projects/default_project/_page_/001/004/805/20200331/05.pdf" },
      { label: "相模原市 都市計画マスタープラン（5. 区別構想：南区）", url: "https://www.city.sagamihara.kanagawa.jp/_res/projects/default_project/_page_/001/004/702/006.pdf" },
      { label: "相模原市 令和7年版統計書 07.商業～12.住居及び土木建設（駅別の乗車人員）", url: "https://www.city.sagamihara.kanagawa.jp/_res/projects/default_project/_page_/001/035/144/PDF03.pdf" },
    ],
    productFocus: { housing: "apartment" },
    nearby: ["yamato", "seya"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "yamato",
    name: "大和市",
    shortName: "大和市",
    kind: "neighbor",
    priority: "B",
    title: "大和市の給湯器交換｜人口密度の高い、駅に近い住宅地",
    h1: "大和市の給湯器交換",
    description:
      "大和市の給湯器交換。人口密度が神奈川県内で川崎市に次いで2番目に高く、住宅の56.2％が共同住宅、40.1％が一戸建ての大和市で、戸建てが密集した地域や団地の給湯器を替えるときの確認点をまとめました。",
    lead: "大和市は、神奈川県のほぼ中央にあり、東は境川を境に横浜市の瀬谷区・泉区と接しています。住宅の56.2％が共同住宅、40.1％が一戸建てです（令和5年住宅・土地統計調査）。",
    keyword: "大和市 給湯器交換",
    secondaryKeywords: ["大和市 給湯器", "中央林間 給湯器", "南林間 給湯器"],
    publishedAt: D3,
    updatedAt: D3,
    stats: {
      population: 247304,
      households: 119289,
      areaKm2: 27.09,
      detachedPercent: 40.1,
      apartmentPercent: 56.2,
      sixStoryPercent: 29.0,
      upTo1980Percent: 16.3,
      from2001Percent: 38.0,
      ownedPercent: 53.8,
      solarPercent: 2.9,
    },
    statSources: NEIGHBOR_STAT_SOURCES,
    statAsOf: NEIGHBOR_STAT_AS_OF,
    stations: [
      "大和駅（小田急江ノ島線・相鉄本線）",
      "中央林間駅（小田急江ノ島線・東急田園都市線）",
      "南林間駅・鶴間駅・桜ヶ丘駅・高座渋谷駅（小田急江ノ島線）",
      "つきみ野駅（東急田園都市線）・相模大塚駅（相鉄本線）",
    ],
    adjacentToTotsuka: false,
    coastal: false,
    sections: [
      {
        id: "town",
        heading: "林間都市と田園都市の開発で広がった住宅地",
        blocks: [
          {
            type: "p",
            text: "大和市の都市計画マスタープランによると、市の北部は、小田急江ノ島線の開通に合わせた1920〜1930年代の林間都市開発と、東急田園都市線の延伸に合わせた1960〜1970年代の田園都市開発で生まれた住宅地です。南部の高座渋谷駅の周辺などでは、1970年代から土地区画整理事業が行われてきました。",
          },
          {
            type: "p",
            text: "市内には小田急江ノ島線・東急田園都市線・相鉄本線の3つの路線に8つの駅があり、市域のほとんどが駅から歩ける範囲です。市の大部分は起伏の少ない相模野台地の上にあり、平坦な地形です（同じマスタープラン）。",
          },
        ],
      },
      {
        id: "dense",
        heading: "戸建てが密集した地域と、狭い道",
        blocks: [
          {
            type: "p",
            text: "大和市は、県内の19の市の中で面積が下から5番目に狭い一方、人口密度は川崎市に次いで2番目です（大和市の概要）。マスタープランの南林間・鶴間地域の構想は、多くの戸建て住宅が密集して立地している、と書いています。南林間駅の西側では、幅4.0m未満の狭い道路も見られます。",
          },
          {
            type: "p",
            text: "家と家の間が狭い場所では、給湯器の排気が隣の家の窓や壁に向かわないか、新しい給湯器で必要な離れの寸法がとれるかを確かめます。工事の車を停める場所と、本体を運ぶ道のりも、お見積もりのときに確かめます。",
          },
        ],
      },
      {
        id: "danchi",
        heading: "境川沿いの大規模な団地",
        blocks: [
          {
            type: "p",
            text: "昭和40年代には、上和田団地・県営いちょう下和田団地などの大規模な団地が、境川沿いの低地に整備されました（マスタープランの高座渋谷地域の構想）。",
          },
          {
            type: "p",
            text: "団地やマンションの給湯器は、設置の形（壁掛け・PSの中など）と排気の向きで、選べる機種が決まります。いまの給湯器の型番が分かれば、同じ形で付けられる機種を調べられます。",
          },
          { type: "links", items: [{ href: "/products/successor", label: "古い型番から後継機種を探す", note: "メーカーが案内している後継・取り替えの機種" }] },
        ],
      },
    ],
    faqs: [
      {
        q: "大和市でも、給湯器の交換を頼めますか。",
        a: "ご相談をお受けしています。大和市は、境川をはさんで横浜市の瀬谷区・泉区と隣り合っています。ご住所と、いまの給湯器の型番をお知らせください。",
      },
      {
        q: "家と家の間が狭くても、給湯器を交換できますか。",
        a: "多くの場合、交換できます。排気の向きを変える部材や、幅の狭い機種を使うこともあります。現地で離れの寸法を確かめてから、機種と工事をご案内します。",
      },
    ],
    sources: [
      { label: "大和市都市計画マスタープラン（令和8年3月一部改定） 第1章：全体構想", url: "https://www.city.yamato.lg.jp/material/files/group/51/toshi_zentaikousou_R8.pdf" },
      { label: "大和市都市計画マスタープラン（令和8年3月一部改定） 第2章：地域別構想(2)南林間・鶴間地域", url: "https://www.city.yamato.lg.jp/material/files/group/51/toshi_tiiki_minami_R8.pdf" },
      { label: "大和市都市計画マスタープラン（令和8年3月一部改定） 第2章：地域別構想(5)高座渋谷地域", url: "https://www.city.yamato.lg.jp/material/files/group/51/toshi_tiiki_shibuya_R8.pdf" },
      { label: "大和の都市計画【令和8年4月】", url: "https://www.city.yamato.lg.jp/material/files/group/53/R8yamatotosikeikaku.pdf" },
      { label: "大和市の概要", url: "https://www.city.yamato.lg.jp/recruitment/yamatoshinitsuite/22364.html" },
    ],
    productFocus: { housing: "apartment" },
    nearby: ["seya", "izumi", "fujisawa", "sagamihara"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "fujisawa",
    name: "藤沢市",
    shortName: "藤沢市",
    kind: "neighbor",
    priority: "B",
    title: "藤沢市の給湯器交換｜海の近くの住まいと、景観の決まりのある地区",
    h1: "藤沢市の給湯器交換",
    description:
      "藤沢市の給湯器交換。南は相模湾に面し、北部は境川をはさんで横浜市と接する藤沢市で、海の近くの住まいや、室外機などの置き場所に決まりのある地区、昭和40年代からの団地の給湯器を替えるときの確認点をまとめました。",
    lead: "藤沢市は、神奈川県の中央南部にあり、南は相模湾に面しています。住宅の53.2％が共同住宅、44.1％が一戸建てで、2001年以降に建てられた住宅が46.3％です（令和5年住宅・土地統計調査）。",
    keyword: "藤沢市 給湯器交換",
    secondaryKeywords: ["藤沢市 給湯器", "湘南台 給湯器", "辻堂 給湯器"],
    publishedAt: D3,
    updatedAt: D3,
    stats: {
      population: 444157,
      households: 205720,
      areaKm2: 69.56,
      detachedPercent: 44.1,
      apartmentPercent: 53.2,
      sixStoryPercent: 29.6,
      upTo1980Percent: 14.2,
      from2001Percent: 46.3,
      ownedPercent: 59.1,
      solarPercent: 4.2,
    },
    statSources: NEIGHBOR_STAT_SOURCES,
    statAsOf: NEIGHBOR_STAT_AS_OF,
    stations: [
      "藤沢駅（JR東海道線・小田急江ノ島線・江ノ電）",
      "湘南台駅（小田急江ノ島線・相鉄いずみ野線・横浜市営地下鉄ブルーライン）",
      "辻堂駅（JR東海道線）",
    ],
    adjacentToTotsuka: true,
    coastal: true,
    sections: [
      {
        id: "coast",
        heading: "相模湾に面した市",
        blocks: [
          {
            type: "p",
            text: "藤沢市は、横浜市・鎌倉市・茅ヶ崎市・大和市・綾瀬市・海老名市・寒川町の6市1町に囲まれ、南は相模湾に面しています。海岸線の長さは5.239kmです（市のプロフィール）。横浜市とは、戸塚区・泉区と隣り合っています。",
          },
          {
            type: "p",
            text: "藤沢市景観計画は、市域を、北部の相模原台地と、南部の湘南砂丘の沖積低地の、大きく2つの地形に分けています。",
          },
          {
            type: "p",
            text: "海の近くでは、潮風による塩害を考えて、メーカーが用意している塩害への対策の仕様の機種を選ぶかを確かめます。",
          },
        ],
      },
      {
        id: "landscape",
        heading: "室外機などの置き場所に決まりのある地区",
        blocks: [
          {
            type: "p",
            text: "藤沢市は、市域の全体を景観計画区域とし、一定の規模以上の建物に届出を義務づけています。規制を強めた景観形成地区もあります（景観法に基づく手続の対象のページ）。",
          },
          {
            type: "p",
            text: "景観計画の地区ごとの基準には、給排水管や空調設備の室外機などの建築設備を、道路などから見えない位置に置くとするものがあります（江の島や湘南台の地区の基準など）。壁に付ける設備を替えるときは、地区の基準を確かめてから、置き場所を決めます。",
          },
        ],
      },
      {
        id: "danchi",
        heading: "昭和40年代の団地と、湘南ライフタウン",
        blocks: [
          {
            type: "p",
            text: "藤沢市住宅マスタープランは、1965年（昭和40年）前後に、当時の日本住宅公団による大規模な団地が3か所建設された、と書いています。湘南ライフタウンを中心に、昭和50年代に建設された中高層住宅が多く、建物の老朽化と、住む人の高齢化への対応が課題とされています。",
          },
          {
            type: "p",
            text: "団地やマンションの給湯器は、設置の形（壁掛け・PSの中など）と排気の向きで、選べる機種が決まります。管理組合の決まりがある場合は、交換の前に確かめます。",
          },
          { type: "links", items: [{ href: "/products/successor", label: "古い型番から後継機種を探す", note: "メーカーが案内している後継・取り替えの機種" }] },
        ],
      },
    ],
    faqs: [
      {
        q: "藤沢市の海の近くの家です。どんな給湯器を選べばよいですか。",
        a: "海の近くでは、潮風による塩害に備えて、メーカーが用意している塩害への対策の仕様の機種を選ぶかを確かめます。いまの給湯器の設置の形と号数も合わせて、合う機種をご案内します。",
      },
      {
        q: "藤沢市でも、給湯器の交換を頼めますか。",
        a: "ご相談をお受けしています。藤沢市は、横浜市の戸塚区・泉区と隣り合っています。ご住所と、いまの給湯器の型番をお知らせください。",
      },
    ],
    sources: [
      { label: "藤沢市 市のプロフィール", url: "https://www.city.fujisawa.kanagawa.jp/kouhou/shise/gaiyo/shokai/profile.html" },
      { label: "藤沢市景観計画（平成25年5月改訂）", url: "https://www.city.fujisawa.kanagawa.jp/documents/11871/keikankeikaku2.pdf" },
      { label: "藤沢市 景観法に基づく手続の対象", url: "https://www.city.fujisawa.kanagawa.jp/keikan/machizukuri/kenchiku/kekan/todokede.html" },
      { label: "藤沢市住宅マスタープラン（2019年1月策定） はじめに・第1章", url: "https://www.city.fujisawa.kanagawa.jp/documents/20973/02jutakuhajimeni1syou.pdf" },
      { label: "藤沢市（藤沢駅周辺地区）移動円滑化基本構想", url: "https://www.city.fujisawa.kanagawa.jp/documents/11842/000133190.pdf" },
      { label: "藤沢市（湘南台駅周辺地区）移動円滑化基本構想", url: "https://www.city.fujisawa.kanagawa.jp/documents/11842/000133191.pdf" },
      { label: "横浜市都市計画マスタープラン戸塚区プラン ２章 戸塚区の成り立ちと現況及び課題", url: "https://www.city.yokohama.lg.jp/totsuka/kurashi/machizukuri_kankyo/machizukuri/totsuka_machi/tosimasu.files/0005_20181018.pdf" },
      { label: "横浜市都市計画マスタープラン泉区プラン １．泉区の概況とまちづくりの課題", url: "https://www.city.yokohama.lg.jp/izumi/kurashi/machizukuri_kankyo/machizukuri/kupurann.files/0005_20260918.pdf" },
    ],
    productFocus: { housing: "apartment" },
    nearby: ["totsuka", "izumi", "kamakura", "yamato"],
  },

  /* ------------------------------------------------------------------ */
  {
    slug: "kamakura",
    name: "鎌倉市",
    shortName: "鎌倉市",
    kind: "neighbor",
    priority: "B",
    title: "鎌倉市の給湯器交換｜風致地区と谷戸の戸建て住宅",
    h1: "鎌倉市の給湯器交換",
    description:
      "鎌倉市の給湯器交換。市域の約55.5％が風致地区で、住宅の60.4％が一戸建ての鎌倉市で、風致地区の決まりや、谷戸の奥の狭い道、昭和40年代の戸建ての給湯器を替えるときの確認点をまとめました。",
    lead: "鎌倉市は、北は横浜市、西は藤沢市、東は逗子市に接し、南は相模湾に面しています。住宅の60.4％が一戸建てで、持ち家が71.8％です（令和5年住宅・土地統計調査）。",
    keyword: "鎌倉市 給湯器交換",
    secondaryKeywords: ["鎌倉市 給湯器", "大船 給湯器", "鎌倉 給湯器 交換"],
    publishedAt: D3,
    updatedAt: D3,
    stats: {
      population: 168661,
      households: 77873,
      areaKm2: 39.66,
      detachedPercent: 60.4,
      apartmentPercent: 36.9,
      sixStoryPercent: 30.2,
      upTo1980Percent: 19.4,
      from2001Percent: 41.0,
      ownedPercent: 71.8,
      solarPercent: 3.8,
    },
    statSources: NEIGHBOR_STAT_SOURCES,
    statAsOf: NEIGHBOR_STAT_AS_OF,
    stations: ["大船駅（JR東海道線・横須賀線・根岸線、湘南モノレール）", "鎌倉駅（JR横須賀線・江ノ電）", "北鎌倉駅（JR横須賀線）"],
    adjacentToTotsuka: true,
    coastal: true,
    sections: [
      {
        id: "fuuchi",
        heading: "市の約55.5％が風致地区",
        blocks: [
          {
            type: "p",
            text: "鎌倉市では、市の全域の約55.5％（約2,194ha）が風致地区に指定されています。風致地区で建物などの新築・増築・改築などをするときは、市長の許可が必要です（鎌倉市の風致地区のページ）。",
          },
          {
            type: "p",
            text: "鎌倉市風致地区条例の許可の審査基準は、エアコンの室外機や給湯器、貯水タンクといった建築設備は、壁面後退距離の対象にしていない、と書いています。ただし、これらを建物の壁で覆ったものは、その壁が壁面後退距離の対象になります。",
          },
          {
            type: "p",
            text: "鎌倉市景観計画も、建築設備などは周辺の景観との調和を図るものとしています。給湯器の置き場所を変えるときや、目隠しの囲いを付けるときは、地区の決まりを確かめます。",
          },
        ],
      },
      {
        id: "yato",
        heading: "谷戸の住宅地と、狭い行き止まりの道",
        blocks: [
          {
            type: "p",
            text: "鎌倉市の都市マスタープランは、市街地が丘陵−谷戸−市街地という地形の構造になっている、と書いています。谷戸の住宅地は、昭和30年代頃からの宅地化で形成され、幅が狭く、地形の制約から行き止まりになっている道路があります。",
          },
          {
            type: "p",
            text: "車の入れない道の奥の家では、工事の車を停める場所から、本体を運ぶ道のりを、お見積もりのときに確かめます。",
          },
        ],
      },
      {
        id: "older",
        heading: "昭和40年代に建てられた戸建て",
        blocks: [
          {
            type: "p",
            text: "都市マスタープランは、持家は昭和40年代に建設された戸建住宅を中心に、老朽化しているものが少なくない、と書いています。昭和35年頃からは「昭和の鎌倉攻め」といわれる宅地開発ブームが始まり、七里ガ浜・今泉などで大規模な宅地造成が行われました（第3次鎌倉市住宅マスタープラン）。",
          },
          {
            type: "p",
            text: "長く使われてきた家では、給湯器だけでなく、つながっている配管やリモコンの線の傷みも合わせて確かめます。",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "鎌倉市の風致地区の家です。給湯器の交換で気をつけることはありますか。",
        a: "同じ場所で入れ替えるだけか、置き場所を変えたり囲いを付けたりするかで、確かめることが変わります。鎌倉市の審査基準では、給湯器などの建築設備は壁面後退距離の対象にしていませんが、設備を覆う壁は対象になります。迷う場合は、市の担当の窓口に確かめてから工事をします。",
      },
      {
        q: "鎌倉市でも、給湯器の交換を頼めますか。",
        a: "ご相談をお受けしています。鎌倉市は、横浜市の戸塚区・栄区と隣り合っています。ご住所と、いまの給湯器の型番をお知らせください。",
      },
    ],
    sources: [
      { label: "鎌倉市歴史的風致維持向上計画（第2期） 表紙～第1章 鎌倉市の歴史的風致形成の背景", url: "https://www.city.kamakura.kanagawa.jp/fuuchi/documents/2ndplan_prologue-chapter1.pdf" },
      { label: "鎌倉市 風致地区（鎌倉市風致地区条例）", url: "https://www.city.kamakura.kanagawa.jp/fuuchi/huutitiku.html" },
      { label: "鎌倉市風致地区条例による許可の審査基準・解釈と運用（平成26年4月） 第2章 許可基準 第1節", url: "https://www.city.kamakura.kanagawa.jp/fuuchi/documents/dai2shou-dai1setu-kyokakijunn.pdf" },
      { label: "鎌倉市景観計画（平成29年3月） 第3章（土地利用類型別）", url: "https://www.city.kamakura.kanagawa.jp/keikan/documents/06_3-ruikei.pdf" },
      { label: "鎌倉市都市マスタープラン（平成27年9月） 第2章 都市マスタープランの基本方針", url: "https://www.city.kamakura.kanagawa.jp/plan/documents/2kihon.pdf" },
      { label: "鎌倉市都市マスタープラン（平成27年9月） 第3章 1.土地利用の方針", url: "https://www.city.kamakura.kanagawa.jp/plan/documents/3-1tochiriyou.pdf" },
      { label: "鎌倉市都市マスタープラン（平成27年9月） 第3章 6.住宅・住環境整備の方針", url: "https://www.city.kamakura.kanagawa.jp/plan/documents/3-6jyutaku.pdf" },
      { label: "第3次鎌倉市住宅マスタープラン（平成29年3月） 第2章", url: "https://www.city.kamakura.kanagawa.jp/kenchiku/documents/2syo.pdf" },
      { label: "鎌倉市交通マスタープラン（令和8年4月）", url: "https://www.city.kamakura.kanagawa.jp/koutsu/documents/koutsumasu.pdf" },
      { label: "横浜市都市計画マスタープラン栄区プラン 第1章 栄区の現状と課題", url: "https://www.city.yokohama.lg.jp/sakae/kurashi/machizukuri_kankyo/machizukuri/toshikeikaku/sakae-mplan.files/plan_chapter1.pdf" },
    ],
    productFocus: { housing: "detached" },
    nearby: ["sakae", "totsuka", "kanazawa", "fujisawa"],
  },
];

/** 公開する地域のページ */
export const publishedAreas: Area[] = areas;

export function getArea(slug: string): Area | undefined {
  return areas.find((a) => a.slug === slug);
}

/** 区のページ（市のページを除く） */
export function wardAreas(): Area[] {
  return areas.filter((a) => a.kind === "ward");
}

/** 横浜市の周辺の市のページ */
export function neighborAreas(): Area[] {
  return areas.filter((a) => a.kind === "neighbor");
}
