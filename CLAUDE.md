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
  - メーカー希望小売価格を、当社の販売価格のように大きく見せない（価格が未設定の機種は「標準工事費込み価格：無料お見積もり」を主に出す）。
  - 「本体〇％OFF」の札（2026-12-16 に依頼者が「価格のところ本体〇％OFFって感じで価格も赤字で安さをアピールするようにして」）は、
    `discountView`（`lib/products.ts`）で計算したものだけを出す。比べるのは、メーカーが公表している希望小売価格（税込・出典つき）と、
    当社の標準工事費込みの総額（税込）。小数点以下は切り捨て。どちらかが無い機種には出さない。希望小売価格が本体とリモコンなどのセットの機種は
    「機器〇％OFF」。札のすぐ近くに、比べた希望小売価格（本体のみ／機器のセット）と、標準工事費込みの総額で比べたことを書く。
    「定価」「最大」「最安」「今だけ」は使わない。割合を手で書かない（データが変われば割合も変わる）。メーカーが希望小売価格を改定したら、商品データを直す。
    当社の標準工事費込みの価格は赤（`text-cta-700`）で出す。構造化データの価格（Offer）には、割合も希望小売価格も入れない。
  - 当社の価格の表記は「標準工事費込み」、販売価格の下4桁は 8000 円にそろえる（例：298,000円。2026-12-25 に依頼者が「売値価格に出来るだけ8を使って」「工事費表記を標準工事費で」）。
    販売価格は会社が決める（`data/pricing/approvals.ts`）。競合・メーカーの価格の話では「工事費込み」「工事費別」のまま。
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
- 横浜市の太陽光発電・蓄電池は、同じ会社の専門サイト「横浜太陽光相談センター」（https://www.yokoju-solar.com・`lib/site.ts` の `solarSite`）が受け持つ。
  エコキュートのページの補助金の区画から案内している（横浜市のポイント還元は、エコキュートでは太陽光発電があることが条件のひとつのため。2026-12-22 に依頼者が「給湯器のサイトのやつもやって」）。
  太陽光・蓄電池のしくみ・制度・費用は、このサイトに書き足さない。専門サイトのリポジトリは、このサイトの作業では変更しない。サイトどうしのリンクに UTM は付けない。

## 書き方

