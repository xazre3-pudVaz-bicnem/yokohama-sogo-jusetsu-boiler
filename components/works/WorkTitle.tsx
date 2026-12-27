import { Fragment } from "react";
import { Phrase } from "@/components/ui/Phrase";

/**
 * 施工事例の題名（h1・札の見出し）。文節で折り返し（Phrase）、型番（RUF-245SAW(B) など）の途中では折り返さない。
 * 型番はハイフンの後ろで折り返されやすく、「RUF-」「245SAW(B)」のように切れてしまうため、型番だけを1つのかたまりにする。
 * サーバーコンポーネント専用（Phrase が BudouX の辞書を使うため）。
 */
const MODEL = /([A-Z][A-Z0-9]*-[A-Z0-9()-]*[A-Z0-9)])/;

export function WorkTitle({ text }: { text: string }) {
  const parts = text.split(MODEL);
  if (parts.length === 1) return <Phrase>{text}</Phrase>;
  // 型番のすぐ後ろの閉じ括弧・句読点・中黒は、型番と同じかたまりに入れる（行の頭に「）」「・」が来ないように）
  for (let i = 1; i < parts.length; i += 2) {
    const tail = /^[）」』】〕、。・：]+/.exec(parts[i + 1] ?? "")?.[0];
    if (tail) {
      parts[i] += tail;
      parts[i + 1] = parts[i + 1].slice(tail.length);
    }
  }
  return (
    <>
      {parts.map((part, i) =>
        i % 2 ? (
          // 長い型番（GTH-2454SAW3H-H）は、幅 320〜360px の題名の1行に入らないので、そのときだけハイフンの後ろで折る
          <span key={i} className={`ib whitespace-nowrap ${part.length > 14 ? "max-[374px]:whitespace-normal" : ""}`}>
            {part}
          </span>
        ) : (
          <Fragment key={i}>
            {/^\s/.test(part) ? " " : ""}
            {part.trim() && <Phrase>{part.trim()}</Phrase>}
            {/\s$/.test(part) ? " " : ""}
          </Fragment>
        ),
      )}
    </>
  );
}
