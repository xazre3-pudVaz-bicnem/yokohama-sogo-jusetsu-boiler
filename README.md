# 横浜総合住設 給湯器専門サイト

株式会社 横浜総合住設（ヨコジュウ）の、給湯器の販売・交換工事に特化したサイトです。
コーポレートサイト（https://www.yokohama-sogo-jusetsu.com/ ・リポジトリ `yokohamatotalhousingsolutions`）とは別のリポジトリ・別の Vercel プロジェクトで運用します。環境変数も別に管理します。

- Next.js 16（App Router）・React 19・TypeScript・Tailwind CSS v4
- ページは静的に生成（お見積もりフォームの送信だけ Server Action）
- 商品・補助金・地域・解説の内容は `data/` のデータから作る

公開前に確かめることは `docs/TODO.md` にまとめています。

## 1. 手元で動かす

```bash
npm ci
cp .env.example .env.local   # 必要な値だけ入れる（空でも動く）
npm run dev                  # http://localhost:3000
```

`NEXT_PUBLIC_SITE_URL` が空のあいだは、全ページが noindex になり、canonical・sitemap は出ません（公開前のサイトが検索結果に出ないように）。

## 2. コマンド

| コマンド | すること |
| --- | --- |
| `npm run dev` / `build` / `start` | 開発サーバー・本番ビルド・ビルドの起動 |
| `npm run typecheck` / `lint` | 型の検査・ESLint |
| `npm run data:check` | 商品・解説・地域のデータの検査（型番の重複、補助額と制度の額、写真の記録、リンク切れ、メモ書きの残り） |
| `npm run images:check` | 製品写真とメーカーのロゴの検査（ファイルの有無・壊れていないか・大きさ・取得元が公式のドメインか・型番との対応の記録）。`-- --write` で `docs/PRODUCT_IMAGE_AUDIT.md` を作り直す |
| `npm run site:check` | ビルドした HTML の検査（title・description・h1・alt・JSON-LD・リンク切れ・noindex）。先に `build` |
| `npm run seo:audit` | 検索語の取り合い・sitemap との食い違い・本文の量。結果は `docs/seo-audit-report.md`。先に `build` |
| `npm run check` | 上の検査をまとめて実行 |
| `npm run subsidy:budget` | 補助金の予算の割合を公式ページから取り直し、同梱のファイルを書き換える（毎日の取り直しは、Vercel Cron の `?slot=subsidy` が同じ読み方で行い、Blob に置く） |
| `npm run subsidy:check` | 補助額・期限・掲載機種の登録を、公式ページと照合する |
| `npm run images:prepare` | `public/images/` の画像の一覧（`data/images.generated.json`）とヒーロー・OGP 画像を作り直す |
| `npm run images:apply -- <フォルダ>` | 製品写真・ロゴの取得の記録（manifest-<メーカー>.json）を、`data/products/images.json`・`data/brand-logos.json` に取り込む（`docs/IMAGE_SOURCES.md`） |
| `npm run blog:*` | コラムの自動投稿（下の「コラムの自動投稿」） |
| `npm run indexnow` | IndexNow で、Bing などにページの追加・更新を知らせる（本番のデプロイのあとに実行。`-- /blog/xxx` で指定したパスだけ）。下の「検索と AI への案内」 |

## 3. フォルダの構成

```
app/                 ページ（App Router）
  page.tsx           トップ（15の区画）
  products/          商品の一覧（絞り込み）・メーカー別・機種のページ
  gas-water-heater/ eco-jozu/ ecocute/ hybrid/ ene-farm/   種類のページ
  subsidy/           補助金（11ページ。本文は data/subsidy/pages.ts）
  guide/ trouble/    選び方・故障とトラブル（本文は data/guides.ts・data/troubles.ts）
  area/              対応エリア（本文は data/areas.ts）
  compare/           機種の比較（noindex）
  contact/           お見積もりフォームと送信後のページ
  blog/              コラム（content/blog/*.md）
  works/             施工事例（一覧と、事例ごとのページ。内容は data/works.ts）
components/          画面の部品（ui・layout・product・content・diagram・home・blog・works）
data/                商品・補助金・地域・解説・よくある質問・施工事例のデータ
lib/                 サイトの設定（site.ts）・SEO・構造化データ・補助金の状態・URL の一覧（routes.ts）
scripts/             検査・補助金の照合・画像・コラムの生成
docs/                確認事項・調査の記録・提案
content/blog/        コラムの記事（自動投稿で増える）
```