- 日本語は、です・ます。一文を短く、やさしい言葉で。絵文字・定型の売り文句は使わない。
- デザインは、キンライサー（https://www.kyutooki.com/）のような明るい作り（2026-10-15 の依頼）。ロゴ・写真・キャラクター・文章は参考サイトのものを使わず、確かめられない表示（上の決まりで計算した「本体〇％OFF」のほかの割引率・売上No.1・件数など）も真似しない。色の役割は `app/globals.css` の先頭。
- 見積もりのボタンは、赤（この商品で見積もり・無料見積もり）と黄色（写真でかんたん見積もり）。ヘッダー・トップの冒頭・商品カードと機種のページ・ページの最後・スマホの下部に置く。本文の途中で、同じボタンを何度も繰り返さない。
- 自動応答チャット（ゆげまる）は、サイトのデータにあることだけを答える（`lib/chat/knowledge.ts` の決まり）。チャットのために新しい事実を書き足さない。
- 動かないフォームへ誘導しない。メール送信の設定（RESEND_API_KEY・CONTACT_TO_EMAIL）が無い本番では、フォームの代わりに LINE と電話の案内を出す。
- アクセス解析は GA4（「ヨコジュウ 給湯器」`G-TJW5PWD3NB`。2026-12-15 から。`lib/analytics.ts`・[docs/analytics.md](docs/analytics.md)）。電話・LINE・`/contact`・`/contact/photo` へのリンクのクリックは `components/layout/AnalyticsEvents.tsx` がリンク先で判定して送る（ボタンを足しても計測は書き足さない）。固定の枠を足したら `data-ga-location` を付ける。送るデータを増やしたら、プライバシーポリシーの「8.」と docs/analytics.md も直す。入力された内容は送らない。公式サイト（総合）のプロパティ `G-XLGT6KPCQL` は入れない。
- よくある質問の答えは、構造化データにもそのまま入るので、リンクや強調の記号を使わない。同じ質問を2か所でマークアップしない。
- 見出し・カードの題名・ボタン・リンク・目次・札など、短い文字は `components/ui/Phrase.tsx`（BudouX）で文節の塊にして、語の途中で折り返さないようにする（2026-12-22。`word-break: auto-phrase` は Chrome だけで、Safari では「見積／もり」のように折れていた）。`.btn`・`.link-arrow` のような flex の箱の中は `<span><Phrase>…</Phrase></span>`。Phrase はサーバー専用なので、`"use client"` の部品（とそこから読み込まれる `ProductCard` など）では `components/ui/Chunks.tsx` に区切った文字を渡す（商品カードの商品名は、`toCard()` がサーバー側で区切った `nameParts`。機能の札は、カードが狭いと3列）。塊は inline-block なので、下線のあるリンクの中では塊にも下線を引く（`.text-link`・`.link-arrow` は `app/globals.css` で対応済み。`hover:underline` には `hover:[&_.ib]:underline` を足す）。見出しと商品カードの型番は `ModelNumberFit`（`components/product/ModelNumber.tsx`。見出しか外側の箱に `@container`）で、型番だけを幅に合わせて小さくする（型番を途中で割らない。表の中の型番は `ModelNumber`）。区画の見出し（`SectionHeading`）は、いちばん長い文節が幅に収まらないときだけ文字が小さくなる（`--fit`。幅はいちばん近い `@container` で測る。`SectionSplit` の左の列は `@container`）。本文・出典のリンク・仕様の表の見出しには使わない。`npx tsx scripts/phrase-check.ts --show` で区切りを見る。 2026-12-23：BudouX の区切りが単語の途中に来たときは、Node の辞書（Intl.Segmenter）で見つけて区切らない。残りは Phrase.tsx の `KEEP`、長すぎる文節は `BREAK_BEFORE_IF_LONG` に足す。住所は `components/ui/OfficeAddress.tsx`。確かめる幅は 320px（iPhone の「拡大表示」）・344px・360px・390px・1024px・1440px で、Safari（WebKit）と Chrome の両方。360px 未満だけの直しは `max-[359px]:`。

## 確かめ方

- 変更のあとは `npm run typecheck`・`npm run lint`・`npm run data:check`・`npm run images:check`、ページを変えたら `npm run build && npm run site:check && npm run seo:audit`。
- 補助金にかかわる変更は `npm run subsidy:check` で公式ページと照合する。
- コラムの自動投稿は、2026-12-07 から Vercel Cron＋Vercel Blob（README の「8. コラムの自動投稿」）。12/7 からの自動投稿の記事は `content/blog` に無く、Blob にある（サイトは両方を合わせて出す）。コラムの仕組みやデータを直したら、`npm run blog:selftest`・`npm run blog:e2e-blob`・`npm run blog:topics-test` も行う（Cron の中では動かない）。2026-12-07 の夕方から、人が決めた題材（topics.ts）を使い切ると、自動で足した題材（Blob の `blog/state/topics-auto.json`。毎日 `?slot=topics` が30件未満のときだけ補充）を使う。基準を満たさなかった記事は下書きにせず、同じ回の中で別の題材に替える（最大3題材。検査は緩めない。不合格の原稿は実行の記録にだけ残る）。
- 補助金の予算の割合の取り直しは、2026-12-07 の夕方から Vercel Cron（`?slot=subsidy` → Blob の `blog/state/subsidy/`。bot の push は無い）。GitHub の `subsidy-budget.yml` は `legacy=yes` の手動の実行だけ。
- commit・push は、頼まれてから。ほかのセッションも同じリポジトリで作業するので、push の前に `git fetch`。本番を CLI で公開する前は `git pull`。
