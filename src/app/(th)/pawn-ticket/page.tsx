import type { Metadata } from "next";
import Link from "next/link";
import { getBranch } from "@/data/branches";
import { photos } from "@/data/photos";
import type { Bi, ServiceCategory } from "@/data/services";
import { pawnTicket as pt } from "@/data/pawn-ticket";
import { jsonLd, serviceLd } from "@/lib/jsonld";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import Photo from "@/components/ui/Photo";
import GreekIcon, { GreekKey } from "@/components/ui/GreekIcon";
import ServiceCategorySection from "@/components/brand/ServiceCategorySection";
import LineLink from "@/components/i18n/LineLink";
import BranchServiceCard from "@/components/brand/BranchServiceCard";

// รับซื้อและไถ่ถอนตั๋วจำนำ: both branches, owner-confirmed 2026-12-08 (Thai page; no English version yet).
// Same building blocks as the WE BUY page (split hero, GreekKey, numbered svcx sections, steps) so the page reads as
// part of the site. Copy is owner-approved (src/data/pawn-ticket.ts). No structured data: no rating, price or offer.
const pageTitle = { absolute: "รับซื้อและไถ่ถอนตั๋วจำนำ ภูเก็ต | KAI RICHY และ RICHY GOLD" };
const pageDescription =
  "รับพิจารณาซื้อตั๋วจำนำและรับดำเนินการไถ่ถอนทองคำ เพชร เครื่องประดับ และทรัพย์สินมีค่า ทั้งสองสาขาในภูเก็ต: KAI RICHY เซ็นทรัล ภูเก็ต ฟลอเรสต้า และ RICHY GOLD ตลาดท้ายรถนาคา";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages(pt.path, pageSocial(pt.path, { title: pageTitle, description: pageDescription })),
};

// Thai-only page: the svcx component takes {th, en}; both carry the Thai text.
const th = (t: string): Bi => ({ th: t, en: t });

const sections: ServiceCategory[] = [
  {
    id: "overview", no: "01", labelEn: "Our Service", title: th("ภาพรวมบริการ"), intro: th(pt.intro),
    groups: [{ items: pt.highlights.map(th) }],
  },
  {
    id: "purchase", no: "02", labelEn: "Ticket Purchase", title: th("รับพิจารณาซื้อตั๋วจำนำ"), intro: th(pt.purchaseNote),
    groups: pt.purchase.map((p, i) => ({ title: th(`รูปแบบที่ ${i + 1} · ${p.title}`), items: [th(p.body)] })),
  },
  {
    id: "redemption", no: "03", labelEn: "Redemption Assistance", title: th("รับดำเนินการไถ่ถอนแทนลูกค้า"), intro: th(pt.redemption.body),
    groups: [{ items: pt.redemption.conditions.map(th) }],
    callout: { title: th("ข้อควรทราบ"), body: th(pt.redemption.note) },
  },
  {
    id: "assets-documents", no: "04", labelEn: "Assets, Institutions & Documents", title: th("ทรัพย์สิน สถาบัน และเอกสาร"), intro: th(pt.assetsNote),
    groups: [
      { title: th("ประเภททรัพย์สิน"), items: pt.assets.map((a) => th(a.th)) },
      { title: th("ตั๋วและเอกสารจาก"), items: pt.institutions.map((x) => th(`${x.th}: ${x.detail}`)) },
      { title: th("เอกสารที่ควรเตรียม"), items: pt.preparation.map(th) },
    ],
    callout: { title: th("ตั๋วครบกำหนดและเลยกำหนด"), body: th(`${pt.maturity} ${pt.maturityNote}`) },
  },
];

export default function PawnTicketPage() {
  const offering = pt.branchIds.map(getBranch);
  return (
    <div className="air">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceLd("pawnTicket", "รับซื้อและไถ่ถอนตั๋วจำนำ", "/pawn-ticket"))} />
      {/* Hero (WE BUY layout) */}
      <section className="page-hero page-hero--split wb-hero">
        <div className="container">
          <div>
            <p className="label gold"><GreekIcon name="scales" size={18} />{pt.subtitle}</p>
            <p className="wb-hero__title wb-hero__display" aria-hidden="true">PAWN TICKET</p>
            <h1 className="wb-hero__th wb-hero__h1">{pt.title}</h1>
            <p className="reading lead">{pt.lead}</p>
            <div className="inquiry">
              <LineLink className="btn btn--primary">สอบถามทาง LINE</LineLink>
              {offering.map((b) => (
                <a key={b.id} className="btn btn--secondary" href={b.phoneHref}>โทร {b.brandName}</a>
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

      {/* Steps (WE BUY markup; ivory here because section 04 above is dark) */}
      <section className="section section--ivory">
        <div className="container">
          <header className="shead">
            <p className="label shead__label"><GreekIcon name="laurel" size={18} />How It Works</p>
            <h2>ขั้นตอนการใช้บริการ</h2>
          </header>
          <ol className="steps">
            {pt.steps.map((s, i) => (
              <li key={s.title} className="step">
                <span className="step__no en">{String(i + 1).padStart(2, "0")}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Branches: both offer the service (same cards as the X-Ray page) */}
      <section className="section section--white" aria-labelledby="pt-branch">
        <div className="container">
          <p className="label">Branch</p>
          <h2 id="pt-branch" className="ab-h2">ให้บริการทั้งสองสาขา</h2>
          <span className="eyebrow-rule" />
          <div className="contact-grid" style={{ marginTop: "var(--sp-5)" }}>
            {offering.map((b) => <BranchServiceCard key={b.id} branch={b} service="pawnTicket" />)}
          </div>
          <p style={{ marginTop: "var(--sp-5)" }}>
            <Link className="link-gold" href="/locations">ที่อยู่ เวลาเปิดทำการ และแผนที่ของทั้งสองสาขา</Link>
          </p>
          <p className="note"><strong>เงื่อนไขการให้บริการ:</strong> {pt.disclaimer}</p>
        </div>
      </section>
    </div>
  );
}
