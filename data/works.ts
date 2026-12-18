import type { SourceRef } from "@/data/content-types";
import type { BrandId } from "@/data/products/types";
import type { ImageKey } from "@/lib/images";

/**
 * 給湯器の施工事例。
 *
 * 載せるのは、当社が実際に施工した現場だけ。架空の事例・ほかの会社の写真・イメージ写真は載せない。
 * 2026-12-07 に、会社の LINE アルバムの写真（織田さん経由）から5件を足した（写真の出どころと切り出した範囲は docs/IMAGE_SOURCES.md の「6.」）。
 * 2026-12-14 に、同じく LINE アルバムの写真から3件（エコキュート2台の交換・電気温水器からエコキュート・新築のハイブリッド給湯器）を足した。
 * 2026-12-18 に、同じく LINE アルバム「施工写真」と、会社の LINE のノートの題名（現場ごとの日付・工事の名前・地域）から2件
 * （コロナのエコキュートの交換・TES の熱源機の交換）を足した。地域は、ノートの題名に書かれていたものだけ（市区まで）。
 *
 * 書いてよいこと
 *   - 工事の種類と時期（アルバムの名前にある、会社の記録）
 *   - メーカー・型番・容量・製造年は、銘板やリモコンの写真で読める字だけ（読めない型番は書かない）
 *   - 写真を見て言えること（交換の前と後・配管・リモコン・試運転の画面など）
 * 書かないこと
 *   - 施工地域（確かめるまで area は空）・建物の種類（写真で明らかなときだけ housing）・お客様の名前・金額・時間・人数・
 *     補助金・保証・推測した故障の原因
 *
 * 事例の足し方（くわしくは README の「施工事例を足す」）
 *   1. 元の写真を assets/line/<受け取った日>/<アルバム>/ に置く（Git に入れない。public/ に置かない）
 *   2. scripts/prepare-images.mjs の WORK_PHOTOS に、切り出す範囲を足して npm run images:prepare
 *      （人・お客様の持ち物・ご近所の家・表札・車のナンバー・書類・カレンダー・製造番号を切り落とす。切り出した結果を目で確かめる）
 *   3. 下の works に、1件足す。分からない項目は書かない（空のまま。画面にも出ない）
 *   4. keyword は、その事例のページが担当する検索語。ほかのページ・コラムの検索語と同じにしない（npm run seo:audit・blog:selftest）
 *   5. docs/IMAGE_SOURCES.md の「6.」に、使った写真と切り落としたものを書く。施工事例の件数は事実シートに入るので npm run blog:facts
 * 足した事例は、次の場所に自動で出る：施工事例の一覧／トップ／種類のページ（group）／メーカーのページ（after.brand）／
 *   機種のページ（after.productId）／地域のページ（area.slug）／sitemap（写真も）／llms.txt／メニューの「施工事例」
 */
export type WorkPhoto = {
  image: ImageKey;
  /** 写っている物を、そのまま書く（お客様・お宅が分かる書き方をしない） */
  alt: string;
  /** 施工前・施工後・工事の様子 */
  phase: "before" | "after" | "process";
  /** 写真の下に出す、見るところの説明 */
  caption?: string;
  /** 施工前と施工後を横に並べるときの組の名前。同じ名前の before と after が、「工事の前と後」に並んで出る */
  pair?: string;
};

/**
 * 種類のページのどこに出すか。ecocute → /ecocute、gas → /gas-water-heater（従来型・エコジョーズ・ガスの熱源機をまとめたページ）、
 * hybrid → /hybrid（ガスとヒートポンプのハイブリッド給湯器）
 */
export type WorkGroup = "ecocute" | "gas" | "hybrid";

export type Work = {
  /** URL の末尾（/works/<slug>）。公開後は変えない */
  slug: string;
  /** 工事名。h1 と title になる（title は末尾に「｜施工事例」が付く） */
  title: string;
  /** このページが担当する検索語（1件に1つ。ほかのページ・コラムと重ねない） */
  keyword: string;
  /** 工事の種類（一覧の札に出す短い言葉） */
  kind: string;
  group: WorkGroup;
  /** 一覧と meta description に出す短い説明（120字まで） */
  summary: string;
  /** 対応エリア（確認できたものだけ。市区まで。例：横浜市戸塚区）。data/areas.ts の slug と対応させると、地域のページにも出る */
  area?: { slug?: string; label: string };
  /** 住まいの種類（写真で明らかなときだけ。根拠をコメントに書く） */
  housing?: "戸建て" | "マンション" | "そのほか";
  /** 施工内容（何をしたか） */
  description: string[];
  /** 施工前の機器（分かるものだけ） */
  before?: { maker?: string; model?: string; note?: string };
  /** 施工後の機器。brand はメーカーのページに出すため。productId は data/products の id（型番が一致するときだけ。機種のページへのリンクになる） */
  after?: { maker?: string; brand?: BrandId; model?: string; productId?: string; note?: string };
  photos: WorkPhoto[];
  /** 一覧の札と共有用の写真（4:3 に切り出したもの） */
  cover: { image: ImageKey; alt: string };
  /** 工事で確かめたこと（写真で言えることだけ） */
  checkpoints?: string[];
  /** 施工の時期（例：2026年9月）。分からなければ書かない */
  period?: string;
  /** 掲載した日（YYYY-MM-DD） */
  postedAt: string;
  /** 内容を直した日（内容を直したときだけ） */
  updatedAt?: string;
  /** 使った補助金（事実だけ） */
  subsidy?: string;
  /** 本文の事実の出典（メーカー・ガス会社の公式ページ） */
  sources?: SourceRef[];
  /** 関係するページ（ページの下に出す） */
  related?: { href: string; label: string; note?: string }[];
};

