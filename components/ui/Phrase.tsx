import type { ReactNode } from "react";
import { loadDefaultJapaneseParser } from "budoux";
import { Chunks } from "@/components/ui/Chunks";

/**
 * 日本語の見出しを文節ごとに区切り、文節の途中では折り返さないようにする。
 *   「給湯器・エコキュートで、できること。」→「給湯器・」「エコキュートで、」「できる」「こと。」
 * 区切った1つずつを inline-block（.ib）にするので、折り返しは必ず文節の間で起きる。
 *
 * - 区切りは BudouX（文節を見分ける小さな辞書）で、サーバー側で行う。ブラウザに JS は送らない。
 *   このファイルを "use client" のコンポーネントから読み込まないこと（辞書がブラウザ側に入ってしまう）。
 *   "use client" の部品では、区切った結果（phrases()）をサーバー側から渡すか、手で区切って Chunks（components/ui/Chunks.tsx）に渡す。
 * - 使うのは、見出し・カードの題名と、ボタン・矢印つきのリンク・メニュー・目次・札などの短い文字。本文の段落には使わない。
 *   （app/globals.css の `word-break: auto-phrase` は Chrome だけに効く。Safari では、包まないと「見積／もり」「機／種」と語の途中で折れる。2026-12-22）
 * - ボタン・矢印つきのリンクなど flex の箱の中では、<span><Phrase>…</Phrase></span> と1つの span にまとめる。
 * - 文字列・数（と、それだけの並び。<Phrase>{name}の機種（{count}件）</Phrase> など）を区切る。要素が混ざっていれば、そのまま返す。
 */
const parser = loadDefaultJapaneseParser();
/** 単語の辞書（Node に標準で入っている）。BudouX の区切りが単語の途中に来ていないかを、これでも確かめる。毎日増えるコラムの題名は、KEEP に語を足して回れないため（2026-12-23） */
const dictionary = new Intl.Segmenter("ja", { granularity: "word" });

/**
 * 文節に分ける。
 * - 「・」「／」「｜」「〜」と「──」の後ろ、空白の後ろ、全角の開き括弧の手前でも区切る（BudouX はここで区切らないことがある。
 *   2026-12-22：「パナソニック JPシリーズ ウルトラ高圧フルオート370L(HE-JPU37NQS)」が1つの文節として返り、語の途中で折れていた）
 * - 数字や英字の途中（「昭和1｜4年」のような誤った区切り）、閉じ括弧・句読点・「/」の手前、開き括弧の後ろでは区切らない
 *   （「【一般地用 / フルオート】」は「【一般地用 /」「フルオート】」。行の頭に「/」を置かない）
 * - 英数字にはさまれた「/」（「P/V」）では区切らない。英数字のすぐ後の短い全角の括弧（「GT-C（P/V）」の「（P/V）」）は、前とひとまとめにする
 * - 単語の途中（「落と｜して」）と、つながった動詞の途中（「打ち｜替え」）では区切らない（wordRanges・insideCompoundVerb）。辞書でも見分けられない語は、KEEP に足す
 * - 1行に収まらないほど長い文節だけ、決まった語の前（後）で区切る（BREAK_BEFORE_IF_LONG・BREAK_AFTER_IF_LONG）
 */
