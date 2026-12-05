"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { T } from "@/components/i18n/LangProvider";
import { CONSENT_OPEN_EVENT, GA_ID, isExcludedPath, readConsent, saveConsent } from "@/lib/analytics";

/** PDPA cookie notice: analytics stays off until the visitor taps Accept. Shown only when GA is configured. */
export default function ConsentBanner() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!GA_ID) return;
    if (readConsent() === null) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
  }, []);

  if (!open || !GA_ID || isExcludedPath(pathname)) return null;

  const choose = (v: "granted" | "denied") => { saveConsent(v); setOpen(false); };
  return (
    <div className="consent" role="dialog" aria-live="polite" aria-labelledby="consent-title">
      <p id="consent-title" className="consent__text">
        <T
          th="เราใช้คุกกี้วิเคราะห์ (Google Analytics) เพื่อนับจำนวนผู้เข้าชมและปรับปรุงเว็บไซต์ โดยไม่เก็บข้อมูลที่ระบุตัวตนของคุณ คุณเปลี่ยนการตั้งค่าได้ทุกเมื่อที่ท้ายหน้าเว็บ"
          en="We use analytics cookies (Google Analytics) to count visits and improve this website. We do not collect information that identifies you. You can change this at any time from the footer."
        />
      </p>
      <div className="consent__actions">
        <button type="button" className="btn btn--secondary" onClick={() => choose("denied")}><T th="ปฏิเสธ" en="Decline" /></button>
        <button type="button" className="btn btn--primary" onClick={() => choose("granted")}><T th="ยอมรับ" en="Accept" /></button>
      </div>
    </div>
  );
}
