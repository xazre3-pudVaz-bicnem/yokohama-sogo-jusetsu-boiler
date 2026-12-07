import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { getAllPosts } from "@/lib/blog";
import { BLOB_TAG } from "@/lib/blog-blob";
import { sitemapRoutes } from "@/lib/routes";
import { SITE_URL } from "@/lib/seo";

/**
 * sitemap.xml（ページの一覧は lib/routes.ts から自動で作る。コラムの記事も、追加されると自動で載る）。
 * コラムは content/blog と Vercel Blob の自動投稿の両方（getAllPosts）。
 * Vercel のビルドは sitemap.xml を静的なファイルにしてしまい、revalidatePath でも作り直されない（2026-12-07 に本番で確かめた。デプロイでしか変わらない）。
 * そのため毎回の要求で作り、中身は Blob の記事と同じタグ（BLOB_TAG）で1時間キャッシュする。自動投稿の Cron が公開すると revalidateTag で捨てる。
 * キーにデプロイの id を入れて、新しいデプロイが前のデプロイのキャッシュを出さないようにする。
 * 本番 URL が決まっていないあいだ（公開前・プレビュー・手元のビルド）は、空のサイトマップを返す。
 * まだ存在しない本番 URL を検索エンジンに知らせないため。
 */
export const dynamic = "force-dynamic";

async function build(): Promise<MetadataRoute.Sitemap> {
  if (!SITE_URL) return [];
  return sitemapRoutes(await getAllPosts()).map((r) => ({
    url: `${SITE_URL}${r.path === "/" ? "" : r.path}`,
    lastModified: r.lastModified,
    priority: r.priority,
    // 機種のページは製品写真を、施工事例のページは当社の現場の写真を、画像の sitemap として載せる（画像検索で、型番・工事と写真を結びつけてもらうため）
    ...(r.images?.length ? { images: r.images.map((src) => `${SITE_URL}${src}`) } : {}),
  }));
}

const cached = unstable_cache(build, ["yb-sitemap-v1", process.env.VERCEL_DEPLOYMENT_ID ?? "local"], { tags: [BLOB_TAG], revalidate: 3600 });

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return cached();
}
