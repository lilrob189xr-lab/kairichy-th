import Link from "next/link";
import { T } from "@/components/i18n/LangProvider";

export interface NavTarget { slug: string; title: string }

/** Back to the catalog (same category when known) and previous / next product.
 *  `lang="en"` (English product pages): links go to /en/products/<slug>. Thai pages pass no `lang` and render as before. */
export default function ProductNav({ prev, next, backHref, lang }: { prev?: NavTarget; next?: NavTarget; backHref: string; lang?: "en" }) {
  const base = lang === "en" ? "/en/products" : "/products";
  return (
    // "Browse pieces": approved by the owner 2026-12-17 (E-11)
    <nav className="pnav" aria-label={lang === "en" ? "Browse pieces" : "เลื่อนดูสินค้า"}>
      {prev ? <Link href={`${base}/${prev.slug}`} className="pnav__item"><span className="label"><T th="ก่อนหน้า" en="Previous" /></span><span>{prev.title}</span></Link> : <span />}
      <Link href={backHref} className="btn btn--secondary"><T th="กลับไปหน้าสินค้า" en="Back to the collection" /></Link>
      {next ? <Link href={`${base}/${next.slug}`} className="pnav__item pnav__item--next"><span className="label"><T th="ถัดไป" en="Next" /></span><span>{next.title}</span></Link> : <span />}
    </nav>
  );
}
