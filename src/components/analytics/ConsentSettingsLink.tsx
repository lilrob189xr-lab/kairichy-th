"use client";

import { T } from "@/components/i18n/LangProvider";
import { CONSENT_OPEN_EVENT, GA_ID } from "@/lib/analytics";

/** Footer link that reopens the cookie banner so visitors can withdraw or give consent. */
export default function ConsentSettingsLink() {
  if (!GA_ID) return null;
  return (
    <button type="button" className="consent-link" onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}>
      <T th="ตั้งค่าคุกกี้" en="Cookie settings" />
    </button>
  );
}
