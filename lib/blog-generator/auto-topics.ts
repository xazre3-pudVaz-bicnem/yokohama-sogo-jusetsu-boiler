import { randomUUID } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { publishedAreas } from "@/data/areas";
import { getCategory } from "@/data/categories";
import type { Post } from "@/lib/blog";
import { AUTO_TOPICS_PATH, RUNS_PREFIX, TOPICS_LOCK_PATH, parseRunPath, takeBlobLock, type BlobOps } from "@/lib/blog-blob";
import { blogClusters, getCluster, type BlogClusterId } from "@/lib/blog-clusters";
import { linkCatalog } from "@/lib/blog-links";
import { CORE_SECTION_IDS, sectionsFor, unknownNumericTokens, type FactSheet } from "@/lib/blog-generator/facts";
import { estimateCost, rankTopics, topicBlocker, WRITER_MODEL } from "@/lib/blog-generator/generate";
import { fixedKeywordList, fixedKeywordOwner, sameKeyword } from "@/lib/blog-generator/keywords";
import { unknownModelTokens } from "@/lib/blog-generator/model-numbers";
import { scopeForTopic } from "@/lib/blog-generator/scope";
import { diceBigram } from "@/lib/blog-generator/similarity";
import { registerAutoTopics, registeredAutoTopics, topics as staticTopics, type Topic } from "@/lib/blog-generator/topics";
import { BANNED, REGISTRATION } from "@/lib/blog-generator/validate";
import { getBrand, products } from "@/lib/products";

/**
 * 題材の自動補充（2026-12-07 から。依頼者「補充しなくても全てのページ完全自動で投稿されるようにして」）。
 *
 * 毎日の自動投稿は、まず lib/blog-generator/topics.ts の題材（人が決めた 75 件）を、これまでどおりの順で使う。
 * 使える題材が少なくなったら（題材の補充の回：/api/cron/daily-post?slot=topics。使える題材が THRESHOLD 未満のとき）、
 * 記事を書くのと同じモデル（WRITER_MODEL・effort high）に、事実シートにある事実だけで書ける題材の候補を出させ、
 * 機械の検査に通ったものだけを Vercel Blob の blog/state/topics-auto.json に足す（足すだけで、消さない）。
 * 足した題材は、人が決めた題材を使い切ったあとに、古い順に使う。書く・検査・読み直し・点検は、人が決めた題材とまったく同じ。
 *
 * 候補の検査（1つでも当たれば、その候補は捨てる。理由は実行の記録に残す）
 *   - 形（zod）・slug の形と重複（題材・自動の題材・公開済みの記事・ほかの候補）・カテゴリが一覧にあること（補助金のカテゴリは除く：制度は年度で変わるため）
 *   - 主キーワード：固定ページが担当している検索語（keywords.ts。1検索意図＝1URL）・題材・記事・ほかの候補と同じでない
 *   - 検索意図：題材・記事・ほかの候補と近すぎない（題材の決まりと同じ 0.78）
 *   - 題名の方向（titleHint）：既存の題名・題材・ほかの候補との 2 文字の組の近さ（Dice）が、しきい値未満
 *     （しきい値＝既存の題名どうしの最大値＋0.05 と 0.5 の小さい方。実行のたびに測り、記録に残す）
 *   - 使えない表現（validate.ts の BANNED・登録事業者の書き方）と、時期に縛られる語（キャンペーン・値引き・発売・季節 など）
 *   - 事実：facts は事実シートの節の id（制度の詳しい節は除く）、factsUsed は facts の節の文からそのまま抜き出した文（すべて一致すること）
 *   - 題材の指示（主キーワード・titleHint・angle）の数値は、その題材で使える節にあるものだけ。型番は掲載機種のものだけ（blog:selftest の「題材の定義」と同じ）
 *   - 関連するページ・機種・地域が実在すること。親ページのほかに関連するページが1つ以上あること
 */