## 4. 会社の情報

会社名・住所・電話・LINE・受付時間は `lib/site.ts` の1か所です。コーポレートサイトと同じ内容にしてあります（2026-10-14 に照合）。変わったら、ここを直すと全ページと構造化データに反映されます。
給湯省エネ2026事業の登録事業者かどうかは、会社に確かめるまで「登録済み」と書かない設定です（`subsidyOperator`）。

## 4-2. 価格の一覧と枠

- 金額の元は `data/pricing/approvals.ts` だけです。種類ごとの「いちばん安い機種の標準工事費込み価格」は `lib/price-list.ts` が商品データから計算し、`components/sections/PriceTiles.tsx`（トップの冒頭・故障の解説・選び方・地域のページの枠）と `components/sections/PriceList.tsx`（トップ・`/guide/cost`・ガス給湯器・エコジョーズ・エコキュートのページの一覧）に出します。価格を直せば、どちらも自動で変わります。
- 「〜」つきの金額のすぐ下に、どの機種の価格か（号数・機能・メーカー・型番）と、含むものを必ず添えます。
- 価格の枠を出さない解説ページは、`components/content/ArticlePage.tsx` の `NO_PRICE_TILES` で決めています。

## 5. 補助金の情報

- 金額・期限・条件は `data/subsidy/programs.ts` にだけ書きます。ページの文章では `{{名前}}` で参照します（`lib/tokens.ts`）。
- 予算の割合は、2026-12-07 の夕方から、Vercel Cron が毎日 11:47（日本時間）に `/api/cron/daily-post?slot=subsidy` で公式ページから取り直します（`lib/subsidy-budget.ts`。`npm run subsidy:budget` と同じページ・同じ読み方・同じ確かめ。公式ページは毎朝 10 時ごろまでに更新されます）。公式の時点（「◯月◯日0時時点」）が新しければ、Vercel Blob の `blog/state/subsidy/budget-<時点>.json` に置いて、ページを描き直します（前の値は消しません。時点が同じ・古いときは置きません）。画面の予算のメーター（`components/sections/BudgetMeter.tsx`）は、同梱の `data/subsidy/budget.generated.json` と Blob の新しい方を出します。取り直せない日が7日続くと、古い割合は画面に出さず、公式ページへのリンクだけにします。結果は Blob の `blog/runs/<日付>/<時刻>-subsidy-<saved|unchanged|failed>.json` と、Vercel の Logs の `subsidy.budget` で見られます。
- それまでの GitHub Actions（`.github/workflows/subsidy-budget.yml`。毎日 `npm run subsidy:budget` → 同梱のファイルを push）は、GitHub のアカウントの制限で止まったため、定時の実行を外しました。Vercel Cron を止めたときだけ、`legacy` に `yes` を入れて手で動かします（同梱のファイルは、手元で `npm run subsidy:budget` → コミット → 公開でも新しくできます）。
- 期限を過ぎたときは、表示が自動で「受付終了」に切り替わります（`lib/subsidy.ts`）。予算が 100％ に達したときは、予算のメーター（Blob の値）がその日に「受付終了」に切り替わります。ほかの表示（機種の補助金の札・補助金のページの題名・コラムの事実シートの制度の状態）は同梱の値で決めているので、Cron の記録と Logs に知らせ（`warning`）が出たら、`programs.ts` に `status: "closed"` と `closed` を書き、`npm run blog:facts` のあと公開し直してください。制度が終わったときも `status: "closed"` を書いてください。
- 全ページを1時間ごとに描き直す設定（ISR・`app/layout.tsx` の `revalidate`）にしてあるので、デプロイが止まった日も、日付による切り替えは遅くとも1時間で反映されます。記事を読むページのために、`content/blog` を同梱しています（`next.config.ts`）。`content/blog/_README.md` は、記事が0本のときもフォルダーを残すためのものなので、消さないでください。
- 内容を直したら、確認日（`verifiedAt`）と `docs/VERIFIED_FACTS.md`（コラムの生成が読む事実シート）も直します。

## 6. 商品データ

