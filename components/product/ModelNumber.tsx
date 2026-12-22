import { Fragment } from "react";

/**
 * 型番の表示。ハイブリッド給湯器のように「熱源機 + ヒートポンプ + タンク」とつないだ型番は、
 * 「+」の前後でだけ折り返し、1つの型番の途中では折り返さない（RHP-R223(S) が「R / HP-…」と割れないように）。
 * 1つの型番が枠より長いとき（狭い列の表など）だけ、その中で折り返す。
 */
export function ModelNumber({ value }: { value: string }) {
  const parts = value.split(/\s+\+\s+/);
  if (parts.length === 1) return <span className="ib break-all">{value}</span>;
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={part + i}>
          {i > 0 && " + "}
          <span className="ib break-all">{part}</span>
        </Fragment>
      ))}
    </>
  );
}

/**
 * 見出しの中の型番（機種のページの h1・「〜の仕様」・ページの最後の案内の「〜のお見積もり」、商品カードの型番）。
 * 数字の書体（.num）で出し、1つの型番が途中で割れないよう、見出しの幅に収まる大きさまで型番の文字だけを小さくする
 * （収まるときは、見出しと同じ大きさのまま）。見出しか、その外側の箱に @container を付ける（幅は cqi で測る）。
 * suffix（「の」）は最後の型番とひとまとめにする（行の頭に「の」が来ないように）。
 * 幅の見積もり：英数字 1字 0.72em・suffix 1字 1.1em（.num の書体で測った幅に、1割ほどの余裕）。
 * 2026-12-22：幅 360px で「RUF-E240EAWの」が「RUF-／E240EAWの」と折れていた（見出しの書体では、型番の幅が広い）。
 * 商品カードでも、狭いカード（トップの横に送る並び・4列の関連機種）で「GT-C247／2AW-1 BL」（Chrome）・「RHBH-／RC248AW2-1」（Safari）と折れていた。
 */
export function ModelNumberFit({ value, suffix = "" }: { value: string; suffix?: string }) {
  const parts = value.split(/\s+\+\s+/);
  const em = Math.max(...parts.map((part, i) => part.length * 0.72 + (i === parts.length - 1 ? suffix.length * 1.1 : 0)));
  return (
    <span className="num" style={{ fontSize: `min(1em, ${(100 / em).toFixed(2)}cqi)` }}>
      {parts.map((part, i) => (
        <Fragment key={part + i}>
          {i > 0 && " + "}
          <span className="ib">
            {part}
            {i === parts.length - 1 && suffix}
          </span>
        </Fragment>
      ))}
    </span>
  );
}
