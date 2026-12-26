import type { CSSProperties } from "react";
import Link from "next/link";
import { MakerLogo } from "@/components/brand/MakerLogo";
import { ProductCard } from "@/components/product/ProductCard";
import { Icon } from "@/components/ui/Icon";
import type { CategoryId } from "@/data/products/types";
import { activeBrands, productsByCategory, toCard } from "@/lib/products";
import { Phrase } from "@/components/ui/Phrase";

/** カードの段の数（1列・2列・3列のとき）。後回しにするあいだの仮の高さに使う（app/globals.css の .cv-cards） */
const rowsStyle = (n: number) => ({ "--rows-1": n, "--rows-2": Math.ceil(n / 2), "--rows-3": Math.ceil(n / 3) }) as CSSProperties;

/**
 * 種類のページに置く、掲載機種の一覧（メーカーごとにまとめる）。
 * 一覧のページの絞り込みへのリンクを添える（同じ種類で、ほかの条件でも探せるように）。
 */
export function CategoryProducts({ categories, filterHref }: { categories: CategoryId[]; filterHref: string }) {
  const list = categories.flatMap((c) => productsByCategory(c));
  const groups = activeBrands()
    .map((b) => ({ b, items: list.filter((p) => p.brand === b.id) }))
    .filter((g) => g.items.length);
  if (!groups.length) return null;
  return (
    <div className="space-y-12">
      {groups.map((g) => (
        <div key={g.b.id} className="cv-cards" style={rowsStyle(g.items.length)}>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b-2 border-navy-900 pb-2">
            <h3 className="flex items-center gap-3 font-heading text-lg font-bold text-navy-900">
              <MakerLogo logo={g.b.logo} name={g.b.name} height={26} decorative />
              <span className={g.b.logo ? "sr-only" : ""}>{g.b.name}</span>
              <span className="num text-sm font-medium text-ink-mute">{g.items.length}機種</span>
            </h3>
            <Link href={`/products/${g.b.id}`} className="inline-flex min-h-10 items-center gap-1 text-[0.8125rem] font-bold text-brand-700 underline-offset-4 hover:underline">
              {g.b.name}の機種をすべて見る
              <Icon name="arrowRight" className="size-3.5" />
            </Link>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((p) => (
              <li key={p.id}>
                <ProductCard item={toCard(p)} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p>
        <Link href={filterHref} className="btn btn-navy">
          <span><Phrase>条件を絞り込んで探す</Phrase></span>
          <Icon name="arrowRight" className="btn-arrow size-4" />
        </Link>
      </p>
    </div>
  );
}
