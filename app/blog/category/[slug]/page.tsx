import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogIndexView } from "@/components/blog/BlogIndexView";
import { activeClusters, BLOG_NAME, getAllPosts, getPostsByCluster, MIN_POSTS_TO_INDEX } from "@/lib/blog";
import { getCluster } from "@/lib/blog-clusters";
import { buildMetadata } from "@/lib/seo";

/**
 * コラムのカテゴリ別一覧（記事が1本以上あるカテゴリだけページを作る）。
 * 記事が MIN_POSTS_TO_INDEX 本に満たないカテゴリは、内容が薄いため検索結果に出さない（noindex）。
 * 2ページ目以降は page/[page]/page.tsx。
 */
export async function generateStaticParams() {
  return activeClusters(await getAllPosts()).map(({ cluster }) => ({ slug: cluster.id }));
}

// 2026-12-07 から、Vercel Blob の自動投稿（ビルドの後に増える記事）も、最初に開かれたときに作る（ISR）（記事の無いカテゴリは 404）
export const dynamicParams = true;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cluster = getCluster(slug);
  if (!cluster) return {};
  const count = (await getPostsByCluster(slug)).length;
  return buildMetadata({
    title: `「${cluster.name}」のコラム一覧｜${BLOG_NAME}`,
    description: `${cluster.description}（${BLOG_NAME}「${cluster.name}」の記事一覧・${count}本）`,
    path: `/blog/category/${slug}`,
    noindex: count < MIN_POSTS_TO_INDEX,
  });
}

export default async function BlogCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cluster = getCluster(slug);
  if (!cluster || (await getPostsByCluster(slug)).length === 0) notFound();
  return <BlogIndexView page={1} cluster={cluster} />;
}
