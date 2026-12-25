/**
 * 画像の準備。
 *   node scripts/prepare-images.mjs   （npm run images:prepare）
 *
 * やること
 *   1. 元画像（assets/source/。Git 管理外）から、トップの冒頭の写真（PC 用・スマホ用）を作る
 *   2. SNS で共有されたときの画像（public/og-image.jpg）を作る
 *   3. 当社の現場の写真（assets/line/。Git 管理外）から、施工事例の写真（public/images/works/）を切り出して作る（下の WORK_PHOTOS）
 *   4. public/images/ にある画像の一覧（data/images.generated.json：パスと縦横のサイズ）を作り直す
 *
 * 画像の置き場所
 *   public/images/brand/   … ロゴ・LINE の QR コード（コーポレートサイトと同じもの）
 *   public/images/illust/  … 人物のイラスト（コーポレートサイトと同じもの。必要な分だけ）
 *   public/images/area/    … 地域のページの写真（出典の表示が必要。data/credits.ts）
 *   public/images/photos/  … このスクリプトが作る写真（トップの冒頭）
 *   public/images/site/    … 当社の現場の写真
 *   public/images/works/   … 施工事例の写真（当社が施工した現場の写真だけ）
 *   public/images/products/<メーカー>/ … 製品写真（メーカーの公式の写真だけ。記録は data/products/images.json、手順は docs/IMAGE_SOURCES.md）
 *   public/images/manufacturers/ … メーカーの公式ロゴ（記録は data/brand-logos.json）
 *
 * 元画像が無い環境（assets/ は Git に入れていない）では、1〜3 を飛ばして、4 だけを行う（作った写真は public/ に残っている）。
 * 写真を差し替えるときは、assets/source/ に元画像を置き、下の HERO の設定を直して実行する。
 * public/ に元画像を直接置かないこと（置いたものはすべて公開される）。元の写真には撮影データ（位置情報など）が付いていることがある。
 * ここで書き出す写真は、切り出しと縮小をして WebP にしたもので、撮影データは書き出さない（sharp は指定しない限りメタデータを書かない）。
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "images");

/**
 * トップの冒頭の写真。
 * いまは、Wikimedia Commons の実写（CC BY 2.0。新築の住宅の外壁に出ている、給湯器用の給水・給湯・ガスの配管）を使っている。
 * 出典の表示が必要（data/credits.ts）。当社の施工現場の写真が用意できたら、差し替える。
 *   wide … PC・タブレット用（横長）。写真の全体を使う
 *   tall … スマホ用（縦長）。配管の写っている右側だけを切り出す
 */
const HERO = {
  source: path.join(ROOT, "assets", "source", "hero-pipes-commons.jpg"),
  wide: { region: { left: 0, top: 200, width: 3840, height: 2160 }, width: 2400 },
  tall: { region: { left: 1960, top: 0, width: 1700, height: 2560 }, width: 1080 },
  og: { region: { left: 1500, top: 600, width: 2340, height: 1228 } },
};

