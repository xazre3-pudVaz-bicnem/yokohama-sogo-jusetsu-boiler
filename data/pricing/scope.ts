/**
 * 当社の標準工事費込み価格（data/pricing/approvals.ts）に、何を含み、何を含まないか。
 *
 * - 2026-12-26 に、サイトの運営の担当の指示で、リモコンを価格から外した（それまでは「本体・リモコン・標準工事・撤去と処分」を含むと書いていた）。金額は変えていない。
 * - 含まないことは、価格のすぐそばに必ず書く。どの画面も、下の remoteSeparate を見て出し分ける
 *   （会社がまた含めると決めたら、PRICE_INCLUDES に「リモコン」を戻すだけで、「リモコンは別」の表示はすべて消える）。
 * - 標準工事費込み価格を「総額」と書かない。「総額」は、リモコンや追加の工事まで入れた、お見積もりの合計だけに使う。
 *
 * 画面側の部品（"use client"）からも読めるよう、ほかのデータを import しない。
 */
export const PRICE_INCLUDES: readonly string[] = ["本体", "標準工事", "既存の機器の撤去と処分"];

/** 価格に含むものを、最後に決め直した日（機種のページ・価格の一覧の更新日に使う） */
export const PRICE_SCOPE_DECIDED_AT = "2026-12-26";

/** リモコンが価格に入っていないことを書く言葉。short は価格のすぐそば、text は説明の文 */
export type SeparateNote = { short: string; text: string };

const REMOTE_SEPARATE: SeparateNote = {
  short: "リモコンは別",
  text: "リモコン（台所・浴室）は、この価格に含みません。機種に合うものを、お見積もりで分けてお出しします。",
};

/** リモコンが標準工事費込み価格に入っていないときに、価格のすぐそばに書く言葉（入っていれば null） */
export const remoteSeparate: SeparateNote | null = PRICE_INCLUDES.includes("リモコン") ? null : REMOTE_SEPARATE;

/** 含むものを並べた言葉（例：本体・標準工事・既存の機器の撤去と処分） */
export const includesText: string = PRICE_INCLUDES.join("・");

/** 価格のすぐ後ろに添える、かっこ書き（例：（リモコンは別）。含むときは空） */
export const separateSuffix: string = remoteSeparate ? `（${remoteSeparate.short}）` : "";
