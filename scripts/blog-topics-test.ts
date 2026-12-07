/**
 * 題材の自動補充・1回の実行で題材を替える仕組み・補助金の予算の割合の取り直しを、メモリーの中の Blob と偽物の Claude で確かめる
 * （npm run blog:topics-test。2026-12-07 から）。API は呼ばない。ネットワークにも出ない。
 *
 *   1. 補充 … 使える題材が少ないとき、候補の検査に通ったものだけを blog/state/topics-auto.json に足す（消さない）。鍵は残らない
 *      不合格：形・slug の重複・固定ページの検索語・事実シートに無い節・そのままでない根拠の文・使えない表現・季節の題名・近い題名・数値・時期の語
 *   2. 使える題材が 30 件以上なら API を呼ばない／ほかの補充が実行中なら見送る
 *   3. 呼び出しの失敗 … failed。足さない・鍵は残らない
 *   4. 選ぶ順 … 人が決めた題材が先、自動の題材はそのあとに古い順
 *   5. 記事の回が自動の題材で書く（人が決めた題材を使い切った日）
 *   6. 題材が尽きた回は、その回の中で一度だけ補充してから書く（補充に失敗したら公開しない・鍵は残らない）
 *   7. 1回の実行で題材を替える（最大3題材・時間の目安・指定した題材は替えない・不合格は公開しない）
 *   8. 補助金の予算の割合（公式ページの読み方・Blob に置く・同じ時点なら置かない・古い時点は置かない・読めなければ置かない）
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parsePost, type Post } from "@/lib/blog";
import { AUTO_TOPICS_PATH, lockPath, memoryBlobOps, POSTS_PREFIX, postPath, subsidyBudgetPath, TOPICS_LOCK_PATH } from "@/lib/blog-blob";
import { blogClusters } from "@/lib/blog-clusters";
import {
  EXCLUDED_CLUSTERS,
  EXCLUDED_SECTIONS,
  linkablePaths,
  loadAutoTopics,
  recentFailedTopics,
  replenishTopics,
  titleThreshold,
  TOPICS_THRESHOLD,
  type TopicLlm,
} from "@/lib/blog-generator/auto-topics";
import { BlobPostStore, MAX_TOPIC_ATTEMPTS, RUN_BUDGET_MS, runDailyPost } from "@/lib/blog-generator/daily";
import { CORE_SECTION_IDS, loadFactSheet, type FactSection } from "@/lib/blog-generator/facts";
import type { GenerateOptions, GenerateResult } from "@/lib/blog-generator/generate";
import { rankTopics } from "@/lib/blog-generator/generate";
import { fixedKeywordList } from "@/lib/blog-generator/keywords";
import { registeredAutoTopics, topics as staticTopics } from "@/lib/blog-generator/topics";
import type { ArticleDraft } from "@/lib/blog-generator/validate";
import { budgetStatus } from "@/lib/subsidy";
import { bundledBudget, latestStoredBudget, newerBudget, parseBudgetGraph, refreshSubsidyBudget } from "@/lib/subsidy-budget";

let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "  ○" : "  ×"} ${name}${!ok && detail ? `\n      ${detail.slice(0, 1500)}` : ""}`);
  if (!ok) failed += 1;
}

const TODAY = "2026-10-14";
const GOOD = path.join(process.cwd(), "scripts", "fixtures", "blog-good.json");
const REHEAT = "water-heater-reheat-not-working";

delete process.env.ANTHROPIC_API_KEY;
delete process.env.ANTHROPIC_AUTH_TOKEN;
for (const k of ["DRY_RUN", "TOPIC", "REFRESH", "FORCE", "BLOG_MODE"]) delete process.env[k];

// content/blog の写し（e2e と同じ。確認用の原稿の題材の記事は外す）と、題材を指定しない確認用の原稿
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "yb-topics-"));
const postsDir = path.join(tmp, "posts");
fs.mkdirSync(postsDir);
for (const f of fs.readdirSync(path.join(process.cwd(), "content", "blog"))) {
  if (f.endsWith(".md") && !f.startsWith("_") && f !== `${REHEAT}.md`) fs.copyFileSync(path.join(process.cwd(), "content", "blog", f), path.join(postsDir, f));
}
const tmpPosts = (): Post[] =>
  fs
    .readdirSync(postsDir)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map((f) => parsePost(fs.readFileSync(path.join(postsDir, f), "utf8"), f));
const noTopicFixture = path.join(tmp, "blog-good-no-topic.json");
{
  const raw = JSON.parse(fs.readFileSync(GOOD, "utf8")) as Record<string, unknown> | Record<string, unknown>[];
  const list = Array.isArray(raw) ? raw : [raw];
  for (const x of list) delete x.$topic;
  fs.writeFileSync(noTopicFixture, JSON.stringify(Array.isArray(raw) ? list : list[0]));
}

const sheet = loadFactSheet(undefined, TODAY);
const cluster = blogClusters.find((c) => !EXCLUDED_CLUSTERS.has(c.id))!;
const linkable = linkablePaths();
const otherPage = [...linkable].find((p) => p !== cluster.pillar.href && p !== "/")!;
const quotesOf = (s: FactSection) =>
  s.body
    .split("\n")
    .map((l) => l.replace(/^\s*[-・]\s*/, "").trim())
    .filter((l) => l.length >= 12 && l.length <= 60 && !l.startsWith("id:") && !/[0-9０-９]/.test(l));
