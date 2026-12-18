import Link from "@/components/i18n/LocalLink";
import { jsonLd, serviceLd } from "@/lib/jsonld";
import type { Lang } from "@/components/i18n/LangProvider";
import { getBranch } from "@/data/branches";
import { photos } from "@/data/photos";
import type { Bi, ServiceCategory } from "@/data/services";
import { consignment as cn } from "@/data/consignment";
import { consignmentEn as ce } from "@/data/en-pages";
import Photo from "@/components/ui/Photo";
import Icon from "@/components/ui/Icon";
import GreekIcon, { GreekKey } from "@/components/ui/GreekIcon";
import ServiceCategorySection from "@/components/brand/ServiceCategorySection";
import LineLink from "@/components/i18n/LineLink";
import BranchServiceCard from "@/components/brand/BranchServiceCard";

// Consignment page body (รับฝากขาย), shared by /services/consignment (Thai) and /en/services/consignment (English).
// Both branches, owner-confirmed terms 2026-12-08. Same building blocks as the pawn ticket page (split hero, GreekKey,
// numbered svcx section, steps, branch cards). Icons stand in for product photos until real ones exist; the hero photo
// is the real Floresta counter. No structured data: no rating, price or offer.
// Thai copy and terms: src/data/consignment.ts. English copy: consignmentEn in src/data/en-pages.ts.
// The route files import services.css (same CSS order as before).
const bi = (th: string, en: string): Bi => ({ th, en });

const terms: ServiceCategory = {
  id: "terms", no: "02", labelEn: "Monthly Contract", title: bi("เงื่อนไขสัญญารายเดือน", ce.terms.title), intro: bi(cn.terms.intro, ce.terms.intro),
  groups: [
    { title: bi("ระยะเวลาสัญญา", ce.terms.contractTitle), items: cn.terms.contract.map((t, i) => bi(t, ce.terms.contract[i])) },
    { title: bi("ค่าบริการและการรับเงิน", ce.terms.paymentTitle), items: cn.terms.payment.map((t, i) => bi(t, ce.terms.payment[i])) },
    { title: bi("เอกสารที่ต้องใช้", ce.terms.documentsTitle), items: cn.terms.documents.map((t, i) => bi(t, ce.terms.documents[i])) },
  ],
};