`docs/PRODUCT_DATA.md` に、調べ方・載せなかった機種・価格と補助金の扱いをまとめています。
当社の販売価格は、会社から受け取るまで「お見積もり」です。メーカー希望小売価格は参考として、当社の価格と分けて表示します。

## 7. お見積もりフォーム

- 送信は Resend（`RESEND_API_KEY`）で、受信先は `CONTACT_TO_EMAIL`（カンマ区切りで複数可）。送信元は `CONTACT_FROM_EMAIL`（Resend で認証したドメインのアドレス）。
- 写真は、ブラウザで縮小してから（長い辺 1600px の JPEG）メールに添付します。サーバーには保存しません。
- 迷惑な送信の対策：見えない入力欄、入力にかかった時間（ブラウザで測る）、同じ内容の二重送信、送信元ごとの回数の上限。
- 本番で2つの値が無いあいだは、フォームを出さず、電話と LINE を案内します（プレビューでは表示だけされます）。
- **お客様への受付の控えのメール**（2026-12-27 から、何も設定しなければ送る。それまでは `CONTACT_AUTOREPLY=1` のときだけ）：メールアドレスを入れた方にだけ、
  会社へのお知らせが届いたあとで自動で送ります。載せるのは、受付の日時・写真の枚数・選択肢から選んだ内容・このあとの流れ・手元にあると早いもの・LINE と電話の案内だけで、
  お名前・電話番号・ご住所・型番・書かれた文章は載せません（まちがったアドレスに届いても、個人の情報が渡らないように）。同じアドレスには1時間に2通、同じ接続元からは1時間に5通まで。
  文は `lib/contact-mail.ts`。止めるときは `lib/site.ts` の `contact.autoReply` を false にするか、Vercel に `CONTACT_AUTOREPLY=0` を入れて公開し直します。
- 会社に届くお知らせの下に「お電話で伺うこと」を付けました。入力で分かっているものは除いて、足りないものだけが並びます。
- メールの試験：`npx tsx scripts/contact-selftest.ts`（ネットにつながない・メールは送らない）。
- 設定したら、本番で1回テスト送信し、受信先に届くこと・写真が添付されることを確かめてください。

## 7-2. 写真でかんたん見積もり（/contact/photo）

- チャットの形で、①給湯器の状態などの質問 → ②写真（型番のシール・本体の全体・そのほか3枚まで）→ ③型番 → ④ご連絡先 → ⑤確認、の順に送るフォームです（7-4）。ページ末尾の案内・スマホ下部の「写真で見積もり」は、ここにつながっています。商品カード・機種のページの「この商品で見積もり」は、項目を入力するフォーム（/contact）に、メーカー・型番・商品名と、見ていたページ（メールに載る）を引き継ぎます。
- **メール送信の設定（`RESEND_API_KEY`・`CONTACT_TO_EMAIL`）が無い本番では、どちらのフォームも出さず、チャットで答えた内容を LINE で送る形（QR コード・ID・電話つき）にします**（動かないフォームへ誘導しないため）。設定すると、自動でフォームに切り替わります。
- 必須は、お名前・電話番号・工事の場所と、型番のシールの写真（「シールが無い・読めない」を選んだときは、全体の写真）。
- 送信は、お見積もりフォームと同じ Resend の設定（`RESEND_API_KEY`・`CONTACT_TO_EMAIL`）で届きます。写真は欄ごとの名前（`1-kataban.jpg`・`2-zentai.jpg`・`3-sonota-1.jpg`…）で添付されます。
- **写真から型番を読み取る（任意）**：Vercel に `ANTHROPIC_API_KEY` を入れると、型番のシールの写真の下に「写真から型番を読み取る」ボタンが出ます。押したときだけ、その写真を Claude（既定 `claude-haiku-5-5`、`LABEL_READER_MODEL` で変更）に送り、型番・メーカー・製造年月を入力欄に入れます。お客様に確かめてもらう前提で、見積もりの判断には自動で使いません。写真は保存しません。回数は接続元ごとに10分で8回まで。止めるときは `LABEL_READER=off`。プライバシーポリシーの「4.」に、この送信のことを書いてあります。
- 手元での試験：にせの受信サーバーを立てて `RESEND_API_URL`（と、読み取りの試験なら `ANTHROPIC_BASE_URL`）をそこに向けると、メールの中身と添付を確かめられます。本番では、この2つは入れません。

