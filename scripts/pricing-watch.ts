/**
 * 競合の価格の見張り（調べ直しが要る機種を見つける）。 npm run pricing:watch
 *
 * 記録した競合のページ（data/pricing/competitor-observations.ts と private/competitor-observations.json の URL）を、
 * 会社ごとの最新の記録について、URL ごとに1回だけ開き、
 *   - robots.txt で禁じられていないか（禁じられていれば開かない。転送先も確かめる）
 *   - ページにまだ型番があるか
 *   - 記録した金額（例：139,000）がまだページにあるか
 * を確かめる。金額が見つからないページは「価格が変わったかもしれない」として一覧にする。
 * 金額をページから読み取って自動で書き換えることはしない（型番・含むもの・条件を人が確かめてから、新しい行を足す）。
 *
 *   --json <ファイル>  結果を JSON で書く（定時の実行や通知に使う）
 * 一覧のページ（1ページに見張る型番が複数ある）では、その型番の前後で、ほかの見張る型番に当たるまでの範囲に金額があるかを見る。
 * 範囲の中に無く、ページのほかの場所にだけあるときは「型番と金額の対応が確かめられない」（変わりなしにしない）。
 * 終了コード：変わったかもしれないもの・対応が確かめられないもの・取得の誤り（robots.txt を取得できないときも）があれば 2、無ければ 0。
 * 同じサイトへは間をあけて1件ずつ開く（相手のサーバーに負担をかけない）。
 *
 * robots.txt は RFC 9309 のとおりに読む：連続する User-agent の行は1つの節、自分の名前（price-check）の節が無ければ * の節、
 * Allow と Disallow は一番長く当てはまる規則（同じ長さなら Allow）、* と $ を解釈する。
 * robots.txt が 4xx なら制限なし、5xx・つながらないときは全部禁止（開かない）。この場合は「robots.txt を取得できない」として、取得の誤りに数える
 * （禁止されているのではなく、確かめられなかっただけ。全部が取得できない日に「問題なし」で終わらないように）。
 */
import fs from "node:fs";
import type { CompetitorObservation } from "@/data/pricing/types";
import { latestPerOperator } from "@/lib/pricing";
import { normalizeModel } from "@/lib/model-number";
import { loadObservations } from "./pricing-data";

// 会社名・サイトの URL は入れない（相手に送る情報を最小にする）
const UA_TOKEN = "price-check";
const UA = `Mozilla/5.0 (compatible; ${UA_TOKEN}/1.0)`;
const WAIT_MS = 3000;
const TIMEOUT_MS = 15000;
const MAX_REDIRECTS = 5;

type Status = "same" | "price-not-found" | "unclear" | "model-not-found" | "robots-disallow" | "robots-unavailable" | "fetch-error";
type Result = { model: string; operator: string; url: string; recorded: number | null; observedAt: string; status: Status; detail?: string };

type Rule = { allow: boolean; path: string };
type Robots = { kind: "rules"; rules: Rule[] } | { kind: "allow-all" } | { kind: "disallow-all"; why: string; unavailable: boolean };

/** robots.txt の本文から、自分に当てはまる規則を取り出す（RFC 9309） */
export function parseRobots(text: string, token = UA_TOKEN): Rule[] {
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let cur: { agents: string[]; rules: Rule[] } | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) {
        cur = { agents: [], rules: [] };
        groups.push(cur);
      }
      cur.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (!cur) continue;
      if (key === "allow" || key === "disallow") {
        if (value) cur.rules.push({ allow: key === "allow", path: value });
      }
    }
  }
  const mine = groups.filter((g) => g.agents.some((a) => a !== "*" && token.toLowerCase().includes(a)));
  const chosen = mine.length ? mine : groups.filter((g) => g.agents.includes("*"));
  return chosen.flatMap((g) => g.rules);
}

function ruleMatches(rule: string, target: string): boolean {
  const anchored = rule.endsWith("$");
  const body = anchored ? rule.slice(0, -1) : rule;
  const re = new RegExp("^" + body.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + (anchored ? "$" : ""));
  return re.test(target);
}

/** 規則のもとで、パス（＋クエリ）を開いてよいか。一番長く当てはまる規則で決め、同じ長さなら Allow */
export function allowedBy(rules: Rule[], pathAndQuery: string): boolean {
  let best: Rule | null = null;
  for (const r of rules) {
    if (!ruleMatches(r.path, pathAndQuery)) continue;
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow && !best.allow)) best = r;
  }
  return best ? best.allow : true;
}

const robotsCache = new Map<string, Robots>();
async function robotsFor(origin: string): Promise<Robots> {
  const hit = robotsCache.get(origin);
  if (hit) return hit;
  let r: Robots;
  try {
    const res = await fetch(`${origin}/robots.txt`, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (res.ok) r = { kind: "rules", rules: parseRobots(await res.text()) };
    else if (res.status >= 400 && res.status < 500) r = { kind: "allow-all" };
    else r = { kind: "disallow-all", why: `robots.txt が HTTP ${res.status}`, unavailable: true };
  } catch (e) {
    r = { kind: "disallow-all", why: `robots.txt を取得できない（${String(e).slice(0, 80)}）`, unavailable: true };
  }
  robotsCache.set(origin, r);
  return r;
}

async function blockedReason(url: URL): Promise<{ why: string; status: Status } | null> {
  const r = await robotsFor(url.origin);
  if (r.kind === "allow-all") return null;
  if (r.kind === "disallow-all") return { why: r.why, status: r.unavailable ? "robots-unavailable" : "robots-disallow" };
  return allowedBy(r.rules, url.pathname + url.search) ? null : { why: "robots.txt で禁止", status: "robots-disallow" };
}

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));
const flat = (html: string) => normalizeModel(html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " "));