export default function ConsignmentPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const offering = cn.branchIds.map(getBranch);
  const steps = en ? ce.steps : cn.steps;
  const highlights = en ? ce.highlights : cn.highlights;
  return (
    <div className="air lux-ed--svc">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceLd("consignment", en ? "Consign Gold, Diamonds & Luxury Watches" : "รับฝากขายทองคำ เพชร และนาฬิกา Rolex", en ? "/en/services/consignment" : "/services/consignment"))} />
      {/* Hero (pawn ticket / WE BUY layout) */}
      <section className="page-hero page-hero--split wb-hero">
        <div className="container">
          <div>
            <p className="label gold"><GreekIcon name="scales" size={18} />{cn.subtitle}</p>
            <p className="wb-hero__title wb-hero__display cn-hero-display" aria-hidden="true">CONSIGNMENT</p>
            <h1 className="wb-hero__th wb-hero__h1 cn-hero-h1">{en ? ce.h1 : cn.title}</h1>
            <p className="reading lead">{en ? ce.lead : cn.lead}</p>
            <div className="inquiry">
              <LineLink className="btn btn--primary">{en ? ce.ctaLine : "สอบถามทาง LINE"}</LineLink>
              {offering.map((b) => (
                <a key={b.id} className="btn btn--secondary" href={b.phoneHref}>{en ? `${ce.call} ${b.brandName}` : <>โทร {b.brandName}</>}</a>
              ))}
            </div>
          </div>
          <div className="page-hero__media frame-offset wb-hero__media">
            <Photo photo={photos["CEBE7D37"]} ratio={`${photos["CEBE7D37"].width} / ${photos["CEBE7D37"].height}`} priority sizes="(min-width:1024px) 28vw, 80vw" focus="center 55%" />
          </div>
        </div>
      </section>
      <GreekKey />

      {/* 01 Accepted items: editorial spec cards (gold + diamond paired, watches featured; icons, no product photos yet) */}
      <section id="assets" className="section svcx section--ivory svcx--light" aria-labelledby="assets-h">
        <div className="container svcx__grid">
          <header className="svcx__head">
            <span className="svcx__no en" aria-hidden="true">01</span>
            <p className="svcx__eyebrow en">What We Accept</p>
            <h2 id="assets-h" className="svcx__title">{en ? ce.assetsH2 : "ทรัพย์สินที่รับฝากขาย"}</h2>
            <span className="eyebrow-rule" />
            <p className="svcx__intro">{en ? ce.assetsIntro : cn.assetsIntro}</p>
          </header>
          <div className="svcx__body">
            <ul className="cn-assets">
              {cn.assets.map((a, ai) => {
                const rows = en ? ce.assets[ai].rows : a.rows;
                return (
                  <li key={a.en} className={"featured" in a ? "cn-asset cn-asset--featured" : "cn-asset"}>
                    <div className="cn-asset__head">
                      <span className="cn-asset__ring" aria-hidden="true"><Icon name={a.icon} size={26} /></span>
                      <div>
                        <h3 className="cn-asset__th">{en ? ce.assets[ai].title : a.th}</h3>
                        {/* English pages: the heading is already English, so the small English line is not repeated. */}
                        {!en && <p className="cn-asset__en en">{a.en}</p>}
                      </div>
                      <span className="cn-asset__no en" aria-hidden="true">{a.no}</span>
                    </div>
                    <dl className="cn-asset__spec">
                      {rows.map((r) => (
                        <div key={r.k}><dt>{r.k}</dt><dd>{r.v}</dd></div>
                      ))}
                    </dl>
                  </li>
                );
              })}
            </ul>
            <p className="cn-not"><span aria-hidden="true">✕</span> {en ? ce.notAccepted : cn.notAccepted}</p>
            <div className="cn-highlights">
              <ul>{highlights.map((h) => <li key={h}>{h}</li>)}</ul>
              <div className="inquiry">
                <LineLink className="btn btn--primary">{en ? ce.ctaLine : "สอบถามทาง LINE"}</LineLink>
                <a className="link-gold" href="#steps">{en ? ce.stepsLink : "ดูขั้นตอนการใช้บริการ"}</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 Monthly contract terms (owner-confirmed wording; no amounts or rates) */}
      <ServiceCategorySection c={terms} dark />

      {/* Steps */}
      <section id="steps" className="section section--ivory">
        <div className="container">
          <header className="shead">
            <p className="label shead__label"><GreekIcon name="laurel" size={18} />How It Works</p>
            <h2>{en ? ce.stepsH2 : "ขั้นตอนการใช้บริการ"}</h2>
          </header>
          <ol className="steps">
            {steps.map((s, i) => (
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
      <section className="section section--white" aria-labelledby="cn-branch" id="branches">
        <div className="container">
          <p className="label">{en ? ce.branchLabel : "Branch"}</p>
          <h2 id="cn-branch" className="ab-h2">{en ? ce.branchH2 : "ให้บริการทั้งสองสาขา"}</h2>
          <span className="eyebrow-rule" />
          <div className="contact-grid" style={{ marginTop: "var(--sp-5)" }}>
            {offering.map((b) => <BranchServiceCard key={b.id} branch={b} service="consignment" lang={lang} />)}
          </div>
          <p style={{ marginTop: "var(--sp-5)" }}>
            <Link className="link-gold" href="/locations">{en ? ce.branchesLink : "ที่อยู่ เวลาเปิดทำการ และแผนที่ของทั้งสองสาขา"}</Link>
          </p>
          <p className="note"><strong>{en ? ce.noteLabel : "เงื่อนไขการให้บริการ:"}</strong> {en ? ce.disclaimer : cn.disclaimer}</p>
        </div>
      </section>
    </div>
  );
}
