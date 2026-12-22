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

/**
 * 文節に分ける。
 * - 「・」「／」「｜」「〜」と「──」の後ろ、空白の後ろ、全角の開き括弧の手前でも区切る（BudouX はここで区切らないことがある。
 *   2026-12-22：「パナソニック JPシリーズ ウルトラ高圧フルオート370L(HE-JPU37NQS)」が1つの文節として返り、語の途中で折れていた）
 * - 数字や英字の途中（「昭和1｜4年」のような誤った区切り）、閉じ括弧・句読点・「/」の手前、開き括弧の後ろでは区切らない
 *   （「【一般地用 / フルオート】」は「【一般地用 /」「フルオート】」。行の頭に「/」を置かない）
 * - 英数字にはさまれた「/」（「P/V」）では区切らない。英数字のすぐ後の短い全角の括弧（「GT-C（P/V）」の「（P/V）」）は、前とひとまとめにする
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
  const keep: [number, number][] = [];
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
      const badStart = /^[、。，．・）」』】〕？！ー〜～％／｜/]/.test(c);
      const badEnd = /[（「『【〔]$/.test(prev);
      const insideKeep = keep.some(([from, to]) => from < pos && pos < to);
      if (insideWord || modelSuffix || badStart || badEnd || insideKeep) {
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
  ["コスト", 8],
  ["から", 8],
  [/\((?=[^)]{4,}\))/, 16],
  ["取り替え", 12],
  ["ハイグレード", 10],
  ["フルオート", 12],
  ["オートストップ", 12],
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