export const AUTO_TOPICS_VERSION = 1;
/** 使える題材がこれより少なければ補充する */
export const TOPICS_THRESHOLD = 30;
/** 1回の補充の回で呼ぶ API の上限 */
export const MAX_TOPIC_CALLS = 2;
/** 1回の呼び出しで出させる候補の数 */
export const CANDIDATES_PER_CALL = 16;
/** 補充しないカテゴリ（制度は年度ごとに変わり、受付の状態で書けない日が出るため。人が題材を決める） */
export const EXCLUDED_CLUSTERS = new Set<string>(["kyutou-shoene", "eco-one-subsidy"]);
/** 補充の題材に使わせない節（制度のくわしい決まり。年度で変わる） */
export const EXCLUDED_SECTIONS = new Set<string>(["kyutou", "kyutou-rules", "mirai-eco", "chintai", "ygrep"]);
/** 時期に縛られる・事実シートに無い主張になりやすい語（主キーワード・題名の方向・書く内容のどれにも入れない） */
const TIME_BOUND = /キャンペーン|セール|値引|割引|最安|格安|激安|限定|先着|今だけ|イベント|プレゼント|特典|新製品|新商品|新発売|発売|モデルチェンジ|最新モデル|20[2-9][0-9]年(?:度)?(?:モデル|版|の新)/;
/**
 * 季節の語（主キーワードと題名の方向にだけ入れない＝季節に関係なく読まれる題材にする）。
 * 書く内容（angle）には入れてよい（凍結の予防など、事実シートのメーカーの案内に「冬」とあるものを書けるように）
 */
const SEASONAL = /冬|夏|梅雨|台風|雪|年末|年始|お盆|正月|春|秋/;
const TITLE_CAP = 0.5;
const TITLE_MARGIN = 0.05;
const INTENT_LIMIT = 0.78;

export type AutoTopic = Topic & { source: "auto"; createdAt: string; factsUsed: string[]; searchIntent: string };

/* ------------------------------------------------------------------ */
/* Blob の題材のファイル                                                */
/* ------------------------------------------------------------------ */
type StateFile = { version: number; topics: unknown[] };

const isTopicLike = (t: unknown): t is AutoTopic => {
  const x = t as Partial<AutoTopic> | null;
  return (
    !!x &&
    typeof x.slug === "string" &&
    typeof x.cluster === "string" &&
    !!getCluster(x.cluster) &&
    typeof x.keyword === "string" &&
    typeof x.intent === "string" &&
    typeof x.titleHint === "string" &&
    Array.isArray(x.angle) &&
    Array.isArray(x.pages) &&
    Array.isArray(x.facts)
  );
};

/** Blob の自動の題材（読めない・無いときは空）。entries は、形の合わないものも含めてそのまま（保存のときに落とさない） */
export async function readAutoTopics(ops: BlobOps): Promise<{ entries: unknown[]; topics: AutoTopic[] }> {
  const raw = await ops.read(AUTO_TOPICS_PATH, { fresh: true });
  if (!raw) return { entries: [], topics: [] };
  const parsed = JSON.parse(raw) as Partial<StateFile>;
  const entries = Array.isArray(parsed.topics) ? parsed.topics : [];
  return { entries, topics: entries.filter(isTopicLike) };
}

/** Blob の自動の題材を読み、題材の一覧（topics.ts の getTopic・generate.ts の rankTopics）に登録する */
export async function loadAutoTopics(ops: BlobOps): Promise<AutoTopic[]> {
  const { topics } = await readAutoTopics(ops);
  registerAutoTopics(topics);
  return topics;
}

/** 足す（すでにある slug は足さない。前からある分は、形が合わないものも含めて消さない）。鍵を持っているときだけ呼ぶ */
export async function appendAutoTopics(ops: BlobOps, add: AutoTopic[]): Promise<AutoTopic[]> {
  for (let tries = 0; tries < 2; tries++) {
    const { entries } = await readAutoTopics(ops);
    const have = new Set(entries.map((e) => (e as { slug?: unknown })?.slug).filter((s): s is string => typeof s === "string"));
    const merged = [...entries, ...add.filter((t) => !have.has(t.slug))];
    const body = `${JSON.stringify({ version: AUTO_TOPICS_VERSION, topics: merged }, null, 2)}\n`;
    const head = await ops.head(AUTO_TOPICS_PATH);
    const ok = head ? (await ops.replace(AUTO_TOPICS_PATH, body, "application/json", head.etag)) === "replaced" : (await ops.create(AUTO_TOPICS_PATH, body, "application/json")) === "created";
    if (ok) {
      const list = merged.filter(isTopicLike);
      registerAutoTopics(list);
      return list;
    }
  }
  throw new Error("題材のファイル（blog/state/topics-auto.json）を書き換えられませんでした（ほかの実行と重なりました）");
}

/* ------------------------------------------------------------------ */
/* 数える                                                              */
/* ------------------------------------------------------------------ */
/** 今日使える題材の数（人が決めた題材＋自動の題材。avoid は、その日に基準を満たさなかった題材） */
export function unusedTopicCount(posts: Post[], today: string, avoid: ReadonlySet<string> = new Set()): number {
  return rankTopics(posts, today).filter((t) => !avoid.has(t.slug)).length;
}

