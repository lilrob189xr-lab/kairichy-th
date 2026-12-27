"use client";

import type { ReactNode } from "react";
import { contact } from "@/data/contact";
import { useLang, type Lang } from "./LangProvider";

/** The product a LINE enquiry is about: its name and its full page address. */
export type LineProduct = { name: string; url: string };

const GREETING = {
  th: "สวัสดีครับ สนใจสอบถามสินค้าและบริการของ KAI RICHY ครับ",
  en: "Hello, I’d like to ask about your products and services at KAI RICHY.",
} as const;
const COPIED = {
  th: "คัดลอกข้อความแล้ว วางในแชท LINE ได้เลย",
  en: "Message copied, paste it in the LINE chat",
} as const;
const COPIED_PRODUCT = {
  th: "คัดลอกชื่อสินค้าแล้ว วางในแชท LINE ได้เลย",
  en: "Product details copied, paste them in the LINE chat",
} as const;

/** On a product page the message names the piece and links to it, so the shop knows which one the customer means. */
const productMessage = (lang: Lang, p: LineProduct) =>
  lang === "en"
    ? `Hello, I’m interested in this piece: ${p.name}\n${p.url}`
    : `สวัสดีครับ สนใจสินค้าชิ้นนี้ครับ: ${p.name}\n${p.url}`;

/** LINE link. The LINE URL cannot pre-fill a message, so tapping copies a short message to paste in the chat. */
export default function LineLink({
  className, children, tabIndex, product, message, gaEvent,
}: { className?: string; children: ReactNode; tabIndex?: number; product?: LineProduct; message?: string; gaEvent?: string }) {
  const { lang, notify } = useLang();
  const onClick = () => {
    const text = message ?? (product ? productMessage(lang, product) : GREETING[lang]);
    const done = product ? COPIED_PRODUCT[lang] : COPIED[lang];
    try {
      navigator.clipboard?.writeText(text).then(() => notify(done), () => {});
    } catch {}
  };
  return (
    <a className={className} href={contact.line.url} target="_blank" rel="noopener noreferrer" tabIndex={tabIndex} onClick={onClick} data-ga-event={gaEvent}>
      {children}
    </a>
  );
}
