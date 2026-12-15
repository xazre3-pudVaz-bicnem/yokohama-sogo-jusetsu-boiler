import type { PriceApproval } from "./types";

/**
 * 会社が承認した販売価格（工事費込み・税込）。ここに入った機種だけ、商品のページ・比較表・構造化データに金額が出る。
 * 承認が無いあいだは、これまでどおり「お見積もり」と出る。
 *
 * 足すとき
 * - 承認した人の役割と日付を書く（個人名・連絡先は書かない）。
 * - 競合の価格を根拠にしたときは competitorRef に、その価格・調べた日・URL を書く（npm run pricing:report の候補から写す）。
 * - 原価のファイル（private/pricing-costs.json）がある端末で npm run pricing:check を走らせ、下限を下回らないと確かめた日を floorCheckedAt に書く
 *   （下限の金額は書かない。原価が分かるため）。
 * - 足したら npm run pricing:check（下限・型番・根拠の食い違いを確かめる）。くわしくは docs/seo-growth/pricing/README.md。
 *
 * 2026-12-15：サイトの運営の担当の「販売価格も出して」の指示で、比べられる競合の価格がある 68 機種を、その日の候補（最低価格−1,000円）のまま公開した。
 * 原価をまだ受け取っていないので、下限は確かめていない（floorWaiver。npm run pricing:check が注意を出し続ける）。
 * 原価を受け取ったら、下限を下回る機種が無いかを確かめ、floorWaiver を消して floorCheckedAt を書く。
 * 価格は自動では変わらない（競合が値下げしても、値上げしても、ここを直すまで同じ）。
 */