/** 最近（days 日）書けなかった題材（実行の記録の名前の draft・failed） */
export async function recentFailedTopics(ops: BlobOps, today: string, days = 14): Promise<string[]> {
  const dates = Array.from({ length: days }, (_, i) => new Date(Date.parse(`${today}T00:00:00Z`) - i * 86_400_000).toISOString().slice(0, 10));
  const lists = await Promise.all(dates.map((d) => ops.list(`${RUNS_PREFIX}${d}/`).catch(() => [])));
  const out = new Set<string>();
  for (const e of lists.flat()) {
    const r = parseRunPath(e.pathname);
    if (r?.topicId && (r.status === "draft" || r.status === "failed")) out.add(r.topicId);
  }
  return [...out];
}

/* ------------------------------------------------------------------ */
/* 候補の形と検査                                                       */
/* ------------------------------------------------------------------ */
export const CandidateSchema = z.object({
  slug: z.string().describe("記事の URL になる名前。英小文字・数字・ハイフンだけで 3〜6 語（例：water-heater-pipe-cover）。下の一覧の slug と重ねない"),
  cluster: z.string().describe("カテゴリの id（「カテゴリ」の一覧にある id だけ）"),
  keyword: z.string().describe("主キーワード（この記事が代表になる検索語。2〜4 語を半角スペースで区切る）。固定ページの検索語・既存の題材や記事の主キーワードと同じにしない"),
  intent: z.string().describe("この記事が答える検索意図（「〜を知りたい」「〜を決めたい」の 1 文）"),
  searchIntent: z.enum(["know", "compare", "troubleshoot", "decide"]).describe("検索意図の種類：know＝仕組み・意味を知りたい／compare＝比べたい／troubleshoot＝困りごとに対処したい／decide＝決めたい・選びたい"),
  titleHint: z.string().describe("題名の方向（全角 32 字以内。主キーワードの言葉を自然に入れる。記号で飾らない）"),
  angle: z.array(z.string()).describe("書く内容（見出しの候補・必ず触れる点）を 3〜6 個。どれも事実シートの節に書いてあることにもとづく。だれの説明か（メーカー名・国）も書く"),
  pages: z.array(z.string()).describe("関連する固定ページの URL を 1〜4 個（「リンクできるページ」の一覧にある URL だけ）。カテゴリの親ページのほかに 1 つ以上"),
  products: z.array(z.string()).describe("関係する機種の id（「機種」の一覧の id だけ。0〜3 個。無ければ空の配列）"),
  areas: z.array(z.string()).describe("関係する地域ページの slug（0〜2 個。無ければ空の配列）"),
  facts: z.array(z.string()).describe("使う事実シートの節の id（1〜4 個。「節の id」の一覧から）"),
  factsUsed: z.array(z.string()).describe("angle の根拠にした事実シートの文を、選んだ節から一字一句そのまま抜き出したもの（2〜5 個。1 つ 10〜60 字。言い換え・要約をしない）"),
});
export type Candidate = z.infer<typeof CandidateSchema>;
const ResponseSchema = z.object({ candidates: z.array(CandidateSchema) });

const compact = (s: string) => s.replace(/[\s　]+/g, "");

/** 検査に使う、すでにある題名・主キーワード・検索意図（記事・人が決めた題材・自動の題材） */
type Pool = { slugs: Set<string>; keywords: string[]; intents: string[]; titles: string[]; titleItems: TitleItem[] };
type TitleItem = { slug: string; title: string };

function poolOf(posts: Post[], auto: Topic[]): Pool {
  const all = [...staticTopics, ...auto];
  const titleItems = [...all.map((t) => ({ slug: t.slug, title: t.titleHint })), ...posts.map((p) => ({ slug: p.slug, title: p.title }))].filter((x) => x.title);
  return {
    slugs: new Set([...all.map((t) => t.slug), ...posts.map((p) => p.slug)]),
    keywords: [...all.map((t) => t.keyword), ...posts.map((p) => p.keywords[0] ?? "")].filter(Boolean),
    intents: [...all.map((t) => t.intent), ...posts.map((p) => p.intent)].filter(Boolean),
    titles: titleItems.map((x) => x.title),
    titleItems,
  };
}

/**
 * 既存の題名どうしの、2 文字の組の近さ（Dice）の最大値と、そこから決めるしきい値（最大値＋0.05 と 0.5 の小さい方）。
 * 同じ slug どうし（題材の題名の方向と、その題材で書いた記事の題名）は、同じものなので比べない。
 * 2026-12-07 に測った値は README.md の「8. コラムの自動投稿」に書いた
 */
