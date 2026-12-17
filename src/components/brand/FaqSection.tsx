import GreekIcon from "@/components/ui/GreekIcon";
import { jsonLd } from "@/lib/jsonld";
import LineLink from "@/components/i18n/LineLink";
import { T } from "@/components/i18n/LangProvider";
import Link from "@/components/i18n/LocalLink";

/** `link`: optional related internal link shown after the answer (used by the English pages). */
export interface FaqItem { q: string; a: string[]; link?: { href: string; label: string } }
export interface FaqGroup { title?: string; items: FaqItem[] }

/** FAQPage structured data: the same questions and answers the page shows, nothing more. */
export const faqLd = (groups: FaqGroup[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: groups.flatMap((g) => g.items).map((it) => ({
    "@type": "Question",
    name: it.q,
    acceptedAnswer: { "@type": "Answer", text: it.a.join(" ") },
  })),
});

/** The site's FAQ block (aside heading + grouped <details>), with its FAQPage JSON-LD. */
/** `lang`: English pages pass "en" so the question count reads "4 questions" (Thai keeps the two-digit "04"). */
export default function FaqSection({ groups, title = "คำถามที่พบบ่อย", intro, tone = "ivory", lang = "th" }: {
  groups: FaqGroup[]; title?: string; intro?: string; tone?: "ivory" | "white"; lang?: "th" | "en";
}) {
  let n = 0;
  const total = groups.reduce((sum, g) => sum + g.items.length, 0);
  return (
    <section className={`section section--${tone} faqx`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqLd(groups))} />
      <div className="container">
        <div className="faq-layout">
          <header className="faq-aside shead">
            <p className="label shead__label"><GreekIcon name="column" size={18} />FAQ</p>
            <h2>{title}</h2>
            {intro && <p>{intro}</p>}
            <p className="faqx__count"><span className="en">{lang === "en" ? String(total) : String(total).padStart(2, "0")}</span> <T th="คำถาม" en="questions" /></p>
            <div className="faqx__help">
              <p className="faqx__help-title"><T th="ไม่พบคำตอบที่ต้องการ?" en="Can’t find your answer?" /></p>
              <p className="faqx__help-text"><T th="ส่งรูปหรือรายละเอียดมาถามทาง LINE หรือโทรหาสาขาได้โดยตรง" en="Send us photos or details on LINE, or call a branch directly." /></p>
              <div className="faqx__help-actions">
                <LineLink className="btn btn--primary"><T th="ถามทาง LINE" en="Ask on LINE" /></LineLink>
                <Link className="btn btn--secondary" href="/locations"><T th="โทรหาสาขา" en="Call a branch" /></Link>
              </div>
            </div>
          </header>
          <div>
            {groups.map((g, gi) => (
              <div key={g.title ?? gi} className="faq-group">
                {g.title && <h3 className="faq-group__title">{g.title}</h3>}
                <div className="faq faqx__list">
                  {g.items.map((it) => {
                    n += 1;
                    return (
                      <details key={it.q} className="faq__item faqx__item">
                        <summary>
                          <span className="faqx__no en" aria-hidden="true">{String(n).padStart(2, "0")}</span>
                          <span className="faqx__q">{it.q}</span>
                          <span className="faqx__icon" aria-hidden="true" />
                        </summary>
                        <div className="faq__a faqx__a">
                          {it.a.map((p, i) => <p key={i}>{p}</p>)}
                          {it.link && <p><Link className="link-gold" href={it.link.href}>{it.link.label}</Link></p>}
                        </div>
                      </details>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
