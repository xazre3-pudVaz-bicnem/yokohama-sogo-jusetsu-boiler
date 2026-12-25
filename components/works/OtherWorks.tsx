import { PhotoFill } from "@/components/ui/Photo";
import { Phrase } from "@/components/ui/Phrase";
import type { ImageKey } from "@/lib/images";
import { siteConfig } from "@/lib/site";

/**
 * 給湯器のほかの、当社の工事の写真（施工事例の一覧の下の1区画だけ）。2026-12-25 に受け取った写真（docs/IMAGE_SOURCES.md の「6.」）。
 * くわしい案内は、太陽光・エアコンの専門サイトが受け持つので、ここでは写真と短い説明だけにする。地域・時期・型番は書かない。
 */
const ITEMS: { image: ImageKey; alt: string; title: string; body: string }[] = [
  {
    image: "works/other/solar-panels",
    alt: "平らな屋根の上に、枠をそろえて並んだ太陽光パネル",
    title: "太陽光発電の工事：屋根のパネル",
    body: "平らな屋根に、太陽光パネルが枠をそろえて並んでいます。配線は白い管に通し、台で支えています。",
  },
  {
    image: "works/other/solar-power-conditioner",
    alt: "屋外の壁に取り付けたパワーコンディショナ。下から白い管が出ている",
    title: "太陽光発電の工事：パワーコンディショナ",
    body: "パネルがつくった直流の電気を、家で使える交流に変える機器です。屋外の壁に取り付けています。",
  },
  {
    image: "works/other/aircon-flare",
    alt: "室外機の横で、先をラッパの形に広げた2本の銅の配管",
    title: "エアコンの修理：配管のつなぎ目",
    body: "銅の配管の先をラッパの形に広げ、つなぎ目の面をつくっているところです。",
  },
];

export function OtherWorks() {
  return (
    <section aria-labelledby="works-other" className="band band-paper">
      <div className="container-x section-tight">
        <h2 id="works-other" className="h-section text-balance">
          <Phrase>給湯器のほかの、当社の工事</Phrase>
        </h2>
        <p className="mt-4 max-w-3xl text-[0.9375rem] leading-[1.95]">横浜総合住設は、太陽光発電の工事とエアコンの修理も行っています。当社の現場の写真です。</p>
        <ul className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ITEMS.map((w) => (
            <li key={w.image} className="card card-line flex h-full flex-col overflow-hidden">
              <div className="relative aspect-[4/3] bg-paper-2">
                <PhotoFill image={w.image} alt={w.alt} sizes="(min-width: 1024px) 360px, (min-width: 640px) 46vw, 92vw" />
              </div>
              <div className="px-5 pb-5 pt-4">
                <h3 className="font-heading text-[1rem] font-black leading-snug text-navy-900">
                  <Phrase>{w.title}</Phrase>
                </h3>
                <p className="mt-2 text-[0.8438rem] leading-[1.8]">{w.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[0.9375rem] leading-[1.95]">
          くわしくは、当社の
          <a href={siteConfig.solarSite.url} className="text-link mx-0.5" rel="noopener">
            {siteConfig.solarSite.name}
          </a>
          （太陽光発電・蓄電池）と、
          <a href={siteConfig.airconSite.url} className="text-link mx-0.5" rel="noopener">
            {siteConfig.airconSite.name}
          </a>
          でご案内しています。
        </p>
      </div>
    </section>
  );
}