export function titleThreshold(items: TitleItem[]): { maxPair: number; threshold: number } {
  let maxPair = 0;
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++) if (items[i].slug !== items[j].slug) maxPair = Math.max(maxPair, diceBigram(items[i].title, items[j].title));
  return { maxPair: Math.round(maxPair * 1000) / 1000, threshold: Math.min(TITLE_CAP, Math.round((maxPair + TITLE_MARGIN) * 1000) / 1000) };
}

export type CandidateContext = { sheet: FactSheet; posts: Post[]; today: string; titleLimit: number; linkable: Set<string> };

/** リンクできる固定ページ（書き手に渡す一覧と同じ） */
export function linkablePaths(): Set<string> {
  return new Set([...linkCatalog().matchAll(/^- (\/\S*) … /gm)].map((m) => m[1]));
}

/** 1つの候補を検査する（問題の一覧。空なら合格）。pool には、ほかの合格した候補も入れていく */
export function candidateProblems(c: Candidate, ctx: CandidateContext, pool: Pool): string[] {
  const out: string[] = [];
  const slug = c.slug.trim();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 6 || slug.length > 60) out.push(`slug の形が正しくありません（${slug}）`);
  if (pool.slugs.has(slug)) out.push(`slug がすでに使われています（${slug}）`);
  const cluster = getCluster(c.cluster);
  if (!cluster) out.push(`カテゴリが一覧にありません（${c.cluster}）`);
  else if (EXCLUDED_CLUSTERS.has(cluster.id)) out.push(`補助金のカテゴリ（${cluster.id}）は自動では足しません`);

  const keyword = c.keyword.trim();
  if (keyword.length < 4) out.push("主キーワードが短すぎます");
  const owner = keyword ? fixedKeywordOwner(keyword) : undefined;
  if (owner) out.push(`主キーワードを固定ページ（${owner.path}「${owner.keyword}」）が担当しています`);
  const sameKw = pool.keywords.find((k) => sameKeyword(k, keyword));
  if (sameKw) out.push(`主キーワードが既存の題材・記事（${sameKw}）と同じです`);
  const nearIntent = pool.intents.find((i) => diceBigram(i, c.intent) >= INTENT_LIMIT);
  if (nearIntent) out.push(`検索意図が既存の題材・記事（${nearIntent}）と近すぎます`);
  let nearTitle = "";
  let nearScore = 0;
  for (const t of pool.titles) {
    const d = diceBigram(t, c.titleHint);
    if (d > nearScore) [nearScore, nearTitle] = [d, t];
  }
  if (nearScore >= ctx.titleLimit) out.push(`題名が既存の題名・題材（${nearTitle}）と近すぎます（${nearScore.toFixed(2)}／しきい値 ${ctx.titleLimit}）`);
  if (compact(c.titleHint).length > 40) out.push(`題名の方向が長すぎます（${compact(c.titleHint).length}字）`);

  const text = [keyword, c.intent, c.titleHint, ...c.angle].join("\n");
  for (const r of [...BANNED, REGISTRATION]) if (r.re.test(text)) out.push(`使えない表現：${r.why}`);
  const tb = TIME_BOUND.exec([keyword, c.titleHint, ...c.angle].join("\n"));
  if (tb) out.push(`時期に縛られる・確かめられない語があります（${tb[0]}）`);
  const season = SEASONAL.exec(`${keyword}\n${c.titleHint}`);
  if (season) out.push(`主キーワード・題名に季節の語があります（${season[0]}）。季節に関係なく読まれる題材にします`);
  if (c.angle.length < 3 || c.angle.length > 8) out.push(`書く内容（angle）は 3〜8 個です（${c.angle.length} 個）`);

  // 事実の節と、根拠の文
  const facts = [...new Set(c.facts.map((f) => f.trim()))];
  if (!facts.length) out.push("事実シートの節（facts）がありません");
  for (const f of facts) {
    if (EXCLUDED_SECTIONS.has(f)) out.push(`制度のくわしい節（${f}）は、自動の題材には使いません`);
    else if (f.startsWith("product:") || f.startsWith("live-") || !sectionsFor(ctx.sheet, [f]).length) out.push(`事実シートに節がありません（${f}）`);
  }
  if (facts.length && facts.every((f) => CORE_SECTION_IDS.includes(f))) out.push("題材の節が、いつも渡す節だけです（題材に固有の節を 1 つ以上）");
  const sectionText = compact(sectionsFor(ctx.sheet, [...CORE_SECTION_IDS, ...facts.filter((f) => !EXCLUDED_SECTIONS.has(f))]).map((s) => s.body).join("\n"));
  const quotes = c.factsUsed.map((q) => q.trim()).filter(Boolean);
  if (quotes.length < 2) out.push(`根拠の文（factsUsed）が少なすぎます（${quotes.length} 個。2 個以上）`);
  for (const q of quotes) {
    const cq = compact(q).replace(/^[-・]/, "");
    if (cq.length < 8) out.push(`根拠の文が短すぎます（「${q}」）`);
    else if (!sectionText.includes(cq)) out.push(`根拠の文が、選んだ節にそのままの形でありません（「${q.slice(0, 60)}」）`);
  }

  // 関連するページ・機種・地域
  const pages = [...new Set(c.pages.map((p) => p.trim().replace(/(.)\/$/, "$1")))];
  for (const p of pages) if (!ctx.linkable.has(p)) out.push(`リンクできるページにありません（${p}）`);
  if (cluster && !pages.some((p) => p !== cluster.pillar.href)) out.push("親ページのほかに、関連するページがありません");
  for (const id of c.products) if (!products.some((p) => p.id === id)) out.push(`機種がありません（${id}）`);
  for (const a of c.areas) if (!publishedAreas.some((x) => x.slug === a)) out.push(`地域ページがありません（${a}）`);

  // 題材の指示の数値・型番（blog:selftest の「題材の定義」と同じ確かめ）
  if (cluster && !out.some((x) => x.startsWith("事実シートに節がありません"))) {
    const topic = toTopic(c);
    const nums = unknownNumericTokens([keyword, c.titleHint, ...c.angle].join("\n"), ctx.sheet, scopeForTopic(topic));
    if (nums.length) out.push(`題材の指示の数値が、使える節にありません（${nums.join("、")}）`);
    const models = unknownModelTokens([c.titleHint, ...c.angle, keyword].join("\n"));
    if (models.length) out.push(`掲載機種に無い型番があります（${models.join("、")}）`);
    const why = topicBlocker(topic, ctx.posts, ctx.today);
    if (why) out.push(`今日の題材の選び方で使えません（${why}）`);
  }
  return out;
}

