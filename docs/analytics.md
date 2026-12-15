# アクセス解析（Google アナリティクス 4）

2026-12-15 に導入した。どのページ・どの流入元から問い合わせ（電話・LINE・見積もりのフォーム）が生まれているかを数え、
改善の効果を確かめるため。公式サイト（総合）と同じしくみ・同じイベントの名前にしてある（公式サイトの docs/analytics.md）。

- GA4 のプロパティ：「ヨコジュウ 給湯器」。測定 ID は `G-TJW5PWD3NB`（2026-12-15 に依頼者が GA4 の管理画面で確かめた値）。
  「TJW」の次は数字の 5。最初は英字の S と取り違えた ID を入れていた（2026-12-15 11:20 から、直した版を出すまでの本番。そのあいだの計測は届いていない）。
  環境変数 `NEXT_PUBLIC_GA_ID` は、Vercel には登録されていない（2026-12-15 に確認。登録すると、lib/site.ts の値より優先される）。
- 公式サイト（総合）のプロパティ（`G-XLGT6KPCQL`）は、このサイトには入れない。
- 計測が始まるのは、この変更を本番に出してから。手元のビルドとプレビューからは、データを送らない（下の「しくみ」）。

## 送るデータ

ページビュー（`page_view`）は GA4 が自動で送る。画面の切り替え（サイト内のリンクで次のページへ進んだとき）も、
拡張計測機能の「ブラウザの履歴イベントに基づくページの変更」で数える（下の「管理画面でやること」の 5）。

ほかに、次の4つのイベントを送る。お名前・電話番号・メールアドレス・ご住所・写真・型番・相談の内容など、入力された内容は送らない。

| イベント | いつ送るか | パラメータ |
| --- | --- | --- |
| `tel_click` | 電話番号のリンク（`tel:`）を押したとき | `link_location`・`page_path` |
| `line_click` | LINE の友だち追加のリンク（lin.ee・line.me）を押したとき | `link_location`・`page_path` |
| `contact_cta_click` | お見積もりのフォーム（`/contact`）か、写真でかんたん見積もり（`/contact/photo`）へのリンクを押したとき | `link_location`・`page_path`・`service`・`form_id` |
| `generate_lead` | 見積もりのフォームの送信が成功して、完了の画面（`/contact/thanks`）に移ったとき | `service`・`form_id` |

### パラメータの値

- `page_path`：押したページの URL のパス（例：`/products/rinnai-xxx`）。
- `link_location`：押したリンクの置き場所。
  - `header`：ヘッダー（スマホのメニューを含む）
  - `hero`：トップの冒頭の「写真を送ってかんたん見積もり」
  - `body`：本文。ページ末尾の案内（CtaBand）・機種のページの「この商品で見積もり」・チャットの中のリンクも、ここに入る
  - `footer`：フッター
  - `sticky`：スマホの画面下に出る固定ボタン（電話・LINE・写真で見積もり）
- `service`
  - `contact_cta_click` では、押したページの種別。トップは `home`、ほかは URL の最初の階層（`products`・`ecocute`・`guide`・`blog`・`area` など）。
  - `generate_lead` では、フォームの「ご希望の給湯器の種類」で選んだもの：「いまと同じ種類」＝`same`、「エコジョーズ」＝`eco-jozu`、
    「エコキュート」＝`ecocute`、「ハイブリッド給湯器」＝`hybrid`、「相談して決めたい」＝`undecided`、選ばなかったとき＝`unknown`。
- `form_id`：どちらのフォームか。お見積もりのフォーム（`/contact`）＝`estimate`、写真でかんたん見積もり（`/contact/photo`）＝`photo`。

## 管理画面でやること（会社の方）

GA4（<https://analytics.google.com/>）の「ヨコジュウ 給湯器」プロパティで行う。

1. **キーイベント**：`tel_click`・`line_click`・`generate_lead` をキーイベントにする。
   管理 → データの表示 → キーイベント → 「新しいキーイベント」で、イベントの名前をそのまま入れる（データが届く前でも登録できる）。
   `contact_cta_click` は、フォームのページへ進んだだけなので、キーイベントにはしない。
2. **カスタム ディメンション**：レポートで置き場所・フォーム別に見るため、管理 → データの表示 → カスタム定義 →
   「カスタム ディメンションを作成」で、`link_location`・`service`・`form_id` を、範囲「イベント」で登録する
   （ディメンション名は「リンクの置き場所」「種類」「フォーム」など、わかりやすい名前でよい。イベント パラメータの欄は上の英語の名前のまま）。
3. **Search Console とのリンク**：このサイトの Search Console のプロパティがあれば、管理 → サービス間のリンク設定 → Search Console のリンク で
   つなぐ（Search Console の確認済みの所有者で、GA4 の編集者以上の権限のある Google アカウントで行う）。
