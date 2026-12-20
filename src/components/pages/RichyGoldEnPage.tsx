import type { ReactNode } from "react";
import Link from "@/components/i18n/LocalLink";
import { branches, getBranch } from "@/data/branches";
import { jsonLd, branchLd, breadcrumbLd } from "@/lib/jsonld";
import { photos } from "@/data/photos";
import { richyGoldEn as t } from "@/data/en-pages";
import Photo from "@/components/ui/Photo";
import GreekIcon, { GreekKey } from "@/components/ui/GreekIcon";
import BranchCard from "@/components/brand/BranchCard";
import GoldPrice from "@/components/brand/GoldPrice";
import { getGold } from "@/lib/gold";
import ContactCta from "@/components/brand/ContactCta";
import LineLink from "@/components/i18n/LineLink";

// English body of /en/richy-gold. Owner-approved 2026-12-18. The Thai page (src/app/(th)/richy-gold/page.tsx) is not
// touched: this file mirrors its structure and classes with the English copy from richyGoldEn (src/data/en-pages.ts).
// Branch card, gold price, contact block, photo captions and the LINE button are the bilingual components already used
// by the other English pages.

/* Decorative line icons (24px grid, currentColor), same set as the Thai page. */
type IconName = "bar" | "ring" | "flame" | "refine" | "scan" | "pin" | "diamond" | "shield" | "ticket";
const PATHS: Record<IconName, ReactNode> = {
  bar: (<><path d="M3.5 17.5 6 10h12l2.5 7.5z" /><path d="M8.5 10 7.5 6.5h9L15.5 10" /></>),
  ring: (<><circle cx="12" cy="15" r="5.5" /><path d="M9.5 6.5 12 3l2.5 3.5L12 10z" /></>),
  flame: (<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.3 1.2.9 2 1.7 2.4C10.5 8.5 11 6 12 3z" />),
  refine: (<><path d="M12 3c3 4 5.5 6.6 5.5 10a5.5 5.5 0 0 1-11 0C6.5 9.6 9 7 12 3z" /><path d="M9.5 14a2.6 2.6 0 0 0 2 2.4" /></>),
  scan: (<><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /><path d="m8 10.5 1.8 1.8L13 9" /></>),
  pin: (<><path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0C5.5 15.4 12 21 12 21z" /><circle cx="12" cy="10" r="2.3" /></>),
  diamond: (<path d="M6 3h12l4 6-10 12L2 9zM2 9h20M9 3 7 9l5 12 5-12-2-6" />),
  shield: (<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5" />),
  ticket: (<><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" /><path d="M15 7v10" strokeDasharray="1.5 2" /></>),
};
function Icon({ name, size = 30 }: { name: IconName; size?: number }) {
  return (
    <svg className="greek-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>
  );
}

/** Section header: gold eyebrow, headline, italic line. */
function Head({ icon, label, title, lead }: { icon: ReactNode; label: string; title: string; lead?: string }) {
  return (
    <header className="shead">
      <p className="label shead__label">{icon}{label}</p>
      <h2>{title}</h2>
      {lead && <p className="reading lead" style={{ fontStyle: "italic", marginTop: 4 }}>{lead}</p>}
    </header>
  );
}

const reasonIcons: ReactNode[] = [
  <GreekIcon key="0" name="scales" size={26} />,
  <Icon key="1" name="scan" size={26} />,
  <GreekIcon key="2" name="column" size={26} />,
  <Icon key="3" name="bar" size={26} />,
  <Icon key="4" name="pin" size={26} />,
];

const gallery = ["4329AD16", "84B55986", "D7C57040", "XRAY"] as const;

export default async function RichyGoldEnPage() {
  // P1 gold price SSR: null on failure or timeout, then the client loads it as before.
  const gold = await getGold();
  const naka = branches.filter((b) => b.services.goldMelting);
  const ld = [
    branchLd(getBranch("richy-gold-naka"), "/en/richy-gold", t.schemaDescription, "en"),
    breadcrumbLd([{ name: t.crumbs.home, path: "/en" }, { name: t.crumbs.page, path: "/en/richy-gold" }]),
  ];
  return (
    <div className="air">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      {/* Hero */}
      <section className="page-hero page-hero--split wb-hero">
        <div className="container">
          <div>
            <p className="label gold"><GreekIcon name="wreath" size={18} />RICHY GOLD · by KAI RICHY</p>
            <h1>{t.h1}</h1>
            <p className="reading lead">{t.lead}</p>
            <p className="reading lead">{t.sellLead} <Link className="link-gold" href="/we-buy">{t.sellLink}</Link>.</p>
            <div className="inquiry">
              <LineLink className="btn btn--primary">{t.ctaLine}</LineLink>
              <Link className="btn btn--secondary" href="/contact">{t.ctaContact}</Link>
            </div>
          </div>
          <div className="page-hero__media frame-offset wb-hero__media">
            <Photo photo={photos["4329AD16"]} ratio="4 / 3" priority sizes="(min-width:1024px) 40vw, 90vw" />
          </div>
        </div>
      </section>
      <GreekKey />

      {/* Services */}
      <section className="section section--ivory" id="services">
        <div className="container">
          <Head icon={<GreekIcon name="laurel" size={18} />} label="Our Services" title={t.servicesH2} lead="Fair prices and precise testing for every gold need" />
          <ul className="svc">
            {t.services.map((s) => (
              <li key={s.title} className="svc__item">
                <span className="svc__no"><Icon name={s.icon as IconName} /></span>
                <div>
                  <span className="svc__th">{s.title}</span>
                  <p style={{ margin: "8px 0 2px" }}>{s.body}</p>
                  {s.href && <p style={{ margin: "8px 0 0" }}><Link className="link-gold" href={s.href}>{s.link}</Link></p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <GreekKey />

      {/* Why */}
      <section className="section section--forest" id="why">
        <div className="container">
          <Head icon={<GreekIcon name="column" size={18} />} label="Why RICHY GOLD" title={t.whyH2} lead="Trust, built on transparent pricing and precise testing" />
          <ul className="dlist">
            {t.reasons.map((r, i) => (
              <li key={i} style={{ gridTemplateColumns: "44px 1fr" }}>
                <span className="dlist__no">{reasonIcons[i]}</span>
                <span><span className="dlist__th">{r}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Live reference price (fetches /api/gold; nothing hard-coded) */}
      <GoldPrice variant="home" initialData={gold.ok ? gold.data : null} />

      {/* Gallery: owner-approved photos only */}
      <section className="section section--white" id="gallery">
        <div className="container">
          <Head icon={<GreekIcon name="wreath" size={18} />} label="Gallery" title={t.galleryH2} lead="A glimpse inside our branch" />
          <div style={{ display: "grid", gap: "var(--sp-4)", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
            {gallery.map((k) => (
              <Photo key={k} photo={photos[k]} ratio="4 / 3" sizes="(min-width:1024px) 25vw, 90vw" />
            ))}
          </div>
        </div>
      </section>

      {/* Branch that offers melting */}
      <section className="section section--ivory" id="branch">
        <div className="container">
          <Head icon={<GreekIcon name="scales" size={18} />} label="Branch" title={t.branchH2} lead={t.branchLead} />
          <div className="contact-grid contact-grid--single">
            {naka.map((b) => <BranchCard key={b.id} branch={b} cover={photos["636A36E8"]} />)}
          </div>
        </div>
      </section>

      <ContactCta />
    </div>
  );
}