/** 合格した候補を、題材の形にする（優先度は P2。人が決めた題材のあとに、古い順に使う） */
export function toTopic(c: Candidate, createdAt = new Date().toISOString()): AutoTopic {
  const cluster = getCluster(c.cluster)!;
  return {
    slug: c.slug.trim(),
    cluster: cluster.id as BlogClusterId,
    keyword: c.keyword.trim(),
    intent: c.intent.trim(),
    priority: "P2",
    titleHint: c.titleHint.trim(),
    angle: c.angle.map((a) => a.trim()).filter(Boolean),
    pages: [...new Set(c.pages.map((p) => p.trim().replace(/(.)\/$/, "$1")))],
    ...(c.products.length ? { products: [...new Set(c.products)] } : {}),
    ...(c.areas.length ? { areas: [...new Set(c.areas)] } : {}),
    facts: [...new Set(c.facts.map((f) => f.trim()))],
    source: "auto",
    createdAt,
    factsUsed: c.factsUsed.map((q) => q.trim()),
    searchIntent: c.searchIntent,
  };
}

/* ------------------------------------------------------------------ */
/* プロンプト                                                          */
/* ------------------------------------------------------------------ */
const RULES = `あなたは、株式会社 横浜総合住設（ヨコジュウ。横浜市戸塚区にオフィスがあり、給湯器の交換工事を行う会社）の「給湯器専門サイト」の編集者です。
毎日1本の給湯器コラムの「題材」を考えます。記事は、別の担当が下の事実シートの事実だけで書き、事実確認の担当が1文ずつ照らし合わせます。

## 題材の決まり
- 1つの題材＝1つの検索意図＝1つの主キーワード。自宅の給湯器のことで困っている、または交換を考え始めた一般の方が、検索で持ってくる具体的な疑問にする。
- 事実シートに書いてあることだけで、2,000〜3,500 字の記事が書ける題材にする。angle（書く内容）は、どれも事実シートの節に書いてあることにもとづき、だれの説明か（メーカー名・国など）も書く。
- factsUsed には、angle の根拠にした事実シートの文を、facts に挙げた節から一字一句そのまま抜き出す（言い換え・要約・つなぎ合わせをしない。機械が文字の一致で確かめる）。
- 主キーワードは、固定ページが担当している検索語（一覧）と同じにしない。すでにある題材・記事の主キーワード・検索意図・題名とも重ねない（言い換えにすぎない題材も作らない）。
- 季節・年度・日付・キャンペーン・値引き・新製品・発売・イベントに縛られない、いつ読まれても正しい題材にする（季節の語〔冬・夏・雪・台風など〕を主キーワードと題名に入れない。キャンペーン・値引き・発売などの語は、書く内容にも入れない）。
- 金額・割合・年数・寸法などの数字は、facts に挙げた節（といつも渡す節）にあるものだけを、単位も同じ形で使う。事実シートに無い数字・製品・型番・主張を書かない。
- 当社について書いてよいのは「会社」「当社の交換工事の進め方」の節にあることだけ。「書かないこと」の節にあること（施工事例・お客様の声・口コミ・順位・人気・当社の価格・相場・節約額・保証の年数・資格・登録事業者であること など）を題材にしない。
- 補助金の制度（給湯省エネ2026事業など）を主題にした題材は作らない（制度は年度で変わるため、人が題材を決める）。facts に kyutou・kyutou-rules・mirai-eco・chintai・ygrep を使わない。
- 安全に関わること（ガスのにおい・煙・やけど・凍結）は、メーカーが案内している対処だけ。分解や自分での修理の方法を題材にしない。
- カテゴリは一覧の id から選び、カテゴリの偏りが出ないように散らす。関連するページは「リンクできるページ」にある URL だけ。
- 使わない言葉：徹底解説／解説します／ご紹介します／いかがでしたか／ぜひ／圧倒的／人気／ランキング／No.1／口コミ／評判／相場／実質◯円／最安。`;

