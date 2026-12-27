import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Phrase } from "@/components/ui/Phrase";
import { kyutou2027Plan as n, kyutouShoene2026 as k } from "@/data/subsidy/programs";
import { formatDateJa } from "@/lib/seo";
import { kyutouPhase, plan2027Sentence } from "@/lib/subsidy";

/**
 * 国の2027年度の補助（予算案）の案内。2026年の事業の期限が近い・終わったあとに、補助金を理由に手が止まらないように出す（2026-12-26）。
 * - 金額は「予定」。データは data/subsidy/programs.ts の kyutou2027Plan。くわしい内容は /subsidy/2027 だけが受け持つ。
 * - 問い合わせのボタンは置かない（ページの最後の案内に任せる）。
 */
export function NextYearNotice({ category, className = "" }: { category?: "ecocute" | "hybrid" | "enefarm"; className?: string }) {
  const ended = kyutouPhase() === "ended";
  return (
    <div className={`callout callout-plain ${className}`} role="note">
      <p className="font-heading font-bold text-navy-900">
        <Phrase>{`${ended ? "これからの交換に向けた" : "年明けからの交換に向けた"}、2027年度の国の補助（予算案・予定）`}</Phrase>
      </p>
      <p>
        {ended ? `${k.name}は、受付を終了しました。` : `${k.name}の交付申請は、遅くとも${formatDateJa(k.applicationDeadline)}までです。`}
        国は{formatDateJa(n.decidedOn)}に、2027年度の予算案を決めました。{plan2027Sentence(category)}国会で予算が成立することが前提で、変わることがあります。
      </p>
      <p>
        <Link href="/subsidy/2027" className="link-arrow">
          <span>
            <Phrase>2027年度の補助の予定と、いま替えるか待つかの考え方</Phrase>
          </span>
          <Icon name="arrowRight" className="size-4" />
        </Link>
      </p>
    </div>
  );
}