## 7-3. 自動応答チャット（ゆげまる・画面の右下）

- 右下の雲の吹き出しとキャラクター「ゆげまる」を押すと開きます（お問い合わせのページでは出しません）。部品は `components/chat/`、窓口は `app/api/chat/route.ts`。
- **Vercel に `ANTHROPIC_API_KEY`（このサイト用）があると、AI で答えます**（既定 `claude-haiku-5-5`、`CHAT_MODEL` で変更）。答えに使うのは、サイトのデータ（会社・67機種・補助金・よくある質問・解説ページ）だけ（`lib/chat/knowledge.ts`）。当社の価格・工事の日程・保証の年数など、データに無いことは答えず、見積もりを案内します。
- キーが無いとき（いまの本番）・`CHAT_AI=off` のときは「自動応答チャット」として、サイトに載せている「よくある質問」（/faq と、解説ページごとの質問）から近い答えを返し、合う解説ページを案内します（`lib/chat/fallback.ts`）。答えの文はサイトの文のままで、新しく作りません。近いものが無ければ、見積もり・LINE・電話を案内します。AI とは名乗りません。
  - 照合を直したら、`lib/chat/fallback.ts` の `rankFaq`（近い問い・ページと点数を返す）で、よくある尋ね方を確かめてください。
- 会話はブラウザのタブの中にだけ残り、サーバーには保存しません。使いすぎを防ぐため、接続元ごとに10分で20回まで、1回400字まで。ほかのサイトからは呼べません。プライバシーポリシーの「4.」に書いてあります。

## 7-4. チャットの形の見積もり

- 写真でかんたん見積もり（/contact/photo）は、ゆげまるが吹き出しで聞き、大きなボタンで答える形です（①給湯器の状態・ガスの種類・住まい・希望の種類 → ②写真 → ③型番 → ④ご連絡先 → ⑤確認。上に「あと◯問」）。
- メール送信の設定が無い本番では、同じ形で4つの質問に答えると、その答えを書き込んだ状態で LINE のトークが開きます（`components/contact/LineChatEstimate.tsx`。写真は LINE で送ってもらう）。お見積もりのページ（/contact）も、設定が無いあいだは同じです。

## 8. コラムの自動投稿

2026-12-07 から、Vercel の中で動きます（GitHub のアカウントの制限で、GitHub Actions と、push を受けた Vercel の本番の更新が止まったためです）。それまでの GitHub Actions の方式（`.github/workflows/daily-blog.yml`）は、定時の実行を外して残しています。

