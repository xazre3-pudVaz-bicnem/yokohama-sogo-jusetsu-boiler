import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/sections/CtaBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Phrase } from "@/components/ui/Phrase";
import { OtherWorks } from "@/components/works/OtherWorks";
import { WorkCard } from "@/components/works/WorkCard";
import { works, type WorkGroup } from "@/data/works";
import { itemListSchema } from "@/lib/schema";
import { buildMetadata } from "@/lib/seo";

const PATH = "/works";

/**
 * 施工事例の一覧。事例が1件も無いあいだは、検索結果に出さない（中身の無いページを登録させない）。
 * 施工地域は、確かめた事例だけに出す（題名に地域名を入れない。lib/og.ts の "/works" と title を合わせる）。
 */
export const metadata: Metadata = buildMetadata({
  title: "給湯器の施工事例｜エコキュート・ガス給湯器の交換と取り付け",
  description:
    "横浜総合住設が施工した、給湯器の交換と取り付けの記録です。エコキュート（電気温水器からの交換も）・ガスふろ給湯器・TES の熱源機の交換と、ガス給湯器・ハイブリッド給湯器の取り付けを、工事の前と後の写真と銘板で確かめた型番で載せています。",
  path: PATH,
  keywords: ["給湯器 施工事例", "エコキュート 交換 施工事例", "ガス給湯器 交換 施工事例"],
  noindex: works.length === 0,
});

const GROUPS: { id: WorkGroup; title: string; href: string; link: string }[] = [
  { id: "ecocute", title: "エコキュートの施工事例", href: "/ecocute", link: "エコキュートの交換の進め方と機種" },
  { id: "gas", title: "ガス給湯器・TES の熱源機の施工事例", href: "/gas-water-heater", link: "ガス給湯器の交換の進め方と機種" },
  { id: "hybrid", title: "ハイブリッド給湯器の施工事例", href: "/hybrid", link: "ハイブリッド給湯器のしくみと機種" },
];

export default function WorksPage() {
  const groups = GROUPS.map((g) => ({ ...g, items: works.filter((w) => w.group === g.id) })).filter((g) => g.items.length);
  return (
    <>
      <PageHero
        eyebrow="施工事例"
        title="給湯器の施工事例"
        lead="戸塚区の横浜総合住設が、給湯器の交換と取り付けを行った現場の記録です。工事の前と後の写真と、銘板で確かめたメーカー・型番を載せています。"
        crumbs={[{ name: "施工事例", href: PATH }]}
      >
        {groups.length > 1 && (
          <p className="mt-5 flex flex-wrap gap-2">
            {groups.map((g) => (
              <a key={g.id} href={`#${g.id}`} className="chip">
                {g.title}（{g.items.length}）
              </a>
            ))}
          </p>
        )}
      </PageHero>
      {works.length === 0 ? (
        <section aria-label="施工事例の一覧" className="bg-white">
          <div className="container-x section">
            <div className="card card-line mx-auto max-w-2xl px-6 py-8 text-center">
              <p className="font-heading text-[1.0625rem] font-black text-navy-900">給湯器の施工事例は、準備中です</p>
              <p className="mt-3 text-[0.9375rem] leading-[1.95]">施工した現場から、順に載せていきます。交換の進め方は、工事の流れのページでご覧いただけます。</p>
              <p className="mt-6 flex flex-wrap justify-center gap-x-7 gap-y-2">
                <Link href="/flow" className="link-arrow">
                  <span><Phrase>交換工事の流れ</Phrase></span>
                  <Icon name="arrowRight" className="size-4" />
                </Link>
                <Link href="/guide/cost" className="link-arrow">
                  <span><Phrase>交換費用の考え方</Phrase></span>
                  <Icon name="arrowRight" className="size-4" />
                </Link>
              </p>
            </div>
          </div>
        </section>
      ) : (
        groups.map((g, i) => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className={`${i % 2 ? "band band-paper" : "bg-white"} scroll-mt-24`}>
            <div className="container-x section-tight">
              <h2 id={`${g.id}-title`} className="h-section text-balance">
                <Phrase>{g.title}</Phrase>
              </h2>
              <ul className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.map((w, j) => (
                  <li key={w.slug}>
                    <WorkCard work={w} priority={i === 0 && j === 0} />
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-right">
                <Link href={g.href} className="link-arrow">
                  <span><Phrase>{g.link}</Phrase></span>
                  <Icon name="arrowRight" className="size-4" />
                </Link>
              </p>
            </div>
          </section>
        ))
      )}
      {works.length > 0 && <OtherWorks />}
      {works.length > 0 && (
        <section aria-labelledby="works-note" className="bg-white">
          <div className="container-narrow section-tight">
            <h2 id="works-note" className="h-sub mb-3">
              写真と内容について
            </h2>
            <ul className="dash-list space-y-2 text-[0.9375rem] leading-[1.95]">
              <li>写真は、当社が工事をした現場で撮ったものです。イメージ写真や、ほかの会社の写真は使っていません。</li>
              <li>お宅の場所が分からないよう、まわりの家や持ち物は切り落としています。施工した地域とお客様のお名前は載せていません。</li>
              <li>メーカー・型番・容量・製造年は、銘板とリモコンの表示で確かめたものです。工事の金額は載せていません（お見積もりは無料です）。</li>
            </ul>
          </div>
        </section>
      )}
      <CtaBand id="cta-works" />
      {works.length > 0 && <JsonLd data={itemListSchema("給湯器の施工事例", works.map((w) => ({ name: w.title, href: `/works/${w.slug}` })))} />}
    </>
  );
}
