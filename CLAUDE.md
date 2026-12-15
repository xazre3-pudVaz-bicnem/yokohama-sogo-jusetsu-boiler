# 横浜総合住設 給湯器専門サイト（このリポジトリの約束ごと）

ルートの `c:\projects\CLAUDE.md`（制作の基準）に加えて、このサイトでは次を守る。

## 事実と推測

- 書いてよいのは、公式の資料（メーカー・国・横浜市・統計）と、会社に確かめたことだけ。推測で埋めない。
  - 当社の販売価格・保証・施工実績・補助金の登録事業者かどうかは、確かめるまで書かない（データは null／"pending"）。
  - メーカーの製品写真・ロゴは、2026-10-15 に依頼者から「使用許可を取得済み」と連絡を受けて掲載している（記録は `docs/IMAGE_SOURCES.md`）。使うのはメーカーの公式サイト・公式資料のものだけ。縮小と形式の変換のほかは加工しない。
  - 写真は型番との対応を確かめる。外観の違う機種に、似た写真を流用しない（メーカーが共通で使う写真は「シリーズ共通イメージ」と添える。合う写真が無ければ載せない）。
  - 架空の型番・機種・施工事例・口コミ・評価・在庫・順位（「人気No.1」など）・割引率（「最大80％OFF」など）は作らない。
  - ほかの販売店の価格や写真は使わない。AI で生成した給湯器の画像は使わない。
  - 製品以外の画像（背景・暮らしの情景・仕組みのイラスト）を AI（Codex の画像生成など）で作るときは、`AGENTS.md` の「画像を作るとき」に従い、`docs/IMAGE_SOURCES.md` の「5. AI で作った画像」に記録する。
  - メーカー希望小売価格を、当社の販売価格のように大きく見せない（価格が未設定の機種は「工事費込み価格：無料お見積もり」を主に出す）。
- 会社の情報は `lib/site.ts` の1か所。コーポレートサイトと同じ内容にする。
- 補助金の金額・期限・条件は `data/subsidy/programs.ts` の1か所。ページには数字を直書きせず `{{名前}}`（`lib/tokens.ts`）で書く。直したら確認日と `docs/VERIFIED_FACTS.md` も直す。
- ガス給湯器・エコジョーズを、給湯省エネ2026事業の対象のように見せない。「必ず受け取れる」「全機種が対象」と書かない。
- `data/subsidy/programs.ts`・`lib/site.ts`・`data/areas.ts`・商品データを直したら、`npm run blog:facts` で事実シート（`docs/VERIFIED_FACTS.md`）を作り直す（しないと、コラムの毎日の自己検査が止める）。

## 商品データ

- `data/products/<メーカー>.ts`。手順と記録は `docs/PRODUCT_DATA.md`。
- 製品写真の記録は `data/products/images.json`、ロゴは `data/brand-logos.json` の1か所（画面のどこにも、写真の場所を直書きしない）。手順は `docs/IMAGE_SOURCES.md`。
- 表示する文に、調べたときのメモ書き（「カタログの表記は…」「未確認」）や部品の価格を残さない（`npm run data:check` が見つける）。
- 機種の URL（slug）は公開後に変えない。

## コーポレートサイトとの関係

- コーポレートサイト（`c:\projects\yokohamatotalhousingsolutions`）のコード・データは変更しない。連携は `docs/CORPORATE_SITE_LINKS.md` に提案として書く。
- 環境変数・API キーは、このサイトだけのものを使う。ほかのプロジェクトのキーを使わない。キーやアドレスを Git に入れない。

## 書き方

- 日本語は、です・ます。一文を短く、やさしい言葉で。絵文字・定型の売り文句は使わない。
- デザインは、キンライサー（https://www.kyutooki.com/）のような明るい作り（2026-10-15 の依頼）。ロゴ・写真・キャラクター・文章は参考サイトのものを使わず、確かめられない表示（割引率・売上No.1・件数など）も真似しない。色の役割は `app/globals.css` の先頭。
- 見積もりのボタンは、赤（この商品で見積もり・無料見積もり）と黄色（写真でかんたん見積もり）。ヘッダー・トップの冒頭・商品カードと機種のページ・ページの最後・スマホの下部に置く。本文の途中で、同じボタンを何度も繰り返さない。
- 自動応答チャット（ゆげまる）は、サイトのデータにあることだけを答える（`lib/chat/knowledge.ts` の決まり）。チャットのために新しい事実を書き足さない。
- 動かないフォームへ誘導しない。メール送信の設定（RESEND_API_KEY・CONTACT_TO_EMAIL）が無い本番では、フォームの代わりに LINE と電話の案内を出す。
- アクセス解析は GA4（「ヨコジュウ 給湯器」`G-TJWSPWD3NB`。2026-12-15 から。`lib/analytics.ts`・[docs/analytics.md](docs/analytics.md)）。電話・LINE・`/contact`・`/contact/photo` へのリンクのクリックは `components/layout/AnalyticsEvents.tsx` がリンク先で判定して送る（ボタンを足しても計測は書き足さない）。固定の枠を足したら `data-ga-location` を付ける。送るデータを増やしたら、プライバシーポリシーの「8.」と docs/analytics.md も直す。入力された内容は送らない。公式サイト（総合）のプロパティ `G-XLGT6KPCQL` は入れない。
- よくある質問の答えは、構造化データにもそのまま入るので、リンクや強調の記号を使わない。同じ質問を2か所でマークアップしない。

## 確かめ方

- 変更のあとは `npm run typecheck`・`npm run lint`・`npm run data:check`・`npm run images:check`、ページを変えたら `npm run build && npm run site:check && npm run seo:audit`。
- 補助金にかかわる変更は `npm run subsidy:check` で公式ページと照合する。
- コラムの自動投稿は、2026-12-07 から Vercel Cron＋Vercel Blob（README の「8. コラムの自動投稿」）。12/7 からの自動投稿の記事は `content/blog` に無く、Blob にある（サイトは両方を合わせて出す）。コラムの仕組みやデータを直したら、`npm run blog:selftest`・`npm run blog:e2e-blob`・`npm run blog:topics-test` も行う（Cron の中では動かない）。2026-12-07 の夕方から、人が決めた題材（topics.ts）を使い切ると、自動で足した題材（Blob の `blog/state/topics-auto.json`。毎日 `?slot=topics` が30件未満のときだけ補充）を使う。基準を満たさなかった記事は下書きにせず、同じ回の中で別の題材に替える（最大3題材。検査は緩めない。不合格の原稿は実行の記録にだけ残る）。
- 補助金の予算の割合の取り直しは、2026-12-07 の夕方から Vercel Cron（`?slot=subsidy` → Blob の `blog/state/subsidy/`。bot の push は無い）。GitHub の `subsidy-budget.yml` は `legacy=yes` の手動の実行だけ。
- commit・push は、頼まれてから。ほかのセッションも同じリポジトリで作業するので、push の前に `git fetch`。本番を CLI で公開する前は `git pull`。
