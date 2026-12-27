import type { Metadata } from "next";
import type { Block, Cluster, ContentPage } from "@/data/content-types";
import { guidePages } from "@/data/guides";
import { subsidyPages } from "@/data/subsidy/pages";
import { troublePages } from "@/data/troubles";
import { kyutouShoene2026 } from "@/data/subsidy/programs";
import { buildMetadata, fitDescription } from "@/lib/seo";
import { kyutouPhase, todayJst } from "@/lib/subsidy";
import { fillTokens } from "@/lib/tokens";

/**
 * 解説のページ（選び方・補助金・故障とトラブル）をまとめて引く。
 * 本文のデータは、data/guides.ts・data/subsidy/pages.ts・data/troubles.ts。
 */
const PAGES: Record<Cluster, ContentPage[]> = {
  guide: guidePages,
  subsidy: subsidyPages,
  trouble: troublePages,
};

const BASE: Record<Cluster, string> = { guide: "/guide", subsidy: "/subsidy", trouble: "/trouble" };

/** 出す期間（from・until）の中にある部品か */
export function isShown(b: Block, today: string = todayJst()): boolean {
  return (!b.until || today <= b.until) && (!b.from || today >= b.from);
}

/**
 * 今日の時点のページ。国の2026年の事業の受付が終わったら、題名・冒頭の文を whenClosed のものに替える。
 * 期間の過ぎた部品は外し、中身の無くなった区画は、見出しと目次からも消す
 */
function asOfToday(page: ContentPage): ContentPage {
  const today = todayJst();
  const p = page.whenClosed && kyutouPhase() === "ended" ? { ...page, ...page.whenClosed } : page;
  if (!p.sections.some((s) => s.blocks.some((b) => b.until || b.from))) return p;
  return { ...p, sections: p.sections.map((s) => ({ ...s, blocks: s.blocks.filter((b) => isShown(b, today)) })).filter((s) => s.blocks.length > 0) };
}

export function contentPages(cluster: Cluster): ContentPage[] {
  return PAGES[cluster].map(asOfToday);
}

export function allContentPages(): ContentPage[] {
  return [...guidePages, ...subsidyPages, ...troublePages].map(asOfToday);
}

export function getContentPage(cluster: Cluster, slug: string): ContentPage | undefined {
  const page = PAGES[cluster].find((p) => p.slug === slug);
  return page && asOfToday(page);
}

export function contentPagePath(p: Pick<ContentPage, "cluster" | "slug">): string {
  return `${BASE[p.cluster]}/${p.slug}`;
}

/**
 * 解説のページの metadata。題名に「2026」が残っている補助金のページは、制度の受付が終わったら、題名の頭に【受付終了】を付ける
 * （2027年度の予定を案内するページは、whenClosed で題名を替えるので付かない）
 */
export function contentMetadata(page: ContentPage): Metadata {
  const ended = page.cluster === "subsidy" && kyutouPhase() === "ended" && page.title.includes("2026");
  const title = fillTokens(page.title);
  return buildMetadata({
    title: ended ? `【受付終了】${title}` : title,
    description: ended ? fitDescription(`${kyutouShoene2026.name}は受付を終了しました。${fillTokens(page.description)}`) : fillTokens(page.description),
    path: contentPagePath(page),
    keywords: [page.keyword, ...(page.secondaryKeywords ?? [])],
    type: "article",
    publishedTime: page.publishedAt,
    modifiedTime: page.updatedAt,
  });
}
