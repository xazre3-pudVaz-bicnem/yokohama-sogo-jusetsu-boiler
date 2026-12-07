/**
 * IndexNow（Bing・Yandex・Naver などに、ページの追加や更新を知らせる。Google は対象外）。
 * 鍵は public/<鍵>.txt に置いてある（公開してよい値。秘密の情報ではない）。鍵を変えるときは、ファイル名と中身とこの値をそろえる。
 * 使う所：scripts/indexnow.ts（手で送る）・lib/blog-generator/daily.ts（自動投稿の公開のあと）
 */
export const INDEXNOW_KEY = "c7773c9e68af99c2e47800eba13038a9";

/** site（本番 URL）のパスを送る。200・202 は受け付け。403 は鍵のファイルが見えない、422 は URL がこのサイトのものではない、429 は送りすぎ */
export async function pingIndexNow(site: string, paths: string[]): Promise<{ status: number; text: string }> {
  const base = site.replace(/\/+$/, "");
  const urlList = [...new Set(paths)].map((p) => (p === "/" ? base : `${base}${p}`));
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(base).host, key: INDEXNOW_KEY, keyLocation: `${base}/${INDEXNOW_KEY}.txt`, urlList }),
    signal: AbortSignal.timeout(15_000),
  });
  return { status: res.status, text: res.status >= 400 ? (await res.text()).slice(0, 300) : res.statusText };
}
