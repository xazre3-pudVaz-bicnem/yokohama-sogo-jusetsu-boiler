import Link from "next/link";
import { Figure } from "@/components/diagram/Figures";
import { Widget } from "@/components/content/Widgets";
import { FieldNote } from "@/components/ui/FieldNote";
import { Icon } from "@/components/ui/Icon";
import { RichText } from "@/components/ui/RichText";
import type { Block } from "@/data/content-types";
import { plainText } from "@/lib/schema";
import { cardLabels, needsCards } from "@/lib/table-cards";
import { fillTokens } from "@/lib/tokens";
import { Phrase } from "@/components/ui/Phrase";

/**
 * 解説のページの本文の部品（data/content-types.ts の Block）を表示する。
 * 文章の中のリンク・強調・データの値は RichText が処理する。
 */
export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-6">
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  );
}

/**
 * 表の左端の見出し。「戸塚区・港南区」のような並びは、「・」のあとでだけ折り返す（狭い幅で「港南／区」と割れるのを防ぐ）。
 * 長い語とリンク・強調の入った見出しは、そのまま RichText で出す
 */
function RowHead({ children }: { children: string }) {
  const parts = children.split(/(?<=[・、])/);
  if (parts.length < 2 || /[[*{]/.test(children)) return <RichText>{children}</RichText>;
  return (
    <>
      {parts.map((p, i) =>
        p.length <= 7 ? (
          <span key={i} className="ib">
            {p}
          </span>
        ) : (
          p
        ),
      )}
    </>
  );
}

function BlockView({ block: b }: { block: Block }) {
  switch (b.type) {
    case "p":
      return (
        <p className="text-[0.9688rem] leading-[2.05] sm:text-base sm:leading-[2.05]">
          <RichText>{b.text}</RichText>
        </p>
      );

    case "list":
      return (
        <ul className="dash-list space-y-2 text-[0.9688rem] leading-[1.95] sm:text-base sm:leading-[1.95]">
          {b.items.map((item) => (
            <li key={item}>
              <RichText>{item}</RichText>
            </li>
          ))}
        </ul>
      );

    case "steps":
      return (
        <ol className="steps">
          {b.items.map((s) => (
            <li key={s.title}>
              <h3 className="pt-1.5 text-[1.0625rem] font-bold leading-[1.6]">
                <Phrase>{fillTokens(s.title)}</Phrase>
              </h3>
              <p className="mt-1.5 text-[0.9375rem] leading-[1.95]">
                <RichText>{s.text}</RichText>
              </p>
            </li>
          ))}
        </ol>
      );

    case "table": {
      const head = b.head.map(fillTokens);
      // 4列以上の表：値が短い数字・記号だけなら、小さくして全部の列を画面に収める。文が入る表（3列でも文の長いもの）は、スマホで1行ずつのカードにする
      const wide = needsCards(head, b.rows.map((row) => row.map((cell) => plainText(fillTokens(cell)))));
      const short = head.length >= 4 && b.rows.every((row) => row.slice(1).every((cell) => plainText(fillTokens(cell)).length <= 7));
      return (
        <figure>
          {b.caption && <figcaption className="mb-2.5 text-sm font-bold text-navy-900"><Phrase>{fillTokens(b.caption)}</Phrase></figcaption>}
          {/* 幅が足りないときは、枠ごと横にスクロールする。キーボードでも送れるように tabIndex を付ける */}
          <div className="table-wrap border border-silver-200" tabIndex={0} role="region" aria-label={b.caption ? fillTokens(b.caption) : "表"}>
            <table className={!wide ? "table-spec" : short ? "table-spec table-num" : "table-spec table-cards"} style={wide && !short ? cardLabels(head.slice(1)) : undefined}>
              <thead>
                <tr>
                  {b.head.map((h) => (
                    <th key={h} scope="col">
                      {fillTokens(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) =>
                      c === 0 ? (
                        <th key={c} scope="row">
                          <RowHead>{cell}</RowHead>
                        </th>
                      ) : (
                        <td key={c}>
                          <RichText>{cell}</RichText>
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {b.note && (
            <p className="mt-2.5 text-[0.8125rem] leading-[1.9] text-ink-mute">
              <RichText>{b.note}</RichText>
            </p>
          )}
        </figure>
      );
    }

    case "callout": {
      const tone = b.tone === "caution" ? "callout-caution" : b.tone === "plain" ? "callout-plain" : "";
      return (
        <div className={`callout ${tone}`} role={b.tone === "caution" ? "note" : undefined}>
          {b.title && (
            <p className="font-heading font-bold text-navy-900">
              <Phrase>{fillTokens(b.title)}</Phrase>
            </p>
          )}
          <p>
            <RichText>{b.text}</RichText>
          </p>
        </div>
      );
    }

    case "dl":
      return (
        <dl className="dl-spec card card-line px-5 sm:px-7">
          {b.items.map((it) => (
            <div key={it.term}>
              <dt>
                <Phrase>{fillTokens(it.term)}</Phrase>
              </dt>
              <dd className="text-[0.9375rem] leading-[1.95]">
                <RichText>{it.desc}</RichText>
              </dd>
            </div>
          ))}
        </dl>
      );

    case "links":
      return (
        <ul className="rows">
          {b.items.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="group flex min-h-14 items-center justify-between gap-4 py-3">
                <span>
                  <span className="block font-heading text-[0.9688rem] font-bold leading-snug text-navy-900 transition-colors group-hover:text-brand-700">
                    <Phrase>{l.label}</Phrase>
                  </span>
                  {l.note && <span className="mt-0.5 block text-[0.8125rem] leading-relaxed text-ink-mute"><Phrase>{l.note}</Phrase></span>}
                </span>
                <span className="arrow-dot">
                  <Icon name="arrowRight" className="size-3.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      );

    case "note":
      return (
        <FieldNote label={b.label} pose={b.pose}>
          <RichText>{b.text}</RichText>
        </FieldNote>
      );

    case "figure":
      return <Figure name={b.name} caption={b.caption} />;

    case "widget":
      return <Widget name={b.name} />;
  }
}
