import Link from "@/components/i18n/LocalLink";
import { getBranch } from "@/data/branches";
import { photos } from "@/data/photos";
import type { Bi, ServiceCategory } from "@/data/services";
import { pawnTicket as pt } from "@/data/pawn-ticket";
import { pawnTicketEn as t } from "@/data/en-pages";
import { jsonLd, serviceLd } from "@/lib/jsonld";
import Photo from "@/components/ui/Photo";
import GreekIcon, { GreekKey } from "@/components/ui/GreekIcon";
import ServiceCategorySection from "@/components/brand/ServiceCategorySection";
import LineLink from "@/components/i18n/LineLink";
import BranchServiceCard from "@/components/brand/BranchServiceCard";

// English body of /en/pawn-ticket. Owner-approved 2026-12-18. The Thai page (src/app/(th)/pawn-ticket/page.tsx) is not
// touched: this file mirrors its structure and classes with the English copy from pawnTicketEn (src/data/en-pages.ts).
// Branches and the owner-confirmed service terms come from src/data/pawn-ticket.ts, as on the Thai page.
// The svcx component takes {th, en}; on this page both carry the English text.
const en = (text: string): Bi => ({ th: text, en: text });

const sections: ServiceCategory[] = [
  {
    id: "overview", no: "01", labelEn: "Our Service", title: en(t.overview.title), intro: en(t.overview.intro),
    groups: [{ items: t.overview.highlights.map(en) }],
  },
  {
    id: "purchase", no: "02", labelEn: "Ticket Purchase", title: en(t.purchase.title), intro: en(t.purchase.note),
    groups: t.purchase.options.map((o) => ({ title: en(o.title), items: [en(o.body)] })),
  },
  {
    id: "redemption", no: "03", labelEn: "Redemption Assistance", title: en(t.redemption.title), intro: en(t.redemption.body),
    groups: [{ items: t.redemption.conditions.map(en) }],
    callout: { title: en(t.redemption.noteTitle), body: en(t.redemption.note) },
  },
  {
    id: "assets-documents", no: "04", labelEn: "Assets, Institutions & Documents", title: en(t.assets.title), intro: en(t.assets.note),
    groups: [
      { title: en(t.assets.typesTitle), items: t.assets.types.map(en) },
      { title: en(t.assets.institutionsTitle), items: t.assets.institutions.map(en) },
      { title: en(t.assets.documentsTitle), items: t.assets.documents.map(en) },
    ],
    callout: { title: en(t.assets.maturityTitle), body: en(t.assets.maturity) },
  },
];

export default function PawnTicketEnPage() {
  const offering = pt.branchIds.map(getBranch);
  return (
    <div className="air">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceLd("pawnTicket", "Pawn Ticket Purchase and Redemption", "/en/pawn-ticket"))} />
      {/* Hero (WE BUY layout) */}
      <section className="page-hero page-hero--split wb-hero">
        <div className="container">
          <div>
            <p className="label gold"><GreekIcon name="scales" size={18} />{pt.subtitle}</p>
            <p className="wb-hero__title wb-hero__display" aria-hidden="true">PAWN TICKET</p>
            <h1 className="wb-hero__th wb-hero__h1">{t.title}</h1>
            <p className="reading lead">{t.lead}</p>
            <div className="inquiry">
              <LineLink className="btn btn--primary">{t.ctaLine}</LineLink>
              {offering.map((b) => (
                <a key={b.id} className="btn btn--secondary" href={b.phoneHref}>{t.callPrefix} {b.brandName}</a>
              ))}
            </div>
          </div>
          <div className="page-hero__media frame-offset wb-hero__media">
            <Photo photo={photos["D7C57040"]} ratio="1 / 1" priority sizes="(min-width:1024px) 28vw, 80vw" focus="center 60%" />
          </div>
        </div>
      </section>
      <GreekKey />

      {sections.map((c, i) => <ServiceCategorySection key={c.id} c={c} dark={i % 2 === 1} />)}

      {/* Steps (ivory here because section 04 above is dark) */}
      <section className="section section--ivory">
        <div className="container">
          <header className="shead">
            <p className="label shead__label"><GreekIcon name="laurel" size={18} />How It Works</p>
            <h2>{t.stepsH2}</h2>
          </header>
          <ol className="steps">
            {t.steps.map((s, i) => (
              <li key={s.title} className="step">
                <span className="step__no en">{String(i + 1).padStart(2, "0")}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Branches: both offer the service */}
      <section className="section section--white" aria-labelledby="pt-branch">
        <div className="container">
          <p className="label">Branch</p>
          <h2 id="pt-branch" className="ab-h2">{t.branchH2}</h2>
          <span className="eyebrow-rule" />
          <div className="contact-grid" style={{ marginTop: "var(--sp-5)" }}>
            {offering.map((b) => <BranchServiceCard key={b.id} branch={b} service="pawnTicket" lang="en" />)}
          </div>
          <p style={{ marginTop: "var(--sp-5)" }}>
            <Link className="link-gold" href="/locations">{t.locationsLink}</Link>
          </p>
          <p className="note"><strong>{t.termsLabel}</strong> {t.disclaimer}</p>
        </div>
      </section>
    </div>
  );
}
