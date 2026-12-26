/**
 * Vercel Cron の自動投稿（lib/blog-generator/daily.ts）を、メモリーの中の Blob で通しで確かめる（npm run blog:e2e-blob）。
 * API は呼ばない（確認用の原稿 scripts/fixtures/blog-good.json・blog-bad.json を使う）。ネットワークにも出ない。
 *
 *   1. 公開 … 記事が blog/posts/<今日>/<slug>.md に置かれ、鍵が残らない。置いた Markdown はサイトと同じ読み方で読める
 *   2. 1日1本 … 2回目は見送り。同時に2つ動かしても公開は1本。新しい鍵があれば見送り、15分より古い鍵は引き継ぐ
 *   3. 不合格 … 保存せず、原稿を結果に残す。鍵は消す
 *   4. 合わせ方 … 同じ slug は updatedAt の新しい方（同じ日なら Git）。今日より先の記事は出さない。読めない Blob の記事は外す
 *   5. 実行の記録の名前 … 読み書きが往復する。不合格の題材を、その日の予備の回が避ける
 *   6. 公開の前の点検 … サイトで読めない Markdown を止める。書く前の自己検査（事実シートとデータが同じ）が通る
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { mergePosts, parsePost, readBlobPosts, type Post } from "@/lib/blog";
import { lockPath, memoryBlobOps, parseRunPath, postPath, POSTS_PREFIX, runPath } from "@/lib/blog-blob";
import { BlobPostStore, factsSheetProblem, LOCK_STALE_MS, prePublishCheck, runDailyPost } from "@/lib/blog-generator/daily";
import type { ArticleDraft } from "@/lib/blog-generator/validate";

let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "  ○" : "  ×"} ${name}${!ok && detail ? `\n      ${detail.slice(0, 1500)}` : ""}`);
  if (!ok) failed += 1;
}

// 確認用の原稿の日付（blog-selftest と同じ）。題材は原稿の $topic（water-heater-reheat-not-working）
const TODAY = "2026-10-14";
const GOOD = path.join(process.cwd(), "scripts", "fixtures", "blog-good.json");
const BAD = path.join(process.cwd(), "scripts", "fixtures", "blog-bad.json");
const TOPIC = "water-heater-reheat-not-working";

// API を呼ばないことを確実にする（確認用の原稿の回は API のキーが無くても動く）
delete process.env.ANTHROPIC_API_KEY;
delete process.env.ANTHROPIC_AUTH_TOKEN;
for (const k of ["DRY_RUN", "TOPIC", "REFRESH", "FORCE", "BLOG_MODE"]) delete process.env[k];

// content/blog の写し（確認用の原稿の題材の記事は外す。外さないと「すでにある題材」になる）
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "yb-e2e-"));
for (const f of fs.readdirSync(path.join(process.cwd(), "content", "blog"))) {
  if (f.endsWith(".md") && !f.startsWith("_") && f !== `${TOPIC}.md`) fs.copyFileSync(path.join(process.cwd(), "content", "blog", f), path.join(tmp, f));
}

/** 写しのフォルダーの記事（lib/blog.ts の getLocalPosts と同じ読み方。getLocalPosts は content/blog に固定されている） */
const tmpPosts = (): Post[] =>
  fs
    .readdirSync(tmp)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map((f) => parsePost(fs.readFileSync(path.join(tmp, f), "utf8"), f));

const run = (ops: ReturnType<typeof memoryBlobOps>, extra: Parameters<typeof runDailyPost>[0] = {}) =>
  runDailyPost({ store: new BlobPostStore(ops, tmpPosts), allowFixtureSave: true, today: TODAY, ...extra });

