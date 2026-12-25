import type { CardDiscount } from "@/lib/products";

/**
 * 「本体〇％OFF」の丸い札（2026-12-16 に依頼者が「価格のところ本体〇％OFFって感じで価格も赤字で安さをアピールするようにして」）。
 *
 * - 割合は lib/products.ts の discountView で計算したものだけを渡す（ここでは計算しない）。
 * - 札のすぐ近くに、比べた希望小売価格と、標準工事費込みの総額と比べたことを書く（商品カード・機種のページ）。
 * - 大きさは font-size で変える（中の文字は em。app/globals.css の .off-badge）。商品カードの中では、枠の幅で自動で変わる。
 * - 見た目の3行（本体／64%／OFF）は読み上げから外し、読み上げには1語で渡す。
 *
 * 画面側（絞り込みの一覧）からも使うので、サーバー専用のものを import しない。
 */
export function OffBadge({ discount, size = "md", className = "" }: { discount: Pick<CardDiscount, "rate" | "basis">; size?: "md" | "lg"; className?: string }) {
  return (
    <p className={["off-badge", size === "lg" ? "off-badge-lg" : "", className].filter(Boolean).join(" ")}>
      <span aria-hidden="true" className="off-badge-basis">
        {discount.basis}
      </span>
      <span aria-hidden="true" className="off-badge-rate">
        {discount.rate}
        <small>%</small>
      </span>
      <span aria-hidden="true" className="off-badge-off">
        OFF
      </span>
      <span className="sr-only">{`${discount.basis}${discount.rate}％OFF`}</span>
    </p>
  );
}