function categoriesText(): string {
  return blogClusters
    .filter((c) => !EXCLUDED_CLUSTERS.has(c.id))
    .map((c) => `- ${c.id} … ${c.name}（親ページ ${c.pillar.href}「${c.pillar.label}」）：${c.description}`)
    .join("\n");
}

function ownedKeywordsText(): string {
  const byPath = new Map<string, string[]>();
  for (const o of fixedKeywordList()) byPath.set(o.path, [...new Set([...(byPath.get(o.path) ?? []), o.keyword])]);
  return [...byPath.entries()].map(([p, ks]) => `- ${p}：${ks.join("、")}`).join("\n");
}

function sheetFileText(sheet: FactSheet): string {
  return sheet.sections
    .filter((s) => s.id && !s.id.startsWith("product:") && !s.live && !EXCLUDED_SECTIONS.has(s.id))
    .map((s) => `## ${s.title}\nid: ${s.id}\n${s.body.replace(/^id:.*\n?/m, "")}`)
    .join("\n\n");
}

function seasonOf(today: string): string {
  const m = Number(today.slice(5, 7));
  return m <= 2 || m === 12 ? "冬" : m <= 5 ? "春" : m <= 8 ? "夏" : "秋";
}

export function topicSystem(sheet: FactSheet): Anthropic.TextBlockParam[] {
  const productLines = products.map((p) => `- ${p.id}｜${getBrand(p.brand).name} ${p.modelNumber}｜${getCategory(p.category).shortName}`).join("\n");
  const areaLines = publishedAreas.map((a) => `- ${a.slug}｜${a.name}`).join("\n");
  return [
    { type: "text", text: RULES },
    {
      type: "text",
      text: [
        `## カテゴリ（cluster の id）\n${categoriesText()}`,
        `## リンクできるページ（pages はこの URL だけ）\n${linkCatalog()}`,
        `## 機種（products は、この id だけ）\n${productLines}`,
        `## 地域ページ（areas は、この slug だけ）\n${areaLines}`,
        `## 固定ページが担当している検索語（主キーワードにしない）\n${ownedKeywordsText()}`,
        `## 事実シート（facts は、ここの id。factsUsed は、ここの文をそのまま）\n\n${sheetFileText(sheet)}`,
      ].join("\n\n"),
      cache_control: { type: "ephemeral" },
    },
  ];
}

