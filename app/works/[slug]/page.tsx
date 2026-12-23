import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CtaBand } from "@/components/sections/CtaBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { Icon } from "@/components/ui/Icon";
import { PhotoHero } from "@/components/ui/PageHero";
import { Phrase } from "@/components/ui/Phrase";
import { WorkCard } from "@/components/works/WorkCard";
import { PhotoPairs, PhotoRows } from "@/components/works/WorkPhotos";
import { WorkTitle } from "@/components/works/WorkTitle";
import { getWork, workPhotoGroups, works, workUpdatedAt } from "@/data/works";
import { img } from "@/lib/images";
import { products, productPath } from "@/lib/products";
import { workArticleSchema } from "@/lib/schema";
import { buildMetadata, formatDateJa } from "@/lib/seo";

/**
 * 施工事例のページ（/works/<slug>）。内容は data/works.ts の1件から作る。
 * 冒頭は一覧の札と同じ写真（当社施工）。そのあと、工事の概要・工事の前と後・施工の内容・工事の写真・確かめたこと・関係するページ。
 * 構造化データは、パンくず（BreadcrumbList。PhotoHero の中）と、写真つきの Article（会社が書いた施工の記録）。
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return works.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const w = getWork(slug);
  if (!w) return {};
  const cover = img(w.cover.image);
  return buildMetadata({
    title: `${w.title}｜施工事例`,
    description: w.summary,
    path: `/works/${w.slug}`,
    keywords: [w.keyword],
    type: "article",
    publishedTime: w.postedAt,
    modifiedTime: workUpdatedAt(w),
    section: "施工事例",
    image: { src: cover.src, width: cover.width, height: cover.height, alt: w.cover.alt },
  });
}

export default async function WorkPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const w = getWork(slug);
  if (!w) notFound();
  const path = `/works/${w.slug}`;
  const product = w.after?.productId ? products.find((p) => p.id === w.after!.productId) : undefined;
  const { pairs, rest } = workPhotoGroups(w);
  const others = works.filter((x) => x.slug !== w.slug).slice(0, 3);
  // 機器は「メーカー 型番」と、容量・製造年などの補足を2行に分ける（型番の途中で折り返さないよう、文節に区切って出す）
  const device = (d?: { maker?: string; model?: string; note?: string }): ReactNode => {
    if (!d) return null;
    const name = [d.maker, d.model].filter(Boolean).join(" ");
    if (!name && !d.note) return null;
    return (
      <>
        {name && (
          <span className="block">
            <Phrase>{name}</Phrase>
          </span>
        )}
        {d.note && (
          <span className={name ? "block text-[0.875rem] text-ink-mute" : "block"}>
            <Phrase>{d.note}</Phrase>
          </span>
        )}
      </>
    );
  };
  const before = device(w.before);
  const after = device(w.after);
  const rows: [string, ReactNode][] = [
    ["工事", w.kind],
    ...(w.period ? [["施工の時期", w.period] as [string, ReactNode]] : []),
    ...(w.area ? [["地域", w.area.label] as [string, ReactNode]] : []),
    ...(w.housing ? [["住まい", w.housing] as [string, ReactNode]] : []),
    ...(before ? [["施工前の機器", before] as [string, ReactNode]] : []),
    ...(after ? [["施工後の機器", after] as [string, ReactNode]] : []),
    ...(w.subsidy ? [["使った補助金", w.subsidy] as [string, ReactNode]] : []),
  ];

  return (
    <>
      <PhotoHero
        eyebrow="施工事例"
        title={<WorkTitle text={w.title} />}
        lead={w.summary}
        crumbs={[
          { name: "施工事例", href: "/works" },
          { name: w.title, href: path },
        ]}
        image={w.cover.image}
        imageAlt={w.cover.alt}
        caption={`当社施工（${w.period ?? formatDateJa(w.postedAt)}）。当社が工事をした現場で撮った写真です。`}
        section={w.group}
      >
        <p className="mt-5 text-[0.8125rem] text-ink-mute">
          <time dateTime={w.postedAt}>{formatDateJa(w.postedAt)}</time> 掲載
          {w.updatedAt && (
            <>
              ・<time dateTime={w.updatedAt}>{formatDateJa(w.updatedAt)}</time> 更新
            </>
          )}
        </p>
      </PhotoHero>

      <article className="bg-white">
        <div className="container-narrow section-tight space-y-14">
          <section aria-labelledby="work-overview">
            <h2 id="work-overview" className="h-sub mb-4">
              工事の概要
            </h2>
            <dl className="divide-y-2 divide-dotted divide-silver-300 border-y-2 border-dotted border-silver-300">
              {rows.map(([k, v]) => (
                <div key={k} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
                  <dt className="text-[0.875rem] font-bold text-navy-900">{k}</dt>
                  <dd className="text-[0.9375rem] leading-[1.9]">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[0.8125rem] leading-[1.8] text-ink-mute">メーカー・型番・容量・製造年は、銘板とリモコンの表示で確かめたものです。写真で読み取れないものは書いていません。</p>
          </section>

          {pairs.length > 0 && (
            <section aria-labelledby="work-compare">
              <h2 id="work-compare" className="h-sub mb-5">
                工事の前と後
              </h2>
              <PhotoPairs pairs={pairs} />
            </section>
          )}

          <section aria-labelledby="work-detail">
            <h2 id="work-detail" className="h-sub mb-4">
              施工の内容
            </h2>
            <div className="space-y-4">
              {w.description.map((t) => (
                <p key={t} className="text-[0.9688rem] leading-[2.05]">
                  {t}
                </p>
              ))}
            </div>
          </section>

          {rest.length > 0 && (
            <section aria-labelledby="work-photos">
              <h2 id="work-photos" className="h-sub mb-5">
                工事の写真
              </h2>
              <PhotoRows photos={rest} />
            </section>
          )}

          {w.checkpoints && w.checkpoints.length > 0 && (
            <section aria-labelledby="work-check">
              <h2 id="work-check" className="h-sub mb-4">
                工事で確かめたこと
              </h2>
              <ul className="dash-list space-y-2 text-[0.9688rem] leading-[1.95]">
                {w.checkpoints.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </section>
          )}

          {(product || (w.related && w.related.length > 0)) && (
            <nav aria-labelledby="work-related">
              <h2 id="work-related" className="h-sub mb-4">
                この工事に関係するページ
              </h2>
              <ul className="rows rows-2">
                {product && (
                  <li>
                    <Link href={productPath(product)} className="group flex min-h-16 items-center justify-between gap-4 py-3">
                      <span className="block font-heading text-[0.9688rem] font-bold leading-snug text-navy-900 transition-colors group-hover:text-brand-700">
                        <Phrase>{`取り付けた機種（${product.modelNumber}）`}</Phrase>
                      </span>
                      <span className="arrow-dot">
                        <Icon name="arrowRight" className="size-3.5" />
                      </span>
                    </Link>
                  </li>
                )}
                {w.related?.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="group flex min-h-16 items-center justify-between gap-4 py-3">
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
            </nav>
          )}

          {w.sources && w.sources.length > 0 && (
            <aside aria-labelledby="work-sources" className="rounded-xl bg-paper-2 px-5 py-6 sm:px-7">
              <h2 id="work-sources" className="text-sm font-bold text-navy-900">
                このページの出典
              </h2>
              <p className="mt-1.5 text-[0.8125rem] leading-[1.9] text-ink-mute">製品やしくみの説明は、次の公式ページで確かめたものです。</p>
              <ul className="mt-3 space-y-1.5 text-[0.8125rem] leading-[1.8]">
                {w.sources.map((s) => (
                  <li key={s.url} className="flex gap-2">
                    <Icon name="external" className="mt-1 size-3.5 shrink-0 text-ink-mute" />
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-link !font-normal [overflow-wrap:anywhere]">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      </article>

      {others.length > 0 && (
        <section aria-labelledby="work-others" className="band band-paper">
          <div className="container-x section-tight">
            <h2 id="work-others" className="h-sub mb-6">
              ほかの施工事例
            </h2>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((x) => (
                <li key={x.slug}>
                  <WorkCard work={x} />
                </li>
              ))}
            </ul>
            <p className="mt-6 text-right">
              <Link href="/works" className="link-arrow">
                <span><Phrase>給湯器の施工事例の一覧</Phrase></span>
                <Icon name="arrowRight" className="size-4" />
              </Link>
            </p>
          </div>
        </section>
      )}

      <CtaBand id={`cta-work-${w.slug}`} />
      <JsonLd
        data={workArticleSchema({
          slug: w.slug,
          title: w.title,
          summary: w.summary,
          images: [w.cover.image, ...w.photos.map((p) => p.image)].map((k) => img(k).src),
          postedAt: w.postedAt,
          updatedAt: workUpdatedAt(w),
          areaLabel: w.area?.label,
          keyword: w.keyword,
        })}
      />
    </>
  );
}
