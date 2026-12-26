import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { after } from "next/server";
import { BLOB_TAG, SUBSIDY_TAG, isBlobConfigured } from "@/lib/blog-blob";
import { replenishTopics } from "@/lib/blog-generator/auto-topics";
import { BlobPostStore, runDailyPost, type DailyResult } from "@/lib/blog-generator/daily";
import { loadFactSheet } from "@/lib/blog-generator/facts";
import { todayJst } from "@/lib/blog-generator/generate";
import { verifyPublishedPage, type PageCheck } from "@/lib/blog-generator/verify";
import { getAllPosts } from "@/lib/blog";
import { pingIndexNow } from "@/lib/indexnow";
import { sitemapRoutes } from "@/lib/routes";
import { SITE_URL } from "@/lib/seo";
import { refreshSubsidyBudget } from "@/lib/subsidy-budget";
import { warmPages } from "@/lib/warm-pages";

/**
 * 毎日1本の給湯器コラム（Vercel Cron：vercel.json の crons）。**2026-12-07 から本番**
 * （GitHub のアカウントの制限で Actions と Vercel への push の通知が止まったため、Vercel の中で完結させる。依頼者の方針）。
 *
 *   毎朝 9:17（日本時間）GET /api/cron/daily-post             … 新しい記事を書く（約3割の日は公開済みの記事の見直し）→ 検査・読み直し・点検
 *                                                               → 通れば Vercel Blob に保存 → サイトを描き直す（ISR）→ IndexNow
 *   予備 14:17           GET /api/cron/daily-post?slot=backup … その日の記事が無ければ書く（朝に基準を満たさなかった題材は選ばない）。
 *                                                               あれば本番のページで公開を確かめる（出ていなければ、描き直しをもう一度指示する）
 *   題材の補充 5:47        GET /api/cron/daily-post?slot=topics  … 使える題材が30件未満なら、事実シートだけで書ける題材の候補を出させ、
 *                                                               検査に通ったものを Blob（blog/state/topics-auto.json）に足す（lib/blog-generator/auto-topics.ts）。
 *                                                               30件以上なら API を呼ばずに見送り。?force=1 で件数に関係なく1回補充する
 *   補助金の予算 11:47      GET /api/cron/daily-post?slot=subsidy … 給湯省エネ2026事業の予算の割合を公式ページから取り直し、時点が新しければ
 *                                                               Blob（blog/state/subsidy/）に置いて描き直す（lib/subsidy-budget.ts。GitHub Actions の subsidy-budget.yml の代わり）
 *   ?dry=1 … 書いて検査するだけ（保存しない）／?topic=<slug> … 題材を指定（今日の記事があっても書く）／
 *   ?mode=new|refresh … 新しい記事か見直しに固定／?refresh=<slug> … 見直す記事を指定／?force=1 … 今日の記事があっても、もう1本書く
 * 基準を満たさなかった題材は、下書きにせず、同じ回の中で別の題材に替える（最大3題材。lib/blog-generator/daily.ts）。
 *
 * 認証：Authorization: Bearer CRON_SECRET（Vercel Cron が自動で付ける）。手で動かすとき：`vercel crons run /api/cron/daily-post`
 * Cron は転送を追わない・失敗しても再試行しない（→ 予備の回）。関数の上限 800 秒（Pro・Fluid）。新しい試行は 560 秒までに始める。
 * 毎回の結果は Vercel Blob の blog/runs/<日付>/<時刻>-<回>-<結果>[-<題材>].json（基準を満たさなかった日は原稿と指摘も）。
 * ログは Vercel の Logs で "blog.daily" を検索。
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 800;

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

/**
 * 公開のサイトの URL（公開の確認に使う）。Vercel Cron はデプロイの URL（xxx-….vercel.app）を呼び、そこはチームの保護でログインの画面に
 * 転送されるので、本番のドメイン（NEXT_PUBLIC_SITE_URL＝lib/site.ts の productionUrl、無ければプロジェクトの本番ドメイン）へ行く
 */