async function emit(key, pipeline, { quality = 82 } = {}) {
  const file = path.join(OUT, `${key}.webp`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const info = await pipeline.webp({ quality, effort: 5 }).toFile(file);
  console.log(`  ${key}.webp  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)}KB`);
}

if (fs.existsSync(HERO.source)) {
  console.log("トップの冒頭の写真");
  await emit("photos/hero-wide", sharp(HERO.source).extract(HERO.wide.region).resize({ width: HERO.wide.width }));
  await emit("photos/hero-tall", sharp(HERO.source).extract(HERO.tall.region).resize({ width: HERO.tall.width }));

  console.log("共有用の画像（og-image.jpg）");
  const base = await sharp(HERO.source).extract(HERO.og.region).resize(1200, 630, { fit: "cover" }).toBuffer();
  const mark = await sharp(path.join(OUT, "brand", "logo-mark-dark.png")).resize({ height: 120 }).toBuffer();
  const FONT = "'Yu Gothic UI','Yu Gothic','Meiryo','Hiragino Sans',sans-serif";
  const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#020b24" stop-opacity="0.97"/>
      <stop offset="0.6" stop-color="#061537" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#061537" stop-opacity="0.35"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <rect x="0" y="612" width="1200" height="18" fill="#0d57e6"/>
  <text x="236" y="108" font-family="${FONT}" font-size="40" font-weight="700" letter-spacing="3" fill="#ffffff">株式会社 横浜総合住設</text>
  <text x="238" y="152" font-family="${FONT}" font-size="25" font-weight="700" letter-spacing="6" fill="#7dcbff">給湯器専門サイト</text>
  <text x="80" y="322" font-family="${FONT}" font-size="66" font-weight="700" fill="#ffffff">横浜市・戸塚区の</text>
  <text x="80" y="412" font-family="${FONT}" font-size="66" font-weight="700" fill="#ffffff">給湯器交換なら<tspan fill="#7dcbff">ヨコジュウ</tspan></text>
  <text x="82" y="490" font-family="${FONT}" font-size="27" fill="#dde1e8">ガス給湯器・エコジョーズ・エコキュート・ハイブリッド給湯器</text>
  <text x="82" y="536" font-family="${FONT}" font-size="27" fill="#dde1e8">機種の比較と、国の補助金の確認から、無料見積もりまで</text>
  <text x="1176" y="590" text-anchor="end" font-family="${FONT}" font-size="15" fill="#b8c2d3">Photo: Inomshog / CC BY 2.0</text>
</svg>`);
  await sharp(base)
    .composite([
      { input: overlay, left: 0, top: 0 },
      { input: mark, left: 76, top: 44 },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(ROOT, "public", "og-image.jpg"));
  console.log("  og-image.jpg  1200x630");
} else {
  console.log("元画像（assets/source/hero-pipes-commons.jpg）が無いので、写真の作り直しは飛ばします。");
}

/**
 * 施工事例の写真（data/works.ts）。当社の現場の写真から、使う範囲だけを切り出す。
 *   元の写真：assets/line/<受け取った日>/<アルバム>/<番号>.jpg（Git 管理外。撮影データつき）
 *   書き出し：public/images/works/<事例の slug>/<名前>.webp（長い辺 1200px まで・撮影データなし）
 *   region：[左, 上, 幅, 高さ]（元の写真の向きを直したあとの画素）
 * 切り出す範囲は、人・お客様の持ち物（ごみ箱・袋・靴・窓の奥の室内）・ご近所の家・車のナンバー・カレンダー・
 * ガス工事の表示札（監督者の名前の手書き）・銘板の製造番号と二次元コードを外して決める（写真を大きく開いて確かめた。記録は docs/IMAGE_SOURCES.md の「6.」）。
 * 名前の before・after・process は施工前・施工後・工事の様子、cover は一覧の札と共有用（4:3 に切り出したもの）。
 *   masks：ぼかす範囲（[左, 上, 幅, 高さ]。元の写真の座標）。機器の全体を写した写真で、切り出すと機器が欠けてしまうときに、
 *   銘板の二次元コード・製造番号の行・下のバーコードを、切り出す前にぼかす（2026-12-07。拡大すると読めたため）
 */
// 元の写真は assets/line/<受け取った日>/<アルバム>/NN.jpg。from を書かない写真は、2026-12-07 に受け取ったもの
const WORK_ROOT = path.join(ROOT, "assets", "line");
const WORK_DEFAULT_FROM = "2026-12-07";
const WORK_MAX_SIDE = 1200;

/** ぼかし：いったん 1/14 に縮めてから戻す（字と二次元コードの形が残らない）。5つ目の値を書くと、その大きさの升目まで縮める（大きいほど形が残らない） */
async function pixelate(buf, [left, top, width, height, block = 14]) {
  const small = await sharp(buf)
    .extract({ left, top, width, height })
    .resize(Math.max(2, Math.round(width / block)), Math.max(2, Math.round(height / block)), { kernel: "cubic" })
    .toBuffer();
  return sharp(small).resize(width, height, { kernel: "cubic" }).blur(2).png().toBuffer();
}

// 銘板の二次元コード・製造番号の行・バーコード（元の写真の座標。拡大して位置を確かめた）
const MASK_RUX_02 = [[456, 746, 18, 22], [458, 796, 34, 12], [466, 915, 30, 14]];
const MASK_RUX_03 = [[248, 668, 36, 34], [278, 751, 56, 15], [256, 940, 66, 18]];
const MASK_RUF_05 = [[570, 723, 28, 40], [572, 802, 60, 22], [594, 1027, 34, 18]];
const MASK_TES_05 = [[471, 603, 26, 31], [384, 610, 66, 20]];
// 2026-12-11 の貯湯ユニットの銘板（13）の製造番号の値（バーコードと二次元コードは、切り出す範囲の外）
const MASK_SRT_13 = [[645, 751, 145, 40]];
// 2026-12-17 のコロナの貯湯ユニットの銘板（10）の製造番号の値と二次元コード
const MASK_CORONA_10 = [[425, 748, 360, 56], [790, 726, 80, 80]];
// 2026-12-17 の台所のリモコン（12）の画面に映り込んだ、撮影した人の影。形が残らないよう、画面の内側全体を 2×2 の升目まで縮めて戻す
const MASK_CORONA_12 = [[620, 313, 284, 152, 400]];
// 2026-12-18 のノーリツの熱源機の銘板（08）の製造番号の値（二次元コードとバーコードは、切り出す範囲の外）
const MASK_GTH_08 = [[272, 787, 186, 23]];

const WORK_PHOTOS = [
  // ---- 2026-12-25 に受け取った写真：給湯器のほかの工事（太陽光発電・エアコンの修理）。施工事例の一覧の下の区画だけで使う ----
  // 屋根の写真はご近所の家と街並みを切り落とす。銘板の写真は使わない（製造番号）
  { key: "other/solar-panels", from: "2026-12-25", album: "solar-power-conditioner", n: "322", region: [380, 330, 1037, 778] },
  { key: "other/solar-power-conditioner", from: "2026-12-25", album: "solar-power-conditioner", n: "317", region: [220, 240, 888, 666] },
  { key: "other/aircon-flare", from: "2026-12-25", album: "aircon-repair", n: "15", region: [0, 700, 3024, 2268] },
  // ---- 2026-12-18 に受け取ったアルバム「施工写真」（from: "2026-12-18"。5つの現場の写真が1つのアルバムに入っていたので、現場ごとに分けた）----
  // 2026-12-17 エコキュート取替（コロナ → コロナ。マンションのベランダ）。01 の左のベランダの外と右のガラス戸、
  // 08（夜）の左の街の明かり・お店の看板と右のガラス戸の向こう、07 の左の段ボールと下の工具の袋を外す。
  // 使わない：02・03・11（古い機器と新しいヒートポンプユニットの銘板。型番を読むのにだけ使った）、06（05 と同じ配管を横から撮ったもの）
  { key: "ecocute-corona-ctu-s30az2/before-units", from: "2026-12-18", album: "2026-12-17-ecocute-corona", n: "01", region: [60, 80, 820, 1230] },
  { key: "ecocute-corona-ctu-s30az2/after-units", from: "2026-12-18", album: "2026-12-17-ecocute-corona", n: "08", region: [210, 170, 650, 1150] },
  { key: "ecocute-corona-ctu-s30az2/before-heatpump", from: "2026-12-18", album: "2026-12-17-ecocute-corona", n: "04", region: [0, 30, 1300, 975] },
  { key: "ecocute-corona-ctu-s30az2/after-heatpump", from: "2026-12-18", album: "2026-12-17-ecocute-corona", n: "09", region: [40, 30, 1300, 975] },
  { key: "ecocute-corona-ctu-s30az2/process-piping", from: "2026-12-18", album: "2026-12-17-ecocute-corona", n: "05", region: [0, 0, 1477, 1108] },
  { key: "ecocute-corona-ctu-s30az2/process-removed", from: "2026-12-18", album: "2026-12-17-ecocute-corona", n: "07", region: [285, 560, 535, 440] },
  { key: "ecocute-corona-ctu-s30az2/after-label", from: "2026-12-18", album: "2026-12-17-ecocute-corona", n: "10", region: [190, 390, 755, 425], masks: MASK_CORONA_10 },
  { key: "ecocute-corona-ctu-s30az2/after-remote-kitchen", from: "2026-12-18", album: "2026-12-17-ecocute-corona", n: "12", region: [400, 180, 800, 600], masks: MASK_CORONA_12 },
  { key: "ecocute-corona-ctu-s30az2/after-remote-bath", from: "2026-12-18", album: "2026-12-17-ecocute-corona", n: "13", region: [330, 180, 980, 735] },
  { key: "ecocute-corona-ctu-s30az2/cover", from: "2026-12-18", album: "2026-12-17-ecocute-corona", n: "09", region: [40, 30, 1300, 975] },
  // 2026-12-18 TES取替（東京ガスの TES の熱源機 → ノーリツ。外廊下に面したパイプシャフトの中）。地域は分からない。
  // 左の外廊下（ほかのお宅の門扉）、下のガスメーター・水道のメーター、右の扉の養生の布を外す。
  // 使わない：02（古い機器の銘板。型番を読むのにだけ使った）、03（下の配管。ガスメーターの表示が写る）、07（機器の中の基板）
  { key: "tes-noritz-gth-2454saw3h/before-unit", from: "2026-12-18", album: "2026-12-18-tes", n: "01", region: [330, 40, 520, 830] },
  { key: "tes-noritz-gth-2454saw3h/after-unit", from: "2026-12-18", album: "2026-12-18-tes", n: "04", region: [380, 100, 540, 990] },
  { key: "tes-noritz-gth-2454saw3h/after-label", from: "2026-12-18", album: "2026-12-18-tes", n: "08", region: [150, 460, 700, 395], masks: MASK_GTH_08 },
  { key: "tes-noritz-gth-2454saw3h/after-remote-kitchen", from: "2026-12-18", album: "2026-12-18-tes", n: "06", region: [300, 320, 740, 780] },
  { key: "tes-noritz-gth-2454saw3h/after-remote-bath", from: "2026-12-18", album: "2026-12-18-tes", n: "05", region: [180, 220, 940, 560] },
  { key: "tes-noritz-gth-2454saw3h/cover", from: "2026-12-18", album: "2026-12-18-tes", n: "04", region: [230, 380, 680, 510] },
  // ---- 2026-12-14 に受け取ったアルバム（from: "2026-12-14"）----
  // 2026-12-12 エコキュート2台同時取替（ナショナル → パナソニック）。01 だけが昼の交換前、02〜08 は夜の交換後。
  // 02 の右の柵の向こうの車のナンバー、05 の上の建物の窓、03・04（建物の外廊下）を外す
  { key: "ecocute-two-units-panasonic/before-tanks", from: "2026-12-14", album: "2026-12-12-ecocute-two-units", n: "01", region: [100, 80, 840, 1360] },
  { key: "ecocute-two-units-panasonic/after-tanks", from: "2026-12-14", album: "2026-12-12-ecocute-two-units", n: "02", region: [0, 150, 830, 1200] },
  { key: "ecocute-two-units-panasonic/after-heatpumps", from: "2026-12-14", album: "2026-12-12-ecocute-two-units", n: "05", region: [240, 420, 700, 1057] },
  { key: "ecocute-two-units-panasonic/process-piping", from: "2026-12-14", album: "2026-12-12-ecocute-two-units", n: "08", region: [0, 60, 1477, 1048] },
  { key: "ecocute-two-units-panasonic/cover", from: "2026-12-14", album: "2026-12-12-ecocute-two-units", n: "02", region: [0, 300, 800, 600] },
  // 2026-12-11 電温→エコキュート（東芝の電気温水器 → 三菱電機）。ご近所の家・灯油の容器・工具箱・通路のお客様の物・左下の橙色の物を外す
  { key: "ecocute-mitsubishi-srt-nt377/before-heater", from: "2026-12-14", album: "2026-12-11-electric-to-ecocute", n: "01", region: [300, 170, 470, 880] },
  { key: "ecocute-mitsubishi-srt-nt377/after-system", from: "2026-12-14", album: "2026-12-11-electric-to-ecocute", n: "15", region: [45, 130, 600, 1250] },
  { key: "ecocute-mitsubishi-srt-nt377/before-remote", from: "2026-12-14", album: "2026-12-11-electric-to-ecocute", n: "04", region: [230, 290, 400, 740] },
  { key: "ecocute-mitsubishi-srt-nt377/after-remote", from: "2026-12-14", album: "2026-12-11-electric-to-ecocute", n: "14", region: [100, 360, 620, 600] },
  { key: "ecocute-mitsubishi-srt-nt377/process-removed", from: "2026-12-14", album: "2026-12-11-electric-to-ecocute", n: "06", region: [40, 720, 480, 520] },
  { key: "ecocute-mitsubishi-srt-nt377/process-wiring", from: "2026-12-14", album: "2026-12-11-electric-to-ecocute", n: "11", region: [0, 0, 1108, 1477] },
  { key: "ecocute-mitsubishi-srt-nt377/process-piping", from: "2026-12-14", album: "2026-12-11-electric-to-ecocute", n: "12", region: [60, 20, 1340, 1060] },
  { key: "ecocute-mitsubishi-srt-nt377/after-heatpump", from: "2026-12-14", album: "2026-12-11-electric-to-ecocute", n: "17", region: [45, 0, 1080, 1000] },
  { key: "ecocute-mitsubishi-srt-nt377/after-label", from: "2026-12-14", album: "2026-12-11-electric-to-ecocute", n: "13", region: [360, 140, 660, 685], masks: MASK_SRT_13 },
  { key: "ecocute-mitsubishi-srt-nt377/cover", from: "2026-12-14", album: "2026-12-11-electric-to-ecocute", n: "17", region: [45, 40, 1080, 810] },
  // 2026-12-10 新築ユコア（ノーリツのハイブリッド給湯機）。上のご近所の建物・右の物置と土のう・左の別の給湯器（03）・インターホン（09）・
  // 銘板の製造番号とバーコード・二次元コードを外す。15（配管の図）は写真ではないので使わない
  { key: "hybrid-noritz-sh-q1401/before-place", from: "2026-12-14", album: "2026-12-10-new-build-yucoa", n: "01", region: [0, 560, 600, 800] },
  { key: "hybrid-noritz-sh-q1401/after-units", from: "2026-12-14", album: "2026-12-10-new-build-yucoa", n: "04", region: [60, 130, 720, 1310] },
  { key: "hybrid-noritz-sh-q1401/after-tank", from: "2026-12-14", album: "2026-12-10-new-build-yucoa", n: "05", region: [450, 200, 340, 1150] },
  { key: "hybrid-noritz-sh-q1401/before-bath", from: "2026-12-14", album: "2026-12-10-new-build-yucoa", n: "02", region: [150, 40, 760, 640] },
  { key: "hybrid-noritz-sh-q1401/after-bath", from: "2026-12-14", album: "2026-12-10-new-build-yucoa", n: "10", region: [380, 180, 760, 570] },
  { key: "hybrid-noritz-sh-q1401/after-kitchen-remote", from: "2026-12-14", album: "2026-12-10-new-build-yucoa", n: "09", region: [340, 360, 500, 500] },
  { key: "hybrid-noritz-sh-q1401/process-piping", from: "2026-12-14", album: "2026-12-10-new-build-yucoa", n: "08", region: [0, 300, 1108, 900] },
  { key: "hybrid-noritz-sh-q1401/after-label-tank", from: "2026-12-14", album: "2026-12-10-new-build-yucoa", n: "12", region: [325, 775, 335, 228] },
  { key: "hybrid-noritz-sh-q1401/after-label-gas", from: "2026-12-14", album: "2026-12-10-new-build-yucoa", n: "14", region: [130, 385, 880, 355] },
  { key: "hybrid-noritz-sh-q1401/cover", from: "2026-12-14", album: "2026-12-10-new-build-yucoa", n: "04", region: [60, 460, 840, 630] },
  // ---- 2026-12-07 に受け取ったアルバム ----
  // 2026-11-26 エコキュート工事（三菱電機 → ダイキン）。09・10 の手前のごみ箱と奥の家、15 の靴と道具・オレンジの袋、14 の取扱説明の紙、07 の下の冊子を外す
  { key: "ecocute-daikin-txn377afv/before-tank", album: "2026-11-26-ecocute", n: "20", region: [226, 165, 527, 850] },
  { key: "ecocute-daikin-txn377afv/after-tank", album: "2026-11-26-ecocute", n: "10", region: [201, 95, 598, 965] },
  { key: "ecocute-daikin-txn377afv/before-piping", album: "2026-11-26-ecocute", n: "17", region: [0, 0, 1477, 1000] },
  { key: "ecocute-daikin-txn377afv/process-removed", album: "2026-11-26-ecocute", n: "15", region: [330, 460, 720, 640] },
  { key: "ecocute-daikin-txn377afv/process-piping", album: "2026-11-26-ecocute", n: "14", region: [120, 0, 1240, 930] },
  { key: "ecocute-daikin-txn377afv/process-wiring", album: "2026-11-26-ecocute", n: "13", region: [0, 0, 1477, 1108] },
  { key: "ecocute-daikin-txn377afv/after-heatpump", album: "2026-11-26-ecocute", n: "11", region: [440, 0, 1037, 1010] },
  { key: "ecocute-daikin-txn377afv/after-label", album: "2026-11-26-ecocute", n: "03", region: [205, 105, 665, 300] },
  { key: "ecocute-daikin-txn377afv/after-testrun", album: "2026-11-26-ecocute", n: "07", region: [150, 290, 840, 620] },
  { key: "ecocute-daikin-txn377afv/cover", album: "2026-11-26-ecocute", n: "11", region: [450, 0, 1027, 770] },
  // 2026-11-27 エコキュート工事（ナショナル → パナソニック。マンションのベランダ）。窓の奥の室内（カーテン・床）、13 の青い工具の袋を外す
  { key: "ecocute-panasonic-he-c30nq/before-units", album: "2026-11-27-ecocute", n: "13", region: [200, 110, 695, 1235] },
  { key: "ecocute-panasonic-he-c30nq/after-units", album: "2026-11-27-ecocute", n: "04", region: [118, 280, 892, 980] },
  { key: "ecocute-panasonic-he-c30nq/before-remote", album: "2026-11-27-ecocute", n: "10", region: [300, 180, 850, 638] },
  { key: "ecocute-panasonic-he-c30nq/after-remote", album: "2026-11-27-ecocute", n: "06", region: [380, 230, 700, 525] },
  { key: "ecocute-panasonic-he-c30nq/before-heatpump", album: "2026-11-27-ecocute", n: "12", region: [150, 125, 1310, 983] },
  { key: "ecocute-panasonic-he-c30nq/process-removed", album: "2026-11-27-ecocute", n: "09", region: [140, 560, 968, 726] },
  { key: "ecocute-panasonic-he-c30nq/after-label", album: "2026-11-27-ecocute", n: "01", region: [352, 495, 571, 428] },
  { key: "ecocute-panasonic-he-c30nq/cover", album: "2026-11-27-ecocute", n: "04", region: [118, 520, 892, 669] },
  // 2026-11-23 ふろ給湯器取替工事（リンナイ）。隣の擁壁と奥の敷地、04 のガス工事の表示札を外す
  { key: "gas-water-heater-rinnai-ruf-245saw/before-unit", album: "2026-11-23-bath-water-heater-replacement", n: "11", region: [120, 250, 560, 1050] },
  { key: "gas-water-heater-rinnai-ruf-245saw/after-unit", album: "2026-11-23-bath-water-heater-replacement", n: "05", region: [150, 0, 720, 1360], masks: MASK_RUF_05 },
  { key: "gas-water-heater-rinnai-ruf-245saw/before-piping", album: "2026-11-23-bath-water-heater-replacement", n: "10", region: [60, 0, 960, 1280] },
  { key: "gas-water-heater-rinnai-ruf-245saw/after-piping", album: "2026-11-23-bath-water-heater-replacement", n: "04", region: [120, 335, 855, 1140] },
  { key: "gas-water-heater-rinnai-ruf-245saw/process-removed", album: "2026-11-23-bath-water-heater-replacement", n: "09", region: [230, 820, 420, 657] },
  { key: "gas-water-heater-rinnai-ruf-245saw/after-label", album: "2026-11-23-bath-water-heater-replacement", n: "03", region: [340, 960, 270, 335] },
  { key: "gas-water-heater-rinnai-ruf-245saw/after-remote-kitchen", album: "2026-11-23-bath-water-heater-replacement", n: "02", region: [230, 330, 680, 600] },
  { key: "gas-water-heater-rinnai-ruf-245saw/after-remote-bath", album: "2026-11-23-bath-water-heater-replacement", n: "01", region: [300, 230, 800, 600] },
  { key: "gas-water-heater-rinnai-ruf-245saw/cover", album: "2026-11-23-bath-water-heater-replacement", n: "05", region: [0, 30, 870, 652], masks: MASK_RUF_05 },
  // 2026-11-02 新規給湯器水栓取付工事（リンナイ）。06 の洗濯機・扉を外す
  { key: "gas-water-heater-rinnai-rux-a1015w/before-wall", album: "2026-11-02-water-heater-faucet-new", n: "01", region: [100, 140, 900, 1200] },
  { key: "gas-water-heater-rinnai-rux-a1015w/after-unit", album: "2026-11-02-water-heater-faucet-new", n: "02", region: [60, 40, 1048, 1397], masks: MASK_RUX_02 },
  { key: "gas-water-heater-rinnai-rux-a1015w/after-unit-close", album: "2026-11-02-water-heater-faucet-new", n: "03", region: [120, 80, 930, 1240], masks: MASK_RUX_03 },
  { key: "gas-water-heater-rinnai-rux-a1015w/after-label", album: "2026-11-02-water-heater-faucet-new", n: "05", region: [225, 1060, 300, 222] },
  { key: "gas-water-heater-rinnai-rux-a1015w/after-faucet", album: "2026-11-02-water-heater-faucet-new", n: "06", region: [290, 260, 430, 700] },
  { key: "gas-water-heater-rinnai-rux-a1015w/cover", album: "2026-11-02-water-heater-faucet-new", n: "02", region: [100, 330, 960, 720], masks: MASK_RUX_02 },
  // 2026-11-14 TES工事（ノーリツ）。サンダル・エアコンの室外機・ドア、06 のガス工事の表示札、10 のカレンダーと壁の掲示を外す
  { key: "tes-heat-source-noritz/before-units", album: "2026-11-14-tes", n: "01", region: [360, 130, 670, 970] },
  { key: "tes-heat-source-noritz/after-unit", album: "2026-11-14-tes", n: "05", region: [90, 60, 940, 1360], masks: MASK_TES_05 },
  { key: "tes-heat-source-noritz/process-inside", album: "2026-11-14-tes", n: "06", region: [0, 345, 1108, 831] },
  { key: "tes-heat-source-noritz/after-remote-kitchen", album: "2026-11-14-tes", n: "10", region: [125, 215, 905, 905] },
  { key: "tes-heat-source-noritz/after-remote-bath", album: "2026-11-14-tes", n: "09", region: [380, 200, 800, 600] },
  { key: "tes-heat-source-noritz/cover", album: "2026-11-14-tes", n: "05", region: [90, 60, 940, 705], masks: MASK_TES_05 },
];

if (fs.existsSync(WORK_ROOT)) {
  console.log("施工事例の写真");
  for (const w of WORK_PHOTOS) {
    const src = path.join(WORK_ROOT, w.from ?? WORK_DEFAULT_FROM, w.album, `${w.n}.jpg`);
    if (!fs.existsSync(src)) {
      console.log(`  元の写真がありません（飛ばします）：${path.relative(ROOT, src)}`);
      continue;
    }
    const [left, top, width, height] = w.region;
    const long = Math.max(width, height);
    let base = sharp(src).rotate();
    if (w.masks?.length) {
      const buf = await base.png().toBuffer();
      const layers = await Promise.all(w.masks.map(async (m) => ({ input: await pixelate(buf, m), left: m[0], top: m[1] })));
      base = sharp(await sharp(buf).composite(layers).png().toBuffer());
    }
    let pipeline = base.extract({ left, top, width, height });
    if (long > WORK_MAX_SIDE) pipeline = pipeline.resize(width >= height ? { width: WORK_MAX_SIDE } : { height: WORK_MAX_SIDE });
    await emit(`works/${w.key}`, pipeline, { quality: 80 });
  }
} else {
  console.log("元の写真（assets/line/）が無いので、施工事例の写真の作り直しは飛ばします。");
}

/* 画像の一覧（製品写真は商品データに寸法を持つので、ここには入れない） */
const manifest = {};
function walk(dir) {
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) {
      if (path.relative(OUT, full).split(path.sep)[0] === "products") continue;
      walk(full);
    } else if (/\.(webp|png|jpe?g)$/i.test(name)) {
      manifest[path.relative(OUT, full).replace(/\\/g, "/").replace(/\.[^.]+$/, "")] = full;
    }
  }
}
walk(OUT);
const out = {};
for (const [key, file] of Object.entries(manifest)) {
  const meta = await sharp(file).metadata();
  out[key] = { src: `/images/${path.relative(OUT, file).replace(/\\/g, "/")}`, width: meta.width, height: meta.height };
}
fs.writeFileSync(path.join(ROOT, "data", "images.generated.json"), `${JSON.stringify(out, null, 2)}\n`);
console.log(`画像の一覧を書き出しました（${Object.keys(out).length} 件）→ data/images.generated.json`);