/** 並びは、施工の新しい順（一覧・トップ・種類のページは、この順に出る） */
export const works: Work[] = [
  {
    // 2026-12-18 に受け取ったアルバム「施工写真」の、2026/12/18 の「TES取替」（会社の LINE のノートの題名）。地域はノートの題名から分からないので書かない。
    // 熱源機は、外廊下に面したパイプシャフト（PS）の中にある（01・04）。外廊下が写るが、建物の種類は書かない（housing は空。2026-12-14 の事例と同じ扱い）。
    // 古い機器の品名は銘板（02）の字。銘板には「東京ガス株式会社」「株式会社ノーリツ」「SMARTEC」の表示がある。製造年は書かれていないので書かない。
    // 新しい機器の品名・型式・製造年は銘板（08）の字（製造番号はぼかした）。リモコンの型番は、リモコンの表示（05・06）の字
    slug: "tes-noritz-gth-2454saw3h",
    title: "パイプシャフトの TES 熱源機を、ノーリツの GTH-2454SAW3H-H に交換",
    keyword: "パイプシャフト TES 交換 事例",
    kind: "TES の熱源機の交換",
    group: "gas",
    summary:
      "パイプシャフトの中に付いていた、東京ガスの TES の熱源機を、ノーリツの熱源機 GTH-2454SAW3H-H に取り替えました。交換の前と後の機器、新しい機器の銘板、台所と浴室のリモコンの写真です。",
    period: "2026年12月",
    postedAt: "2026-12-18",
    description: [
      "TES（テス）は、東京ガスのガス温水システムの商品名です。熱源機でつくったお湯を、給湯やおふろのほか、床暖房や浴室暖房乾燥機にも使えるしくみです（東京ガスの説明）。",
      "この現場の熱源機は、外廊下に面したパイプシャフト（PS）の中に付いていました。取り替える前の機器の銘板には、東京ガス株式会社と株式会社ノーリツの表示があり、品名は GTH-2434SAWX3H-H です。",
      "新しい機器は、ノーリツの GTH-2454SAW3H-H（型式 GTH-2454(S)AW-H・設置の方式は屋外式・都市ガス用）です。銘板の表示は2026年製です。前と同じパイプシャフトの中に取り付けました。",
      "台所のリモコンは RC-J112ME、浴室のリモコンは RC-J101SE で、どちらもノーリツのものです。",
    ],
    before: { maker: "東京ガス（銘板に株式会社ノーリツの表示）", model: "GTH-2434SAWX3H-H", note: "TES の熱源機" },
    after: { maker: "ノーリツ", brand: "noritz", model: "GTH-2454SAW3H-H", note: "屋外式・都市ガス用・2026年製" },
    checkpoints: [
      "新しい機器の銘板で、品名 GTH-2454SAW3H-H・設置の方式（屋外式）・都市ガス用・2026年製を確かめています。",
      "新しい機器は、前の機器と同じパイプシャフトの中に取り付けています（交換の前と後の写真）。",
    ],
    photos: [
      {
        image: "works/tes-noritz-gth-2454saw3h/before-unit",
        alt: "交換する前の熱源機。パイプシャフトの中に付いた機器の前の面に、黒い汚れが付いている",
        phase: "before",
        caption: "交換する前の熱源機（GTH-2434SAWX3H-H）",
        pair: "パイプシャフトの熱源機",
      },
      {
        image: "works/tes-noritz-gth-2454saw3h/after-unit",
        alt: "交換したあとの、ノーリツの熱源機。同じパイプシャフトの中に付いている",
        phase: "after",
        caption: "ノーリツの熱源機 GTH-2454SAW3H-H",
        pair: "パイプシャフトの熱源機",
      },
      {
        image: "works/tes-noritz-gth-2454saw3h/after-label",
        alt: "新しい熱源機の銘板。製品名 GTH-2454SAW3H-H、型式 GTH-2454(S)AW-H、設置の方式 屋外式、都市ガス用と書かれている",
        phase: "after",
        caption: "新しい熱源機の銘板（GTH-2454SAW3H-H・屋外式・都市ガス用）",
      },
      {
        image: "works/tes-noritz-gth-2454saw3h/after-remote-kitchen",
        alt: "ノーリツの台所のリモコン RC-J112ME。画面に給湯温度が出ている",
        phase: "after",
        caption: "台所のリモコン（RC-J112ME）",
      },
      {
        image: "works/tes-noritz-gth-2454saw3h/after-remote-bath",
        alt: "ノーリツの浴室のリモコン RC-J101SE。画面に給湯温度とふろ温度が出ている",
        phase: "after",
        caption: "浴室のリモコン（RC-J101SE）",
      },
    ],
    cover: { image: "works/tes-noritz-gth-2454saw3h/cover", alt: "パイプシャフトの中に取り付けた、ノーリツの熱源機" },
    sources: [{ label: "東京ガス「東京ガス温水システムTES」", url: "https://home.tokyo-gas.co.jp/housing/eco_equipment/tes/index.html" }],
    related: [
      { href: "/gas-water-heater", label: "横浜市のガス給湯器の交換", note: "種類・号数・機能の選び方" },
      { href: "/guide/installation-types", label: "給湯器の設置タイプの見分け方", note: "壁掛・据置・PS設置" },
      { href: "/guide/apartment", label: "マンションの給湯器交換で確かめること", note: "管理規約と、工事の届け出" },
      { href: "/products/noritz", label: "ノーリツの給湯器", note: "型番・号数・設置方式" },
    ],
  },
  {
    // 2026-12-18 に受け取ったアルバム「施工写真」の、2026/12/17 の「エコキュート取替」（会社の LINE のノートの題名）。
    // 地域（横浜市港南区）はノートの題名から（市区まで。町名・番地・建物の名前は書かない）。
    // 住まいはマンション（ノートの題名にマンションの名前があり、ベランダの仕切り板に「隣戸へ避難出来ます」の表示がある。01・08）。
    // 型番・容量・製造年は銘板の写真で読んだ字（新しい貯湯ユニット 10・ヒートポンプユニット 11、古い貯湯タンクユニット 02・ヒートポンプユニット 03）。
    // 古い貯湯タンクユニットの製造年は、銘板の字が読み切れないので書かない
    slug: "ecocute-corona-ctu-s30az2",
    title: "マンションのベランダのエコキュートを、コロナの300Lに交換",
    keyword: "コロナ エコキュート 交換 事例",
    kind: "エコキュートの交換",
    group: "ecocute",
    summary:
      "マンションのベランダに置かれた、コロナのエコキュートを、コロナの新しいエコキュート（貯湯ユニット CTU-S30AZ2-12・タンク容量 300L）に取り替えました。交換の前と後の機器、外したあとの床、銘板・リモコンの写真です。",
    area: { slug: "konan", label: "横浜市港南区" },
    housing: "マンション",
    period: "2026年12月",
    postedAt: "2026-12-18",
    description: [
      "マンションのベランダに置かれていた、コロナのエコキュートを取り替えました。取り替える前の機器は、貯湯タンクユニット CTU-H3014A（タンク容量 300L）と、ヒートポンプユニット CHP-454 です。ヒートポンプユニットの銘板の表示は、2007年製です。",
      "新しい機器は、コロナの貯湯ユニット CTU-S30AZ2-12（タンク容量 300L・屋外形と屋内形の兼用）と、ヒートポンプユニット CHP-DZ451 です。銘板の表示は、どちらも2026年製です。",
      "古い貯湯ユニットとヒートポンプユニットを外すと、床の台の上に据え付けの金具があり、配管が出ています。新しい貯湯ユニットとヒートポンプユニットは、前と同じ並びで置いています。",
      "台所と浴室のリモコンは、コロナのものです（交換したあとの写真）。",
    ],
    before: { maker: "コロナ", model: "CTU-H3014A（貯湯タンクユニット）・CHP-454（ヒートポンプユニット）", note: "タンク容量 300L・ヒートポンプユニットは2007年製" },
    after: { maker: "コロナ", brand: "corona", model: "CTU-S30AZ2-12（貯湯ユニット）・CHP-DZ451（ヒートポンプユニット）", note: "タンク容量 300L・2026年製" },
    checkpoints: [
      "貯湯ユニットの銘板で、型番 CTU-S30AZ2-12・タンク容量 300L・2026年製を確かめています。",
      "ヒートポンプユニットの銘板で、型番 CHP-DZ451・2026年製を確かめています。",
    ],
    photos: [
      {
        image: "works/ecocute-corona-ctu-s30az2/before-units",
        alt: "交換する前のエコキュート。ベランダの隅に、コロナの貯湯タンクユニットが立ち、その左にヒートポンプユニットが置かれている",
        phase: "before",
        caption: "コロナの貯湯タンクユニット CTU-H3014A と、ヒートポンプユニット CHP-454",
        pair: "ベランダの機器",
      },
      {
        image: "works/ecocute-corona-ctu-s30az2/after-units",
        alt: "交換したあとのコロナのエコキュート。前と同じ並びで、新しい貯湯ユニットとヒートポンプユニットが置かれている（夜に撮影）",
        phase: "after",
        caption: "コロナの貯湯ユニット CTU-S30AZ2-12 と、ヒートポンプユニット CHP-DZ451",
        pair: "ベランダの機器",
      },
      {
        image: "works/ecocute-corona-ctu-s30az2/before-heatpump",
        alt: "交換する前の、コロナのヒートポンプユニット。上の面が汚れている",
        phase: "before",
        caption: "交換する前のヒートポンプユニット（CHP-454・2007年製）",
        pair: "ヒートポンプユニット",
      },
      {
        image: "works/ecocute-corona-ctu-s30az2/after-heatpump",
        alt: "交換したあとの、コロナのヒートポンプユニット",
        phase: "after",
        caption: "新しいヒートポンプユニット（CHP-DZ451）",
        pair: "ヒートポンプユニット",
      },
      {
        image: "works/ecocute-corona-ctu-s30az2/process-piping",
        alt: "古い貯湯ユニットの下の、前のカバーを外した中。銀色の保温材を巻いた配管が並んでいる",
        phase: "process",
        caption: "古い貯湯ユニットの下の配管",
      },
      {
        image: "works/ecocute-corona-ctu-s30az2/process-removed",
        alt: "古い機器を外したあとの床。台の上に据え付けの金具があり、赤い管・青い管と、保温材を巻いた配管が出ている",
        phase: "process",
        caption: "古い機器を外したところ。出ている配管を、新しい機器につなぎ直します",
      },
      {
        image: "works/ecocute-corona-ctu-s30az2/after-label",
        alt: "新しい貯湯ユニットの銘板。型番 CTU-S30AZ2-12、タンク容量 300L、26年製と書かれている",
        phase: "after",
        caption: "貯湯ユニットの銘板（CTU-S30AZ2-12・タンク容量 300L・2026年製）",
      },
      {
        image: "works/ecocute-corona-ctu-s30az2/after-remote-kitchen",
        alt: "コロナの台所のリモコン",
        phase: "after",
        caption: "台所のリモコン",
      },
      {
        image: "works/ecocute-corona-ctu-s30az2/after-remote-bath",
        alt: "コロナの浴室のリモコン",
        phase: "after",
        caption: "浴室のリモコン",
      },
    ],
    cover: { image: "works/ecocute-corona-ctu-s30az2/cover", alt: "ベランダに置いた、コロナの新しいヒートポンプユニット" },
    related: [
      { href: "/ecocute", label: "横浜市のエコキュート交換", note: "置き場所・基礎・電源の条件と、容量の選び方" },
      { href: "/guide/apartment", label: "マンションの給湯器交換で確かめること", note: "管理規約と、工事の届け出" },
      { href: "/products/corona", label: "コロナのエコキュート", note: "型番・容量・補助金の対象かどうか" },
    ],
  },
  {
    // アルバム「R8.12.12エコキュート2台同時取替」。01（昼）が交換前のナショナルの貯湯ユニット2台、02〜08（夜）が交換後。
    // 新しい機器は、本体の表示でパナソニックと分かるが、銘板の写真が無いので型番・容量は書かない。
    // 03・04 に建物の外廊下が写るが、建物の種類は書かない（housing は空）
    slug: "ecocute-two-units-panasonic",
    title: "2台並んだエコキュートを、ナショナルからパナソニックに同時に交換",
    keyword: "エコキュート 2台 交換 事例",
    kind: "エコキュートの交換（2台）",
    group: "ecocute",
    summary:
      "壁ぎわに並んで置かれていた、ナショナルのエコキュート2台を、同じ日にパナソニックのエコキュート2台に取り替えました。交換の前と後の貯湯ユニット、新しいヒートポンプユニット、貯湯ユニットの下の配管の写真です。",
    period: "2026年12月",
    postedAt: "2026-12-14",
    description: [
      "壁ぎわに2台並んで置かれていた、ナショナル（National）のエコキュートを、2台とも同じ日に取り替えました。新しい機器は、パナソニックのエコキュートです。",
      "新しい貯湯ユニット2台は、壁ぎわに並べて置いています。ヒートポンプユニット2台は、通路に沿って前後に並べました。",
      "貯湯ユニットの下では、保温材を巻いた配管を、それぞれの接続口につないでいます。",
    ],
    before: { maker: "ナショナル（National）", note: "エコキュート（2台）" },
    after: { maker: "パナソニック", brand: "panasonic", note: "エコキュート（2台）" },
    checkpoints: [
      "2台とも、同じ日に古い機器を外し、新しい機器に取り替えています。",
      "貯湯ユニットの下の配管は、保温材で覆ってからつないでいます（工事の様子の写真）。",
    ],
    photos: [
      {
        image: "works/ecocute-two-units-panasonic/before-tanks",
        alt: "交換する前のエコキュート。タイル張りの壁ぎわに、ナショナルの貯湯ユニットが2台並んでいる",
        phase: "before",
        caption: "ナショナルの貯湯ユニット（2台）",
        pair: "貯湯ユニット",
      },
      {
        image: "works/ecocute-two-units-panasonic/after-tanks",
        alt: "交換したあとのパナソニックの貯湯ユニット。壁ぎわに2台並んでいる",
        phase: "after",
        caption: "パナソニックの貯湯ユニット（2台）",
        pair: "貯湯ユニット",
      },
      {
        image: "works/ecocute-two-units-panasonic/after-heatpumps",
        alt: "交換したあとのパナソニックのヒートポンプユニット2台。通路に沿って前後に並んでいる",
        phase: "after",
        caption: "パナソニックのヒートポンプユニット（2台）",
      },
      {
        image: "works/ecocute-two-units-panasonic/process-piping",
        alt: "貯湯ユニットの下のカバーを外した中。保温材を巻いた配管が、接続口につながっている",
        phase: "process",
        caption: "貯湯ユニットの下の配管の接続",
      },
    ],
    cover: { image: "works/ecocute-two-units-panasonic/cover", alt: "壁ぎわに並べて置いた、パナソニックの貯湯ユニット" },
    related: [
      { href: "/ecocute", label: "横浜市のエコキュート交換", note: "置き場所・基礎・電源の条件と、容量の選び方" },
      { href: "/products/panasonic", label: "パナソニックのエコキュート", note: "型番・容量・補助金の対象かどうか" },
      { href: "/products/successor/panasonic", label: "パナソニックの古い型番から後継機種を探す", note: "メーカーの案内から" },
    ],
  },
  {
    // アルバム「R8.12.11 電温→エコキュート」。古い機器の本体の表示は「TOSHIBA」「ステンレスホット」、浴室のリモコンも TOSHIBA。
    // 新しい貯湯ユニットの形名・容量・製造年は 13 の銘板で読める（製造番号はぼかした）。ヒートポンプユニットの型番は写真で読めない
    slug: "ecocute-mitsubishi-srt-nt377",
    title: "東芝の電気温水器を、三菱電機のエコキュート（370L）に交換",
    keyword: "電気温水器 エコキュート 交換 事例",
    kind: "電気温水器からエコキュートへの交換",
    group: "ecocute",
    summary:
      "家の横に置かれていた東芝の電気温水器を外し、三菱電機のエコキュート（貯湯ユニット SRT-NT377・タンク容量 370L）に取り替えました。古い機器を外したあとの台、配管と電気の接続、新しい機器とリモコンの写真です。",
    period: "2026年12月",
    postedAt: "2026-12-14",
    description: [
      "家の横の通路に置かれていた、東芝（TOSHIBA）の電気温水器を取り替えました。本体の表示は「ステンレスホット」です。新しい機器は三菱電機のエコキュートで、貯湯ユニットは SRT-NT377（タンク容量 370L）です。銘板の表示は2026年製です。",
      "電気温水器は、タンクの中のヒーターでお湯を沸かす機器です。エコキュートは、お湯をためる貯湯ユニットと、外の空気の熱でお湯を沸かすヒートポンプユニットに分かれています。新しい貯湯ユニットは同じ通路に置き、その手前にヒートポンプユニットを置きました。",
      "古い電気温水器を外したあと、新しい貯湯ユニットの下の接続口に配管をつなぎ、保温材で覆っています。電気は、貯湯ユニットの中の漏電遮断器につないでいます。",
      "浴室のリモコンも、東芝のものから三菱電機のものに替えました。",
    ],
    before: { maker: "東芝（TOSHIBA）", note: "電気温水器（本体の表示は「ステンレスホット」）" },
    after: { maker: "三菱電機", brand: "mitsubishi", model: "SRT-NT377（貯湯ユニット）", note: "タンク容量 370L・2026年製" },
    checkpoints: [
      "貯湯ユニットの銘板で、形名 SRT-NT377・タンク容量 370L・2026年製を確かめています。",
      "電気温水器にはヒートポンプユニットが無いので、ヒートポンプユニットは、貯湯ユニットの手前の通路に新しく置いています（交換したあとの写真）。",
    ],
    photos: [
      {
        image: "works/ecocute-mitsubishi-srt-nt377/before-heater",
        alt: "交換する前の電気温水器。家の横の通路に、TOSHIBA と「ステンレスホット」の表示がある縦長のタンクが置かれている",
        phase: "before",
        caption: "東芝の電気温水器",
        pair: "家の横の機器",
      },
      {
        image: "works/ecocute-mitsubishi-srt-nt377/after-system",
        alt: "交換したあとの三菱電機のエコキュート。通路の奥に貯湯ユニット、手前にヒートポンプユニットが置かれている",
        phase: "after",
        caption: "三菱電機の貯湯ユニット SRT-NT377 と、ヒートポンプユニット",
        pair: "家の横の機器",
      },
      {
        image: "works/ecocute-mitsubishi-srt-nt377/before-remote",
        alt: "交換する前の、東芝の浴室のリモコン",
        phase: "before",
        caption: "東芝の浴室のリモコン",
        pair: "浴室のリモコン",
      },
      {
        image: "works/ecocute-mitsubishi-srt-nt377/after-remote",
        alt: "交換したあとの、三菱電機の浴室のリモコン",
        phase: "after",
        caption: "三菱電機の浴室のリモコン",
        pair: "浴室のリモコン",
      },
      {
        image: "works/ecocute-mitsubishi-srt-nt377/process-removed",
        alt: "古い電気温水器を外したあとの、外壁ぎわのコンクリートの台",
        phase: "process",
        caption: "古い電気温水器を外したところ",
      },
      {
        image: "works/ecocute-mitsubishi-srt-nt377/process-piping",
        alt: "新しい貯湯ユニットの下。保温材を巻いた配管が、接続口につながっている",
        phase: "process",
        caption: "新しい貯湯ユニットの下で、配管をつないだところ",
      },
      {
        image: "works/ecocute-mitsubishi-srt-nt377/process-wiring",
        alt: "貯湯ユニットの前のカバーを外した中。漏電遮断器と端子台に電線がつながっている",
        phase: "process",
        caption: "貯湯ユニットの中の、電気の接続（漏電遮断器・端子台）",
      },
      {
        image: "works/ecocute-mitsubishi-srt-nt377/after-heatpump",
        alt: "交換したあとの三菱電機のヒートポンプユニット。外壁ぎわの地面に、脚を付けて置かれている",
        phase: "after",
        caption: "三菱電機のヒートポンプユニット",
      },
      {
        image: "works/ecocute-mitsubishi-srt-nt377/after-label",
        alt: "貯湯ユニットの銘板。形名 SRT-NT377、タンク容量 370L、製造年 2026年と書かれている",
        phase: "after",
        caption: "貯湯ユニットの銘板（形名 SRT-NT377・タンク容量 370L）",
      },
    ],
    cover: { image: "works/ecocute-mitsubishi-srt-nt377/cover", alt: "外壁ぎわに置いた、三菱電機のヒートポンプユニット" },
    related: [
      { href: "/ecocute", label: "横浜市のエコキュート交換", note: "置き場所・基礎・電源の条件と、容量の選び方" },
      { href: "/subsidy/ecocute", label: "エコキュートの補助金", note: "電気温水器を外すときの撤去加算も" },
      { href: "/products/mitsubishi", label: "三菱電機のエコキュート", note: "型番・容量・補助金の対象かどうか" },
    ],
  },
  {
    // アルバム「R8.12.10 新築ユコア」。3つの機器の型番は、12・13・14 の銘板で読める（製造番号・二次元コード・バーコードは切り出す範囲の外）。
    // ガス熱源機の製品名は GT-C2472PAW-1 で、data/products の構成例（GT-C2472AW-1 BL）と一字違うので、productId は付けない。
    // 03 の左に写る、別の壁掛けの給湯器（リンナイ）は、この工事の機器か分からないので、写真から外し、本文にも書かない
    slug: "hybrid-noritz-sh-q1401",
    title: "新築の住まいに、ノーリツのハイブリッド給湯器を取り付け",
    keyword: "ハイブリッド給湯器 取り付け 事例",
    kind: "ハイブリッド給湯器の新規取り付け",
    group: "hybrid",
    summary:
      "新築の住まいに、ノーリツのハイブリッド給湯機（貯湯ユニット SH-Q1401・ヒートポンプユニット HP-2233・ガス熱源機 GT-C2472PAW-1）を取り付けました。取り付ける前の壁、取り付けたあとの機器・リモコン・銘板の写真です。",
    period: "2026年12月",
    postedAt: "2026-12-14",
    description: [
      "新築の住まいに、ノーリツのハイブリッド給湯機を取り付けました。お湯をためる貯湯ユニット SH-Q1401（貯湯量 145L）と、外の空気の熱でお湯を沸かすヒートポンプユニット HP-2233、ガスでお湯を沸かすガス熱源機 GT-C2472PAW-1 の3つを組み合わせた機器です。",
      "取り付ける前の外壁ぎわには、壁から出た配管と、コンクリートの台がありました。",
      "ガス熱源機は外壁に掛け、その下にヒートポンプユニットを、横に貯湯ユニットを置いています。貯湯ユニットの下では、保温材を巻いた配管を接続口につないでいます。",
      "浴室の壁に出ていたリモコンの線には、浴室のリモコンをつなぎました。台所にも、ノーリツのリモコンを取り付けています。",
    ],
    after: {
      maker: "ノーリツ",
      brand: "noritz",
      model: "SH-Q1401（貯湯ユニット）・HP-2233（ヒートポンプユニット）・GT-C2472PAW-1（ガス熱源機）",
      note: "貯湯量 145L・ガス熱源機は都市ガス用（13A）・2026年製",
    },
    checkpoints: [
      "3つの機器の銘板で、型番を確かめています。ガス熱源機の銘板の表示は、都市ガス用（13A）・2026年製です。",
      "ヒートポンプユニットの銘板には、冷媒が R290 と書かれています。",
    ],
    photos: [
      {
        image: "works/hybrid-noritz-sh-q1401/before-place",
        alt: "取り付ける前の外壁ぎわ。壁から青・ピンク・白の管が出ていて、手前にコンクリートの台がある",
        phase: "before",
        caption: "取り付ける前の外壁ぎわ（壁から出た配管とコンクリートの台）",
        pair: "外壁ぎわ",
      },
      {
        image: "works/hybrid-noritz-sh-q1401/after-units",
        alt: "取り付けたあとのハイブリッド給湯機。外壁にガス熱源機が掛かり、その下にヒートポンプユニット、右に貯湯ユニットが置かれている",
        phase: "after",
        caption: "ガス熱源機・ヒートポンプユニット・貯湯ユニット（ノーリツ）",
        pair: "外壁ぎわ",
      },
      {
        image: "works/hybrid-noritz-sh-q1401/before-bath",
        alt: "リモコンを付ける前の浴室の壁。リモコンの線が、ピンクのテープで壁に留めてある",
        phase: "before",
        caption: "リモコンを付ける前の浴室の壁",
        pair: "浴室のリモコン",
      },
      {
        image: "works/hybrid-noritz-sh-q1401/after-bath",
        alt: "浴室の壁に取り付けた、ノーリツの浴室のリモコン",
        phase: "after",
        caption: "ノーリツの浴室のリモコン",
        pair: "浴室のリモコン",
      },
      {
        image: "works/hybrid-noritz-sh-q1401/after-tank",
        alt: "コンクリートの台の上に置いた、ノーリツの貯湯ユニット",
        phase: "after",
        caption: "貯湯ユニット SH-Q1401（貯湯量 145L）",
      },
      {
        image: "works/hybrid-noritz-sh-q1401/process-piping",
        alt: "貯湯ユニットの下のカバーを外した中。保温材を巻いた配管と金属の管が、接続口につながっている",
        phase: "process",
        caption: "貯湯ユニットの下の配管の接続",
      },
      {
        image: "works/hybrid-noritz-sh-q1401/after-kitchen-remote",
        alt: "台所の壁に取り付けた、ノーリツのリモコン",
        phase: "after",
        caption: "台所のリモコン（ノーリツ）",
      },
      {
        image: "works/hybrid-noritz-sh-q1401/after-label-tank",
        alt: "貯湯ユニットの銘板。ハイブリッド給湯機用貯湯ユニット SH-Q1401、貯湯量 145L と書かれている",
        phase: "after",
        caption: "貯湯ユニットの銘板（SH-Q1401・貯湯量 145L）",
      },
      {
        image: "works/hybrid-noritz-sh-q1401/after-label-gas",
        alt: "ガス熱源機の銘板。製品名 GT-C2472PAW-1、都市ガス用 13A、26年製と書かれている",
        phase: "after",
        caption: "ガス熱源機の銘板（GT-C2472PAW-1・都市ガス用・2026年製）",
      },
    ],
    cover: { image: "works/hybrid-noritz-sh-q1401/cover", alt: "外壁ぎわに取り付けた、ノーリツのハイブリッド給湯機" },
    related: [
      { href: "/hybrid", label: "横浜市のハイブリッド給湯器", note: "しくみと、エコキュート・ガス給湯器との違い" },
      { href: "/subsidy/hybrid", label: "ハイブリッド給湯器の補助金", note: "給湯省エネ2026の額と条件" },
      { href: "/products/noritz", label: "ノーリツの給湯器", note: "型番・仕様・補助金の対象かどうか" },
    ],
  },
  {
    // アルバム「R8.11.27エコキュート工事」。ベランダの仕切り板に「非常の際には、ここを破って隣戸へ避難出来ます。」の表示がある（集合住宅）ので、housing をマンションにした
    slug: "ecocute-panasonic-he-c30nq",
    title: "マンションのエコキュートを、ナショナルからパナソニックに交換",
    keyword: "マンション エコキュート 交換 事例",
    kind: "エコキュートの交換",
    group: "ecocute",
    summary:
      "マンションのベランダに置かれた、ナショナルのエコキュートを、パナソニックのエコキュート（貯湯ユニット HE-C30NQ・タンク容量 300L）に取り替えました。古い機器を外したあとの配管と、新しい機器・リモコンの写真です。",
    housing: "マンション",
    period: "2026年11月",
    postedAt: "2026-12-07",
    description: [
      "マンションのベランダに置かれていた、ナショナル（National）のエコキュートを取り替えました。新しい機器は、パナソニックの貯湯ユニット HE-C30NQ（タンク容量 300L）と、ヒートポンプユニット HE-PC45N です。銘板の表示は、どちらも2026年製です。",
      "古い貯湯ユニットとヒートポンプユニットを外すと、ベランダの隅の床に、配管が出ています。この配管を、新しい貯湯ユニットにつなぎ直しました。",
      "台所と浴室のリモコンも、ナショナルのものから、パナソニックのものに替えています。",
      "ベランダの仕切り板には「非常の際には、ここを破って隣戸へ避難出来ます。」の表示があります。新しいヒートポンプユニットは貯湯ユニットの前に置き、仕切り板の前はあけています。",
    ],
    before: { maker: "ナショナル（National）", note: "エコキュート" },
    after: { maker: "パナソニック", brand: "panasonic", model: "HE-C30NQ（貯湯ユニット）・HE-PC45N（ヒートポンプユニット）", note: "タンク容量 300L・2026年製" },
    checkpoints: [
      "新しい機器は、避難の表示のある仕切り板の前をふさがない位置に置いています（交換したあとの写真）。",
      "貯湯ユニットの銘板で、品番 HE-C30NQ・タンク容量 300L・2026年製を確かめています。",
    ],
    photos: [
      {
        image: "works/ecocute-panasonic-he-c30nq/before-units",
        alt: "交換する前のエコキュート。ベランダの隅に、ナショナルの貯湯ユニットがあり、その右にヒートポンプユニットが置かれている",
        phase: "before",
        caption: "ナショナルの貯湯ユニットとヒートポンプユニット",
        pair: "ベランダの機器",
      },
      {
        image: "works/ecocute-panasonic-he-c30nq/after-units",
        alt: "交換したあとのパナソニックのエコキュート。貯湯ユニットの前にヒートポンプユニットがあり、右の仕切り板に避難の表示がある",
        phase: "after",
        caption: "パナソニックの貯湯ユニット HE-C30NQ と、ヒートポンプユニット HE-PC45N",
        pair: "ベランダの機器",
      },
      {
        image: "works/ecocute-panasonic-he-c30nq/before-remote",
        alt: "交換する前の、ナショナルの浴室のリモコン",
        phase: "before",
        caption: "ナショナルの浴室のリモコン",
        pair: "浴室のリモコン",
      },
      {
        image: "works/ecocute-panasonic-he-c30nq/after-remote",
        alt: "交換したあとの、パナソニックの浴室のリモコン",
        phase: "after",
        caption: "パナソニックの浴室のリモコン",
        pair: "浴室のリモコン",
      },
      {
        image: "works/ecocute-panasonic-he-c30nq/before-heatpump",
        alt: "交換する前の、ナショナルのヒートポンプユニット。前面の吸い込み口が汚れている",
        phase: "before",
        caption: "交換する前のヒートポンプユニット（ナショナル）",
      },
      {
        image: "works/ecocute-panasonic-he-c30nq/process-removed",
        alt: "古い機器を外したあとのベランダの床。壁ぎわから、保温材を巻いた配管と、ピンクと青の管が出ている",
        phase: "process",
        caption: "古い機器を外したところ。床に出ている配管を、新しい貯湯ユニットにつなぎます",
      },
      {
        image: "works/ecocute-panasonic-he-c30nq/after-label",
        alt: "貯湯ユニットの銘板。品番 HE-C30NQ、タンク容量 300L、満水時質量 357kg と書かれている",
        phase: "after",
        caption: "貯湯ユニットの銘板（品番 HE-C30NQ・タンク容量 300L）",
      },
    ],
    cover: { image: "works/ecocute-panasonic-he-c30nq/cover", alt: "ベランダに置いた、パナソニックのヒートポンプユニットと貯湯ユニット" },
    related: [
      { href: "/ecocute", label: "横浜市のエコキュート交換", note: "置き場所・基礎・電源の条件と、容量の選び方" },
      { href: "/guide/apartment", label: "マンションの給湯器交換で確かめること", note: "管理規約と、工事の届け出" },
      { href: "/products/panasonic", label: "パナソニックのエコキュート", note: "型番・容量・補助金の対象かどうか" },
      { href: "/products/successor/panasonic", label: "パナソニックの古い型番から後継機種を探す", note: "メーカーの案内から" },
    ],
  },
  {
    // アルバム「R8.11.26エコキュート工事」。古い機器の本体の表示は「MITSUBISHI DIAHOT」（三菱電機のエコキュート）。型番は写真で読めない
    slug: "ecocute-daikin-txn377afv",
    title: "三菱電機のエコキュートを、ダイキンの370Lに交換",
    keyword: "ダイキン エコキュート 交換 事例",
    kind: "エコキュートの交換",
    group: "ecocute",
    summary:
      "三菱電機のエコキュートを、ダイキンのエコキュート（貯湯ユニット TXN377AFV・タンク容量 370L）に取り替えました。古い機器を外したところから、配管と電気の接続、ふろと沸き上げの試運転の完了までの写真です。",
    period: "2026年11月",
    postedAt: "2026-12-07",
    description: [
      "家の外に置かれていた、三菱電機のエコキュート（本体の表示は DIAHOT）を取り替えました。新しい機器は、ダイキンの貯湯ユニット TXN377AFV（タンク容量 370L）と、ヒートポンプユニット RQX457AV です。銘板の表示は、どちらも2026年製です。",
      "古い貯湯ユニットを外したあと、地面から出ている配管を、新しい貯湯ユニットの下の接続口につなぎました。ヒートポンプユニットにつながる2本の配管は、新しい保温材で覆っています。",
      "電気は、貯湯ユニットの中の漏電遮断器と端子台につなぎ、アース線も取り付けています。",
      "取り付けたあと、台所のリモコンの「かんたん設定」で、電力会社の契約と夜間の時間帯を設定しました。",
    ],
    before: { maker: "三菱電機", note: "エコキュート（本体の表示は DIAHOT）" },
    after: { maker: "ダイキン", brand: "daikin", model: "TXN377AFV（貯湯ユニット）・RQX457AV（ヒートポンプユニット）", note: "タンク容量 370L・2026年製" },
    checkpoints: [
      "古い貯湯ユニットの下の配管は、保温材の表面が汚れ、色が変わっていました。",
      "新しい貯湯ユニットは、古い貯湯ユニットと同じ場所に置いています。",
      "ふろの試運転と沸き上げの試運転が、どちらも「完了」と出るのを、台所のリモコンの画面で確かめました。",
    ],
    photos: [
      {
        image: "works/ecocute-daikin-txn377afv/before-tank",
        alt: "交換する前の貯湯ユニット。上の方に MITSUBISHI DIAHOT の表示がある、白い縦長のタンク",
        phase: "before",
        caption: "三菱電機の貯湯ユニット",
        pair: "貯湯ユニット",
      },
      {
        image: "works/ecocute-daikin-txn377afv/after-tank",
        alt: "交換したあとのダイキンの貯湯ユニット。同じ場所に、白い縦長のタンクが立っている",
        phase: "after",
        caption: "ダイキンの貯湯ユニット TXN377AFV（370L）",
        pair: "貯湯ユニット",
      },
      {
        image: "works/ecocute-daikin-txn377afv/before-piping",
        alt: "古い貯湯ユニットの下の配管。保温材が茶色く汚れている",
        phase: "before",
        caption: "古い貯湯ユニットの下の配管。保温材の表面が汚れ、色が変わっていました",
      },
      {
        image: "works/ecocute-daikin-txn377afv/process-removed",
        alt: "古い貯湯ユニットを外したあとのコンクリートの台。地面から配管が数本出ている",
        phase: "process",
        caption: "古い貯湯ユニットを外したところ。地面から出ている配管を、新しい貯湯ユニットにつなぎます",
      },
      {
        image: "works/ecocute-daikin-txn377afv/process-piping",
        alt: "新しい貯湯ユニットの下の接続口。新しい保温材で覆った2本の配管が、金具でつながっている",
        phase: "process",
        caption: "新しい貯湯ユニットの下で、配管をつないだところ",
      },
      {
        image: "works/ecocute-daikin-txn377afv/process-wiring",
        alt: "貯湯ユニットの前のカバーを外した中。漏電遮断器と端子台に電線がつながり、緑のアース線もある",
        phase: "process",
        caption: "貯湯ユニットの中の、電気の接続（漏電遮断器・端子台・アース線）",
      },
      {
        image: "works/ecocute-daikin-txn377afv/after-heatpump",
        alt: "交換したあとのダイキンのヒートポンプユニット。外壁ぎわの台の上に置かれている",
        phase: "after",
        caption: "ダイキンのヒートポンプユニット RQX457AV",
      },
      {
        image: "works/ecocute-daikin-txn377afv/after-testrun",
        alt: "ダイキンの台所のリモコン。画面に「ふろ試運転 完了」「沸き上げ試運転 完了」と出ている",
        phase: "after",
        caption: "台所のリモコン。ふろと沸き上げの試運転が完了した画面",
      },
      {
        image: "works/ecocute-daikin-txn377afv/after-label",
        alt: "貯湯ユニットの銘板。機種名 TXN377AFV、タンク容量 370L、満水時質量 429kg と書かれている",
        phase: "after",
        caption: "貯湯ユニットの銘板（機種名 TXN377AFV・タンク容量 370L）",
      },
    ],
    cover: { image: "works/ecocute-daikin-txn377afv/cover", alt: "外壁ぎわに置いた、ダイキンのヒートポンプユニット" },
    related: [
      { href: "/ecocute", label: "横浜市のエコキュート交換", note: "置き場所・基礎・電源の条件と、容量の選び方" },
      { href: "/products/daikin", label: "ダイキンのエコキュート", note: "型番・容量・補助金の対象かどうか" },
      { href: "/products/successor/mitsubishi", label: "三菱電機の古い型番から後継機種を探す", note: "メーカーの案内から" },
      { href: "/guide/model-label", label: "給湯器の型番の調べ方", note: "銘板の場所と読み方" },
    ],
  },
  {
    // アルバム「R8.11.23ふろ給湯器取替工事」。古い機器のメーカー・型番は写真で読めない。11 は汚れのある古い機器（新しい機器は 05）
    slug: "gas-water-heater-rinnai-ruf-245saw",
    title: "屋外壁掛のガスふろ給湯器を、リンナイ RUF-245SAW(B) に交換",
    keyword: "リンナイ ふろ給湯器 交換 事例",
    kind: "ガスふろ給湯器の交換",
    group: "gas",
    summary:
      "家の外壁に掛けるガスふろ給湯器を、リンナイの RUF-245SAW(B) に取り替えました。古い給湯器と配管、外したあとの壁、新しい給湯器の配管の仕上げと、台所・浴室のリモコンの写真です。",
    period: "2026年11月",
    postedAt: "2026-12-07",
    description: [
      "家の外壁に掛けてあったガスふろ給湯器を、リンナイの RUF-245SAW(B) に取り替えました。銘板の表示は、都市ガス用・屋外式で、製造年月は2026年11月です。",
      "古い給湯器を外したあと、壁から出ている配管を、新しい給湯器の接続口につなぎました。配管の保温材はテープで巻いて仕上げ、壁の穴のまわりのすき間は、白いパテでふさいでいます。",
      "台所のリモコンは、リンナイの MC-155V(A) です。浴室のリモコンも、リンナイのものです。",
    ],
    before: { note: "屋外壁掛のガスふろ給湯器" },
    after: { maker: "リンナイ", brand: "rinnai", model: "RUF-245SAW(B)", note: "都市ガス用・屋外式・2026年11月製造" },
    checkpoints: [
      "古い給湯器の下の配管は、保温材が黒く汚れ、本体の底にはさびが出ていました。",
      "新しい給湯器の下の配管は、保温材をテープで巻いて仕上げ、壁の穴のまわりを白いパテでふさいでいます。",
      "銘板には、設計上の標準使用期間が10年と書かれています。",
    ],
    photos: [
      {
        image: "works/gas-water-heater-rinnai-ruf-245saw/before-unit",
        alt: "交換する前のガスふろ給湯器。外壁に掛けた白い本体の上に、黒い汚れがある",
        phase: "before",
        caption: "交換する前のガスふろ給湯器",
        pair: "給湯器",
      },
      {
        image: "works/gas-water-heater-rinnai-ruf-245saw/after-unit",
        alt: "交換したあとのリンナイのガスふろ給湯器。外壁に掛けた白い本体に Rinnai の文字がある",
        phase: "after",
        caption: "リンナイの RUF-245SAW(B)",
        pair: "給湯器",
      },
      {
        image: "works/gas-water-heater-rinnai-ruf-245saw/before-piping",
        alt: "古い給湯器の下の配管。保温材が黒く汚れ、本体の底にさびが出ている",
        phase: "before",
        caption: "保温材が汚れ、本体の底にさびが出ていました",
        pair: "給湯器の下の配管",
      },
      {
        image: "works/gas-water-heater-rinnai-ruf-245saw/after-piping",
        alt: "新しい給湯器の下の配管。保温材をテープで巻き、壁の穴のまわりを白いパテでふさいでいる",
        phase: "after",
        caption: "保温材をテープで巻き、壁の穴のまわりをパテでふさいでいます",
        pair: "給湯器の下の配管",
      },
      {
        image: "works/gas-water-heater-rinnai-ruf-245saw/process-removed",
        alt: "古い給湯器を外したあとの外壁。壁から配管が数本出ている",
        phase: "process",
        caption: "古い給湯器を外したところ",
      },
      {
        image: "works/gas-water-heater-rinnai-ruf-245saw/after-label",
        alt: "給湯器の銘板の下の部分。製造年月 2026年11月、設計上の標準使用期間 10年、型式 RUF-245SAW(B) と書かれている",
        phase: "after",
        caption: "銘板の製造年月・設計上の標準使用期間・型式",
      },
      {
        image: "works/gas-water-heater-rinnai-ruf-245saw/after-remote-kitchen",
        alt: "リンナイの台所のリモコン MC-155V(A)。ふろ予約・運転・自動・おいだきのボタンがある",
        phase: "after",
        caption: "台所のリモコン（MC-155V(A)）",
      },
      {
        image: "works/gas-water-heater-rinnai-ruf-245saw/after-remote-bath",
        alt: "リンナイの浴室のリモコン。画面に給湯とふろの温度が出ている",
        phase: "after",
        caption: "浴室のリモコン",
      },
    ],
    cover: { image: "works/gas-water-heater-rinnai-ruf-245saw/cover", alt: "外壁に取り付けた、リンナイのガスふろ給湯器" },
    related: [
      { href: "/gas-water-heater", label: "横浜市のガス給湯器の交換", note: "種類・号数・機能の選び方" },
      { href: "/products/rinnai", label: "リンナイの給湯器", note: "型番・号数・設置方式" },
      { href: "/guide/timing", label: "給湯器の交換時期の目安", note: "10年がひとつの目安" },
      { href: "/guide/model-label", label: "給湯器の型番の調べ方", note: "銘板の場所と読み方" },
    ],
  },
  {
    // アルバム「R8.11.14TES工事」。新しい機器の型番は、銘板の写真で読めない（書かない）。TES の説明は東京ガスの公式ページから
    slug: "tes-heat-source-noritz",
    title: "東京ガス TES の熱源機を、ノーリツの機器に交換",
    keyword: "TES 熱源機 交換 事例",
    kind: "TES の熱源機の交換",
    group: "gas",
    summary:
      "東京ガス温水システム TES の熱源機を、ノーリツの機器に取り替えました。外壁の前に並んでいた2台の機器と、取り付けたあとの機器、前のカバーの中の配管、台所と浴室のリモコンの写真です。",
    period: "2026年11月",
    postedAt: "2026-12-07",
    description: [
      "TES（テス）は、東京ガスのガス温水システムの商品名です。熱源機でつくったお湯を、給湯やおふろに使うほか、床暖房や浴室暖房乾燥機にも使えるしくみです（東京ガスの説明）。",
      "この現場では、外壁の前に2台の機器が並んでいました。これを外し、ノーリツの熱源機1台を、台の上に据え付けました。",
      "熱源機の下には、たくさんの配管がつながります。前のカバーを外した写真で、配管とガスの栓が見えます。",
      "台所のリモコンは RC-J112ME、浴室のリモコンは RC-J101SE で、どちらもノーリツのものです。",
    ],
    before: { note: "機器2台（右の機器の表示はノーリツ）" },
    after: { maker: "ノーリツ", brand: "noritz", note: "熱源機" },
    checkpoints: ["交換の前は2台だった機器が、交換のあとは1台になっています（交換の前と後の写真）。"],
    photos: [
      {
        image: "works/tes-heat-source-noritz/before-units",
        alt: "交換する前の機器。外壁の前に、小さい機器と、NORITZ の表示のある大きい機器が並んでいる",
        phase: "before",
        caption: "交換する前の2台の機器",
        pair: "熱源機",
      },
      {
        image: "works/tes-heat-source-noritz/after-unit",
        alt: "交換したあとのノーリツの熱源機。台の上に立つ白い本体の上の方に、丸い排気口がある",
        phase: "after",
        caption: "ノーリツの熱源機",
        pair: "熱源機",
      },
      {
        image: "works/tes-heat-source-noritz/process-inside",
        alt: "熱源機の下の、前のカバーを外した中。灰色の管と、保温材を巻いた配管が何本もつながり、ガスの栓がある",
        phase: "process",
        caption: "前のカバーを外したところ。熱源機の下に、たくさんの配管がつながります",
      },
      {
        image: "works/tes-heat-source-noritz/after-remote-kitchen",
        alt: "ノーリツの台所のリモコン RC-J112ME",
        phase: "after",
        caption: "台所のリモコン（RC-J112ME）",
      },
      {
        image: "works/tes-heat-source-noritz/after-remote-bath",
        alt: "ノーリツの浴室のリモコン RC-J101SE。画面に給湯温度とふろ温度が出ている",
        phase: "after",
        caption: "浴室のリモコン（RC-J101SE）",
      },
    ],
    cover: { image: "works/tes-heat-source-noritz/cover", alt: "外壁の前に据え付けた、ノーリツの熱源機" },
    sources: [{ label: "東京ガス「東京ガス温水システムTES」", url: "https://home.tokyo-gas.co.jp/housing/eco_equipment/tes/index.html" }],
    related: [
      { href: "/gas-water-heater", label: "横浜市のガス給湯器の交換", note: "種類・号数・機能の選び方" },
      { href: "/products/noritz", label: "ノーリツの給湯器", note: "型番・号数・設置方式" },
      { href: "/guide/auto-fullauto", label: "給湯器のオートとフルオートの違い", note: "給湯専用・給湯暖房との違いも" },
      { href: "/ene-farm", label: "エネファームからの交換", note: "床暖房など、温水の暖房を続けるとき" },
    ],
  },
  {
    // アルバム「R8.11.02 新規給湯器水栓取付工事」。給湯器の無かった壁に、新しく取り付けた（01 が取り付ける前の壁）
    slug: "gas-water-heater-rinnai-rux-a1015w",
    title: "ガス給湯器と水栓の新規取り付け（リンナイ RUX-A1015W(A)-E）",
    keyword: "給湯器 新規取り付け 事例",
    kind: "ガス給湯器の新規取り付け",
    group: "gas",
    summary:
      "給湯器の無かった屋外の壁に、リンナイのガス給湯器 RUX-A1015W(A)-E を新しく取り付け、室内にはシャワーのついた水栓を取り付けました。取り付ける前の壁と、取り付けたあとの給湯器・水栓の写真です。",
    period: "2026年11月",
    postedAt: "2026-12-07",
    description: [
      "給湯器の無かった屋外の壁に、リンナイのガス給湯器 RUX-A1015W(A)-E を新しく取り付けました。銘板の表示は、都市ガス用・屋外式で、製造年月は2026年10月です。リンナイの型式の RUX は、給湯専用機のシリーズです（リンナイの説明）。",
      "室内には、温度を合わせるハンドルのついた、シャワーつきの混合水栓を取り付けています。",
      "給湯器の下の配管は、保温材で覆っています。本体の正面には、当社の連絡先のシールを貼っています。",
    ],
    before: { note: "新規の取り付け（給湯器なし）" },
    after: { maker: "リンナイ", brand: "rinnai", model: "RUX-A1015W(A)-E", note: "給湯専用・都市ガス用・屋外式・2026年10月製造" },
    photos: [
      {
        image: "works/gas-water-heater-rinnai-rux-a1015w/before-wall",
        alt: "給湯器を取り付ける前の、屋外の壁と床。壁には通気口と小さな窓がある",
        phase: "before",
        caption: "取り付ける前の壁",
        pair: "取り付けた場所",
      },
      {
        image: "works/gas-water-heater-rinnai-rux-a1015w/after-unit",
        alt: "壁に取り付けたリンナイのガス給湯器。下から、保温材で覆った配管が出ている",
        phase: "after",
        caption: "リンナイのガス給湯器 RUX-A1015W(A)-E",
        pair: "取り付けた場所",
      },
      {
        image: "works/gas-water-heater-rinnai-rux-a1015w/after-unit-close",
        alt: "リンナイのガス給湯器の正面。銘板と、当社の連絡先のシールが貼ってある",
        phase: "after",
        caption: "本体の正面。右下は当社の連絡先のシール",
      },
      {
        image: "works/gas-water-heater-rinnai-rux-a1015w/after-faucet",
        alt: "室内の壁に取り付けた、シャワーつきの混合水栓",
        phase: "after",
        caption: "室内に取り付けた、シャワーつきの水栓",
      },
      {
        image: "works/gas-water-heater-rinnai-rux-a1015w/after-label",
        alt: "給湯器の銘板の下の部分。製造年月 2026年10月、設計上の標準使用期間 10年、型式 RUX-A1015W(A)-E と書かれている",
        phase: "after",
        caption: "銘板の製造年月・設計上の標準使用期間・型式",
      },
    ],
    cover: { image: "works/gas-water-heater-rinnai-rux-a1015w/cover", alt: "屋外の壁に取り付けた、リンナイのガス給湯器" },
    sources: [{ label: "リンナイ「給湯専用機（RUXシリーズ）」", url: "https://rinnai.jp/products/waterheater/gas/rux/" }],
    related: [
      { href: "/gas-water-heater", label: "横浜市のガス給湯器の交換", note: "種類・号数・機能の選び方" },
      { href: "/products/rinnai", label: "リンナイの給湯器", note: "型番・号数・設置方式" },
      { href: "/guide/auto-fullauto", label: "給湯専用・オート・フルオートの違い", note: "おふろの機能で選ぶ" },
      { href: "/guide/installation-types", label: "給湯器の設置タイプの見分け方", note: "壁掛・据置・PS設置" },
    ],
  },
];