function publicOrigin(url: URL): string {
  if (SITE_URL) return SITE_URL.replace(/\/+$/, "");
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return prod ? `https://${prod}` : url.origin;
}

/**
 * サイトを描き直す（応答を返したあとに効く）。Blob の記事の一覧のキャッシュ（BLOB_TAG）と、全ページ。
 * 「/」の layout は全ページに付くので、トップ・一覧・記事・カテゴリ・共有画像がまとめて描き直される。
 * sitemap.xml は Vercel のビルドで静的なファイルになり revalidatePath が効かないため、毎回の要求で作り BLOB_TAG で捨てる形にした（app/sitemap.ts）。
 * feed.xml（1時間ごとの描き直し）とあわせて、名指しの指示も残す（効かない場合も害は無い）
 */
function refreshSite() {
  revalidateTag(BLOB_TAG, { expire: 0 });
  revalidatePath("/", "layout");
  for (const p of ["/sitemap.xml", "/feed.xml"]) {
    revalidatePath(p, "layout");
    revalidatePath(p);
  }
}

/**
 * 描き直しを指示したあと、応答を返してから、公開しているページを一度ずつ開いておく（最初に来た方が描き直しを待たないように。lib/warm-pages.ts）。
 * 大事なページ（sitemap の priority の高い順）から開く。本番だけ
 */
function warmSiteAfterResponse(origin: string) {
  if (process.env.VERCEL_ENV !== "production") return;
  after(async () => {
    const posts = await getAllPosts().catch(() => undefined);
    const paths = [...sitemapRoutes(posts)].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0)).map((r) => r.path);
    const r = await warmPages(origin, paths);
    console.log(JSON.stringify({ evt: "site.warm", ...r }));
  });
}

const jstTime = (d: Date) => new Date(d.getTime() + 9 * 3600 * 1000).toISOString().slice(11, 19).replaceAll(":", "");

/** 題材の補充の回（?slot=topics）。使える題材が30件以上なら API を呼ばない */
async function topicsSlot(force: boolean, started: Date): Promise<Response> {
  const store = new BlobPostStore();
  const today = todayJst(started);
  const posts = await store.allPosts(today);
  const avoid = await store.avoidedTopics(today).catch(() => new Set<string>());
  const run = await replenishTopics({ ops: store.blobOps(), posts, sheet: loadFactSheet(undefined, today), today, avoid, force, deadline: started.getTime() + 700_000 });
  const { usage, ...summary } = run;
  console[run.status === "failed" ? "error" : "log"](JSON.stringify({ evt: "blog.topics", ...summary, rejected: summary.rejected.length, calls: usage.length }));
  await store.record(today, jstTime(started), "topics", run.status, undefined, { at: started.toISOString(), slot: "topics", ...run });
  return Response.json({ ok: run.status !== "failed", slot: "topics", ...summary, rejected: run.rejected.length }, { status: run.status === "failed" ? 500 : 200 });
}

/** 補助金の予算の割合の回（?slot=subsidy）。時点が新しければ Blob に置いて、ページを描き直す */
async function subsidySlot(started: Date, origin: string): Promise<Response> {
  const store = new BlobPostStore();
  const r = await refreshSubsidyBudget(store.blobOps());
  if (r.status === "saved") {
    revalidateTag(SUBSIDY_TAG, { expire: 0 });
    revalidatePath("/", "layout");
    warmSiteAfterResponse(origin);
  }
  console[r.status === "failed" || r.warning ? "error" : "log"](JSON.stringify({ evt: "subsidy.budget", ...r }));
  await store.record(todayJst(started), jstTime(started), "subsidy", r.status, undefined, { at: started.toISOString(), slot: "subsidy", ...r });
  return Response.json({ ok: r.status !== "failed", slot: "subsidy", ...r }, { status: r.status === "failed" ? 500 : 200 });
}

