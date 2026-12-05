import GreekIcon from "@/components/ui/GreekIcon";
import { jsonLd } from "@/lib/jsonld";

export interface FaqItem { q: string; a: string[] }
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
export default function FaqSection({ groups, title = "คำถามที่พบบ่อย", intro, tone = "ivory" }: {
  groups: FaqGroup[]; title?: string; intro?: string; tone?: "ivory" | "white";
}) {
  return (
    <section className={`section section--${tone}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqLd(groups))} />
      <div className="container">
        <div className="faq-layout">
          <header className="faq-aside shead">
            <p className="label shead__label"><GreekIcon name="column" size={18} />FAQ</p>
            <h2>{title}</h2>
            {intro && <p>{intro}</p>}
          </header>
          <div>
            {groups.map((g, gi) => (
              <div key={g.title ?? gi} className="faq-group">
                {g.title && <h3 className="faq-group__title">{g.title}</h3>}
                <div className="faq">
                  {g.items.map((it) => (
                    <details key={it.q} className="faq__item">
                      <summary>{it.q}</summary>
                      <div className="faq__a">{it.a.map((p, i) => <p key={i}>{p}</p>)}</div>
                    </details>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