const section = sheet.sections.find((s) => s.id && !CORE_SECTION_IDS.includes(s.id) && !EXCLUDED_SECTIONS.has(s.id) && !s.id.startsWith("product:") && !s.live && quotesOf(s).length >= 2);
if (!section) throw new Error("試験に使える事実シートの節が見つかりません");

/** 検査に通る候補（文字列は、既存の題材・記事・ほかの候補と重ならないもの） */
const candidate = (slug: string, words: { keyword: string; intent: string; title: string; angle: string[] }, extra: Record<string, unknown> = {}) => ({
  slug,
  cluster: cluster.id,
  keyword: words.keyword,
  intent: words.intent,
  searchIntent: "know",
  titleHint: words.title,
  angle: words.angle,
  pages: [cluster.pillar.href, otherPage],
  products: [],
  areas: [],
  facts: [section.id],
  factsUsed: quotesOf(section).slice(0, 2),
  ...extra,
});
const WORDS_A = { keyword: "あいうえお かきくけこ", intent: "さしすせその疑問に答えたい", title: "たちつてとなにぬねのはひふへほ", angle: ["まみむめもの説明", "やゆよの説明", "らりるれろの説明"] };
const WORDS_B = { keyword: "アイウエオ カキクケコ", intent: "サシスセソの仕組みを知りたい", title: "タチツテトナニヌネノハヒフヘホ", angle: ["マミムメモの説明", "ヤユヨの説明（冬の凍結の予防）", "ラリルレロの説明"] };
const WORDS_C = { keyword: "がぎぐげご ざじずぜぞ", intent: "だぢづでどの違いを比べたい", title: "ばびぶべぼぱぴぷぺぽ", angle: ["ガギグゲゴの説明", "ザジズゼゾの説明", "ダヂヅデドの説明"] };
const WORDS_D = { keyword: "ぁぃぅぇぉ ゃゅょ", intent: "ゎゐゑをんの決め方を知りたい", title: "ァィゥェォャュョヮヰヱヲン", angle: ["ヴの説明", "ヵの説明", "ヶの説明"] };

const usage = { input_tokens: 1000, output_tokens: 500 };
const fakeLlm = (lists: unknown[][]): TopicLlm & { calls: number } => {
  const call: TopicLlm = async () => {
    const list = lists[Math.min(fn.calls, lists.length - 1)];
    fn.calls += 1;
    return { output: { candidates: list }, usage, model: "claude-haiku-5-5", stopReason: "end_turn" };
  };
  const fn = Object.assign(call, { calls: 0 });
  return fn;
};
const quiet = () => {};