export function topicUser(posts: Post[], auto: Topic[], recentFailed: string[], today: string, count: number): string {
  const all = [...staticTopics, ...auto];
  return [
    `## 今日：${today}（日本時間。${seasonOf(today)}。題材は季節に関係なく読まれるものにする）`,
    "",
    "## すでにある題材（slug｜主キーワード｜検索意図｜題名の方向）。重ねない",
    ...all.map((t) => `- ${t.slug}｜${t.keyword}｜${t.intent}｜${t.titleHint}`),
    "",
    "## 公開済みの記事（slug｜題名｜主キーワード）。重ねない",
    ...(posts.length ? posts.map((p) => `- ${p.slug}｜${p.title}｜${p.keywords[0] ?? ""}`) : ["（まだありません）"]),
    "",
    "## 最近うまく書けなかった題材（同じ方向の題材は避ける）",
    recentFailed.length ? recentFailed.map((s) => `- ${s}`).join("\n") : "（ありません）",
    "",
    `上の決まりに沿って、新しい題材の候補を ${count} 件出してください。どれも、すでにある題材・記事・固定ページと検索意図が重ならないものにしてください。`,
  ].join("\n");
}

/* ------------------------------------------------------------------ */
/* 呼び出し                                                            */
/* ------------------------------------------------------------------ */
type UsageLike = { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null };
export type TopicLlmResult = { output: unknown; usage: UsageLike; model: string; stopReason: string | null };
/** 候補を出させる呼び出し（試験では偽物を渡す） */
export type TopicLlm = (req: { model: string; system: Anthropic.TextBlockParam[]; user: string; timeoutMs: number }) => Promise<TopicLlmResult>;

/** 本物の呼び出し：記事を書くのと同じモデル・effort high・決まった形の JSON・ストリーミング */
export const anthropicTopicLlm: TopicLlm = async ({ model, system, user, timeoutMs }) => {
  const message = await new Anthropic()
    .messages.stream(
      { model, max_tokens: 64000, system, messages: [{ role: "user", content: user }], output_config: { effort: "high", format: zodOutputFormat(ResponseSchema) } },
      { timeout: timeoutMs },
    )
    .finalMessage();
  return { output: message.parsed_output, usage: message.usage, model: message.model, stopReason: message.stop_reason };
};

/* ------------------------------------------------------------------ */
/* 補充の1回                                                           */
/* ------------------------------------------------------------------ */
export type TopicsRun = {
  status: "added" | "skipped" | "failed";
  reason?: string;
  unusedBefore: number;
  unusedAfter: number;
  threshold: number;
  calls: number;
  added: number;
  accepted: { slug: string; cluster: string; keyword: string; titleHint: string }[];
  rejected: { slug: string; titleHint: string; reasons: string[] }[];
  titleCalibration?: { maxPair: number; threshold: number };
  model: string;
  usage: UsageLike[];
  cost: number;
  seconds: number;
};

export type ReplenishOptions = {
  ops: BlobOps;
  posts: Post[];
  sheet: FactSheet;
  today: string;
  llm?: TopicLlm;
  /** その日に基準を満たさなかった題材（数えるときに除く） */
  avoid?: ReadonlySet<string>;
  /** 使える題材がこれ以上あれば、API を呼ばずに skipped（既定 TOPICS_THRESHOLD） */
  threshold?: number;
  /** 呼び出しの上限（既定 MAX_TOPIC_CALLS。記事の回の中での補充は 1） */
  maxCalls?: number;
  /** 使える題材の数に関係なく補充する（手動の実行・記事の回で題材が尽きたとき） */
  force?: boolean;
  /** 呼び出しを打ち切る時刻（Date.now() の値） */
  deadline?: number;
  log?: (line: string) => void;
};

/**
 * 使える題材が少なければ、候補を出させて検査し、合格したものを Blob に足す。鍵（blog/locks/topics.json）はどの結果でも消す。
 * 使える題材が threshold 以上なら、API を呼ばずに skipped。
 */
