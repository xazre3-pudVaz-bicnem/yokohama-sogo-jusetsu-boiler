import type { Metadata } from "next";
import Link from "next/link";
import { PageColumnsSection } from "@/components/blog/PageColumns";
import { ManufacturerLogoGrid } from "@/components/brand/ManufacturerLogoGrid";
import { ProductExplorer, type FilterGroup } from "@/components/product/ProductExplorer";
import { QuickFinder } from "@/components/product/QuickFinder";
import { CtaBand } from "@/components/sections/CtaBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { categories, functionLabels, functionOrder, gouOptions, housingLabels, installationLabels, installationOrder } from "@/data/categories";
import { includesText, remoteSeparate } from "@/data/pricing/scope";
import { activeBrands, products, productPath, toCard } from "@/lib/products";
import { itemListSchema } from "@/lib/schema";
import { buildMetadata, formatDateJa } from "@/lib/seo";
import { Phrase } from "@/components/ui/Phrase";

const PATH = "/products";

export const metadata: Metadata = buildMetadata({
  title: "給湯器の商品一覧｜メーカー・号数・設置方式から探す",
  description:
    "ガス給湯器・エコジョーズ・エコキュート・ハイブリッド給湯器の機種を、メーカー・号数・機能・設置方式・補助金の対象かどうかで絞り込めます。型番ごとの仕様と、標準工事費込みの価格の考え方も機種のページで。",
  path: PATH,
  keywords: ["給湯器 商品一覧", "給湯器 機種", "給湯器 型番 一覧", "エコキュート 機種", "ハイブリッド給湯器 機種"],
});

export default function ProductsPage() {
  const items = products.map(toCard);
  const brands = activeBrands();
  const tankSizes = [...new Set(products.map((p) => p.capacity.tankLiters).filter((v): v is number => !!v))].sort((a, b) => a - b);
  const latest = products.reduce((a, p) => (p.dataVerifiedAt > a ? p.dataVerifiedAt : a), "2026-10-14");

  const groups: FilterGroup[] = [
    { key: "brand", label: "メーカー", options: brands.map((b) => ({ value: b.id, label: b.name })) },
    { key: "cat", label: "種類", options: categories.map((c) => ({ value: c.id, label: c.shortName })) },
    { key: "gou", label: "号数（ガス）", options: gouOptions.map((g) => ({ value: String(g), label: `${g}号` })) },
    ...(tankSizes.length ? [{ key: "tank", label: "タンクの容量", options: tankSizes.map((t) => ({ value: String(t), label: `${t}L` })) }] : []),
    { key: "func", label: "機能", options: functionOrder.filter((f) => products.some((p) => p.functions.key === f)).map((f) => ({ value: f, label: functionLabels[f] })) },
    { key: "install", label: "設置方式", options: installationOrder.filter((i) => products.some((p) => p.installationType.key === i)).map((i) => ({ value: i, label: installationLabels[i] })) },
    { key: "housing", label: "住まい", options: (["detached", "apartment"] as const).map((h) => ({ value: h, label: housingLabels[h] })) },
    { key: "subsidy", label: "補助金", options: [{ value: "1", label: "国の補助金の対象を確認済み" }] },
  ];

  return (
    <>
      <PageHero
        eyebrow="商品一覧"
        title="給湯器を、条件から探す"
        lead={`メーカーの公式情報で型番と仕様を確かめた${products.length}機種を、製品写真とあわせて載せています（${formatDateJa(latest)}確認）。いまお使いの給湯器と同じ設置方式・号数から探すと、交換の工事が少なく済みます。`}
        crumbs={[{ name: "商品一覧", href: PATH }]}
      >
        <nav aria-label="種類から探す" className="mt-6 flex flex-wrap gap-2">
          {categories.map((c) => (
            <Link key={c.id} href={c.path} className="chip">
              {c.name}
            </Link>
          ))}
          <Link href="/compare" className="chip">
            機種を比較する
          </Link>
        </nav>
      </PageHero>

      <section aria-labelledby="makers-title" id="makers" className="scroll-mt-24 border-b border-silver-200 bg-white">
        <div className="container-x py-8 sm:py-10">
          <ManufacturerLogoGrid headingId="makers-title" title="メーカーから探す" compact />
        </div>
      </section>

      <section aria-labelledby="finder-title" id="finder" className="scroll-mt-24 bg-paper-2">
        <div className="container-x py-8 sm:py-10">
          <QuickFinder items={products.map((p) => ({ cat: p.category, housing: p.housing, gou: p.capacity.gou, tank: p.capacity.tankLiters, func: p.functions.key }))} />
        </div>
      </section>

      <section aria-label="商品の一覧と絞り込み" className="bg-white">
        <div className="container-x section-tight">
          <ProductExplorer items={items} groups={groups} />
        </div>
      </section>

      <section aria-labelledby="products-notes" className="cv band band-paper section-tight">
        <div className="container-x grid gap-8 lg:grid-cols-3">
          <div>
            <h2 id="products-notes" className="h-sub">
              価格について
            </h2>
            <p className="mt-2 text-[0.9063rem] leading-[1.95]">標準工事費込みの価格は、{includesText}を含む、税込の価格です。{remoteSeparate?.text}価格を載せていない機種と、追加の工事が要るときは、設置の条件を確かめてからお見積もりでお出しします。「本体〇％OFF」は、メーカーが公表している希望小売価格（税込）と、当社の標準工事費込みの価格を比べた割合です（小数点以下は切り捨て）。</p>
            <Link href="/guide/cost" className="link-arrow mt-2 !text-sm">
              <span><Phrase>交換費用の考え方</Phrase></span>
              <Icon name="arrowRight" className="size-4" />
            </Link>
          </div>
          <div>
            <h2 className="h-sub">写真について</h2>
            <p className="mt-2 text-[0.9063rem] leading-[1.95]">製品写真は、メーカーの公式サイトの写真です。メーカーが同じシリーズの型番に共通で使っている写真には「シリーズ共通イメージ」と添えています。型番に合う公式の写真が無い機種は、設置タイプを表す図を出しています。</p>
          </div>
          <div>
            <h2 className="h-sub">載っていない機種は</h2>
            <p className="mt-2 text-[0.9063rem] leading-[1.95]">ここに載せているのは代表的な機種です。いまお使いの給湯器の型番をお知らせいただければ、同じ場所に収まる機種をお調べします。</p>
            <p className="mt-2 flex flex-col items-start gap-1">
              <Link href="/products/successor" className="link-arrow !text-sm">
                <span><Phrase>古い型番から後継機種を探す</Phrase></span>
                <Icon name="arrowRight" className="size-4" />
              </Link>
              <Link href="/guide/model-label" className="link-arrow !text-sm">
                <span><Phrase>型番の調べ方</Phrase></span>
                <Icon name="arrowRight" className="size-4" />
              </Link>
            </p>
          </div>
        </div>
      </section>

      <PageColumnsSection path="/products" />
      <CtaBand id="cta-products" />
      <JsonLd data={itemListSchema("給湯器の商品一覧", products.map((p) => ({ name: `${p.modelNumber}（${p.name}）`, href: productPath(p) })))} />
    </>
  );
}
