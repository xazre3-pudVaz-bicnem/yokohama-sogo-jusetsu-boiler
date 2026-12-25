import type { PricingPolicy } from "./types";

/**
 * 価格の候補の計算の規則（2026-12-15 の依頼の基本の規則）。
 * 2026-12-25 からの販売価格は、会社が決めた額（approvals.ts の basis: "manual"）。この規則は、候補の一覧（npm run pricing:report）の計算にだけ使う。
 *   ヨコジュウの販売価格（税込・標準工事費込み）＝ 条件を満たした競合の最低価格 − 1,000円
 * ただし、
 * - 原価割れ（下限を下回る）になる候補は公開しない（報告だけ）。
 * - いまの価格より候補のほうが高いときは、値上げしない。
 * - 比べられる競合が無い機種は、最安値を作らない（お見積もりのまま）。
 * - 候補は自動で公開しない。会社の承認（approvals.ts）か、承認済みの下限の規則（approvedFloorRule）が要る。
 */
export const pricingPolicy: PricingPolicy = {
  undercutYen: 1000,
  // 売れ筋は毎日、その他は週に1回を目安に調べる（依頼のとおり）。この日数を過ぎた価格は、比べる材料に使わない。
  staleDays: { bestseller: 2, default: 8 },
  // 売れ筋（依頼者が 2026-12-15 に挙げた機種のうち、カタログにあるもの＋同じ系統の号数違い）。会社の販売の実績が分かったら直す。
  bestsellers: ["GT-1670SAW-1 BL", "GT-2070SAW-1 BL", "GT-2470SAW-1 BL", "FH-2023SAW-1", "FH-2423SAW-1", "FH-1613SAW-1", "RUF-E240ESAW", "GT-C2472SAW-1 BL"],
  abnormalDropRate: 0.15,
  neverAutoRaise: true,
  autoPublish: false,
  approvedFloorRule: null,
};
