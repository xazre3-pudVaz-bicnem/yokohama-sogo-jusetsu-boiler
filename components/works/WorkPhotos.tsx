import Link from "next/link";
import type { CSSProperties } from "react";
import { Photo, PhotoFill } from "@/components/ui/Photo";
import { Phrase } from "@/components/ui/Phrase";
import { getWork, type WorkPhoto } from "@/data/works";
import { img, type ImageKey } from "@/lib/images";
import { reveal } from "@/lib/reveal";

/**
 * 施工事例の写真（当社の現場の写真）。切り抜かずに、縦横比のまま見せる（app/globals.css の .photo-row）。
 *   <PhotoPairs> … 施工前と施工後を、横に並べる（スマホは縦）。組の名前を小見出しにする
 *   <PhotoRows>  … そのほかの写真を、2枚ずつ並べる
 * 写真の下には、施工前・施工後・工事の様子の札と、見るところの説明を出す。
 */
export const PHASE_LABEL = { before: "施工前", after: "施工後", process: "工事の様子" } as const;
const PHASE_BADGE = { before: "badge", after: "badge badge-blue", process: "badge badge-mute" } as const;

/** 並べたときの写真の幅（2枚の行で、横長の写真は 6 割ほど・縦長は 4 割ほどになる）。スマホは画面の幅 */
const SIZES = "(min-width: 864px) 520px, (min-width: 640px) 62vw, 92vw";

function ratio(p: WorkPhoto): number {
  const i = img(p.image);
  return Math.round((i.width / i.height) * 1000) / 1000;
}

function Figure({ photo }: { photo: WorkPhoto }) {
  return (
    <figure style={{ "--r": ratio(photo) } as CSSProperties}>
      <div className="photo-card-sm">
        <Photo image={photo.image} alt={photo.alt} sizes={SIZES} />
      </div>
      <figcaption className="mt-2.5 text-[0.8438rem] leading-[1.8] text-ink-body">
        <span className={`${PHASE_BADGE[photo.phase]} mr-2 align-[0.08em]`}>{PHASE_LABEL[photo.phase]}</span>
        {photo.caption && <Phrase>{photo.caption}</Phrase>}
      </figcaption>
    </figure>
  );
}

export function PhotoPairs({ pairs }: { pairs: { label: string; before: WorkPhoto; after: WorkPhoto }[] }) {
  return (
    <div className="space-y-10">
      {pairs.map((p) => (
        <div key={p.label} {...reveal()}>
          <h3 className="mb-3 font-heading text-[0.9688rem] font-black text-navy-900">
            <Phrase>{p.label}</Phrase>
          </h3>
          <div className="photo-row">
            <Figure photo={p.before} />
            <Figure photo={p.after} />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * ほかのページ（工事の流れなど）で、施工事例の写真を場面ごとに見せる。写真と説明は data/works.ts のものを使い、事例のページへつなぐ。
 * 横長（4:3 前後）の写真を選ぶこと（枠は 4:3）。事例や写真が見つからないものは出さない。
 */
export function WorkScenes({ scenes }: { scenes: { slug: string; image: ImageKey; title: string }[] }) {
  const items = scenes.flatMap((s) => {
    const work = getWork(s.slug);
    const photo = work?.photos.find((p) => p.image === s.image);
    return work && photo ? [{ ...s, work, photo }] : [];
  });
  if (!items.length) return null;
  return (
    <ul className="grid gap-6 sm:grid-cols-3 sm:gap-4">
      {items.map(({ title, work, photo }) => (
        <li key={photo.image} {...reveal()}>
          <figure>
            <div className="photo-card-sm relative aspect-[4/3]">
              <PhotoFill image={photo.image} alt={photo.alt} sizes="(min-width: 1024px) 250px, (min-width: 640px) 31vw, 92vw" />
            </div>
            <figcaption className="mt-2.5 text-[0.8438rem] leading-[1.8]">
              <span className="block font-heading text-[0.9375rem] font-black text-navy-900">
                <Phrase>{title}</Phrase>
              </span>
              {photo.caption && (
                <span className="mt-0.5 block">
                  <Phrase>{photo.caption}</Phrase>
                </span>
              )}
              <Link href={`/works/${work.slug}`} className="text-link mt-1 inline-block">
                <Phrase>{`施工事例：${work.title}`}</Phrase>
              </Link>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

export function PhotoRows({ photos }: { photos: WorkPhoto[] }) {
  const rows: WorkPhoto[][] = [];
  for (let i = 0; i < photos.length; i += 2) rows.push(photos.slice(i, i + 2));
  return (
    <div className="space-y-8">
      {rows.map((row) => {
        // 1枚だけの行は、幅いっぱいに広げない（縦長の写真が長くなりすぎないよう、高さ 28rem ほどまで。小さい写真は、元の幅より広げない）
        const single = row.length === 1 ? ({ "--mw": `min(34rem, ${(ratio(row[0]) * 28).toFixed(2)}rem, ${img(row[0].image).width}px)` } as CSSProperties) : undefined;
        return (
          <div key={row[0].image} className={`photo-row ${single ? "sm:max-w-[var(--mw)]" : ""}`} style={single} {...reveal()}>
            {row.map((p) => (
              <Figure key={p.image} photo={p} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