export async function replenishTopics(opts: ReplenishOptions): Promise<TopicsRun> {
  const started = Date.now();
  const threshold = opts.threshold ?? TOPICS_THRESHOLD;
  const maxCalls = opts.maxCalls ?? MAX_TOPIC_CALLS;
  const llm = opts.llm ?? anthropicTopicLlm;
  const avoid = opts.avoid ?? new Set<string>();
  const log = opts.log ?? ((line: string) => console.log(line));
  await loadAutoTopics(opts.ops);
  const unusedBefore = unusedTopicCount(opts.posts, opts.today, avoid);
  const run: TopicsRun = { status: "skipped", unusedBefore, unusedAfter: unusedBefore, threshold, calls: 0, added: 0, accepted: [], rejected: [], model: WRITER_MODEL, usage: [], cost: 0, seconds: 0 };
  const finish = (r: TopicsRun) => ({ ...r, seconds: Math.round((Date.now() - started) / 100) / 10 });
  if (!opts.force && unusedBefore >= threshold) return finish({ ...run, reason: `使える題材が ${unusedBefore} 件あります（${threshold} 件以上なので補充しません）` });
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN && !opts.llm) return finish({ ...run, status: "failed", reason: "ANTHROPIC_API_KEY が Vercel の環境変数にありません（題材を補充できません）" });

  const lock = await takeBlobLock(opts.ops, TOPICS_LOCK_PATH, randomUUID(), { busy: "題材の補充が実行中です" });
  if (!lock.ok) return finish({ ...run, reason: lock.reason });
  try {
    const recentFailed = await recentFailedTopics(opts.ops, opts.today).catch(() => []);
    const linkable = linkablePaths();
    let unused = unusedBefore;
    while (run.calls < maxCalls && (opts.force ? run.calls === 0 || unused < threshold : unused < threshold)) {
      const remaining = (opts.deadline ?? started + 600_000) - Date.now();
      if (remaining < 120_000) {
        log(`[topics] 時間の上限のため、${run.calls + 1}回目の呼び出しを始めません`);
        break;
      }
      const auto = registeredAutoTopics();
      const pool = poolOf(opts.posts, auto);
      const cal = titleThreshold(pool.titleItems);
      run.titleCalibration = cal;
      run.calls += 1;
      const res = await llm({ model: WRITER_MODEL, system: topicSystem(opts.sheet), user: topicUser(opts.posts, auto, recentFailed, opts.today, CANDIDATES_PER_CALL), timeoutMs: Math.max(100_000, Math.min(300_000, remaining - 20_000)) });
      run.usage.push(res.usage);
      run.cost += estimateCost(WRITER_MODEL, res.usage) ?? 0;
      if (res.stopReason === "max_tokens") throw new Error("候補の出力が上限（max_tokens）で途中で切れました");
      if (res.stopReason === "refusal") throw new Error("モデルが応答を断りました（refusal）");
      const list = (res.output as { candidates?: unknown } | null)?.candidates;
      if (!Array.isArray(list)) throw new Error(`決まった形の JSON を受け取れませんでした（stop_reason=${res.stopReason}）`);
      const ctx: CandidateContext = { sheet: opts.sheet, posts: opts.posts, today: opts.today, titleLimit: cal.threshold, linkable };
      const createdAt = new Date().toISOString();
      const accepted: AutoTopic[] = [];
      for (const raw of list) {
        const parsed = CandidateSchema.safeParse(raw);
        const label = { slug: String((raw as { slug?: unknown })?.slug ?? ""), titleHint: String((raw as { titleHint?: unknown })?.titleHint ?? "") };
        if (!parsed.success) {
          run.rejected.push({ ...label, reasons: [`形が正しくありません：${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(" / ").slice(0, 300)}`] });
          continue;
        }
        const problems = candidateProblems(parsed.data, ctx, pool);
        if (problems.length) {
          run.rejected.push({ ...label, reasons: problems });
          continue;
        }
        const topic = toTopic(parsed.data, createdAt);
        accepted.push(topic);
        // ほかの候補との重なりも見る
        pool.slugs.add(topic.slug);
        pool.keywords.push(topic.keyword);
        pool.intents.push(topic.intent);
        pool.titles.push(topic.titleHint);
        pool.titleItems.push({ slug: topic.slug, title: topic.titleHint });
      }
      if (accepted.length) {
        await appendAutoTopics(opts.ops, accepted);
        run.added += accepted.length;
        run.accepted.push(...accepted.map((t) => ({ slug: t.slug, cluster: t.cluster, keyword: t.keyword, titleHint: t.titleHint })));
      }
      unused = unusedTopicCount(opts.posts, opts.today, avoid);
      log(`[topics] 呼び出し${run.calls}：候補 ${list.length} 件のうち合格 ${accepted.length} 件（使える題材 ${unused} 件）`);
    }
    run.unusedAfter = unused;
    if (run.added > 0) return finish({ ...run, status: "added" });
    return finish({ ...run, status: "failed", reason: run.calls ? "候補がすべて検査で不合格でした（記録の rejected を見て、プロンプトか検査を直します）" : "時間が足りず、呼び出しませんでした" });
  } catch (e) {
    return finish({ ...run, status: "failed", reason: e instanceof Error ? `${e.name}: ${e.message}` : String(e) });
  } finally {
    await opts.ops.remove(TOPICS_LOCK_PATH).catch((e) => console.warn("[topics] 鍵を消せませんでした（15分たつと、次の実行が古い鍵として引き継ぎます）", e));
  }
}
