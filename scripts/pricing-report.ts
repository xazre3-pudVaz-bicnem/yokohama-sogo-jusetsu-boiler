/**
 * 価格の候補の一覧と点検。
 *   npm run pricing:report                 … 候補の一覧を画面に出す（何も書き換えない）
 *   npm run pricing:report -- --write      … CSV を書く（price-candidates.csv・competitor-prices.csv）
 *   npm run pricing:report -- --write --with-floor … 下限（原価＋粗利）の列も書く
 *   npm run pricing:check                  … 点検だけ（誤りがあれば終了コード 1。npm run check からも走る）
 *
 * 候補 ＝ 比べられる競合の最低価格（工事費込み・税込）− 1,000円。候補は画面に出ない（会社の承認 data/pricing/approvals.ts が要る）。
 *
 * 原価・private/ の競合の価格の記録の読み方は scripts/pricing-data.ts。
 * CSV は、Git に入らない private/pricing-report/ に書く（リポジトリは公開されている。下限の列からは原価が、
 * 競合の一覧からは価格の決め方が分かる）。ほかの場所に書くときは --out <フォルダ>（下限の列は、private/ の中にしか書かない）。
 */
import fs from "node:fs";
import path from "node:path";
import { getCategory } from "@/data/categories";
import { candidateFor, candidateLabels, caveats, csvCell, invalidReason, pricingIssues, type CandidateStatus } from "@/lib/pricing";
import { capacityLabel, getBrand, productPath, products } from "@/lib/products";
import { todayJst } from "@/lib/subsidy";
import { loadCosts, loadObservations, PRIVATE_DIR } from "./pricing-data";

const argv = process.argv.slice(2);
const args = new Set(argv);
const today = todayJst();
const catalog = products.map((p) => p.modelNumber);
const linePricedModels = products.filter((p) => [p.salesPrice, p.remotePrice, p.installationPrice, p.disposalPrice].some((v) => v !== null)).map((p) => p.modelNumber);

const { costs, from: costsFrom } = loadCosts();
const { observations, privateFrom, privateCount } = loadObservations();
const { errors, warnings } = pricingIssues(catalog, today, { observations, costs, costsLoaded: costsFrom !== null, linePricedModels });
const sourceNote = `競合の価格 ${observations.length} 件（うち private/ ${privateFrom ? `${privateCount} 件` : "ファイルなし"}）・原価 ${costsFrom ? `${costs.length} 件` : "ファイルなし"}`;

if (args.has("--check")) {
  for (const w of warnings) console.log(`△ ${w}`);
  for (const e of errors) console.log(`✕ ${e}`);
  console.log(`価格データの点検：誤り ${errors.length} 件・注意 ${warnings.length} 件（${sourceNote}）`);
  process.exit(errors.length ? 1 : 0);
}

const rows = products.map((p) => ({ p, c: candidateFor(p.modelNumber, today, { observations, costs }) }));

const counts = new Map<CandidateStatus, number>();
for (const { c } of rows) counts.set(c.status, (counts.get(c.status) ?? 0) + 1);

console.log(`価格の候補（${today}・カタログ ${products.length} 機種・${sourceNote}）`);
for (const [s, n] of counts) console.log(`  ${candidateLabels[s]}：${n}`);
console.log("");
for (const { p, c } of rows.filter((r) => r.c.status !== "no-competitor")) {
  const m = c.competitorMin!;
  console.log(
    `${getBrand(p.brand).name} ${p.modelNumber}｜競合の最低 ${m.priceTaxIn?.toLocaleString()}円（${m.operator}・${m.observedAt}・${c.comparableCount}社）→ 候補 ${c.candidate?.toLocaleString()}円｜${candidateLabels[c.status]}`,
  );
  for (const note of caveats(m)) console.log(`    確かめること：${note}`);
}
for (const w of warnings) console.log(`△ ${w}`);
for (const e of errors) console.log(`✕ ${e}`);

if (args.has("--write")) {
  const outIdx = argv.indexOf("--out");
  const dir = path.resolve(outIdx >= 0 && argv[outIdx + 1] ? argv[outIdx + 1] : path.join(PRIVATE_DIR, "pricing-report"));
  const insidePrivate = (dir + path.sep).startsWith(PRIVATE_DIR + path.sep);
  const withFloor = args.has("--with-floor");
  if (withFloor && !insidePrivate) {
    console.error(`✕ 下限の列（--with-floor）は、Git に入らない private/ の中にしか書きません（指定：${dir}）`);
    process.exit(1);
  }
  fs.mkdirSync(dir, { recursive: true });
  const head = ["メーカー", "型番", "種類", "号数・容量", "機能", "設置", "ページ", "比べられる競合の数", "競合の最低価格（税込・工事費込み）", "その会社", "調べた日", "URL", "候補（最低価格−1,000円）", "下限（原価＋粗利）", "承認済みの価格", "候補−いまの価格", "状態", "最低価格の記録で確かめること"];
  const lines = [head.join(",")];
  for (const { p, c } of rows) {
    const m = c.competitorMin;
    lines.push(
      [getBrand(p.brand).name, p.modelNumber, getCategory(p.category).shortName, capacityLabel(p), p.functions.label, p.installationType.label, productPath(p), c.comparableCount, m?.priceTaxIn ?? "", m?.operator ?? "", m?.observedAt ?? "", m?.url ?? "", c.candidate ?? "", withFloor ? (c.floor ?? "") : "", c.current ?? "", c.diffVsCurrent ?? "", candidateLabels[c.status], m ? caveats(m).join("／") : ""]
        .map(csvCell)
        .join(","),
    );
  }
  // Excel で文字化けしないよう、先頭に BOM を付ける
  fs.writeFileSync(path.join(dir, "price-candidates.csv"), "﻿" + lines.join("\n") + "\n");

  const oHead = ["当社の型番", "カタログ", "運営会社", "サイト", "URL", "調べた日", "掲載の型番", "型番の一致", "総額（税込）", "含むもの", "含まないもの", "リモコン", "商品保証（年）", "工事保証（年）", "横浜市", "補助金", "条件", "在庫", "比べられるか", "理由", "比べる材料に使えない理由（今日の時点）", "確かめること", "メモ"];
  const oLines = [oHead.join(",")];
  for (const o of observations) {
    oLines.push(
      [o.ourModel, o.catalog ? "あり" : "なし", o.operator, o.site, o.url, o.observedAt, o.listedModel, o.modelMatch, o.priceTaxIn ?? "", o.includes.join("・"), o.excludes.join("・"), o.remoteModel ?? "", o.warrantyProductYears ?? "", o.warrantyWorkYears ?? "", o.yokohamaService, o.subsidyBasis, o.campaign ?? "", o.stockNote ?? "", o.comparable ? "はい" : "いいえ", o.reason, invalidReason(o, today) ?? "", caveats(o).join("／"), o.notes ?? ""]
        .map(csvCell)
        .join(","),
    );
  }
  fs.writeFileSync(path.join(dir, "competitor-prices.csv"), "﻿" + oLines.join("\n") + "\n");
  console.log(`\n書き出し：${dir} の price-candidates.csv（${rows.length} 行）・competitor-prices.csv（${observations.length} 行）${insidePrivate ? "（Git に入らない場所）" : "（Git に入る場所なら、コミットする前に中身を確かめる）"}`);
}

process.exit(errors.length ? 1 : 0);