export function getWork(slug: string): Work | undefined {
  return works.find((w) => w.slug === slug);
}

export function workUpdatedAt(w: Work): string {
  return w.updatedAt ?? w.postedAt;
}

export function worksOfArea(areaSlug: string): Work[] {
  return works.filter((w) => w.area?.slug === areaSlug);
}

export function worksOfProduct(productId: string): Work[] {
  return works.filter((w) => w.after?.productId === productId);
}

export function worksOfGroup(group: WorkGroup): Work[] {
  return works.filter((w) => w.group === group);
}

export function worksOfBrand(brand: BrandId): Work[] {
  return works.filter((w) => w.after?.brand === brand);
}

/** 施工前と施工後の組（同じ pair の before と after）。組にならない写真は rest */
export function workPhotoGroups(w: Work): { pairs: { label: string; before: WorkPhoto; after: WorkPhoto }[]; rest: WorkPhoto[] } {
  const pairs: { label: string; before: WorkPhoto; after: WorkPhoto }[] = [];
  const used = new Set<WorkPhoto>();
  for (const p of w.photos) {
    if (!p.pair || p.phase !== "before" || used.has(p)) continue;
    const after = w.photos.find((q) => q.pair === p.pair && q.phase === "after" && !used.has(q));
    if (!after) continue;
    pairs.push({ label: p.pair, before: p, after });
    used.add(p);
    used.add(after);
  }
  return { pairs, rest: w.photos.filter((p) => !used.has(p)) };
}
