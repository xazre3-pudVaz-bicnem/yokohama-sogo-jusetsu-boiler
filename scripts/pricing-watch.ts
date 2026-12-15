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
 * 終了コード：変わったかもしれないもの・取得の誤りがあれば 2、無ければ 0。
 * 同じサイトへは間をあけて1件ずつ開く（相手のサーバーに負担をかけない）。
 *
 * robots.txt は RFC 9309 のとおりに読む：連続する User-agent の行は1つの節、自分の名前（price-check）の節が無ければ * の節、
 * Allow と Disallow は一番長く当てはまる規則（同じ長さなら Allow）、* と $ を解釈する。
 * robots.txt が 4xx なら制限なし、5xx・つながらないときは全部禁止（開かない）。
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

type Status = "same" | "price-not-found" | "model-not-found" | "robots-disallow" | "fetch-error";
type Result = { model: string; operator: string; url: string; recorded: number | null; observedAt: string; status: Status; detail?: string };

type Rule = { allow: boolean; path: string };
type Robots = { kind: "rules"; rules: Rule[] } | { kind: "allow-all" } | { kind: "disallow-all"; why: string };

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
    else r = { kind: "disallow-all", why: `robots.txt が HTTP ${res.status}` };
  } catch (e) {
    r = { kind: "disallow-all", why: `robots.txt を取得できない（${String(e).slice(0, 80)}）` };
  }
  robotsCache.set(origin, r);
  return r;
}

async function blockedReason(url: URL): Promise<string | null> {
  const r = await robotsFor(url.origin);
  if (r.kind === "allow-all") return null;
  if (r.kind === "disallow-all") return r.why;
  return allowedBy(r.rules, url.pathname + url.search) ? null : "robots.txt で禁止";
}

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));
const flat = (html: string) => normalizeModel(html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " "));

/** ページを開く（転送は自分で追い、転送先の robots.txt も確かめる） */
async function fetchPage(start: string): Promise<{ ok: true; text: string } | { ok: false; status: Status; detail: string }> {
  let url = new URL(start);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const blocked = await blockedReason(url);
    if (blocked) return { ok: false, status: "robots-disallow", detail: hop ? `転送先 ${url.href}：${blocked}` : blocked };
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

function judge(o: CompetitorObservation, text: string): Status {
  if (!text.includes(normalizeModel(o.listedModel))) return "model-not-found";
  if (o.priceTaxIn !== null) {
    const yen = o.priceTaxIn.toLocaleString("ja-JP");
    if (!text.includes(normalizeModel(yen)) && !text.includes(String(o.priceTaxIn))) return "price-not-found";
  }
  return "same";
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
    for (const o of list) {
      const base = { model: o.ourModel, operator: o.operator, url: o.url, recorded: o.priceTaxIn, observedAt: o.observedAt };
      results.push(page.ok ? { ...base, status: judge(o, page.text) } : { ...base, status: page.status, detail: page.detail });
    }
  }

  const label: Record<Status, string> = { same: "変わりなし", "price-not-found": "金額が見つからない（変わったかもしれない）", "model-not-found": "型番が見つからない", "robots-disallow": "robots.txt で禁止・確かめられない（開いていない）", "fetch-error": "取得できない" };
  for (const r of results.filter((x) => x.status !== "same")) console.log(`△ ${r.model}｜${r.operator}｜${label[r.status]}${r.detail ? `（${r.detail}）` : ""}｜${r.url}`);
  console.log(`競合の価格の見張り：${results.length} 件（${byUrl.size} ページ）を確認、変わりなし ${results.filter((r) => r.status === "same").length} 件`);
  const outIdx = process.argv.indexOf("--json");
  if (outIdx > 0 && process.argv[outIdx + 1]) fs.writeFileSync(process.argv[outIdx + 1], JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2));
  process.exit(results.some((r) => r.status !== "same" && r.status !== "robots-disallow") ? 2 : 0);
}

if (process.argv[1] && /pricing-watch/.test(process.argv[1])) void main();