- **いつ**：Vercel Cron（`vercel.json` の `crons`）が、毎日 9:17（日本時間）に `/api/cron/daily-post` を呼びます。14:17 に予備の回（`?slot=backup`）があり、朝の回が止まった日・基準を満たさなかった日は、朝と別の題材でもう一度書きます。記事がある日は、本番のページに出ているかを確かめます。今日の記事（Git でも Blob でも）がすでにあれば書かないので、1日に2本は書きません（同時に動いた回も、鍵 `blog/locks/<日付>.json` で1本に絞ります）。
- **どこに置くか**：新しい記事・見直した記事は、Vercel Blob（非公開のストア）の `blog/posts/<日付>/<slug>.md` です（`content/blog` と同じ形の Markdown。上書きしません）。サイトは `content/blog`（手書きの記事と 2026-12-05 までの自動投稿）と Blob を合わせて表示します（`lib/blog.ts` の `getAllPosts`。同じ slug は更新日の新しい方、同じ日なら Git）。公開すると、その場でサイトを描き直す指示（ISR）を出すので、ビルドは要りません。Blob の記事は、そのまま `content/blog/<slug>.md` に移せます。
- **何を**：`lib/blog-generator/topics.ts` の20のジャンル・75の題材から、優先度の順に1つ選びます。人が決めた題材を使い切ったら、自動で足した題材（下の「題材の自動補充」）を古い順に使います。固定ページ（補助金・選び方・故障・地域）と同じ検索語は取りません。補助金の状況や新製品など、その日の公式情報が要る題材は、公式ページを取り直せた日だけ書き、取り直せなければ普遍的な題材に替えます。3割ほどの日は、新しい記事の代わりに、公開済みの記事を1本見直します。
- **事実**：書き手には `docs/VERIFIED_FACTS.md`（事実シート・出典つき）のうち、いつも渡す節（会社・補助金の額と期限・禁止の表現）と、題材に必要な節だけを渡します。シートは `npm run blog:facts` でデータ（`data/subsidy/programs.ts`・`lib/site.ts`・`data/areas.ts`・商品データ）から作り直します。**これらのデータを直したら、`npm run blog:facts` を実行**してください（しないと、毎日の自己検査が止めます）。
- **検査**：書く前に、事実シートの自動生成の部分がいまのデータと同じかを確かめます（違えば書きません）。書いたあとに機械の検査（長さ・見出し・です・ます・使えない表現・事実シートに無い数字・実在しない型番・地名の連呼・リンク・出典・重複）と、別の呼び出しでの読み直しを行い、通らなければ最大5回まで書き直します（関数の時間の上限 800 秒に収まらない回は、途中で打ち切ります）。それでも通らなければ、**下書きにせず、同じ回の中で別の題材に替えて書きます**（2026-12-07 の夕方から。依頼者「下書きせずにそのまま反映させて」。1回の実行で最大3題材。次の題材は「経過時間＋1.3×いちばん長かった題材の時間＋60 秒」が 600 秒より短いときだけ始めます）。検査は1つも緩めていません。基準を満たさなかった原稿と指摘は、実行の記録（名前の結果が draft）にだけ残り、公開も、下書きの置き場への保存もしません。その日に基準を満たさなかった題材は、その日はもう選びません（予備の回も）。通った記事も、公開の前の点検（`blog:audit` と同じ検査・サイトと同じ読み方で読めること）に通ったときだけ Blob に置きます。ビルド・`site:check`・`seo:audit` は Cron の中では動かせないので、**仕組みのコードやデータを直したら、公開の前に手元で `npm run blog:selftest`・`npm run blog:e2e-blob`（Blob の流れを API なしで確かめる）と、いつもの確かめ方を行ってください**。
- **題材の自動補充**（2026-12-07 の夕方から。依頼者「補充しなくても全てのページ完全自動で投稿されるようにして」。`lib/blog-generator/auto-topics.ts`）：毎日 5:47（日本時間）に `/api/cron/daily-post?slot=topics` が、今日使える題材の数を数えます。30 件以上なら API を呼ばずに見送り（記録は skipped）、30 件未満なら、記事を書くのと同じモデル（effort high）に、事実シートの事実だけで書ける題材の候補を 16 件ずつ（1回の実行で最大2回）出させ、機械の検査に通ったものだけを Blob の `blog/state/topics-auto.json` に足します（足すだけで消しません。書き換えは鍵 `blog/locks/topics.json` を持っているあいだだけ）。記事の回で使える題材が0件になったときは、その回の中で一度だけ補充してから書きます。足した題材も、人が決めた題材とまったく同じ書き方・検査・読み直しを通ります。
  - 候補の検査：形・slug の重複・カテゴリ（補助金のカテゴリは除く。制度は人が題材を決める）・固定ページが担当している検索語（1検索意図＝1URL）・既存の題材と記事の主キーワードと検索意図（0.78）・題名の近さ・使えない表現・キャンペーンや発売などの語・主キーワードと題名の季節の語・事実シートの節の id と、その節から一字一句そのまま抜いた根拠の文（`factsUsed`）・数値と型番（題材の定義の検査と同じ）・リンク先・機種・地域ページ。
  - 題名の近さ：2文字の組の近さ（Dice）が「既存の題名どうしの最大値＋0.05」と 0.5 の小さい方以上なら不合格（同じ slug の題材と記事は比べない）。2026-12-07 に測った最大値は 0.556（人が決めた題材どうし。記事どうしは 0.49）で、しきい値は 0.5。実行のたびに測り直して記録に残します。
  - 記録は `blog/runs/<日付>/<時刻>-topics-<added|skipped|failed>.json`（合格した題材・不合格の候補と理由・モデル・使ったトークン・料金の目安・秒数）。