export async function GET(req: Request) {
  if (!authorized(req)) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const q = url.searchParams;
  const slotParam = q.get("slot");
  const slot = slotParam === "backup" ? "backup" : "main";
  const dryRun = q.get("dry") === "1";
  const started = new Date();

  if (!isBlobConfigured()) {
    const result = { ok: false, slot, status: "failed", reason: "Vercel Blob（BLOB_READ_WRITE_TOKEN）がつながっていません" };
    console.error(JSON.stringify({ evt: "blog.daily", ...result }));
    return Response.json(result, { status: 500 });
  }

  if (slotParam === "topics") return topicsSlot(q.get("force") === "1", started);
  if (slotParam === "subsidy") return subsidySlot(started, publicOrigin(url));

  const store = new BlobPostStore();
  const result: DailyResult = await runDailyPost({
    slot,
    dryRun,
    store,
    topic: q.get("topic") ?? undefined,
    refresh: q.get("refresh") ?? undefined,
    mode: q.get("mode") ?? undefined,
    force: q.get("force") === "1",
  });

  let check: PageCheck | undefined;
  let indexNow: string | undefined;
  if (result.status === "published") {
    refreshSite();
    warmSiteAfterResponse(publicOrigin(url));
    // IndexNow（本番の公開 URL があるときだけ）。GitHub Actions の旧方式は、本番の更新（ビルド）を待ってから送っていた。
    // いまはビルドが無く、記事は Blob に置いた時点で開ける（一覧などの描き直しは、この応答の直後に効く）
    if (SITE_URL && process.env.VERCEL_ENV === "production" && result.slug) {
      indexNow = await pingIndexNow(SITE_URL, [`/blog/${result.slug}`, "/blog"])
        .then((r) => `${r.status} ${r.text}`)
        .catch((e) => `送れませんでした：${String(e).slice(0, 120)}`);
    }
  } else if (result.status === "skipped" && !dryRun) {
    // その日の記事がある回：本番のページで公開を確かめる。出ていなければ、描き直しをもう一度指示する
    const today = await store.todaysPost(todayJst()).catch(() => null);
    if (today?.title) {
      check = await verifyPublishedPage(publicOrigin(url), today.slug, today.title, today.updatedAt);
      if (!check.ok) {
        refreshSite();
        warmSiteAfterResponse(publicOrigin(url));
        console.error(JSON.stringify({ evt: "blog.verify", ...check }));
      }
    }
  }

  const { log, article, failedAttempts, topicsRun, ...rest } = result;
  console.log(JSON.stringify({ evt: "blog.daily", slot, ...rest, problems: rest.problems?.slice(0, 10), check, indexNow, topicsRun: topicsRun ? { status: topicsRun.status, added: topicsRun.added } : undefined }));
  if (result.status !== "dry-run") {
    const day = todayJst(started);
    // 同じ回の中で替えた題材のうち、基準を満たさなかったもの（原稿と指摘。下書きには置かない。名前の draft で、その日はもう選ばない）
    for (const f of failedAttempts ?? []) {
      const { log: fLog, article: fArticle, ...fRest } = f;
      await store.record(day, jstTime(started), slot, "draft", f.slug, { at: started.toISOString(), slot, ...fRest, log: fLog, ...(fArticle ? { article: fArticle } : {}) });
    }
    if (topicsRun) await store.record(day, jstTime(started), "topics", topicsRun.status, undefined, { at: started.toISOString(), slot: "topics", inline: true, ...topicsRun });
    // 実行の記録（試行の記録 log は全部。基準を満たさなかった日は原稿も）
    const status = result.status === "draft" ? "draft" : result.status;
    await store.record(day, jstTime(started), slot, status, result.slug, { at: started.toISOString(), slot, ...rest, check, indexNow, log, ...(article ? { article } : {}) });
  }
  // 原稿と試行の記録は、書いて検査するだけの回（dry）だけ応答に出す（ほかの回は Blob の記録に残す）
  return Response.json(
    { ok: result.status !== "failed" && (check?.ok ?? true), slot, ...rest, check, indexNow, ...(result.status === "dry-run" ? { log } : {}) },
    { status: result.status === "failed" ? 500 : 200 },
  );
}
