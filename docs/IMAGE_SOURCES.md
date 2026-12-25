# 画像の出典と、製品写真の利用条件

最後に直した日：2026-12-21（2026-12-18 に当社の施工写真を2件分足し、2026-12-21 にお客様の掲載の了承を書いた。「6.」）。メーカーの利用条件は変わることがあるので、写真を足す前に、もう一度確かめる。

## 1. いまサイトに載せている写真

| 画像 | 内容 | 出典・ライセンス | 備考 |
| --- | --- | --- | --- |
| photos/hero-wide・hero-tall | 住宅の外壁から出ている、給湯器用の配管とガス管 | 「給湯器 ガス管 注意」Inomshog（Wikimedia Commons・CC BY 2.0） | 当社の施工現場ではない。2026-10-15 からトップの冒頭では使わず（製品写真に替えた）、共有用の画像（og-image.jpg）にだけ使う。画像の中と運営会社のページ（#photos）に出典を表示。縮小と切り出しだけ |
| area/totsuka-aerial | 戸塚駅の周辺 | 横浜市（横浜市オープンデータポータル・CC BY 4.0） | コーポレートサイトと同じ写真 |
| area/yokohama-minatomirai | みなとみらいの街並み | data/credits.ts を参照 | コーポレートサイトと同じ写真 |
| brand/*・illust/* | ロゴ・人物のイラスト・LINE の QR コード | 当社（コーポレートサイトの素材） | コーポレートサイトの public/ からコピー |
| products/*・manufacturers/* | 製品写真・メーカーのロゴ | 各メーカーの公式サイト（下の「2.」） | 記録は data/products/images.json・data/brand-logos.json |
| works/* | 当社が施工した給湯器の現場の写真（施工事例） | 当社（会社の LINE アルバム。2026-12-07・2026-12-14 受け取り） | 下の「6.」。切り出しと縮小だけ（撮影データは書き出していない）。画面では「当社施工」と添える |

出典の一覧は `data/credits.ts`。新しい写真を足したら、ここと `data/credits.ts` の両方に書く。

## 2. 製品写真とメーカーのロゴ

### 利用の許可

2026-10-15、依頼者（横浜総合住設）から「メーカー各社の製品写真・ロゴの使用許可を取得済み」との連絡を受け、掲載を始めました。**許可の書面と、許可の範囲（ウェブへの掲載・ロゴの利用・加工の可否）は、会社で保管してください。** 許可の範囲が変わったら、`data/brands.ts` の `imagePolicy` とこの文書を直し、必要なら写真を外します。

各社の公式サイトの規約では、許可のない転載は禁止されています（下の表）。許可があっても、次の決まりを守ります。

- 使うのは、メーカーの公式サイト・公式資料（製品ページ・製品資料のサイト・公式の画像データ）の写真とロゴだけ。ほかの販売店・工事店のサイト、画像検索、素材サイトの写真は使わない。AI で作った画像は使わない。
- 加工しない。するのは縮小と形式の変換（WebP）だけ。切り抜き・色の変更・文字入れ・合成はしない。
  - 例外：ロゴのうち、スローガンが一体になっているもの（ノーリツ「新しい幸せを、わかすこと。」・三菱電機「Changes for the Better」・コロナ「つぎの快適をつくろう。」）は、小さく表示すると読めないため、SVG の表示範囲（viewBox）だけを変えて、マークと社名の部分を出している。図形は変えていない。
- 人物・室内の写真、文字の入った宣伝の画像は、できるだけ使わない。
- 写真と型番の対応を確かめる。外観が違う機種（壁掛・据置・PS扉内・PS標準、暖房つき、タンクの容量・形など）に、似ている写真を流用しない。
  - メーカー自身が、外観の同じ複数の型番に1枚の写真を使っている場合は、その写真を共有してよい（`officially-shared-series`。画面に「シリーズ共通イメージ」と添える）。
  - 外観の合う公式の写真が無い機種は、写真を載せず（`unavailable`）、設置タイプの図を出す。

| メーカー | 公式サイトの規約 | 主な取得元 |
| --- | --- | --- |
| リンナイ | [サイトポリシー](https://www.rinnai.jp/site_policy/)：承諾なしの複製・送信は禁止 | rinnai.jp の製品ページ・ECO ONE のページ |
| ノーリツ | [サイトのご利用について](https://www.noritz.co.jp/policy/)：許諾なしの複製・営利目的の利用は禁止 | ノーリツの製品資料のサイト（n-techdocs.com。画像は同サイトの保管場所から配信）・noritz.co.jp |
| パロマ | [ダウンロードのご利用条件](https://www.paloma.co.jp/downloads/index.html)：販売促進目的の使用は可、複製・加工しての第三者提供は禁止 | paloma.co.jp の製品ページ・HYBRID PLUS のページ |
| 三菱電機 | [ウェブサイト利用規約](https://www.mitsubishielectric.co.jp/ja/terms/)：私用目的を越える使用は明示の許諾が必要 | 三菱電機の製品ページ（WIN2K）の写真（dl.mitsubishielectric.co.jp） |
| パナソニック | [サイトのご利用にあたって](https://sumai.panasonic.jp/terms-of-use.html)・[画像データ ダウンロード](https://www2.panasonic.biz/jp/sumai/gazou/) | panasonic.jp の製品ページ（画像は同サイトの画像サーバー）・画像データ ダウンロード（ユニット・リモコン） |
| ダイキン | [サイトのご利用について](https://www.daikin.co.jp/policy)：文書による事前の許可が必要 | ac.daikin.co.jp のラインアップのページ |
| コロナ | [ウェブサイトのご利用について](https://www.corona.co.jp/website/index.html)：許可なく複製・転載は禁止 | corona.co.jp のラインアップのページ |

注意：パナソニックの「画像データ ダウンロード」の標準の条件では、商標のロゴの使用は認められていません。ロゴの使用は、依頼者が取得した許可の範囲に含まれていることを確かめてください。

### どこに何があるか

- 写真のファイル：`public/images/products/<メーカー>/<商品ID>-main.webp`（代表）と `-unit`・`-remote`・`-side`（ユニット・リモコン・別の向き）
- 写真の記録：`data/products/images.json`（取得元の画像の URL・載っている公式ページ・型番との対応・確かめた方法・日付）
- ロゴのファイル：`public/images/manufacturers/<メーカー>.svg|png`、記録：`data/brand-logos.json`（`scale` は見た目の大きさをそろえる倍率）
- 全機種の監査の一覧：`docs/PRODUCT_IMAGE_AUDIT.md`
- 自動の検査：`npm run images:check`（ファイルの有無・壊れていないか・大きさ・取得元が公式のドメインか・記録の有無。`check` の中でも動く）

## 3. 写真を足す・替えるときの手順

1. メーカーの公式ページで、その型番の写真（またはメーカーがその型番を含むシリーズに使っている写真）を探す。外観（設置方式・排気・暖房の有無・タンクの容量と形・ユニットの構成）が合うことを確かめる。
2. 元の画像を取得し、縮小と WebP への変換だけをして、`public/images/products/<メーカー>/` に置く（長い辺 1200px まで。拡大しない）。
3. 記録（manifest）に、ファイル・大きさ・取得元の URL・載っているページ・`matchType`・確かめた方法を書く。形は `scripts/apply-image-manifests.ts` の先頭を参照。
4. `npm run images:apply -- <記録のフォルダ>` で `data/products/images.json` に取り込み、`npm run images:check -- --write` で検査と監査の一覧を作り直す。
5. 画面で確かめる（一覧のカード・機種のページ・比較）。

## 4. 当社の写真を足すとき

- 元の写真は `public/` に置かない（置いたものは、そのまま公開される。撮影データの位置情報も残る）。`assets/`（Git に入らない）に置き、`scripts/prepare-images.mjs` で切り出して WebP にする。
- 施工事例の写真は、`assets/line/<受け取った日>/<アルバム>/` に置き、`scripts/prepare-images.mjs` の `WORK_PHOTOS` に、切り出す範囲を足して `npm run images:prepare`。
  人・お客様の持ち物（ごみ箱・袋・靴・カーテンの奥の室内）・ご近所の家・表札・車のナンバー・カレンダー・書類・ガス工事の表示札（監督者の名前の手書き欄）・銘板の製造番号と二次元コードが写らない範囲にする。写真は1枚ずつ大きく開いて確かめ、切り出した結果も目で確かめる。
- 施工事例に使った写真と、切り落としたものは「6.」に書く。手順は README の「施工事例を足す」。
- 共有用の画像（og-image.jpg）の元の写真（Wikimedia Commons）を、当社の施工写真に差し替えることもできる（いまは差し替えていない。docs/TODO.md）。

## 5. AI で作った画像（製品以外）

- ChatGPT（Codex の画像生成）で作った画像は、製品ではない、ページの雰囲気をつくる画像にだけ使います（背景・暮らしの情景・仕組みのイラスト）。
- 給湯器などの製品・メーカーのロゴの画像と、施工事例・実際のスタッフやお客様の写真に見える画像は作りません。人物はイラストにして、当社の社員やお客様と誤解されない使い方にします（トップの冒頭に「人物とキャラクターはイラストです」と添えています）。決まりの全文は `AGENTS.md` の「画像を作るとき」。
- 置き場所は `public/images/ai/`。写真のように見える画像には「写真はイメージです」と添えます。
- キャラクター「ゆげまる」（湯気の妖精）は、このサイトのために作ったオリジナルです。ほかの会社のキャラクターに似せていません。
- 作り方：Codex の画像生成（ChatGPT のアカウント・組み込みの image_gen）で PNG を作り、`sharp` で縮小して WebP にしています（透明の余白は詰めています）。

| ファイル | 使う場所 | 作った日 | モデル | プロンプト |
| --- | --- | --- | --- | --- |
| `public/images/ai/hero-bubbles.webp` | トップの冒頭の背景 | 2026-10-15 | Codex（ChatGPT の画像生成） | Bright, airy website hero background in soft pastel pink with many translucent iridescent soap bubbles of different sizes, gentle light, no text, no logos, no people, no products, no water heaters, landscape 16:9. |
| `public/images/ai/mascot-wave.webp` | AIチャット・見積もりの案内役（ゆげまる）・トップ | 2026-10-15 | Codex（ChatGPT の画像生成） | Create an ORIGINAL cute mascot character for a Japanese water-heater replacement company website. The character is 'Yugemaru', a small fluffy white puff of steam (a soft rounded cloud of bath steam) with a cheerful face: two small black dot eyes, rosy pink cheeks, a small smiling open mouth, two tiny stubby arms. It wears a small folded orange towel on its head like a Japanese hot-spring bather. Pose: full body, facing the viewer, waving one hand happily. Style: clean flat 2D vector-like illustration with a thin dark brown outline, soft cel shading, pastel colors, kawaii, simple shapes that stay readable at small sizes (works as a 64px chat avatar). It must NOT be a kettle, a teapot, a water heater, a box, an appliance, or resemble any existing company mascot. No text, no logo, no watermark. Transparent background (PNG with alpha), the character centered with some margin, square 1:1. |
| `public/images/ai/mascot-point.webp` | 見積もりの案内・説明の区画 | 2026-10-15 | Codex（ChatGPT の画像生成）。mascot-wave を参照画像にした | Using the attached image as the exact character reference, draw the SAME character 'Yugemaru' (same fluffy white steam-puff body, same face, same rosy cheeks, same small orange towel on its head, same thin dark brown outline and flat pastel style). New pose: pointing to the right side with one tiny arm as if explaining something, friendly confident smile. Full body, transparent background (PNG with alpha), square 1:1, no text, no logo. |
| `public/images/ai/mascot-think.webp` | よくある質問 | 2026-10-15 | Codex（ChatGPT の画像生成）。mascot-wave を参照画像にした | Using the attached image as the exact character reference, draw the SAME character 'Yugemaru' (same fluffy white steam-puff body, same face style, same rosy cheeks, same small orange towel on its head, same thin dark brown outline and flat pastel style). New pose: thinking, one tiny arm touching its chin, eyes looking up, a small question-mark-like swirl of steam above its head (not a letter, just a curl of steam). Full body, transparent background (PNG with alpha), square 1:1, no text, no logo. |
| `public/images/ai/mascot-ok.webp` | 見積もりの案内の帯・完了の画面 | 2026-10-15 | Codex（ChatGPT の画像生成）。mascot-wave を参照画像にした | Using the attached image as the exact character reference, draw the SAME character 'Yugemaru' (same fluffy white steam-puff body, same face style, same rosy cheeks, same small orange towel on its head, same thin dark brown outline and flat pastel style). New pose: very happy, both tiny arms raised making a cheerful 'OK / leave it to me' gesture, eyes closed in a big smile, two small sparkles around it. Full body, transparent background (PNG with alpha), square 1:1, no text, no logo. |
| `public/images/ai/staff-duo.webp` | トップの冒頭・見積もりの案内（スタッフのイラスト。実在の社員ではない） | 2026-10-15 | Codex（ChatGPT の画像生成） | Flat 2D illustration (clearly an illustration, not a photo) of two friendly Japanese home-equipment installers standing side by side, full body: a young woman with short dark hair and a man in his 30s, both wearing clean light-blue work uniforms with white caps, the man holding a small wrench and giving a thumbs-up, the woman waving with a bright smile. Style: modern pop vector illustration with a thin dark outline, soft cel shading, cheerful pastel accents (pink, yellow, sky blue), consistent with a cute mascot website. No company logos, no text, no water heaters or appliances, no tools other than the small wrench. Transparent background (PNG with alpha), portrait 3:4, characters centered. |
| `public/images/ai/banner-subsidy.webp` | トップのお知らせ（補助金）の背景 | 2026-10-15 | Codex（ChatGPT の画像生成） | Website banner background illustration, landscape 16:9: a fresh light mint-green and soft yellow pastel background with simple flat decorative motifs: a few gold coins with blank faces, small green leaves, a small house silhouette, soft round bokeh circles, generous empty space on the left half for overlaid text. Flat pop vector style. No text, no numbers, no logos, no people, no water heaters or appliances. |
| `public/images/ai/banner-photo.webp` | トップのお知らせ（写真で見積もり）の背景 | 2026-10-15 | Codex（ChatGPT の画像生成） | Website banner background illustration, landscape 16:9: a bright sky-blue pastel background with a flat pop vector illustration on the right side of a hand holding a smartphone, the phone screen shows only a simple camera viewfinder frame with four corner brackets and a shutter button (the frame is empty, nothing inside), small sparkles and soft round bubbles around it, generous empty space on the left half for overlaid text. No text, no logos, no people's faces, no water heaters or appliances on the screen or anywhere. |
| `public/images/ai/bath-scene.webp` | お湯のある暮らしの区画の絵 | 2026-10-15 | Codex（ChatGPT の画像生成） | Warm, inviting illustration of a clean modern Japanese bathroom with a white bathtub filled with steaming hot water, soft steam rising, a small yellow rubber duck on the tub edge, a folded towel, warm morning light. Style: soft pop flat illustration with gentle gradients, pastel pink, cream and sky blue palette, cozy and happy mood. No people, no text, no logos, no water heater, no control panels or appliances. Landscape 16:9. |

## 6. 当社の施工写真（施工事例 /works）

- 出どころ：2026-12-07 と 2026-12-14 と 2026-12-18 に、織田さん（制作の依頼者）経由で受け取った、会社（横浜総合住設）の LINE アルバムの写真。アルバムの名前（R8＝令和8年＝2026年の日付と、工事の種類）は会社の記録として、施工の時期と工事の種類に使った。
  2026-12-18 のアルバム「施工写真」は5つの現場の写真が1つに入っていたので、会社の LINE のノート（現場ごとの日付・工事の名前・地域と、写真の枚数）の画面で現場ごとに分けた。このサイトで使ったのは、エコキュートと TES の2つ（エアコン・トイレはそれぞれの担当のサイト、相模原のエコキュートの現地調査は工事の写真ではないので、どのサイトでも施工事例にしない）。
- 元の写真：`assets/line/<受け取った日>/<アルバム>/<番号>.jpg`（Git に入れない。撮影データつき）。コーポレートサイトのリポジトリの `assets/line/<受け取った日>/` と同じファイルで、元のファイル名との対応は、そちらの `index.json`。`WORK_PHOTOS` の `from` が受け取った日（書いていないものは 2026-12-07）。
- 書き出し：`scripts/prepare-images.mjs` の `WORK_PHOTOS`（sharp で向きを直し、切り出し、長い辺 1200px まで縮小して WebP。撮影データは書き出さない）→ `public/images/works/<事例>/<名前>.webp`。`cover` は一覧の札と共有用に 4:3 で切り出したもの。
  機器の全体を写した写真で、銘板を切り落とすと機器が欠けるもの（ふろ給湯器の 05、新規の給湯器の 02・03、TES の 05）は、銘板の二次元コード・製造番号の行・下のバーコードを、切り出す前にぼかしている（`masks`。2026-12-07 に、拡大すると製造番号が読めたため足した）。
- 写真は1枚ずつ大きく開いて、人・お客様の持ち物・ご近所の家・表札・車のナンバー・カレンダー・書類を確かめ、切り出した結果も目で確かめた（2026-12-07。2026-12-14 の3件と、2026-12-18 の2件は、それぞれ受け取った日）。
- 書いたこと：型番・容量・製造年は、銘板とリモコンで読める字だけ。施工地域・お客様の名前・金額・作業の時間・人数は書いていない。お客様の掲載の了承は、10件とも得ている（2026-12-07 の5件と 2026-12-14 の3件は、それぞれの日に依頼者（織田さん）から「了承得てる」。2026-12-18 の2件は、2026-12-21 に「了承もらってる」）。施工地域は、2026-12-18 のコロナのエコキュートだけ、ノートの題名にあった市区（横浜市港南区）を書いた（町名・番地・建物の名前は書かない）。
- 写真の使い分けの表（制作の担当が作ったもの）とちがっていた点：ふろ給湯器（11-23）の 01 は浴室のリモコン、02 は台所のリモコン（MC-155V(A)）。11 は汚れのある古い給湯器（新しい給湯器は 05）。

| 事例（/works/…） | アルバム（会社の記録） | 使った写真（番号 → ファイル） | 切り落としたもの |
| --- | --- | --- | --- |
| ecocute-daikin-txn377afv | 2026-11-26-ecocute（R8.11.26エコキュート工事） | 20 → before-tank、10 → after-tank、17 → before-piping、15 → process-removed、14 → process-piping、13 → process-wiring（全体）、11 → after-heatpump・cover、03 → after-label、07 → after-testrun | 20・10：手前のごみ箱とサンダル、奥の家（壁の端だけ残る）、窓の格子。15：作業者の靴・道具・オレンジの袋・段ボール・フェンスの向こうの黄色いかご。14：下の取扱説明の紙。11：手前の黄色いかご・左上のフェンスの向こう。03：製造番号と二次元コード。07：下の冊子 |
| ecocute-panasonic-he-c30nq | 2026-11-27-ecocute（R8.11.27エコキュート工事） | 13 → before-units、04 → after-units・cover、10 → before-remote、06 → after-remote、12 → before-heatpump、09 → process-removed、01 → after-label | 13：左の窓とカーテン、右下の青い工具の袋。04：左の窓の奥（カーテン・室内の床）、右の物干し金物と木。12：左上の窓とカーテン、左下の工具の袋。09：左の窓。01：製造番号と二次元コード |
| gas-water-heater-rinnai-ruf-245saw | 2026-11-23-bath-water-heater-replacement（R8.11.23ふろ給湯器取替工事） | 11 → before-unit、05 → after-unit・cover、10 → before-piping、04 → after-piping、09 → process-removed、03 → after-label（銘板の下の、製造年月・型式の部分）、02 → after-remote-kitchen、01 → after-remote-bath | 11・05・10・09：右の隣の敷地（擁壁・フェンス・木）。09 は、通路の奥のフェンスと草、地面の段ボールの大部分も。04：上のガス工事の表示札（工事事業者・監督者の名前の手書き欄）。03：製造番号と二次元コードのある上の部分、下のバーコード。05（after-unit・cover）：銘板の二次元コード・製造番号の行・下のバーコードは、ぼかした |
| tes-heat-source-noritz | 2026-11-14-tes（R8.11.14TES工事） | 01 → before-units、05 → after-unit・cover、06 → process-inside、10 → after-remote-kitchen、09 → after-remote-bath | 01：左のサンダル・ドア・エアコンの室外機。05：左のサンダルと窓（銘板の二次元コードと製造番号の行は、ぼかした）。06：上のガス工事の表示札（会社名・監督者の名前の手書き）。10：下のカレンダー、左の掲示、右の持ち物。09：上の使い方のシール |
| gas-water-heater-rinnai-rux-a1015w | 2026-11-02-water-heater-faucet-new（R8.11.02 新規給湯器水栓取付工事） | 01 → before-wall、02 → after-unit・cover、03 → after-unit-close、05 → after-label（銘板の下の、製造年月・型式の部分）、06 → after-faucet | 01：右の手すりの外（下の地面）。02・03：銘板の二次元コード・製造番号の行・下のバーコードは、ぼかした。05：製造番号と二次元コードのある上の部分、下のバーコード。06：右の洗濯機とシャワーカーテンの大部分、左の扉 |
| ecocute-two-units-panasonic | 2026-12-12-ecocute-two-units（R8.12.12エコキュート2台同時取替） | 01 → before-tanks（交換前。昼）、02 → after-tanks・cover（交換後。夜）、05 → after-heatpumps、08 → process-piping | 01：両端の外壁と下の地面（構図の調整だけ）。02：右の柵とその向こう（車のナンバーが写る）。05：上の建物の窓と明かり、左の外廊下の手すり。08：上の外板の端 |
| ecocute-mitsubishi-srt-nt377 | 2026-12-11-electric-to-ecocute（R8.12.11 電温→エコキュート） | 01 → before-heater、04 → before-remote、14 → after-remote、06 → process-removed、11 → process-wiring（全体）、12 → process-piping、15 → after-system、17 → after-heatpump・cover、13 → after-label（銘板の形名と仕様の部分） | 01：右の塀とその向こうのご近所の家、下の地面に置かれた白い部材。15：右の塀・通路のお客様の物・ご近所の家。06：上の窓、右の通路のお客様の物とご近所の家。04・14：まわりの壁のタイル（構図）。12・17：右の配管の続きと地面（構図）。13：製造番号の値は、ぼかした。下の認証の表示・バーコード・二次元コードは切り落とした |
| ecocute-corona-ctu-s30az2 | 2026-12-17-ecocute-corona（2026/12/17 エコキュート取替。2026-12-18 に受け取ったアルバム） | 01 → before-units（交換前）、08 → after-units（交換後。夜）、04 → before-heatpump、09 → after-heatpump・cover、05 → process-piping（全体）、07 → process-removed、10 → after-label（銘板の型番と仕様の部分）、12 → after-remote-kitchen、13 → after-remote-bath | 01：左のベランダの外（空と遠くの建物）と、右のガラス戸。08：左の街の明かりとお店の看板、右のガラス戸とその向こう。07：左の段ボール、下の工具の袋、左上の表示の端。10：製造番号の値と二次元コードは、ぼかした。12：台所のリモコンの画面に、撮影した人の影が映り込んでいたので、画面の内側全体を形が残らないようにぼかした（`MASK_CORONA_12`）。12・13：まわりの壁（構図） |
| tes-noritz-gth-2454saw3h | 2026-12-18-tes（2026/12/18 TES取替。2026-12-18 に受け取ったアルバム） | 01 → before-unit、04 → after-unit・cover、08 → after-label（銘板の製品名・型式・仕様の部分）、06 → after-remote-kitchen、05 → after-remote-bath | 01・04：左の外廊下（ほかのお宅の門扉）とれんがの柱の大部分、下のガスメーター・水道のメーター、右の扉の養生の布。08：製造番号の値は、ぼかした。二次元コードとバーコードは切り落とした |
| hybrid-noritz-sh-q1401 | 2026-12-10-new-build-yucoa（R8.12.10 新築ユコア） | 01 → before-place、04 → after-units・cover、05 → after-tank、02 → before-bath、10 → after-bath、09 → after-kitchen-remote、08 → process-piping、12 → after-label-tank（銘板の型番と仕様の部分）、14 → after-label-gas（銘板の製品名・型式・仕様の部分） | 01・04：上のご近所の建物、右の物置と土のう。05：左の物置とその奥、上のご近所の建物。02・10：下の床の養生、右のシャワーの金具と包装。09：左のインターホンと、下の照明のスイッチ。08：上の銘板と、下の基礎の端。12：製造番号・二次元コード・バーコードのある部分（型番と仕様だけを切り出した）。14：製造番号の行と二次元コード |

使わなかった写真と、その理由

- 11-26：01（料金表のスクリーンショット）、02（ヒートポンプユニットの銘板。型番 RQX457AV は本文に書いた）、04・05（リモコンの設定の画面。05 は電気の契約の名前が写る。設定したことは本文に書いた）、06（浴室のリモコン）、08（貯湯ユニットの裏。上にお客様の物）、09（10 と同じ貯湯ユニットを別の向きから撮ったもの。ごみ箱と奥の家を外すと幅が狭すぎる）、12・19（ご近所の家・鉢・フェンスの向こうのかご）、16（端子の箱。古い機器か新しい機器か写真で分からない）、18（古いヒートポンプユニット。すぐ後ろの植木鉢が、銘柄の表示と重なって切り落とせない）
- 11-27：02（ヒートポンプユニットの銘板。型番 HE-PC45N は本文に書いた）、03・05（窓の奥のカーテンと室内の床が、機器と重なって切り落とせない。03 は 04 と同じ場面）、07（新しい台所のリモコン。暗い画面に撮影者が映り込んでいる）、08（排水の管の接写。何の管かを写真だけで言えない）、11（古い台所のリモコン。組にする 07 を使わないため）
- 11-23：06・07（配管と線の接写。何の管・線かを写真だけで言えない）、08（オレンジのベルト。何かが分からない）
- 11-14：02（通路にお客様の物）、03（奥の街並み・車のナンバー・サンダル）、04（ご近所の家と門柱）、07（赤い袋）、08（基板の表示。何の設定かを写真だけで言えない）
- 11-02：04（室内の隅のホース。何かが分からない。洗濯機が写る）
- 12-12：03（05 と同じヒートポンプユニットを別の向きから撮ったもの。右に建物の外廊下が大きく写る）、04（機器が小さく、建物の外廊下と手すりが大きく写る）、06・07（貯湯ユニットの下の接写。配管の様子は 08 で分かる）
- 12-11：02・03（古い電気温水器の下の配管の接写。何の管かを写真だけで言い切れない）、05（06 と同じ場面。通路のお客様の物が大きく写る）、07〜10（配管の継手と管の接写。何の管かを写真だけで言えない）、16（交換後の貯湯ユニットの正面。右の通路のお客様の物とご近所の塀が、機器と重なる）、18（17 と同じヒートポンプユニットを別の向きから撮ったもの）、19（ドアとご近所の家が大きく写る）、20（配管の接写。錆びた物が写る）
- 12-17（コロナのエコキュート）：02・03（古い貯湯タンクユニットとヒートポンプユニットの銘板。型番 CTU-H3014A・CHP-454 と、ヒートポンプユニットの製造年は本文に書いた。製造番号と二次元コードが写る）、06（05 と同じ配管を横から撮ったもの）、11（新しいヒートポンプユニットの銘板。型番 CHP-DZ451 と製造年は本文に書いた。製造番号が写る）
- 12-18（TES）：02（古い機器の銘板。品名 GTH-2434SAWX3H-H は本文に書いた。管理番号らしい数字が写る）、03（下の配管。ガスメーターの表示が写る）、07（機器の中の基板。何の設定かを写真だけで言えない）
- 12-10：03（左に、別の給湯器が写る。今回の工事の機器かを写真で言えない）、06（窓のメーカーのシール。給湯器の工事と関係がない）、07（地面の配管の接写。何の管かを写真だけで言えない）、11（基礎の下の接写。何を写したかを写真だけで言えない）、13（ヒートポンプユニットの銘板。型番 HP-2233・冷媒 R290 は本文に書いた。製造番号が写る）、15（配管の図。写真ではない）

## 6'. 給湯器のほかの工事の写真（/works の下の区画。works/other/ の3枚）

- 出どころ：2026-12-25 に、制作の依頼者経由で受け取った、会社の太陽光発電の工事の写真（20枚）と、LINE アルバム「エアコン修理」（16枚）。
- 使った3枚：太陽光 322 → solar-panels、317 → solar-power-conditioner、エアコン 15 → aircon-flare（`scripts/prepare-images.mjs` の `WORK_PHOTOS`）。ご近所の家と街並みは切り落とした。
- 施工地域・日付・お客様の掲載の了承は聞いていない（公式サイトの `docs/TODO.md` の D-9）。画面には書いていない。
