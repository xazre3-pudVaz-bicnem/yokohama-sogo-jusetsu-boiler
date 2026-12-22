import Link from "next/link";
import { getPostsByPage, type Post } from "@/lib/blog";
import { formatDateDot } from "@/lib/seo";
import { Phrase } from "@/components/ui/Phrase";

/**
 * 固定のページから、そのページを親にしているコラム（と、そのページへリンクしている記事）への入口。
 * 記事の側からは親のページへリンクしているが、親のページから記事へのリンクが無かった（2026-12-15 に本番を巡回して確かめた。
 * たとえばエラー番号ごとの記事が、/trouble/error-codes からたどれなかった）。選び方は lib/blog.ts の getPostsByPage。
 * 記事は Vercel Blob の自動投稿も含む（公開した回の Cron が revalidatePath("/", "layout") で描き直す）。記事が無ければ何も出さない。
 */
function ColumnsNav({ posts }: { posts: Post[] }) {
  return (
    <nav aria-labelledby="page-columns">
      <h2 id="page-columns" className="h-sub mb-4">
        このページに関係するコラム
      </h2>
      <ul className="rows">
        {posts.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="group flex min-h-16 flex-col justify-center gap-1 py-3 sm:flex-row sm:items-center sm:gap-6">
              <time dateTime={p.publishedAt} className="num shrink-0 text-[0.8125rem] text-ink-mute">
                {formatDateDot(p.publishedAt)}
              </time>
              <span className="font-heading text-[0.9688rem] font-bold leading-snug text-ink group-hover:text-cta-700">
                <Phrase>{p.title}</Phrase>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** ほかの区画（関連ページ・出典など）と同じ囲みの中に置くとき */
export async function PageColumns({ path, limit = 4 }: { path: string; limit?: number }) {
  const posts = await getPostsByPage(path, limit);
  return posts.length ? <ColumnsNav posts={posts} /> : null;
}

/** ページの末尾（お見積もりの案内の前）に、1つの区画として置くとき */
export async function PageColumnsSection({ path, limit = 4 }: { path: string; limit?: number }) {
  const posts = await getPostsByPage(path, limit);
  if (!posts.length) return null;
  return (
    <section className="cv bg-white">
      <div className="container-narrow section-tight">
        <ColumnsNav posts={posts} />
      </div>
    </section>
  );
}
