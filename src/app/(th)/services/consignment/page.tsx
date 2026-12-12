import type { Metadata } from "next";
import Link from "next/link";
import { getBranch } from "@/data/branches";
import { photos } from "@/data/photos";
import type { Bi, ServiceCategory } from "@/data/services";
import { consignment as cn } from "@/data/consignment";
import { pageSocial } from "@/lib/seo";
import Photo from "@/components/ui/Photo";
import Icon from "@/components/ui/Icon";
import GreekIcon, { GreekKey } from "@/components/ui/GreekIcon";
import ServiceCategorySection from "@/components/brand/ServiceCategorySection";
import LineLink from "@/components/i18n/LineLink";
import BranchServiceCard from "@/components/brand/BranchServiceCard";
import "../../../services.css";

// รับฝากขาย (consignment): both branches, owner-confirmed terms 2026-12-08 (Thai page; no English version yet).
// Same building blocks as the pawn ticket page (split hero, GreekKey, numbered svcx section, steps, branch cards).
// Icons stand in for product photos until real ones exist; the hero photo is the real Floresta counter.
// No structured data: no rating, price or offer. Copy and terms live in src/data/consignment.ts.
const pageTitle = { absolute: cn.seo.title };
const pageDescription = cn.seo.description;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...pageSocial(cn.path, { title: pageTitle, description: pageDescription }),
};

// Thai-only page: the svcx component takes {th, en}; both carry the Thai text.
const th = (t: string): Bi => ({ th: t, en: t });

const terms: ServiceCategory = {
  id: "terms", no: "02", labelEn: "Monthly Contract", title: th("เงื่อนไขสัญญารายเดือน"), intro: th(cn.terms.intro),
  groups: [
    { title: th("ระยะเวลาสัญญา"), items: cn.terms.contract.map(th) },
    { title: th("ค่าบริการและการรับเงิน"), items: cn.terms.payment.map(th) },
    { title: th("เอกสารที่ต้องใช้"), items: cn.terms.documents.map(th) },
  ],
};

export default function ConsignmentPage() {
  const offering = cn.branchIds.map(getBranch);
  return (
    <div className="air lux-ed--svc">
      {/* Hero (pawn ticket / WE BUY layout) */}
      <section className="page-hero page-hero--split wb-hero">
        <div className="container">
          <div>
            <p className="label gold"><GreekIcon name="scales" size={18} />{cn.subtitle}</p>
            <p className="wb-hero__title wb-hero__display cn-hero-display" aria-hidden="true">CONSIGNMENT</p>
            <h1 className="wb-hero__th wb-hero__h1 cn-hero-h1">{cn.title}</h1>
            <p className="reading lead">{cn.lead}</p>
            <div className="inquiry">
              <LineLink className="btn btn--primary">สอบถามทาง LINE</LineLink>
              {offering.map((b) => (
                <a key={b.id} className="btn btn--secondary" href={b.phoneHref}>โทร {b.brandName}</a>
              ))}
            </div>
          </div>
          <div className="page-hero__media frame-offset wb-hero__media">
            <Photo photo={photos["CEBE7D37"]} ratio={`${photos["CEBE7D37"].width} / ${photos["CEBE7D37"].height}`} priority sizes="(min-width:1024px) 28vw, 80vw" focus="center 55%" />
          </div>
        </div>
      </section>
      <GreekKey />

      {/* 01 Accepted items: editorial spec cards (gold + diamond paired, Rolex featured; icons, no product photos yet) */}
      <section id="assets" className="section svcx section--ivory svcx--light" aria-labelledby="assets-h">
        <div className="container svcx__grid">
          <header className="svcx__head">
            <span className="svcx__no en" aria-hidden="true">01</span>
            <p className="svcx__eyebrow en">What We Accept</p>
            <h2 id="assets-h" className="svcx__title">ทรัพย์สินที่รับฝากขาย</h2>
            <span className="eyebrow-rule" />
            <p className="svcx__intro">{cn.assetsIntro}</p>
          </header>
          <div className="svcx__body">
            <ul className="cn-assets">
              {cn.assets.map((a) => (
                <li key={a.en} className={"featured" in a ? "cn-asset cn-asset--featured" : "cn-asset"}>
                  <div className="cn-asset__head">
                    <span className="cn-asset__ring" aria-hidden="true"><Icon name={a.icon} size={26} /></span>
                    <div>
                      <h3 className="cn-asset__th">{a.th}</h3>
                      <p className="cn-asset__en en">{a.en}</p>
                    </div>
                    <span className="cn-asset__no en" aria-hidden="true">{a.no}</span>
                  </div>
                  <dl className="cn-asset__spec">
                    {a.rows.map((r) => (
                      <div key={r.k}><dt>{r.k}</dt><dd>{r.v}</dd></div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
            <p className="cn-not"><span aria-hidden="true">✕</span> {cn.notAccepted}</p>
            <div className="cn-highlights">
              <ul>{cn.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
              <div className="inquiry">
                <LineLink className="btn btn--primary">สอบถามทาง LINE</LineLink>
                <a className="link-gold" href="#steps">ดูขั้นตอนการใช้บริการ</a>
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
            <h2>ขั้นตอนการใช้บริการ</h2>
          </header>
          <ol className="steps">
            {cn.steps.map((s, i) => (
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
          <p className="label">Branch</p>
          <h2 id="cn-branch" className="ab-h2">ให้บริการทั้งสองสาขา</h2>
          <span className="eyebrow-rule" />
          <div className="contact-grid" style={{ marginTop: "var(--sp-5)" }}>
            {offering.map((b) => <BranchServiceCard key={b.id} branch={b} service="consignment" />)}
          </div>
          <p style={{ marginTop: "var(--sp-5)" }}>
            <Link className="link-gold" href="/locations">ที่อยู่ เวลาเปิดทำการ และแผนที่ของทั้งสองสาขา</Link>
          </p>
          <p className="note"><strong>เงื่อนไขการให้บริการ:</strong> {cn.disclaimer}</p>
        </div>
      </section>
    </div>
  );
}
