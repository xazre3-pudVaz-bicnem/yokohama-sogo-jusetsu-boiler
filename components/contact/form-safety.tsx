"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useEffect, useState, useTransition } from "react";

/**
 * フォームの入力を失わないための部品（2026-12-27）。
 *
 * 1. useSafeSubmit … 送信の途中で通信が切れても、画面と、入力した内容・選んだ写真を残す。
 *    useActionState の action をそのまま呼ぶと、通信が切れたときに、ページ全体がエラーの画面に差し替わって、入力した内容が消える
 *    （電波の弱い所・エレベーター・地下などで起きる）。ここでは送信を自分で呼び、失敗したら画面はそのままにして lost を立てる。
 *    - action は、JS が動かない環境の送信用に、form の action に渡したままにする
 *    - 送信のあとは完了のページへ移る（redirect）。これは失敗の形で返ってくるので、unstable_rethrow で Next.js に渡す
 *    - 届いたかどうかは、画面側からは分からない（届いたあとに、返事だけが切れることがある）。「届いていない」とは言い切らない
 * 2. saveDraft・readDraft・restoreDraft・clearDraft … 入力の途中の文字を、このタブの中（sessionStorage）にだけ残す。
 *    カメラなどに切り替えて戻ったときに画面が読み直されても、機種やプライバシーポリシーのページを見に行って戻っても、続きから入力できる。
 *    写真は残さない。送信が終わったら消す。タブを閉じても消える（閉じなくても、24時間で使わない）。
 *    プライバシーポリシーに書いてあるので、残すものを変えたら、そちらも直す。
 */

/** これより長くかかっていたら、「画面を閉じずにお待ちください」を出す（ミリ秒） */
const SLOW_MS = 6000;

/** onDone：送信が終わって、完了のページへ移る直前に呼ぶ。onLost：通信が切れたときに呼ぶ */
export function useSafeSubmit<S>(serverAction: (prev: S, fd: FormData) => Promise<S>, initial: S, { onDone, onLost }: { onDone?: () => void; onLost?: () => void } = {}) {
  const [serverState, action] = useActionState(serverAction as (prev: Awaited<S>, fd: FormData) => Promise<S>, initial as Awaited<S>);
  const [sent, setSent] = useState<{ state: S } | null>(null);
  const [pending, start] = useTransition();
  const [lost, setLost] = useState(false);
  const [slow, setSlow] = useState(false);
  const state = (sent ? sent.state : serverState) as S;

  useEffect(() => {
    if (!pending) return;
    const t = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      window.clearTimeout(t);
      setSlow(false);
    };
  }, [pending]);

  const send = (fd: FormData) => {
    setLost(false);
    start(async () => {
      try {
        const next = await serverAction(state, fd);
        startTransition(() => setSent({ state: next }));
      } catch (e) {
        try {
          unstable_rethrow(e);
        } catch (moving) {
          onDone?.();
          throw moving;
        }
        console.error(e);
        onLost?.();
        setLost(true);
      }
    });
  };

  return { state, action, pending, slow, lost, send };
}

/** 送信ボタンのすぐ上に出す案内（通信が切れたとき・時間がかかっているとき） */
export function SendNotice({
  slow,
  lost,
  photos = false,
  button = "この内容で送信する",
  phone = "",
  lineUrl = "",
  className = "",
}: {
  slow: boolean;
  lost: boolean;
  /** 写真（ファイル）を選んでいるか */
  photos?: boolean;
  /** 送信ボタンの文字 */
  button?: string;
  phone?: string;
  lineUrl?: string;
  className?: string;
}) {
  if (slow) {
    return (
      <p role="status" className={`text-sm leading-[1.9] ${className}`}>
        送信に時間がかかっています。画面を閉じずに、そのままお待ちください。
      </p>
    );
  }
  if (!lost) return null;
  return (
    <div role="alert" className={`rounded-2xl border-2 border-heat bg-white px-4 py-4 sm:px-5 ${className}`}>
      <p className="text-[0.9375rem] font-bold leading-relaxed text-heat">送信が完了しませんでした。入力した内容{photos ? "と写真" : ""}は、この画面に残っています。</p>
      <p className="mt-1.5 text-sm leading-[1.9]">電波の状態をご確認のうえ、もう一度「{button}」を押してください（同じ内容が2回届いても、差し支えありません）。</p>
      {(phone || lineUrl) && (
        <p className="mt-1.5 text-sm leading-[1.9]">
          つながらないときは、
          {phone && (
            <>
              お電話
              <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="text-link mx-1 whitespace-nowrap" data-cv="tel">
                {phone}
              </a>
            </>
          )}
          {phone && lineUrl && "または"}
          {lineUrl && (
            <a href={lineUrl} target="_blank" rel="noopener noreferrer" className="text-link mx-1" data-cv="line">
              LINE
            </a>
          )}
          でご相談ください。
        </p>
      )}
    </div>
  );
}