async function main() {
  const posts = tmpPosts();
  const banned = "徹底解説の方向でまとめた題名";

  console.log("1. 補充");
  const ops = memoryBlobOps();
  const unusedNow = rankTopics(posts, TODAY).length;
  const llm = fakeLlm([
    [
      candidate("test-auto-alpha", WORDS_A),
      candidate("test-auto-beta", WORDS_B),
      candidate(staticTopics[0].slug, WORDS_C),
      candidate("test-auto-owned", { ...WORDS_C, keyword: fixedKeywordList()[0].keyword }),
      candidate("test-auto-nofact", WORDS_C, { facts: ["no-such-section"] }),
      candidate("test-auto-quote", WORDS_C, { factsUsed: ["事実シートに無い文をここに書きました", "これも事実シートに無い文章です"] }),
      { slug: "test-auto-schema" },
      candidate("test-auto-banned", { ...WORDS_C, title: banned }),
      candidate("test-auto-season", { ...WORDS_C, title: "冬のばびぶべぼの題名" }),
      candidate("test-auto-near", { ...WORDS_C, title: posts[0].title }),
      candidate("test-auto-number", { ...WORDS_C, angle: ["ガギグゲゴの説明", "費用は 987,654 円です", "ダヂヅデドの説明"] }),
      candidate("test-auto-campaign", { ...WORDS_C, angle: ["ガギグゲゴの説明", "キャンペーンの説明", "ダヂヅデドの説明"] }),
    ],
  ]);
  const r1 = await replenishTopics({ ops, posts, sheet, today: TODAY, llm, threshold: unusedNow + 10, maxCalls: 1, log: quiet });
  check("使える題材がしきい値より少なければ補充し、検査に通った候補だけを足す", r1.status === "added" && r1.added === 2 && r1.accepted.map((a) => a.slug).join(",") === "test-auto-alpha,test-auto-beta", JSON.stringify({ ...r1, usage: undefined }));
  const state = JSON.parse(ops.files.get(AUTO_TOPICS_PATH)?.body ?? "{}") as { version?: number; topics?: { slug: string; source?: string; createdAt?: string; factsUsed?: string[] }[] };
  check("Blob の blog/state/topics-auto.json に、版と題材（source・createdAt・factsUsed つき）が置かれる", state.version === 1 && state.topics?.length === 2 && state.topics.every((t) => t.source === "auto" && !!t.createdAt && (t.factsUsed?.length ?? 0) >= 2), JSON.stringify(state).slice(0, 500));
  check("補充の鍵（blog/locks/topics.json）が残らない", !ops.files.has(TOPICS_LOCK_PATH));
  const reasonOf = (slug: string) => r1.rejected.find((x) => x.slug === slug)?.reasons.join(" / ") ?? "（不合格になっていない）";
  for (const [slug, re, label] of [
    [staticTopics[0].slug, /slug がすでに使われています/, "slug の重複"],
    ["test-auto-owned", /固定ページ/, "固定ページが担当している検索語"],
    ["test-auto-nofact", /事実シートに節がありません/, "事実シートに無い節"],
    ["test-auto-quote", /そのままの形でありません/, "事実シートにそのままの形で無い根拠の文"],
    ["test-auto-schema", /形が正しくありません/, "形（zod）"],
    ["test-auto-banned", /使えない表現/, "使えない表現（BANNED）"],
    ["test-auto-season", /季節の語/, "題名の季節の語"],
    ["test-auto-near", /題名が既存の題名・題材/, "既存の記事の題名と近い"],
    ["test-auto-number", /数値が、使える節にありません/, "事実シートに無い数値"],
    ["test-auto-campaign", /時期に縛られる/, "時期に縛られる語（書く内容）"],
  ] as const) {
    check(`不合格：${label}`, re.test(reasonOf(slug)), reasonOf(slug));
  }
  check("書く内容（angle）の季節の語は通す（題名・主キーワードには入れない）", r1.accepted.some((a) => a.slug === "test-auto-beta"));
  check("題名の近さのしきい値を、既存の題名から測って記録する", !!r1.titleCalibration && r1.titleCalibration.threshold <= 0.5 && r1.titleCalibration.threshold > 0, JSON.stringify(r1.titleCalibration));
  check("料金の目安と回数を記録する", r1.calls === 1 && r1.cost > 0 && r1.usage.length === 1);

  // 2回目：同じ slug は足さない（Blob の題材とも重ねない）・前の題材を消さない
  const r1b = await replenishTopics({ ops, posts, sheet, today: TODAY, llm: fakeLlm([[candidate("test-auto-alpha", WORDS_A), candidate("test-auto-gamma", WORDS_C)]]), threshold: 1000, maxCalls: 1, log: quiet });
  const state2 = JSON.parse(ops.files.get(AUTO_TOPICS_PATH)?.body ?? "{}") as { topics?: { slug: string }[] };
  check("Blob の題材と同じ slug は足さず、新しい題材だけ足す（前の題材は消さない）", r1b.status === "added" && r1b.added === 1 && state2.topics?.map((t) => t.slug).join(",") === "test-auto-alpha,test-auto-beta,test-auto-gamma", JSON.stringify({ status: r1b.status, rejected: r1b.rejected, topics: state2.topics?.map((t) => t.slug) }));

  console.log("2. 補充しない回");
  const llm2 = fakeLlm([[candidate("test-auto-delta", WORDS_D)]]);
  const r2 = await replenishTopics({ ops: memoryBlobOps(), posts, sheet, today: TODAY, llm: llm2, log: quiet });
  check(`使える題材が ${TOPICS_THRESHOLD} 件以上なら、API を呼ばずに skipped`, r2.status === "skipped" && llm2.calls === 0 && r2.calls === 0 && r2.unusedBefore >= TOPICS_THRESHOLD, JSON.stringify({ ...r2, usage: undefined }));
  const busyOps = memoryBlobOps();
  await busyOps.create(TOPICS_LOCK_PATH, JSON.stringify({ runId: "other" }), "application/json");
  const r2b = await replenishTopics({ ops: busyOps, posts, sheet, today: TODAY, llm: llm2, threshold: 1000, log: quiet });
  check("ほかの補充が実行中（新しい鍵）なら見送り、その鍵は消さない", r2b.status === "skipped" && llm2.calls === 0 && busyOps.files.has(TOPICS_LOCK_PATH), JSON.stringify({ ...r2b, usage: undefined }));

  console.log("3. 呼び出しの失敗");
  const ops3 = memoryBlobOps();
  const throwing: TopicLlm = async () => {
    throw new Error("偽物の API の失敗");
  };
  const r3 = await replenishTopics({ ops: ops3, posts, sheet, today: TODAY, llm: throwing, threshold: 1000, log: quiet });
  check("呼び出しが失敗したら failed（理由を記録）・何も足さない・鍵は残らない", r3.status === "failed" && /偽物の API の失敗/.test(r3.reason ?? "") && !ops3.files.has(AUTO_TOPICS_PATH) && !ops3.files.has(TOPICS_LOCK_PATH), JSON.stringify({ ...r3, usage: undefined }));
  const r3b = await replenishTopics({ ops: ops3, posts, sheet, today: TODAY, llm: fakeLlm([[{ slug: "x" }]]), threshold: 1000, log: quiet });
  check("候補がすべて不合格なら failed（足さない）", r3b.status === "failed" && r3b.added === 0 && !ops3.files.has(AUTO_TOPICS_PATH), JSON.stringify({ ...r3b, usage: undefined }));

  console.log("4. 選ぶ順");
  await loadAutoTopics(ops);
  const ranked = rankTopics(posts, TODAY);
  const firstAuto = ranked.findIndex((t) => t.source === "auto");
  const autoSlugs = ranked.filter((t) => t.source === "auto").map((t) => t.slug);
  check("人が決めた題材が先、自動の題材はそのあと", firstAuto > 0 && ranked.slice(0, firstAuto).every((t) => t.source !== "auto") && ranked.slice(firstAuto).every((t) => t.source === "auto"), ranked.map((t) => t.slug).join(" / "));
  check("自動の題材は古い順（同じ時刻なら slug 順）", autoSlugs.join(",") === "test-auto-alpha,test-auto-beta,test-auto-gamma", autoSlugs.join(","));
  const fails = memoryBlobOps();
  const fstore = new BlobPostStore(fails, tmpPosts);
  await fstore.record("2026-10-12", "091700", "main", "draft", "old-failed-topic", {});
  await fstore.record(TODAY, "091700", "main", "published", "ok-topic", {});
  const recent = await recentFailedTopics(fails, TODAY);
  check("最近書けなかった題材を、補充のときに渡す", recent.includes("old-failed-topic") && !recent.includes("ok-topic"), recent.join(","));
  const cal = titleThreshold(posts.map((p) => ({ slug: p.slug, title: p.title })));
  console.log(`  （既存の記事の題名どうしの近さの最大値 ${cal.maxPair} → しきい値 ${cal.threshold}）`);

  console.log("5. 記事の回が自動の題材で書く");
  process.env.DRY_RUN_FIXTURE = noTopicFixture;
  const reheat = staticTopics.find((t) => t.slug === REHEAT)!;
  const clone = { ...reheat, slug: "test-auto-reheat-clone", source: "auto", createdAt: "2026-10-01T00:00:00.000Z", factsUsed: [], searchIntent: "troubleshoot" };
  const ops5 = memoryBlobOps();
  await ops5.create(AUTO_TOPICS_PATH, JSON.stringify({ version: 1, topics: [clone] }), "application/json");
  const store5 = new BlobPostStore(ops5, tmpPosts);
  for (const t of staticTopics) await store5.record(TODAY, "080000", "main", "draft", t.slug, {});
  const r5 = await runDailyPost({ store: store5, allowFixtureSave: true, today: TODAY, mode: "new" });
  check("人が決めた題材を使い切った日は、自動の題材で書いて公開する", r5.status === "published" && r5.slug === clone.slug && ops5.files.has(postPath(TODAY, clone.slug)), JSON.stringify({ ...r5, log: r5.log?.slice(-8) }));
  check("その回の鍵が残らない", !ops5.files.has(lockPath(TODAY)));
  check("題材が残っている回は、補充しない", !r5.topicsRun);

  console.log("6. 題材が尽きた回の補充");
  process.env.DRY_RUN_FIXTURE = noTopicFixture;
  const ops6 = memoryBlobOps();
  const store6 = new BlobPostStore(ops6, tmpPosts);
  for (const t of staticTopics) await store6.record(TODAY, "080000", "main", "draft", t.slug, {});
  const llm6 = fakeLlm([[candidate("test-auto-inline", WORDS_D)]]);
  const r6 = await runDailyPost({ store: store6, allowFixtureSave: true, today: TODAY, mode: "new", topicLlm: llm6 });
  check("使える題材が0の回は、一度だけ補充する（呼び出し1回）", llm6.calls === 1 && r6.topicsRun?.status === "added" && r6.topicsRun.added === 1, JSON.stringify({ status: r6.status, topicsRun: r6.topicsRun && { ...r6.topicsRun, usage: undefined } }));
  check("補充した題材で、そのまま書きにいく", r6.topicAttempts?.[0]?.slug === "test-auto-inline", JSON.stringify(r6.topicAttempts));
  check("（確認用の原稿が題材に合わず不合格のため）公開しない・下書きも置かない・鍵は残らない", r6.status !== "published" && ![...ops6.files.keys()].some((p) => p.startsWith(POSTS_PREFIX) || p.startsWith("blog/drafts/")) && !ops6.files.has(lockPath(TODAY)) && !ops6.files.has(TOPICS_LOCK_PATH), JSON.stringify({ status: r6.status, reason: r6.reason, files: [...ops6.files.keys()].filter((p) => !p.startsWith("blog/runs/")) }));
  const ops6b = memoryBlobOps();
  const store6b = new BlobPostStore(ops6b, tmpPosts);
  for (const t of staticTopics) await store6b.record(TODAY, "080000", "main", "draft", t.slug, {});
  const r6b = await runDailyPost({ store: store6b, allowFixtureSave: true, today: TODAY, mode: "new", topicLlm: throwing });
  check("補充に失敗した回は failed（公開しない・鍵は残らない）", r6b.status === "failed" && r6b.topicsRun?.status === "failed" && ![...ops6b.files.keys()].some((p) => p.startsWith(POSTS_PREFIX)) && !ops6b.files.has(lockPath(TODAY)) && !ops6b.files.has(TOPICS_LOCK_PATH), JSON.stringify({ status: r6b.status, reason: r6b.reason, topicsRun: r6b.topicsRun?.status }));

  console.log("7. 1回の実行で題材を替える");
  process.env.DRY_RUN_FIXTURE = GOOD;
  /** 偽物の書き手：avoid に無い最初の題材を選び、outcome のとおりに返す。1題材に spentMs かかったことにする */
  const fakeWriter = (outcome: Record<string, "rejected" | "published">, spentMs: number) => {
    let now = 0;
    const calls: { slug: string; avoid: string[] }[] = [];
    const order = ["topic-a", "topic-b", "topic-c", "topic-d"];
    const generate = async (o: GenerateOptions): Promise<GenerateResult> => {
      const slug = o.topic ?? order.find((s) => !o.avoid?.has(s));
      calls.push({ slug: slug ?? "", avoid: [...(o.avoid ?? [])] });
      now += spentMs;
      if (!slug) return { status: "blocked", reason: "今日書ける題材が残っていません", log: [] };
      if (outcome[slug] === "published") return { status: "published", mode: "new", slug, draft: { slug, title: `題名 ${slug}` } as ArticleDraft, file: postPath(TODAY, slug), attempts: 1, cost: 0.01, log: [] };
      return { status: "rejected", mode: "new", slug, reason: "基準を満たしませんでした", problems: ["偽物の指摘"], attempts: 5, cost: 0.02, log: [], lastDraft: { slug, title: `題名 ${slug}` } as ArticleDraft };
    };
    return { generate, clock: () => now, calls };
  };
  const loopStore = () => new BlobPostStore(memoryBlobOps(), tmpPosts);
  const w1 = fakeWriter({ "topic-a": "rejected", "topic-b": "published" }, 100_000);
  const l1 = await runDailyPost({ store: loopStore(), today: TODAY, generate: w1.generate, clock: w1.clock });
  check("1つ目の題材が不合格なら、同じ回の中で次の題材を書いて公開する", l1.status === "published" && l1.slug === "topic-b" && w1.calls.length === 2, JSON.stringify({ status: l1.status, slug: l1.slug, calls: w1.calls }));
  check("次の題材では、不合格の題材を避ける", w1.calls[1]?.avoid.includes("topic-a"), JSON.stringify(w1.calls));
  check("不合格の題材は、原稿と指摘つきで記録に回す（failedAttempts）", l1.failedAttempts?.length === 1 && l1.failedAttempts[0].slug === "topic-a" && l1.failedAttempts[0].status === "draft" && (l1.failedAttempts[0].problems?.length ?? 0) > 0, JSON.stringify(l1.failedAttempts?.map((f) => ({ slug: f.slug, status: f.status }))));
  check("料金は、替えた題材の分も合わせる", Math.abs((l1.cost ?? 0) - 0.03) < 1e-9, String(l1.cost));
  const w2 = fakeWriter({}, 100_000);
  const l2 = await runDailyPost({ store: loopStore(), today: TODAY, generate: w2.generate, clock: w2.clock });
  check(`題材は1回の実行で最大 ${MAX_TOPIC_ATTEMPTS} 個。すべて不合格なら公開しない（記録だけ）`, l2.status === "draft" && w2.calls.length === MAX_TOPIC_ATTEMPTS && l2.topicAttempts?.length === MAX_TOPIC_ATTEMPTS && l2.failedAttempts?.length === MAX_TOPIC_ATTEMPTS - 1, JSON.stringify({ status: l2.status, calls: w2.calls.length, attempts: l2.topicAttempts }));
  const w3 = fakeWriter({ "topic-b": "published" }, 250_000);
  const l3 = await runDailyPost({ store: loopStore(), today: TODAY, generate: w3.generate, clock: w3.clock });
  check(`次の題材は「経過＋1.3×最長＋60 秒 < ${RUN_BUDGET_MS / 1000} 秒」のときだけ始める（250 秒かかった題材のあとは始めない）`, l3.status === "draft" && w3.calls.length === 1 && (l3.log ?? []).some((l) => l.includes("次の題材は始めません")), JSON.stringify({ status: l3.status, calls: w3.calls.length, log: l3.log }));
  const w4 = fakeWriter({}, 10_000);
  const l4 = await runDailyPost({ store: loopStore(), today: TODAY, generate: w4.generate, clock: w4.clock, topic: "topic-c" });
  check("題材を指定した回は、題材を替えない", l4.status === "draft" && w4.calls.length === 1, JSON.stringify({ status: l4.status, calls: w4.calls.length }));
  const w5 = fakeWriter({ "topic-a": "published" }, 10_000);
  const posted = memoryBlobOps();
  const l5a = await runDailyPost({ store: new BlobPostStore(posted, tmpPosts), today: TODAY, generate: w5.generate, clock: w5.clock });
  await posted.create(postPath(TODAY, "topic-a"), fs.readFileSync(path.join(postsDir, fs.readdirSync(postsDir).find((f) => f.endsWith(".md"))!), "utf8").replace(/^publishedAt: .*$/m, `publishedAt: "${TODAY}"`).replace(/^updatedAt: .*$/m, `updatedAt: "${TODAY}"`).replace(/^slug: .*$/m, "slug: topic-a"), "text/markdown");
  const l5b = await runDailyPost({ store: new BlobPostStore(posted, tmpPosts), today: TODAY, generate: w5.generate, clock: w5.clock });
  check("その日の記事がある回は、書かずに見送る（1日1本）", l5a.status === "published" && l5b.status === "skipped" && w5.calls.length === 1, JSON.stringify({ a: l5a.status, b: l5b.status, reason: l5b.reason, calls: w5.calls.length }));

  console.log("8. 補助金の予算の割合");
  const page = (percent: string, date: string) =>
    `<html><body><div class="graph"><p>${date}0時時点</p><span class="number">${percent}</span><span class="symbol">%</span></div><script>var x = "99%";</script></body></html>`;
  check("公式ページの割合と時点を読む", JSON.stringify(parseBudgetGraph(page("66", "2026年12月7日"))) === JSON.stringify({ percent: 66, asOf: "2026-12-07" }));
  let threw = false;
  try {
    parseBudgetGraph("<html>作りが変わったページ</html>");
  } catch {
    threw = true;
  }
  check("割合か時点が読めなければ例外（置かない）", threw);
  const sops = memoryBlobOps();
  const getter = (main: string, removal: string) => async (url: string) => (url.includes("removal") || url.includes("tekkyo") ? removal : main);
  const pages: [string, string] = [page("66", "2099年1月2日"), page("33", "2099年1月2日")];
  const s1 = await refreshSubsidyBudget(sops, getter(...pages), 0);
  const saved = sops.files.get(subsidyBudgetPath("2099-01-02"))?.body ?? "";
  check("時点が新しければ Blob の blog/state/subsidy/budget-<時点>.json に置く（同梱のファイルと同じ形）", s1.status === "saved" && /"percent": 66/.test(saved) && /"asOf": "2099-01-02"/.test(saved) && /"removalBonusPercent"/.test(saved), JSON.stringify(s1));
  const s2 = await refreshSubsidyBudget(sops, getter(...pages), 0);
  check("同じ時点なら置かない（unchanged）", s2.status === "unchanged" && [...sops.files.keys()].length === 1, JSON.stringify(s2));
  const s3 = await refreshSubsidyBudget(sops, getter(page("50", "2026年1月1日"), page("20", "2026年1月1日")), 0);
  check("公式の時点が保存済みより古ければ置かない", s3.status === "unchanged" && /より古い/.test(s3.reason ?? "") && [...sops.files.keys()].length === 1, JSON.stringify(s3));
  const s4 = await refreshSubsidyBudget(sops, getter("<html></html>", "<html></html>"), 0);
  check("読めなければ failed（置かない）", s4.status === "failed" && [...sops.files.keys()].length === 1, JSON.stringify(s4));
  const s5 = await refreshSubsidyBudget(sops, async () => {
    throw new Error("HTTP 503");
  }, 0);
  check("取れなければ failed（置かない）", s5.status === "failed" && /503/.test(s5.reason ?? ""), JSON.stringify(s5));
  const s6 = await refreshSubsidyBudget(sops, getter(page("100", "2099年1月3日"), page("40", "2099年1月3日")), 0);
  check("100％ に達したら置いて、人の対応の知らせ（warning）を出す", s6.status === "saved" && /programs\.ts/.test(s6.warning ?? ""), JSON.stringify(s6));
  const latest = await latestStoredBudget(sops);
  check("Blob のいちばん新しい時点を読む", latest?.asOf === "2099-01-03" && latest.percent === 100, JSON.stringify(latest));
  check("画面は、同梱のファイルと Blob の新しい方を出す", newerBudget(bundledBudget, latest).asOf === "2099-01-03" && newerBudget(bundledBudget, null).asOf === bundledBudget.asOf);
  const fresh = budgetStatus(new Date("2026-12-07T12:00:00+09:00"), { percent: 66, removalBonusPercent: 33, asOf: "2026-12-07" });
  const stale = budgetStatus(new Date("2026-12-30T12:00:00+09:00"), { percent: 66, removalBonusPercent: 33, asOf: "2026-12-07" });
  check("渡した値で、予算の表示を決める（新しければ数値を出し、7日より古ければ出さない）", fresh.percent === 66 && stale.percent === null, JSON.stringify({ fresh, stale }));

  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(failed ? `\n×${failed}件の不合格` : "\nすべて合格");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(1);
});