- **モデル**：既定は書く・読み直すとも `claude-haiku-5-5`（どちらも effort は high）。Vercel の環境変数 `ANTHROPIC_MODEL`・`ANTHROPIC_REVIEW_MODEL` で替えられます（検査に通らない日が続くときは、読み直しを `claude-sonnet-5-5` にすると通りやすくなります）。
- **キー・設定**：Vercel のプロジェクトの環境変数 `ANTHROPIC_API_KEY`（このサイト専用）・`CRON_SECRET`・`BLOB_READ_WRITE_TOKEN`（Blob のストアをつなぐと入る）。キーが無いあいだは、記事は書きません（失敗にはしません）。
- **記録**：毎回の結果は Blob の `blog/runs/<日付>/<時刻>-<回>-<結果>[-<題材>].json` です（結果は published・skipped・draft・failed。draft は「基準を満たさなかった題材の記録」で、原稿と指摘が入っています。同じ回で替えた題材ごとに1つずつ）。題材の補充は `<時刻>-topics-<結果>.json`、補助金の予算の割合は `<時刻>-subsidy-<結果>.json`。Vercel のダッシュボードの Storage → このストア → Browse で見られます。関数のログは Logs で `blog.daily` を検索します。
- **公開したあとの先読み**（2026-12-26 から。`lib/warm-pages.ts`）：記事の公開と補助金の予算の更新は、全ページのキャッシュを捨てます。そのままだと、その日に各ページを最初に開いた方が描き直しを1〜1.5秒待つので、Cron の応答を返したあとに、公開しているページを優先度の高い順に一度ずつ開いておきます（同時に6ページ・2分半まで。本番だけ）。結果は Vercel の Logs の `site.warm`（開けた数・失敗・いちばん遅かった時間）で見られます。失敗しても、公開には影響しません。
- **公開したあと**：その場で IndexNow（Bing など）に記事と一覧を知らせます。記事の共有画像（`/og/blog/<slug>.png`）は、最初に開かれたときに作ります。
- **手動の実行**：`vercel crons run "/api/cron/daily-post"`（予備の回は `"/api/cron/daily-post?slot=backup"`、題材の補充は `?slot=topics`、補助金の予算の割合は `?slot=subsidy`。Git Bash では先頭に `MSYS_NO_PATHCONV=1`）。今日の記事があれば何もしません。題材の指定（`?topic=`）・見直す記事の指定（`?refresh=`）・`?mode=new|refresh`・試し書き（`?dry=1`）は、`CRON_SECRET` を付けて URL を直接呼ぶときに使えます（`app/api/cron/daily-post/route.ts` の説明）。
- **止める**：`vercel.json` の `crons` を消して公開し直します（Vercel のダッシュボードの Settings → Cron Jobs でも止められます）。GitHub の方式に戻すときは、Cron を止めてから、`daily-blog.yml` を `legacy` に `yes` を入れて手で動かします（両方を動かすと、同じ日に2本になりえます）。
- **手元で試す**：`npm run blog:e2e-blob`（メモリーの中の Blob で、公開・1日1本・鍵・不合格・合わせ方を確かめる。API を呼ばない）。`npm run blog:topics-test`（題材の自動補充・候補の検査・題材を替える流れ・補助金の予算の割合の取り直しを、メモリーの中の Blob と偽物の Claude で確かめる）。`DRY_RUN_FIXTURE=scripts/fixtures/blog-good.json npm run blog:dry-run`（検査の流れ。`blog-bad.json` は不合格になる見本）。

## 9. GitHub と Vercel

1. GitHub に新しいリポジトリ（非公開をおすすめ）を作る。
2. このフォルダで：
   ```bash
   git branch -M main
   git remote add origin <リポジトリの URL>
   git push -u origin main
   ```
3. Vercel で「Add New → Project」から、そのリポジトリを読み込む（コーポレートサイトのプロジェクトとは別に作る）。フレームワークは Next.js、設定は既定のまま。
4. 環境変数（`.env.example` を参照）を入れる。`NEXT_PUBLIC_SITE_URL` は、ドメインが決まってから **Production だけ** に入れる。
5. ドメインをつないだら、`lib/site.ts` の `productionUrl` にも同じ URL を書き、再デプロイ。
6. プレビューの URL（*.vercel.app）は、noindex の HTTP ヘッダーも付けています（`next.config.ts`）。

## 9-2. 検索と AI への案内（本番ドメイン https://www.yokoju-boiler.com）

