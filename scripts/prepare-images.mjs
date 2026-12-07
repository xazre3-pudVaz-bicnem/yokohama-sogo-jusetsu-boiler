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
const WORK_SOURCE = path.join(ROOT, "assets", "line", "2026-12-07");
const WORK_MAX_SIDE = 1200;

/** ぼかし：いったん 1/14 に縮めてから戻す（字と二次元コードの形が残らない） */
async function pixelate(buf, [left, top, width, height]) {
  const small = await sharp(buf)
    .extract({ left, top, width, height })
    .resize(Math.max(2, Math.round(width / 14)), Math.max(2, Math.round(height / 14)), { kernel: "cubic" })
    .toBuffer();
  return sharp(small).resize(width, height, { kernel: "cubic" }).blur(2).png().toBuffer();
}

// 銘板の二次元コード・製造番号の行・バーコード（元の写真の座標。拡大して位置を確かめた）
const MASK_RUX_02 = [[456, 746, 18, 22], [458, 796, 34, 12], [466, 915, 30, 14]];
const MASK_RUX_03 = [[248, 668, 36, 34], [278, 751, 56, 15], [256, 940, 66, 18]];
const MASK_RUF_05 = [[570, 723, 28, 40], [572, 802, 60, 22], [594, 1027, 34, 18]];
const MASK_TES_05 = [[471, 603, 26, 31], [384, 610, 66, 20]];

const WORK_PHOTOS = [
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

if (fs.existsSync(WORK_SOURCE)) {
  console.log("施工事例の写真");
  for (const w of WORK_PHOTOS) {
    const src = path.join(WORK_SOURCE, w.album, `${w.n}.jpg`);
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
  console.log("元の写真（assets/line/2026-12-07/）が無いので、施工事例の写真の作り直しは飛ばします。");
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
