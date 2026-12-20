"use client";

import { useEffect, useRef, useState } from "react";
import { branches } from "@/data/branches";
import { contact, WHATSAPP_URL } from "@/data/contact";
import { T, useLang } from "@/components/i18n/LangProvider";
import LineLink from "@/components/i18n/LineLink";
import "./floating-contact-avoid.css";

// Step aside (fade out) whenever a button, link or form field would sit under the round button.
const AVOID = "main .btn, main a, main button, main input, main select, footer a";

const Chat = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M4 5.5h16v10H10l-4 3.5v-3.5H4z" strokeLinejoin="round" />
  </svg>
);
const Close = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
  </svg>
);

const SHORT: Record<string, string> = { "kai-richy-floresta": "Central Phuket Floresta", "richy-gold-naka": "Naka" };

/** Floating contact menu (recovered from Phase 6, rebuilt for V5). Uses only existing verified contact data. */
export default function FloatingContact() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onDown = (e: Event) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [open]);

  // Re-checked on scroll, resize, load and once web fonts have settled the layout.
  useEffect(() => {
    const el = root.current; const btn = el?.querySelector<HTMLElement>(".fc__btn");
    if (!el || !btn) return;
    const place = () => {
      if (el.dataset.open === "true") { el.classList.remove("fc--away"); return; }
      const b = btn.getBoundingClientRect(), pad = 8;
      const under = [...document.querySelectorAll<HTMLElement>(AVOID)].some((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.left < b.right + pad && r.right > b.left - pad && r.top < b.bottom + pad && r.bottom > b.top - pad;
      });
      el.classList.toggle("fc--away", under);
    };
    let raf = 0; const sched = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };
    place();
    addEventListener("scroll", sched, { passive: true }); addEventListener("resize", sched); addEventListener("load", place);
    document.fonts?.ready.then(place);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", sched); removeEventListener("resize", sched); removeEventListener("load", place); };
  }, [open]);

  const close = () => setOpen(false);
  // English pages get English labels; Thai pages keep the existing bilingual labels unchanged.
  const en = useLang().lang === "en";
  return (
    <div className="fc" ref={root} data-open={open}>
      <ul id="fc-panel" className="fc__panel" hidden={!open} aria-label={en ? "Contact options" : "ช่องทางติดต่อ / Contact"}>
        <li>
          <LineLink className="fc__item">
            <span className="fc__t"><T th="สอบถามทาง LINE" en="Enquire on LINE" /></span>
            <span className="fc__s">LINE</span>
          </LineLink>
        </li>
        {/* WhatsApp Business direct chat (owner-confirmed 2026-12-20): same item style as the other channels. */}
        <li>
          <a
            className="fc__item" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" onClick={close}
            aria-label={en ? "Chat with KAI RICHY on WhatsApp (opens in a new tab)" : "แชทกับ KAI RICHY ทาง WhatsApp (เปิดแท็บใหม่)"}
          >
            <span className="fc__t"><T th="แชททาง WhatsApp" en="Chat on WhatsApp" /></span>
            <span className="fc__s">WhatsApp Business</span>
          </a>
        </li>
        <li>
          <a className="fc__item" href={contact.facebook} target="_blank" rel="noopener noreferrer" onClick={close}>
            <span className="fc__t">Facebook</span>
            <span className="fc__s">Kai Richy</span>
          </a>
        </li>
        {branches.map((b) => (
          <li key={b.id}>
            <a className="fc__item" href={b.phoneHref} onClick={close}>
              <span className="fc__t"><T th="โทร" en="Call" /> {SHORT[b.id]}</span>
              <span className="fc__s">{b.brandName} · {b.phoneDisplay}</span>
            </a>
          </li>
        ))}
      </ul>
      <button
        type="button" className="fc__btn" aria-expanded={open} aria-controls="fc-panel"
        aria-label={en
          ? (open ? "Close contact menu" : "Open contact menu")
          : (open ? "ปิดช่องทางติดต่อ / Close contact menu" : "ช่องทางติดต่อ / Contact menu")}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <Close /> : <Chat />}
      </button>
    </div>
  );
}