- **共有画像（OGP）**：ページごとに、そのページの題名を入れた画像を、ビルドのときに作ります（`app/og/[...path]/route.tsx`・URL は `/og/<パス>.png`。ビルドの後に Vercel Blob に公開したコラムの分は、最初に開かれたときに作ります）。文字は各ページのタイトルのまま（`lib/og.ts`。固定のページのタイトルを直したら、ここも直す）。機種のページは、メーカーの製品写真のままです。
- **llms.txt**：AI のサービス向けに、会社・扱う給湯器・補助金・主なページの案内を `/llms.txt` に出しています（`app/llms.txt/route.ts`。サイトのデータから作る）。
- **IndexNow**：本番のデプロイのあとに `npm run indexnow` を実行すると、Bing などに全ページを知らせます（Google は対象外。Search Console で sitemap を送る）。毎日のコラムは、公開した回の Cron がその場で知らせます。鍵のファイルは `public/c7773c9e68af99c2e47800eba13038a9.txt`（公開してよい値）。
- **アクセス解析（GA4）**：「ヨコジュウ 給湯器」プロパティ（`G-TJW5PWD3NB`）。本番の出力だけにタグを出し、本番のドメインで開いたときだけ動きます。電話・LINE・見積もりへのリンクのクリックと、フォームの送信の完了を数えます。管理画面でやること（キーイベントなど）と確かめ方は [docs/analytics.md](docs/analytics.md)。
- **Google の口コミ**：フッターに「Google の口コミを書く」（`lib/site.ts` の `gbp.reviewUrl`。2026-12-15 に依頼者から）。空にすると出ません。
- **Search Console と Bing**：サイトを登録し、`https://www.yokoju-boiler.com/sitemap.xml` を送る。確認のコードは `GOOGLE_SITE_VERIFICATION`・`BING_SITE_VERIFICATION`（Vercel の Production）。

## 10. 施工事例を足す

`data/works.ts` の説明のとおりです。載せるのは当社が施工した現場だけです。分からない項目（地域・金額・型番など）は書きません。2026-12-07 に、会社の LINE アルバムの写真から5件を載せ、2026-12-14 に3件を足しました（/works は検索結果の対象・sitemap・メニューの「施工事例」に出ています）。

1. 元の写真を `assets/line/<受け取った日>/<アルバム>/` に置く（Git に入らない）。**`public/` に元の写真を置かない**（撮影データの位置情報ごと公開される）。
2. `scripts/prepare-images.mjs` の `WORK_PHOTOS` に、写真ごとの切り出す範囲を足して `npm run images:prepare`（`public/images/works/<事例>/` に WebP ができる。撮影データは書き出さない）。人・お客様の持ち物・ご近所の家・表札・車のナンバー・カレンダー・書類・ガス工事の表示札・銘板の製造番号を外し、切り出した結果を目で確かめる。
3. `data/works.ts` に1件足す（`keyword` はほかのページと重ねない。`after.brand` でメーカーのページ、`group` で /ecocute・/gas-water-heater・/hybrid のどれかに出る。`pair` を付けた施工前と施工後は、横に並ぶ）。
4. `docs/IMAGE_SOURCES.md` の「6.」に、使った写真と切り落としたものを書く。施工事例の件数は事実シートに入るので `npm run blog:facts`。
5. `npm run check`（本番と同じ出力を見るときは、`NEXT_PUBLIC_SITE_URL=https://www.yokoju-boiler.com` を付けてビルドし、`site:check`・`seo:audit` も同じ値で）。

載せるのは、お客様の掲載の了承を得た事例だけです（いまの10件は、すべて了承を得ている。`docs/IMAGE_SOURCES.md` の「6.」）。施工した地域は、会社に確かめてから直します（`docs/TODO.md`）。

## 11. 写真の差し替え

- 共有用の画像（og-image.jpg）の元の写真：`public/images/photos/hero-wide`（横長）と `hero-tall`（縦長）。差し替えたら `npm run images:prepare`。出典が要る写真なら `data/credits.ts` も。
- 製品写真・メーカーのロゴ：`docs/IMAGE_SOURCES.md` の手順。写真の記録は `data/products/images.json`（ページに写真の場所を直書きしない）。全機種の状況は `docs/PRODUCT_IMAGE_AUDIT.md`。
- トップの冒頭の写真は、商品データの写真から自動で選んでいます（`app/page.tsx` の `heroShowcase`）。
