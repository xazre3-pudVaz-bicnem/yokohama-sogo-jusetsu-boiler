import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { PhotoFill } from "@/components/ui/Photo";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { WorkTitle } from "@/components/works/WorkTitle";
import type { Work } from "@/data/works";
import { Phrase } from "@/components/ui/Phrase";

/**
 * 施工事例の札（一覧・トップ・種類やメーカーのページ）。写真は当社の現場の写真（4:3 に切り出した cover）。
 * 地域は、確かめたものがあるときだけ出す（推測で書かない）。
 */
export function WorkCard({
  work,
  heading: Heading = "h3",
  sizes = "(min-width: 1024px) 360px, (min-width: 640px) 46vw, 92vw",
  priority,
}: {
  work: Work;
  heading?: "h2" | "h3";
  sizes?: string;
  /** 一覧のページで、最初の画面に入る1枚だけ */
  priority?: boolean;
}) {
  return (
    <Link href={`/works/${work.slug}`} className="card card-line card-hover group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[4/3] bg-paper-2">
        <PhotoFill image={work.cover.image} alt={work.cover.alt} sizes={sizes} priority={priority} />
        <span className="absolute bottom-2 left-2 rounded-md bg-navy-950/75 px-2 py-0.5 text-[0.6875rem] font-bold leading-relaxed text-white">当社施工</span>
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <p className="flex flex-wrap gap-1.5">
          <span className="badge badge-blue">{work.kind}</span>
          {work.period && <span className="badge badge-mute">{work.period}</span>}
          {work.area && <span className="badge badge-mute">{work.area.label}</span>}
        </p>
        <Heading className="mt-2.5 font-heading text-[1rem] font-black leading-snug text-navy-900 transition-colors group-hover:text-brand-700">
          <WorkTitle text={work.title} />
        </Heading>
        <p className="mt-2 text-[0.8438rem] leading-[1.8]">{work.summary}</p>
      </div>
    </Link>
  );
}

/** 種類・メーカーのページとトップに置く、施工事例の区画（事例が無ければ何も出さない） */
export function WorksSection({
  id,
  title,
  lead,
  works,
  className = "bg-white",
}: {
  id: string;
  title: string;
  lead?: string;
  works: Work[];
  className?: string;
}) {
  if (!works.length) return null;
  return (
    <section aria-labelledby={id} className={className}>
      <div className="container-x section">
        <SectionHeading id={id} eyebrow="施工事例" title={title} lead={lead} className="mb-8" />
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {works.map((w) => (
            <li key={w.slug}>
              <WorkCard work={w} />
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
  );
}
