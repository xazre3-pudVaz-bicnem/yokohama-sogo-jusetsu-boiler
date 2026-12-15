"use client";

import { useEffect } from "react";
import { takeLead, track } from "@/lib/analytics";

/**
 * 送信完了の画面（/contact/thanks）に置く。フォームから移ってきたときだけ、GA4 の generate_lead を1回送る（lib/analytics.ts の takeLead）。
 * 送るのは、どちらのフォームか（form_id）と、ご希望の給湯器の種類の短い名前（service）だけ。入力された内容は送らない。
 */
export function LeadEvent() {
  useEffect(() => {
    const lead = takeLead();
    if (lead) track("generate_lead", { form_id: lead.form_id, service: lead.service });
  }, []);
  return null;
}