/** ページを開く（転送は自分で追い、転送先の robots.txt も確かめる） */
async function fetchPage(start: string): Promise<{ ok: true; text: string } | { ok: false; status: Status; detail: string }> {
  let url = new URL(start);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const blocked = await blockedReason(url);
    if (blocked) return { ok: false, status: blocked.status, detail: hop ? `転送先 ${url.href}：${blocked.why}` : blocked.why };
    try {
      const res = await fetch(url, { headers: { "user-agent": UA }, redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) return { ok: false, status: "fetch-error", detail: `HTTP ${res.status}（転送先なし）` };
        url = new URL(loc, url);
        continue;
      }
      if (!res.ok) return { ok: false, status: "fetch-error", detail: `HTTP ${res.status}` };
      return { ok: true, text: flat(await res.text()) };
    } catch (e) {
      return { ok: false, status: "fetch-error", detail: String(e).slice(0, 120) };
    }
  }
  return { ok: false, status: "fetch-error", detail: `転送が ${MAX_REDIRECTS} 回を超えた` };
}

function occurrences(text: string, needle: string): number[] {
  const out: number[] = [];
  for (let i = text.indexOf(needle); i >= 0; i = text.indexOf(needle, i + 1)) out.push(i);
  return out;
}

/**
 * ページ（flat の後の本文）に、記録の型番と金額がまだあるか。
 * sameUrlModels：同じ URL で見張っている型番（ページの表記・flat と同じ形）。2つ以上あれば一覧のページとして、型番ごとの範囲で金額を探す。
 */
export function judge(o: Pick<CompetitorObservation, "listedModel" | "priceTaxIn">, text: string, sameUrlModels: string[] = []): Status {
  const model = normalizeModel(o.listedModel);
  const others = [...new Set(sameUrlModels.map(normalizeModel))].filter((m) => m && m !== model);
  const otherHits = others.flatMap((m) => occurrences(text, m).map((start) => ({ start, end: start + m.length })));
  // この型番を含む、もっと長いほかの型番（例：GT-2470SAW-1 の中の GT-2470SAW）の中の出現は数えない
  const mine = occurrences(text, model).filter((s) => !otherHits.some((h) => h.end - h.start > model.length && h.start <= s && s + model.length <= h.end));
  if (!mine.length) return "model-not-found";
  if (o.priceTaxIn === null) return "same";
  const prices = [...new Set([normalizeModel(o.priceTaxIn.toLocaleString("ja-JP")), String(o.priceTaxIn)])];
  const has = (s: string) => prices.some((p) => s.includes(p));
  if (!has(text)) return "price-not-found";
  if (!others.length) return "same";
  // この型番の出現の中にある、ほかの（短い）型番は区切りにしない
  const bounds = otherHits.filter((h) => !mine.some((s) => s <= h.start && h.end <= s + model.length)).sort((a, b) => a.start - b.start);
  for (const s of mine) {
    const from = bounds.filter((b) => b.end <= s).at(-1)?.end ?? 0;
    const to = bounds.find((b) => b.start >= s + model.length)?.start ?? text.length;
    if (has(text.slice(from, to))) return "same";
  }
  return "unclear";
}

async function main() {
  const { observations } = loadObservations();
  const targets = [...new Set(observations.map((o) => normalizeModel(o.ourModel)))].flatMap((m) =>
    latestPerOperator(observations.filter((o) => normalizeModel(o.ourModel) === m && o.priceTaxIn !== null)),
  );
  // 同じ URL（一覧のページなど）は1回だけ開き、その URL の記録をまとめて確かめる
  const byUrl = new Map<string, CompetitorObservation[]>();
  for (const o of targets) byUrl.set(o.url, [...(byUrl.get(o.url) ?? []), o]);

  const results: Result[] = [];
  const lastHit = new Map<string, number>();
  for (const [url, list] of byUrl) {
    const origin = new URL(url).origin;
    const wait = (lastHit.get(origin) ?? 0) + WAIT_MS - Date.now();
    if (wait > 0) await sleep(wait);
    const page = await fetchPage(url);
    lastHit.set(origin, Date.now());
    const listed = list.map((o) => o.listedModel);
    for (const o of list) {
      const base = { model: o.ourModel, operator: o.operator, url: o.url, recorded: o.priceTaxIn, observedAt: o.observedAt };
      results.push(page.ok ? { ...base, status: judge(o, page.text, listed) } : { ...base, status: page.status, detail: page.detail });
    }
  }

  const label: Record<Status, string> = { same: "変わりなし", "price-not-found": "金額が見つからない（変わったかもしれない）", unclear: "型番と金額の対応が確かめられない（一覧のページ。人が確かめる）", "model-not-found": "型番が見つからない", "robots-disallow": "robots.txt で禁止（開いていない）", "robots-unavailable": "robots.txt を取得できない（開いていない）", "fetch-error": "取得できない" };
  for (const r of results.filter((x) => x.status !== "same")) console.log(`△ ${r.model}｜${r.operator}｜${label[r.status]}${r.detail ? `（${r.detail}）` : ""}｜${r.url}`);
  console.log(`競合の価格の見張り：${results.length} 件（${byUrl.size} ページ）を確認、変わりなし ${results.filter((r) => r.status === "same").length} 件`);
  const outIdx = process.argv.indexOf("--json");
  if (outIdx > 0 && process.argv[outIdx + 1]) fs.writeFileSync(process.argv[outIdx + 1], JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2));
  process.exit(results.some((r) => r.status !== "same" && r.status !== "robots-disallow") ? 2 : 0);
}

if (process.argv[1] && /pricing-watch/.test(process.argv[1])) void main();