/** 入力の途中だった内容を戻したときのお知らせ */
export function RestoredNotice({ photos = false, onClear, className = "" }: { photos?: boolean; onClear: () => void; className?: string }) {
  return (
    <p role="status" className={`rounded-2xl border border-silver-300 bg-white px-4 py-3 text-sm leading-[1.9] sm:px-5 ${className}`}>
      入力の途中だった内容を戻しました{photos ? "（写真は、もう一度お選びください）" : ""}。
      <button type="button" className="text-link whitespace-nowrap" onClick={onClear}>
        消して、はじめから
      </button>
    </p>
  );
}

type Draft = { at: number; v: Record<string, string[]> };
const DRAFT_MS = 24 * 60 * 60 * 1000;

/** 入力の途中の文字を残す（迷惑送信の対策の欄・時間の欄などは skip で外す。写真は FormData に文字以外で入るので残らない） */
export function saveDraft(key: string, form: HTMLFormElement | null, skip: readonly string[]) {
  if (!form) return;
  try {
    const v: Draft["v"] = {};
    new FormData(form).forEach((value, name) => {
      if (typeof value !== "string" || !value.trim() || name.startsWith("$") || skip.includes(name)) return;
      v[name] = [...(v[name] ?? []), value];
    });
    if (Object.keys(v).length) window.sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), v }));
    else window.sessionStorage.removeItem(key);
  } catch {
    // 保存できない設定のブラウザでは、何もしない
  }
}

/** 残しておいた文字（欄の名前ごと）。無い・古いときは null */
export function readDraft(key: string): Draft["v"] | null {
  try {
    const d = JSON.parse(window.sessionStorage.getItem(key) ?? "null") as Draft | null;
    if (!d) return null;
    if (Date.now() - d.at < DRAFT_MS) return d.v;
    window.sessionStorage.removeItem(key);
  } catch {
    // 読めないときは、無いものとして扱う
  }
  return null;
}

/** 残しておいた文字を、空いている欄に戻す（すでに入っている欄は変えない。state で持つ欄は skip で外す）。1つでも戻したら true */
export function restoreDraft(key: string, form: HTMLFormElement | null, skip: readonly string[] = []): boolean {
  const saved = form && readDraft(key);
  if (!form || !saved) return false;
  let restored = false;
  for (const el of Array.from(form.elements)) {
    if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)) continue;
    const values = saved[el.name];
    if (!values?.length || skip.includes(el.name)) continue;
    if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
      if (values.includes(el.value) && !el.checked) {
        el.checked = true;
        restored = true;
      }
    } else if (!el.value) {
      el.value = values[0];
      if (el.value) restored = true;
    }
  }
  return restored;
}

export function clearDraft(key: string) {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // 何もしない
  }
}

/** 画面に触れたとみなす操作 */
const TOUCHES = ["pointerdown", "touchstart", "wheel", "keydown"] as const;

/**
 * 読み直したあと、フォームが画面より上に隠れていたら、フォームの先頭へ戻す。
 * Chrome は、前の画面の位置まで動きをつけて戻す（0.8秒ほど）ので、落ち着いてから、もう一度だけ見る。
 * その前に画面に触れていたら、何もしない。
 */
export function bringFormBack(form: HTMLElement | null, top: HTMLElement | null) {
  const back = () => {
    if (form?.isConnected && form.getBoundingClientRect().bottom < 200) top?.scrollIntoView({ behavior: "instant", block: "start" });
  };
  requestAnimationFrame(back);
  const id = window.setTimeout(() => {
    off();
    back();
  }, 1200);
  const off = () => {
    window.clearTimeout(id);
    for (const t of TOUCHES) window.removeEventListener(t, off);
  };
  for (const t of TOUCHES) window.addEventListener(t, off, { passive: true });
}
