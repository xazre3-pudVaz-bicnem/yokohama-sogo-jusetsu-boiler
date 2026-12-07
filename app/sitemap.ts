import type { MetadataRoute } from "next";
import { getAllPosts } from "@/lib/blog";
import { sitemapRoutes } from "@/lib/routes";
import { SITE_URL } from "@/lib/seo";

/**
 * sitemap.xml（ページの一覧は lib/routes.ts から自動で作る。コラムの記事も、追加されると自動で載る）。
 * コラムは content/blog と Vercel Blob の自動投稿の両方（getAllPosts）。自動投稿の Cron が公開すると描き直される（revalidatePath("/", "layout")）。
 * 本番 URL が決まっていないあいだ（公開前・プレビュー・手元のビルド）は、空のサイトマップを返す。
 * まだ存在しない本番 URL を検索エンジンに知らせないため。
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!SITE_URL) return [];
  return sitemapRoutes(await getAllPosts()).map((r) => ({
    url: `${SITE_URL}${r.path === "/" ? "" : r.path}`,
    lastModified: r.lastModified,
    priority: r.priority,
    // 機種のページは製品写真を、施工事例のページは当社の現場の写真を、画像の sitemap として載せる（画像検索で、型番・工事と写真を結びつけてもらうため）
    ...(r.images?.length ? { images: r.images.map((src) => `${SITE_URL}${src}`) } : {}),
  }));
}
