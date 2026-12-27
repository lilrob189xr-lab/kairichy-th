"use client";

import { useLang } from "@/components/i18n/LangProvider";
import { SELL_MESSAGE } from "@/lib/sell-message";

/** Home hero (Thai): the sample seller message and a button that copies it, closed until tapped. */
export default function SellMessage() {
  const { notify } = useLang();
  const failed = () => notify("คัดลอกไม่สำเร็จ กรุณากดค้างที่ข้อความเพื่อคัดลอก");
  const copy = () => {
    if (!navigator.clipboard) return failed();
    navigator.clipboard.writeText(SELL_MESSAGE).then(() => notify("คัดลอกข้อความแล้ว วางในแชท LINE ได้เลย"), failed);
  };
  return (
    <details className="lux-hero__sample">
      <summary>ดูข้อความส่งประเมิน</summary>
      <p className="lux-hero__sample-text">{SELL_MESSAGE}</p>
      <button type="button" className="btn btn--secondary lux-hero__copy" onClick={copy}>คัดลอกข้อความส่งประเมิน</button>
    </details>
  );
}