export function phrases(text: string): string[] {
  const chunks: string[] = [];
  for (const c of parser
    .parse(text)
    .flatMap((chunk) => chunk.split(/(?<=・)|(?<=──\s)|(?<=[／/｜〜～])|(?<=\s)(?=\S)|(?=[（【［])/))
    .filter((c) => c !== "")) {
    // 空白だけの区切りは、前の文節の後ろに付ける（空の塊を作らない）
    if (!c.trim() && chunks.length) chunks[chunks.length - 1] += c;
    else if (chunks.length === 1 && !chunks[0].trim()) chunks[0] += c;
    else chunks.push(c);
  }

  // 途中で区切ってはいけない語の範囲（文字の位置）
  const keep = wordRanges(text);
  for (const word of KEEP) {
    for (let at = text.indexOf(word); at !== -1; at = text.indexOf(word, at + 1)) keep.push([at, at + word.length]);
  }

  const out: string[] = [];
  let pos = 0; // いま見ている文節の、先頭の文字の位置
  for (const c of chunks) {
    const prev = out[out.length - 1];
    if (prev !== undefined) {
      const insideWord = (/[0-9A-Za-z.,]$/.test(prev) && /^[0-9A-Za-z.,%]/.test(c)) || (/[0-9A-Za-z]\/$/.test(prev) && /^[0-9A-Za-z]/.test(c));
      const modelSuffix = /[0-9A-Za-z]$/.test(prev) && /^（[\x21-\x7e]{1,4}）/.test(text.slice(pos));
      const range = /[0-9][〜～]$/.test(prev) && /^[0-9]/.test(c);
      const badStart = /^(?:[、。，．・：；）」』】〕？！ー〜～％／｜/]|など)/.test(c);
      const badEnd = /[（「『【〔]$/.test(prev);
      const insideKeep = keep.some(([from, to]) => from < pos && pos < to);
      if (insideWord || modelSuffix || range || badStart || badEnd || insideKeep || insideCompoundVerb(prev, c)) {
        out[out.length - 1] = prev + c;
        pos += c.length;
        continue;
      }
    }
    out.push(c);
    pos += c.length;
  }
  // 空白で区切ったために、助詞だけ（ひらがな1〜2字と、句読点）が離れたときは、前に戻す（「ECO ONE の」「LINE で」「CTU-H3014A と、」）
  for (let i = out.length - 1; i > 0; i--) {
    if (/\s$/.test(out[i - 1]) && /^[ぁ-ゖ]{1,2}[、。]?\s*$/.test(out[i])) {
      out[i - 1] += out[i];
      out.splice(i, 1);
    }
  }
  // 1行に収まらないほど長い文節だけ、決まった語の前（後）で区切る
  for (let i = 0; i < out.length; i++) {
    for (const [w, longer, notInBrackets] of BREAK_BEFORE_IF_LONG) {
      const at = typeof w === "string" ? out[i].indexOf(w) : out[i].search(w);
      if (at > 0 && out[i].trim().length > longer && !(notInBrackets && /^[（「『【［(]/.test(out[i]))) out.splice(i, 1, out[i].slice(0, at), out[i].slice(at));
    }
    for (const [w, longer] of BREAK_AFTER_IF_LONG) {
      const at = out[i].indexOf(w);
      const end = at + w.length;
      if (at > 0 && end < out[i].trim().length && out[i].trim().length > longer) out.splice(i, 1, out[i].slice(0, end), out[i].slice(end));
    }
  }
  return out;
}

/**
 * 表の列の名前など、細い列に入れる短い文字の区切り。1行に入らない長い文節（既定は7文字より長いもの）は、単語の間でも区切る
 * （「エコキュート｜からの｜交換」「ヒートポンプ｜ユニットの｜型番」）。1文字の語（の・的）の前、括弧の内側、1行に入るカタカナの語の途中では区切らない。
 */
export function labelParts(text: string, max = 7): string[] {
  return phrases(text).flatMap((phrase) => {
    if (longestEm(phrase) <= max) return [phrase];
    const out: string[] = [];
    for (const { segment: word } of dictionary.segment(phrase)) {
      const prev = out[out.length - 1];
      const kana = prev && /^[ァ-ヺー]/.test(word) ? (/[ァ-ヺー]+$/.exec(prev)?.[0] ?? "") : "";
      const oneWord = kana !== "" && (kana + (/^[ァ-ヺー]+/.exec(phrase.slice(out.join("").length))?.[0] ?? "")).length <= max;
      if (prev !== undefined && (word.trim().length < 2 || oneWord || /[（「『【]$/.test(prev))) out[out.length - 1] = prev + word;
      else out.push(word);
    }
    return out;
  });
}

const longestEm = (s: string) => [...s.trim()].reduce((w, ch) => w + (/[\u0020-\u00ff]/.test(ch) ? 0.62 : 1), 0);

/**
 * 辞書で1つの単語になっている範囲（文字の位置）。この途中では区切らない。
 * 助詞で始まるもの（「について」「として」）は、助詞のすぐ後ろで折り返してよいので、最初の1字を除く。
 */
function wordRanges(text: string): [number, number][] {
  return [...dictionary.segment(text)]
    .filter((s) => s.isWordLike && s.segment.length > 1 && !s.segment.includes("・"))
    .map((s) => [s.index + (/^[はがをにでとのもへやな]/.test(s.segment) ? 1 : 0), s.index + s.segment.length]);
}

/** 動詞が2つつながった語（「打ち｜替え」「絞り｜込む」）の途中か。「高い｜所」「少し｜待つ」のような、形容詞・副詞の後ろは含めない */
function insideCompoundVerb(prev: string, next: string): boolean {
  return /(?:[一-龠][りきちみぎびけせめれげべ]|[使洗思吸買払扱追]い|[考数植据]え)$/.test(prev) && /^[一-龠][ぁ-ん]/.test(next);
}

/**
 * いちばん長い文節の幅（em）。全角は 1em、半角は 0.62em に、字間（tracking。em）を足した見積もり（少し広めに見る）。
 * 見出しの文字を「いちばん長い文節が、見出しの幅に収まる大きさ」までに抑えるのに使う（SectionHeading）。
 */
export function longestPhraseEm(text: string, tracking = 0): number {
  return Math.max(0, ...phrases(text).map((c) => [...c.trim()].reduce((w, ch) => w + (/[\u0020-\u00ff]/.test(ch) ? 0.62 : 1) + tracking, 0)));
}

/**
 * 文節がこの字数より長いときだけ、この語の前で折り返してよい（[語, 字数, 括弧で始まる文節は区切らない]）。
 * 短い文節は1つのまま（「ガス給湯器の」を「ガス／給湯器の」と折らない）。「事業」は、括弧で始まる文節（「（給湯省エネ2026事業）の」）では区切らない。
 * 2026-12-22：次の語が1つの文節として返り、狭い画面で語の途中で折れていた。
 *   「（横浜グリーンエネルギーパートナーシップ事業）」→「パートナーシッ／プ」、「ヒートポンプ入水温サーミスター短絡・」→「短／絡」、
 *   「給湯省エネ2026事業の」→「給湯省エネ／2026事業の」（事業の名前は、年の前で区切る。ホームのお知らせの札の「給湯省エネ2026事業」も）、1024px の2列の見出しで「ハイブリッド給湯器が」→「ハイブリッ／ド」・「ランニングコストの」→「ランニン／グ」、
 *   地域のページの1024px のカードで「ハイブリッド給湯器」→「ハイブリッド給湯／器」・「エネファームからの」→「エネファームから／の」、
 *   「ウルトラ高圧フルオート370L(HE-JPU37NQS)」→「フ／ルオート」（半角の括弧は、中身が4字以上の型番のときだけ。「RUX-E2016W(A)」の (A) は離さない）、
 *   商品カードの商品名（いちばん狭いカードは1行が12字ほど）で「既築集合住宅取り替え用ガスふろ」「高圧力パワフル給湯ハイグレード」
 *   「ウルトラ高圧フルオート370L」「コンパクトオートストップタイプ」が語の途中で折れていた
 */
const BREAK_BEFORE_IF_LONG: [string | RegExp, number, boolean?][] = [
  ["パートナーシップ", 10],
  ["サーミスタ", 10],
  [/\d{4}(?=事業)/, 9, true],
  ["事業", 11, true],
  ["給湯器", 8],
  ["給湯機", 9],
  // 仕様の表の見出し（「ヒートポンプ｜ユニット」「年間給湯｜保温効率」「冬期高温｜加熱能力」「設置可能｜最低外気温度」）
  ["ユニット", 8],
  ["保温効率", 7],
  ["加熱能力", 7],
  ["最低外気温度", 8],
  ["コスト", 8],
  ["から", 8],
  [/\((?=[^)]{4,}\))/, 16],
  ["取り替え", 12],
  ["ハイグレード", 10],
  [/(?<![（「])フルオート/, 6],
  [/(?<![（「])オートストップ/, 12],
  // 2026-12-23：幅 320px（iPhone の「拡大表示」）で、語の途中で折れていた長い文節
  [/(?<=グリーン)エネルギー/, 11],
  ["小売価格", 10],
  ["シーサイドタウン", 10],
  [/(?<=区)深谷町/, 6],
  [/(?<=エネファーム)交換/, 8],
  [/(?<=ご相談)いただけ/, 8],
  [/(?<=か)フルオート/, 9],
  [/(?<=れば)(?:いい|よい)/, 9],
  [/(?<=見積もり)無料/, 5],
  // 機種のページの仕様の枠（1024px の4列とスマホ）と、部品の一覧・エラーコードの見出しで折れていた語
  ["タイプ", 7],
  [/(?<=オート)ストップ/, 7],
  [/(?<=フルオートW)追いだき/, 8],
  [/(?<=＋)温水/, 9],
  [/(?<=アルコーブ)設置/, 6],
  [/(?<=インターホン)リモコン/, 8],
  [/(?<=リモコン)セット/, 6],
  [/(?<=加圧)ポンプ/, 12],
  [/(?<=形)浴槽/, 12],
  [/(?<=[0-9A-Z])シリーズ/, 10],
];

