import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogIndexView } from "@/components/blog/BlogIndexView";
import { activeClusters, BLOG_NAME, getAllPosts, getPostsByCluster, MIN_POSTS_TO_INDEX, pageCount } from "@/lib/blog";
import { getCluster } from "@/lib/blog-clusters";
import { buildMetadata } from "@/lib/seo";

/** コラムのカテゴリ別一覧（2ページ目以降）。記事が1ページに入りきらないカテゴリにだけページができる */
export async function generateStaticParams() {
  return activeClusters(await getAllPosts()).flatMap(({ cluster, count }) => Array.from({ length: Math.max(0, pageCount(count) - 1) }, (_, i) => ({ slug: cluster.id, page: String(i + 2) })));
}

// 2026-12-07 から、Vercel Blob の自動投稿（ビルドの後に増える記事）も、最初に開かれたときに作る（ISR）
export const dynamicParams = true;

export async function generateMetadata({ params }: { params: Promise<{ slug: string; page: string }> }): Promise<Metadata> {
  const { slug, page } = await params;
  const cluster = getCluster(slug);
  if (!cluster) return {};
  return buildMetadata({
    title: `「${cluster.name}」のコラム一覧（${page}ページ目）`,
    description: `${cluster.description}（${BLOG_NAME}「${cluster.name}」の記事一覧の${page}ページ目）`,
    path: `/blog/category/${slug}/page/${page}`,
    noindex: (await getPostsByCluster(slug)).length < MIN_POSTS_TO_INDEX,
  });
}

export default async function BlogCategoryPagedPage({ params }: { params: Promise<{ slug: string; page: string }> }) {
  const { slug, page } = await params;
  const cluster = getCluster(slug);
  const n = Number(page);
  if (!cluster || String(n) !== page || !Number.isInteger(n) || n < 2 || n > pageCount((await getPostsByCluster(slug)).length)) notFound();
  return <BlogIndexView page={n} cluster={cluster} />;
}