export const priceApprovals: PriceApproval[] = [
  {
    ourModel: "RUF-E240EAW",
    priceTaxIn: 174000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 175000,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 12社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "RUF-E240ESAW",
    priceTaxIn: 167000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 168000,
      observedAt: "2026-12-15",
      url: "https://humannature.co.jp/lookfor/ruf-e240esaw.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 12社の最低（株式会社ヒューマン建設）。確かめること：出張費・交通費：遠隔地の交通費（「遠隔地によって別途交通費がかかる場合」）"
  },
  {
    ourModel: "RUF-E200FSAW",
    priceTaxIn: 167000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 168000,
      observedAt: "2026-12-15",
      url: "https://humannature.co.jp/lookfor/ruf-e200fsaw.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 9社の最低（株式会社ヒューマン建設）。確かめること：出張費・交通費：遠隔地の交通費（「遠隔地によって別途交通費がかかる場合」）"
  },
  {
    ourModel: "RUF-E161ESAW",
    priceTaxIn: 165980,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 166980,
      observedAt: "2026-12-15",
      url: "https://gas-kyuutouki.com/rinnai/qo/kabe_eco.html"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 8社の最低（株式会社モアープランニング）"
  },
  {
    ourModel: "RUF-E240ESAG",
    priceTaxIn: 160200,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 161200,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 6社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "RUF-E240ESAT",
    priceTaxIn: 170600,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 171600,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 4社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "RUF-E240ESAA",
    priceTaxIn: 217000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 218000,
      observedAt: "2026-12-15",
      url: "https://soma-corp.com/water_heater/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 2社の最低（ソーマコーポレーション株式会社）"
  },
  {
    ourModel: "RUX-E2016W(A)",
    priceTaxIn: 125447,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 126447,
      observedAt: "2026-12-15",
      url: "https://www.gasspec.jp/maker/html/kyuutou/rinnai/kyutou-senyou/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 4社の最低（株式会社ガスペック）"
  },
  {
    ourModel: "RUFH-E2408AW2-6(A)",
    priceTaxIn: 297000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 298000,
      observedAt: "2026-12-15",
      url: "https://soma-corp.com/water_heater/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 1社の最低（ソーマコーポレーション株式会社）"
  },
  {
    ourModel: "RUF-E200FAW",
    priceTaxIn: 188948,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 189948,
      observedAt: "2026-12-15",
      url: "https://gas-kyuutouki.com/rinnai/qo/kabe_eco.html"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 5社の最低（株式会社モアープランニング）"
  },
  {
    ourModel: "RUF-E161EAW",
    priceTaxIn: 179708,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 180708,
      observedAt: "2026-12-15",
      url: "https://gas-kyuutouki.com/rinnai/qo/kabe_eco.html"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 6社の最低（株式会社モアープランニング）"
  },
  {
    ourModel: "RUF-E240EAG",
    priceTaxIn: 202390,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 203390,
      observedAt: "2026-12-15",
      url: "https://oodonya.jp/product/product_description?body_product_number=RUF-E240EAG"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 4社の最低（大問屋）。確かめること：出張費・交通費：出張費の扱いは記載なし(unknown)"
  },
  {
    ourModel: "RUF-E240EAT",
    priceTaxIn: 185800,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 186800,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 4社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "RUF-E240EAA",
    priceTaxIn: 232000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 233000,
      observedAt: "2026-12-15",
      url: "https://soma-corp.com/water_heater/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 2社の最低（ソーマコーポレーション株式会社）"
  },
  {
    ourModel: "RUF-E200ESAT",
    priceTaxIn: 205946,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 206946,
      observedAt: "2026-12-15",
      url: "https://www.gasspec.jp/maker/html/kyuutou/rinnai/furo-kyutou/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 3社の最低（株式会社ガスペック）"
  },
  {
    ourModel: "RUX-E2406W(A)",
    priceTaxIn: 109900,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 110900,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/rinnai/wall/BSET-R4-031-13A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    includesNote: "リモコンは台所リモコンです（浴室リモコンは含みません）",
    note: "比べられる競合 7社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／リモコンは台所だけ（MC-145V-A（台所のみ））／商品保証 3 年"
  },
  {
    ourModel: "RUX-E1616W(A)",
    priceTaxIn: 115600,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 116600,
      observedAt: "2026-12-15",
      url: "https://kyu-to.com/rux-e1616wa/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 6社の最低（株式会社給湯器ドットコム）。確かめること：商品保証 2 年"
  },
  {
    ourModel: "RUFH-E2407AT2-3(A)",
    priceTaxIn: 279000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 280000,
      observedAt: "2026-12-15",
      url: "https://soma-corp.com/water_heater/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 1社の最低（ソーマコーポレーション株式会社）"
  },
  {
    ourModel: "RUF-TE200ESAT",
    priceTaxIn: 261823,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 262823,
      observedAt: "2026-12-15",
      url: "https://www.gasspec.jp/maker/html/kyuutou/rinnai/furo-kyutou/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 1社の最低（株式会社ガスペック）"
  },
  {
    ourModel: "GT-C2472AW-1 BL",
    priceTaxIn: 168800,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 169800,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 11社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "GT-C2472SAW-1 BL",
    priceTaxIn: 148100,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 149100,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 14社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "GT-C2072SAW-1 BL",
    priceTaxIn: 139600,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 140600,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 12社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "GT-C1672SAW-1 BL",
    priceTaxIn: 129700,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 130700,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 12社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "GT-C2472SAR-1 BL",
    priceTaxIn: 153100,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 154100,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/kanagawa/yokohama-naka.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 6社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "GT-CV2072SAW-T-1 BL",
    priceTaxIn: 222759,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 223759,
      observedAt: "2026-12-15",
      url: "https://www.gasspec.jp/maker/html/kyuutou/noritz/furo-kyutou/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 1社の最低（株式会社ガスペック）"
  },
  {
    ourModel: "GT-C2072SAW-T-1 BL",
    priceTaxIn: 189000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 190000,
      observedAt: "2026-12-15",
      url: "https://soma-corp.com/water_heater/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 3社の最低（ソーマコーポレーション株式会社）"
  },
  {
    ourModel: "GT-C2072SAW-L-1 BL",
    priceTaxIn: 189000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 190000,
      observedAt: "2026-12-15",
      url: "https://soma-corp.com/water_heater/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 2社の最低（ソーマコーポレーション株式会社）"
  },
  {
    ourModel: "GT-2070SAW-1 BL",
    priceTaxIn: 126700,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 127700,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/noritz/wall/BSET-N0-055-13A-20A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 15社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "GQ-1679WS",
    priceTaxIn: 84580,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 85580,
      observedAt: "2026-12-15",
      url: "https://oodonya.jp/product/product_description?body_product_number=GQ-1679WS"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 8社の最低（大問屋）。確かめること：出張費・交通費：出張費の扱いは記載なし(unknown)"
  },
  {
    ourModel: "GT-2470SAW-1 BL",
    priceTaxIn: 130100,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 131100,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/noritz/wall/BSET-N4-055-13A-20A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 15社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "GT-2470AW-1 BL",
    priceTaxIn: 141300,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 142300,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/noritz/wall/BSET-N4-054-13A-20A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 14社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "GT-1670SAW-1 BL",
    priceTaxIn: 115600,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 116600,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/noritz/wall/BSET-N6-055-13A-15A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 14社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "GT-2070SAW-T-1 BL",
    priceTaxIn: 161125,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 162125,
      observedAt: "2026-12-15",
      url: "https://www.gasspec.jp/maker/html/kyuutou/noritz/furo-kyutou/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 4社の最低（株式会社ガスペック）"
  },
  {
    ourModel: "GQ-2479WS",
    priceTaxIn: 91950,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 92950,
      observedAt: "2026-12-15",
      url: "https://oodonya.jp/product/product_description?body_product_number=GQ-2479WS"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 8社の最低（大問屋）。確かめること：出張費・交通費：出張費の扱いは記載なし(unknown)"
  },
  {
    ourModel: "GQ-2079WS",
    priceTaxIn: 89000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 90000,
      observedAt: "2026-12-15",
      url: "https://syouzikiya.jp/product/waterheater/item/GQ-2079WS"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 7社の最低（ジャパンネクストリテイリング株式会社）"
  },
  {
    ourModel: "FH-EH2422FAWL",
    priceTaxIn: 178399,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 179399,
      observedAt: "2026-12-15",
      url: "https://gas-kyuutouki.com/paloma/qo/kabe_eco.html"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 7社の最低（株式会社モアープランニング）"
  },
  {
    ourModel: "FH-EH2422SAWL",
    priceTaxIn: 141900,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 142900,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 7社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "FH-EH2022SAWL",
    priceTaxIn: 138500,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 139500,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 7社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "FH-EH1612SAWL",
    priceTaxIn: 151779,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 152779,
      observedAt: "2026-12-15",
      url: "https://gas-kyuutouki.com/paloma/qo/kabe_eco.html"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 3社の最低（株式会社モアープランニング）"
  },
  {
    ourModel: "FH-EH2422SARL",
    priceTaxIn: 176900,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 177900,
      observedAt: "2026-12-15",
      url: "https://syouzikiya.jp/product/waterheater/item/FH-EH2422SARL"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 2社の最低（ジャパンネクストリテイリング株式会社）"
  },
  {
    ourModel: "FH-2023SAW-1",
    priceTaxIn: 123100,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 124100,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/paloma/wall/BSET-P0-003-13A-20A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 7社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "PH-1617AW",
    priceTaxIn: 76300,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 77300,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/paloma/wall/BSET-P6-004-13A-15A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    includesNote: "リモコンは台所リモコンです（浴室リモコンは含みません）",
    note: "比べられる競合 6社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／リモコンは台所だけ（MC-150V（台所のみ。浴室リモコン別売））／商品保証 3 年"
  },
  {
    ourModel: "FH-2423SAW-1",
    priceTaxIn: 128000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 129000,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/paloma/wall/BSET-P4-003-13A-20A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 7社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "FH-2423FAWL-1",
    priceTaxIn: 151800,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 152800,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/itemlist.php"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 8社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "FH-1613SAW-1",
    priceTaxIn: 118200,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 119200,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/paloma/wall/BSET-P6-003-13A-15A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 7社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／商品保証 3 年"
  },
  {
    ourModel: "FH-2023SATL-1",
    priceTaxIn: 179421,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 180421,
      observedAt: "2026-12-15",
      url: "https://www.gasspec.jp/maker/html/kyuutou/paloma/furo-kyutou/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 1社の最低（株式会社ガスペック）"
  },
  {
    ourModel: "PH-2017AW",
    priceTaxIn: 71000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 72000,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/paloma/wall/BSET-P0-004-13A-15A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    includesNote: "リモコンは台所リモコンです（浴室リモコンは含みません）",
    note: "比べられる競合 6社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／リモコンは台所だけ（MC-150V（台所のみ。浴室リモコン別売））／商品保証 3 年"
  },
  {
    ourModel: "PH-2427AW",
    priceTaxIn: 81000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 82000,
      observedAt: "2026-12-15",
      url: "https://www.seikatsu-do.com/water-heater/boiler/paloma/wall/BSET-P4-009-13A-20A/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    includesNote: "リモコンは台所リモコンです（浴室リモコンは含みません）",
    note: "比べられる競合 3社の最低（生活堂）。確かめること：出張費・交通費：遠方出張費（「一部地域」と記載。横浜市が該当するかは記載なし）／リモコンは台所だけ（MC-150V（台所のみ））／商品保証 3 年"
  },
  {
    ourModel: "SRT-S377",
    priceTaxIn: 409000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 410000,
      observedAt: "2026-12-15",
      url: "https://syouzikiya.jp/ecocute/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 10社の最低（ジャパンネクストリテイリング株式会社）"
  },
  {
    ourModel: "SRT-S467",
    priceTaxIn: 431000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 432000,
      observedAt: "2026-12-15",
      url: "https://syouzikiya.jp/ecocute/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 10社の最低（ジャパンネクストリテイリング株式会社）"
  },
  {
    ourModel: "SRT-S467U",
    priceTaxIn: 449000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 450000,
      observedAt: "2026-12-15",
      url: "https://syouzikiya.jp/ecocute/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 9社の最低（ジャパンネクストリテイリング株式会社）"
  },
  {
    ourModel: "SRT-S377UZ",
    priceTaxIn: 468000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 469000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/maker/mitsubishi/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 8社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "SRT-P377UB",
    priceTaxIn: 641000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 642000,
      observedAt: "2026-12-15",
      url: "https://www.xn--ickkr9fygsf772tw1rwnji6o1z9c.com/mitsubishi-product/mitki37fopub/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 5社の最低（株式会社Earth22）"
  },
  {
    ourModel: "HE-J37NQS",
    priceTaxIn: 499000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 500000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/construction-set/he-j37lqs/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 5社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "HE-J46NQS",
    priceTaxIn: 526000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 527000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/maker/panasonic/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 5社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "HE-JU37NQS",
    priceTaxIn: 531000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 532000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/maker/panasonic/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 4社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "HE-W37LQS",
    priceTaxIn: 533000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 534000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/maker/panasonic/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 4社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "HE-JPU37NQS",
    priceTaxIn: 560000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 561000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/maker/panasonic/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 2社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "EA377AFV",
    priceTaxIn: 444000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 445000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/construction-set/eqa37yfv/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 6社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "EA467AFV",
    priceTaxIn: 482000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 483000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/maker/daikin/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 6社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "EN377AFV",
    priceTaxIn: 461000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 462000,
      observedAt: "2026-12-15",
      url: "https://oodonya.jp/product/product_description?body_product_number=EN377AFV%EF%BC%8BBRC083K1%EF%BC%8BKKC022E4"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 3社の最低（大問屋）。確かめること：出張費・交通費：出張費の扱いは記載なし(unknown)"
  },
  {
    ourModel: "EX377AFV",
    priceTaxIn: 472000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 473000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/maker/daikin/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 7社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "EA377AFTV",
    priceTaxIn: 498000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 499000,
      observedAt: "2026-12-15",
      url: "https://www.xn--ickkr9fygsf772tw1rwnji6o1z9c.com/daikin-product/dikui37foxp/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 3社の最低（株式会社Earth22）"
  },
  {
    ourModel: "CHP-37AZ2",
    priceTaxIn: 406000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 407000,
      observedAt: "2026-12-15",
      url: "https://oodonya.jp/product/product_description?body_product_number=CHP-37AZ2%EF%BC%8BRBP-GADW2(S)%EF%BC%8BCTU-FC28"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 5社の最低（大問屋）。確かめること：出張費・交通費：出張費の扱いは記載なし(unknown)"
  },
  {
    ourModel: "CHP-46AZ2",
    priceTaxIn: 432420,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 433420,
      observedAt: "2026-12-15",
      url: "https://ecocute.touryo.com/product/chp-46az2/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 6社の最低（株式会社メディオテクノ）。確かめること：出張費・交通費：「一部エリアは訪問費用24,000円（税別）」（対象エリアの明示なし）／商品保証 8 年"
  },
  {
    ourModel: "CHP-E37AZ2",
    priceTaxIn: 448000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 449000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/maker/corona/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 5社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "CHP-HXE37AZ2",
    priceTaxIn: 567000,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 568000,
      observedAt: "2026-12-15",
      url: "https://dennki-tobira.com/ecocute/maker/corona/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 2社の最低（フジサービス株式会社）。確かめること：出張費・交通費：施工センターから100km以上は別途交通費"
  },
  {
    ourModel: "CHP-E372AZ2",
    priceTaxIn: 468630,
    approvedAt: "2026-12-15",
    approvedBy: "サイトの運営の担当（2026-12-15 の作業の指示）",
    basis: "competitor-minus",
    competitorRef: {
      priceTaxIn: 469630,
      observedAt: "2026-12-15",
      url: "https://ecocute.touryo.com/products/corona/"
    },
    floorCheckedAt: null,
    floorWaiver: "原価を受け取る前に、2026-12-15 にサイトの運営の担当が「販売価格も出して」と指示。比べられる競合の最低価格−1,000円で公開",
    note: "比べられる競合 5社の最低（株式会社メディオテクノ）。確かめること：出張費・交通費：「一部エリアは訪問費用24,000円（税別）」（対象エリアの明示なし）／商品保証 8 年"
  },
];