async function main() {
  process.env.DRY_RUN_FIXTURE = GOOD;

  console.log("1. 公開");
  const ops = memoryBlobOps();
  const first = await run(ops);
  const saved = postPath(TODAY, TOPIC);
  check("確認用の良い原稿が公開になる", first.status === "published", JSON.stringify({ ...first, log: first.log?.slice(-6) }));
  check(`記事が ${saved} に置かれる`, ops.files.has(saved) && first.location === saved, [...ops.files.keys()].join(" / "));
  check("鍵が残らない", !ops.files.has(lockPath(TODAY)), [...ops.files.keys()].join(" / "));
  const markdown = ops.files.get(saved)?.body ?? "";
  let post: Post | null = null;
  try {
    post = parsePost(markdown, `${TOPIC}.md`);
  } catch (e) {
    check("置いた Markdown を、サイトと同じ読み方で読める", false, String(e));
  }
  if (post) {
    check("置いた Markdown を、サイトと同じ読み方で読める", post.slug === TOPIC && post.publishedAt === TODAY && post.updatedAt === TODAY, `${post.slug} ${post.publishedAt} ${post.updatedAt}`);
    const listed = await new BlobPostStore(ops, tmpPosts).allPosts(TODAY);
    check("公開した記事が、合わせた一覧に入る", listed.some((p) => p.slug === TOPIC), listed.map((p) => p.slug).join(" / "));
  }

  console.log("2. 1日1本・鍵");
  const second = await run(ops);
  check("同じ日の2回目は見送る", second.status === "skipped" && /すでに記事を公開または更新/.test(second.reason ?? ""), JSON.stringify(second));
  check("2回目でも記事は1本のまま", [...ops.files.keys()].filter((p) => p.startsWith(POSTS_PREFIX)).length === 1);

  const ops2 = memoryBlobOps();
  const both = await Promise.all([run(ops2), run(ops2)]);
  const statuses = both.map((r) => r.status).sort();
  check("同時に2つ動かしても、公開は1本（もう1つは見送り）", statuses.join(",") === "published,skipped", JSON.stringify(both.map((r) => ({ status: r.status, reason: r.reason }))));
  check("同時に動かしたあとも、記事は1本・鍵は残らない", [...ops2.files.keys()].filter((p) => p.startsWith(POSTS_PREFIX)).length === 1 && !ops2.files.has(lockPath(TODAY)), [...ops2.files.keys()].join(" / "));

  const ops3 = memoryBlobOps();
  await ops3.create(lockPath(TODAY), JSON.stringify({ runId: "other", startedAt: new Date().toISOString() }), "application/json");
  ops3.age(lockPath(TODAY), 60_000);
  const fresh = await run(ops3);
  check("新しい鍵（ほかの実行中）があれば見送る", fresh.status === "skipped" && /実行中/.test(fresh.reason ?? ""), JSON.stringify(fresh));
  check("見送った回は、ほかの実行の鍵を消さない", ops3.files.has(lockPath(TODAY)));
  ops3.age(lockPath(TODAY), LOCK_STALE_MS);
  const stale = await run(ops3);
  check("15分より古い鍵（止まった実行の残り）は引き継いで公開する", stale.status === "published", JSON.stringify({ ...stale, log: stale.log?.slice(-6) }));
  check("引き継いだ鍵も、終われば消す", !ops3.files.has(lockPath(TODAY)));

  console.log("3. 不合格");
  process.env.DRY_RUN_FIXTURE = BAD;
  const ops4 = memoryBlobOps();
  const bad = await run(ops4);
  check("悪い原稿は不合格（draft）になり、保存しない", bad.status === "draft" && ![...ops4.files.keys()].some((p) => p.startsWith(POSTS_PREFIX)), JSON.stringify({ status: bad.status, reason: bad.reason }));
  check("不合格の原稿と理由を結果に残す", (bad.article ?? "").includes("slug:") && (bad.problems?.length ?? 0) > 0, JSON.stringify({ problems: bad.problems?.slice(0, 3) }));
  check("不合格でも鍵は消す", !ops4.files.has(lockPath(TODAY)));
  process.env.DRY_RUN_FIXTURE = GOOD;

  console.log("4. 合わせ方");
  // 記事のデータの見本は、1. で置いた記事（content/blog の記事の有無・日付に左右されない）
  const base = post ?? tmpPosts()[0];
  if (!base) throw new Error("合わせ方の試験に使う記事がありません（1. の公開に失敗しています）");
  const at = (p: Post, title: string, publishedAt: string, updatedAt: string): Post => ({ ...p, title, publishedAt, updatedAt });
  const git = at(base, "git", "2026-10-01", "2026-10-05");
  const newer = mergePosts([git], [at(base, "blob-old", "2026-10-01", "2026-10-03"), at(base, "blob-new", "2026-10-01", "2026-10-09")], TODAY);
  check("同じ slug は updatedAt の新しい方（Blob が新しければ Blob）", newer.length === 1 && newer[0].title === "blob-new", newer.map((p) => p.title).join(" / "));
  const tie = mergePosts([git], [at(base, "blob-tie", "2026-10-01", "2026-10-05")], TODAY);
  check("updatedAt が同じ日なら Git を出す", tie.length === 1 && tie[0].title === "git", tie.map((p) => p.title).join(" / "));
  const future = mergePosts([], [at(base, "future", "2026-10-15", "2026-10-15")], TODAY);
  check("今日より先の日付の記事は出さない", future.length === 0);
  const readable = await readBlobPosts(
    [
      { pathname: postPath(TODAY, TOPIC), etag: "a", uploadedAt: new Date().toISOString(), size: 1 },
      { pathname: postPath(TODAY, "broken"), etag: "b", uploadedAt: new Date().toISOString(), size: 1 },
    ],
    async (e) => (e.pathname.endsWith("broken.md") ? "---\ntitle: 壊れた記事\n---\n本文" : markdown),
  );
  check("読めない Blob の記事は、その1本だけ外す", readable.length === 1 && readable[0].slug === TOPIC, readable.map((p) => p.slug).join(" / "));

  console.log("5. 実行の記録");
  const name = runPath(TODAY, "091700", "main", "draft", TOPIC);
  const parsed = parseRunPath(name);
  check("記録の名前が往復する", parsed?.date === TODAY && parsed.time === "091700" && parsed.slot === "main" && parsed.status === "draft" && parsed.topicId === TOPIC, `${name} → ${JSON.stringify(parsed)}`);
  check("題材に使えない文字は、名前に入れない", parseRunPath(runPath(TODAY, "091700", "main", "failed", "../x y"))?.topicId === undefined);
  const ops5 = memoryBlobOps();
  const store5 = new BlobPostStore(ops5, tmpPosts);
  await store5.record(TODAY, "091700", "main", "draft", TOPIC, { status: "draft" });
  await store5.record(TODAY, "091800", "main", "published", "other-topic", { status: "published" });
  const rejected = await store5.rejectedToday(TODAY);
  check("その日に不合格だった題材だけを、予備の回が避ける", rejected.has(TOPIC) && !rejected.has("other-topic"), [...rejected].join(" / "));

  // 前の日までに落ちた題材を休ませる（1日だけなら7日・30日のうちに2日落ちたら30日）
  const ops5b = memoryBlobOps();
  const store5b = new BlobPostStore(ops5b, tmpPosts);
  const rec = (date: string, slug: string, status = "draft") => store5b.record(date, "091700", "main", status, slug, { status });
  await rec("2026-10-10", "failed-once-recently");
  await rec("2026-10-01", "failed-once-long-ago");
  await rec("2026-09-20", "failed-twice");
  await rec("2026-09-25", "failed-twice");
  await rec("2026-09-01", "failed-twice-before-window");
  await rec("2026-09-02", "failed-twice-before-window");
  await rec("2026-10-12", "was-published", "published");
  await rec(TODAY, "failed-today");
  const resting = await store5b.avoidedTopics(TODAY);
  check(
    "前の日までに落ちた題材を休ませる（1日なら7日・2日なら30日。過ぎたらまた選べる）",
    [...resting].sort().join(",") === "failed-once-recently,failed-today,failed-twice",
    [...resting].sort().join(" / "),
  );

  console.log("6. 公開の前の点検");
  const draft = { slug: TOPIC } as ArticleDraft;
  const okGate = prePublishCheck(draft, markdown, [], TODAY);
  check("良い記事は点検に通る", okGate.length === 0, okGate.join(" / "));
  const brokenGate = prePublishCheck(draft, markdown.replace(/^category: .*$/m, "category: no-such-category"), [], TODAY);
  check("サイトで読めない記事（カテゴリが無い）は止める", brokenGate.length > 0 && /読めません/.test(brokenGate[0]), brokenGate.join(" / "));

  const facts = factsSheetProblem();
  check("書く前の自己検査：事実シートの自動生成の部分が、いまのデータと同じ（違えば npm run blog:facts）", facts === null, facts ?? "");

  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(failed ? `\n×${failed}件の不合格` : "\nすべて合格");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(1);
});