/** 文節がこの字数より長いときだけ、この語の後ろで折り返してよい。2026-12-22：「熱くなったり冷たくなったりする」が1つの文節として返るため */
const BREAK_AFTER_IF_LONG: [string, number][] = [["ったり", 10]];

/**
 * BudouX が途中で区切ってしまう語（住宅設備の用語が中心）。ここに挙げた語の途中では折り返さない。
 * 見出しを足したら npx tsx scripts/phrase-check.ts --show で区切りを確かめ、おかしな区切りがあれば足す。
 */
const KEEP = [
  "におい",
  "全体像",
  "その他",
  "ひとまとめ",
  "見た目",
  "一体型",
  "立ち座り",
  "下塗り",
  "中塗り",
  "上塗り",
  "塗り替え",
  "切り替え",
  "張り替え",
  "取り替え",
  "入れ替え",
  "買い替え",
  "付け替え",
  "取り付け",
  "取り外し",
  "後付け",
  "追いだき",
  "お湯はり",
  "お湯切れ",
  "立ち消え",
  "組み合わせ",
  "お問い合わせ",
  "お見積もり",
  "見積もり",
  "お引き渡し",
  "仕上がり",
  "ひび割れ",
  "水まわり",
  "外まわり",
  "住まい",
  "はみ出",
  // 給湯器の用語
  "給湯器",
  "給湯機",
  "給湯省エネ2026",
  "みらいエコ住宅2026",
  "エコジョーズ",
  "エコキュート",
  "エネファーム",
  "ハイブリッド",
  "ヒートポンプ",
  "フルオート",
  "ドレン排水",
  "ドレン水",
  "パイプスペース",
  "ECO ONE",
  "エコワン",
  "号数",
  "沸き上げ",
  "沸き増し",
  "水抜き",
  "湯はり",
  "たし湯",
  "撤去加算",
  "性能加算",
  // 2026-12-22：ボタン・リンク・見出しで、BudouX が途中で区切っていた語
  "絞り込",
  "よくある",
  "気になる",
  "みらいエコ住宅",
  "HPHB R290",
  "HYBRID PLUS",
  "一戸建て",
  "据え置き",
  "W シリーズ",
  // 2026-12-23：辞書（wordRanges）でも見分けられない語と、離れると読みにくい言い方（公式サイトの一覧から、ここでも使うもの）
  "その場",
  "そのとき",
  "そのあと",
  "どのくらい",
  "どの程度",
  "一つずつ",
  "気をつけ",
  "しくみ",
  "か所",
  "にくい",
  "にくく",
  "うかがい",
  "にじみ",
  "にじむ",
  "手洗い器",
  "電源プラグ",
];

export function Phrase({ children }: { children: ReactNode }) {
  const text = plainText(children);
  if (text === null) return <>{children}</>;
  const parts = phrases(text);
  if (parts.length <= 1) return <>{children}</>;
  return <Chunks parts={parts} />;
}

/** 文字列・数（と、それだけの並び）なら1つの文字列にする。要素が混ざっているときは null（区切らずに、そのまま返す） */
function plainText(children: ReactNode): string | null {
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children) && children.length > 0 && children.every((c) => typeof c === "string" || typeof c === "number")) return children.join("");
  return null;
}
