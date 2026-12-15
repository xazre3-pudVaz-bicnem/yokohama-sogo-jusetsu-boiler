import type { CompetitorObservation } from "./types";

/**
 * 競合の掲載価格の記録（公開のページで確かめた事実だけ）。
 * - 1件＝1社・1型番・1回の調査。同じ会社を、日付を変えてもう一度調べたときは、行を足す（古い行は残す＝変更の履歴）。
 * - comparable: true にできるのは、型番が完全に同じ・工事費込み・税込・撤去処分込み・補助金を引く前・横浜市で工事できる、のすべてを満たすものだけ。
 *   満たさないものも、理由（reason）をつけて残す（同じ会社を何度も調べ直さないため）。
 * - ページの文章は写さない。価格・含むもの・調べた日・URL だけ。
 * - 2026-12-15 の調査の方法と、調べた会社の一覧は docs/seo-growth/pricing/README.md。
 */
export const competitorObservations: CompetitorObservation[] = [];