4. **データ保持期間**：管理 → データの収集と修正 → データ保持 → 「イベントデータの保持」を **14 か月**にして保存する
   （最初は2か月。2か月のままだと、探索レポートで前年と比べられない）。
5. **拡張計測機能**：管理 → データストリーム → このサイトのストリーム → 拡張計測機能がオンで、
   「ページビュー数」の詳細設定の「ブラウザの履歴イベントに基づくページの変更」がオンであることを確かめる（はじめからオン）。
   ストリームの URL が `https://www.yokoju-boiler.com` であることも見る。
6. （任意）**社内のアクセスの除外**：データストリーム → タグ設定を行う → 「内部トラフィックの定義」で会社の IP アドレスを登録し、
   管理 → データの収集と修正 → データフィルタで「内部トラフィック」を有効にする。

## 確かめ方（DebugView）

1. Tag Assistant（<https://tagassistant.google.com/>）を開き、「ドメインを追加」に `https://www.yokoju-boiler.com` を入れて「接続」を押す。
2. GA4 の 管理 → データの表示 → DebugView を開く。数秒で `page_view` が出る。
3. 開いたサイトで、ヘッダーの電話番号（`tel_click`・`header`）、LINE（`line_click`）、トップの冒頭の「写真を送ってかんたん見積もり」
   （`contact_cta_click`・`hero`・`form_id` は `photo`）、スマホの幅での画面下の固定ボタン（`sticky`）を押して、出ることを見る。
4. `generate_lead` は、フォームの送信が成功したときにだけ出る。本番のフォームから送ると、受け付けのメールが会社に届く。
   制作側からは試しに送らない。確かめるときは、会社の方が「テスト送信です」と書いて送るか、実際のご依頼のあとに
   レポート → エンゲージメント → イベント で数えられているかを見る。

DebugView には数秒で出る。ふつうのレポートに出るまでは、24〜48時間かかる。

## しくみ（制作側のメモ）

- 測定 ID：`lib/site.ts` の `analytics.ga4MeasurementId`。環境変数 `NEXT_PUBLIC_GA_ID` があれば、そちらを使う（`lib/analytics.ts`）。
- タグ：`components/layout/GoogleAnalytics.tsx`（`app/layout.tsx` に1つ）。`next/script` の `afterInteractive`。
  HTML に出すのは本番の出力（`IS_PUBLIC`：Vercel の本番デプロイと、`NEXT_PUBLIC_SITE_URL` を付けたビルド）だけ。
  出したタグも、本番のドメイン（`www.yokoju-boiler.com`）で開いたときだけ gtag.js を読み込む。パッケージは足していない。
- クリックのイベント：`components/layout/AnalyticsEvents.tsx`。ページ全体のクリックを1か所で受けて、リンク先で判定する
  （`tel:`・lin.ee／line.me・`/contact`・`/contact/photo`）。ボタンを足しても、計測を書き足さなくてよい。
  置き場所は、`data-ga-location` の付いた枠（スマホの固定ボタン＝`sticky`、トップの冒頭＝`hero`）を先に見て、
  無ければ body の直下の `header`・`footer`、どれでもなければ `body`。新しく固定の枠を作ったときは、`data-ga-location` を付ける。
- 送信の成功：フォームは、送信に成功すると Server Action の redirect で `/contact/thanks` に移る。そのため、送信を押したときに
  フォームの種類と「ご希望の給湯器の種類」の短い名前だけをタブの中（sessionStorage）に覚え（`rememberLead`）、
  完了の画面の `components/contact/LeadEvent.tsx` が1回だけ `generate_lead` を送って消す。入力エラー・送れなかったときは消す（`forgetLead`）。
  完了の画面を直接開いた・再読み込みしたときは数えない。
- プライバシーポリシー（`app/privacy/page.tsx` の「8. アクセス情報の取り扱い」）に、Google アナリティクスの利用・取得する情報・止め方を書いた。
  送るデータを増やしたら、そこも直す。
- 入力された内容を URL に入れない。GA4 は、開いたページの URL（`?` のあとも含む）と、拡張計測機能の「離脱クリック」で押した外のリンクの URL を送る。
  気をつける所：写真の見積もりは、メール送信の設定（`RESEND_API_KEY`・`CONTACT_TO_EMAIL`）が無い本番では、LINE のチャットの形
  （`components/contact/LineChatEstimate.tsx`）に替わる。その「この内容を LINE で送る」のリンクの URL（line.me/R/oaMessage）には、入力した型番が入る。
  2026-12-15 の時点では設定があるので、この画面は出ていない。設定を外すときは、先に管理画面で拡張計測機能の「離脱クリック」をオフにするか、リンクの作りを替える。
- 手元での確かめ方：`NEXT_PUBLIC_SITE_URL=https://www.yokoju-boiler.com` を付けてビルドし、`next start` で開く。
  ページの HTML に `G-TJW5PWD3NB` があることでタグが出ていることを見る。手元のホスト名では gtag.js を読み込まない（データは送られない）。
