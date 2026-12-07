import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogIndexView } from "@/components/blog/BlogIndexView";
import { BLOG_NAME, getAllPosts, MIN_POSTS_TO_INDEX, pageCount } from "@/lib/blog";
import { buildMetadata } from "@/lib/seo";

/** 給湯器コラム（一覧の2ページ目以降）。1ページ目は /blog（/blog/page/1 は next.config.ts で /blog へ転送） */
export async function generateStaticParams() {
  const total = pageCount((await getAllPosts()).length);
  return Array.from({ length: Math.max(0, total - 1) }, (_, i) => ({ page: String(i + 2) }));
}

// 2026-12-07 から、Vercel Blob の自動投稿（ビルドの後に増える記事）も、最初に開かれたときに作る（ISR）
export const dynamicParams = true;

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }): Promise<Metadata> {
  const { page } = await params;
  return buildMetadata({
    title: `${BLOG_NAME}（${page}ページ目）`,
    description: `横浜総合住設の給湯器専門サイトのコラムの一覧です（${page}ページ目）。給湯器の交換時期・故障のサイン・選び方・補助金について、公式情報をもとにまとめています。`,
    path: `/blog/page/${page}`,
    noindex: (await getAllPosts()).length < MIN_POSTS_TO_INDEX,
  });
}

export default async function BlogPagedPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const n = Number(page);
  if (String(n) !== page || !Number.isInteger(n) || n < 2 || n > pageCount((await getAllPosts()).length)) notFound();
  return <BlogIndexView page={n} />;
}
