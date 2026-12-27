import Link from "@/components/i18n/LocalLink";
import { jsonLd, serviceLd } from "@/lib/jsonld";
import type { Lang } from "@/components/i18n/LangProvider";
import { branches } from "@/data/branches";
import { photos } from "@/data/photos";
import Photo from "@/components/ui/Photo";
import BranchServiceCard from "@/components/brand/BranchServiceCard";
import LineLink from "@/components/i18n/LineLink";
import { T } from "@/components/i18n/LangProvider";
import FaqSection from "@/components/brand/FaqSection";
import ArticleList from "@/components/brand/ArticleList";
import { xrayFaq } from "@/data/service-faq";
import { xrayEn } from "@/data/en-pages";
import "../../app/services.css";

// X-Ray page body, shared by /services/x-ray (Thai) and /en/services/x-ray (English).
export default function XRayPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const offering = branches.filter((b) => b.services.xray);
  return (
    <div className="air lux-ed--svc">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceLd("xray", en ? "Precious Metal Testing in Phuket" : "ตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray", en ? "/en/services/x-ray" : "/services/x-ray"))} />
      <section className="page-hero">
        <div className="container">
          <p className="label gold">{en ? xrayEn.eyebrow : "X-Ray Testing"}</p>
          <h1><T th="ตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray" en={xrayEn.h1} /></h1>
          <p className="reading lead"><T th="บริการตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray แบบไม่ทำลายชิ้นงาน เพื่อเพิ่มความมั่นใจให้กับลูกค้า" en={xrayEn.lead} /></p>
          <div className="lux-ed-svc-herocta">
            <LineLink className="btn btn--primary"><T th="สอบถามทาง LINE" en={xrayEn.ctaLine} /></LineLink>
            <a className="btn btn--secondary" href="#branches"><T th="โทรหาสาขา" en="Call a branch" /></a>
          </div>
        </div>
      </section>

      <section className="section section--forest">
        <div className="container editorial xray">
          <div className="xray__media">
            <Photo photo={photos["XRAY"]} ratio={`${photos["XRAY"].width} / ${photos["XRAY"].height}`} priority sizes="(min-width:1024px) 34vw, 90vw" focus="center 60%" />
          </div>
          <div>
            <p className="label">{en ? xrayEn.aboutLabel : "About the service"}</p>
            <h2 className="ab-h2"><T th="มีบริการทั้งสองสาขา" en={xrayEn.aboutH2} /></h2>
            <span className="eyebrow-rule" />
            <div className="ab-prose">
              <p><T th="KAI RICHY มีบริการตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray ลูกค้าสามารถใช้บริการได้ที่สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า (KAI RICHY) และสาขาตลาดท้ายรถนาคา (RICHY GOLD)" en={xrayEn.aboutBody[0]} /></p>
              <p><T th="ตรวจเปอร์เซ็นต์ทองด้วยเครื่อง X-Ray ฟรี 3 ชิ้นแรกต่อลูกค้าต่อครั้ง ชิ้นที่ 4 เป็นต้นไป 100 บาทต่อชิ้น" en={xrayEn.aboutBody[2]} /></p>
              <p><T th="สอบถามรายละเอียดการใช้บริการได้ทาง LINE หรือโทรหาสาขา" en={xrayEn.aboutBody[1]} /></p>
            </div>
            <div className="inquiry" style={{ marginTop: "var(--sp-5)" }}>
              <LineLink className="btn btn--on-green"><T th="สอบถามทาง LINE" en={xrayEn.ctaLine} /></LineLink>
              {en
                ? <Link className="btn btn--on-green" href="/we-buy">{xrayEn.ctaWeBuy}</Link>
                : <Link className="btn btn--on-green" href="/services"><T th="บริการทั้งหมด" en="All services" /></Link>}
            </div>
          </div>
        </div>
      </section>

      <section className="section section--ivory" aria-labelledby="xray-branches" id="branches">
        <div className="container">
          <p className="label">{en ? xrayEn.branchesLabel : "Branches"}</p>
          <h2 id="xray-branches" className="ab-h2"><T th="สาขาที่ให้บริการ X-Ray" en={xrayEn.branchesH2} /></h2>
          <span className="eyebrow-rule" />
          <div className="contact-grid" style={{ marginTop: "var(--sp-5)" }}>
            {offering.map((b) => <BranchServiceCard key={b.id} branch={b} service="xray" lang={lang} />)}
          </div>
          <p style={{ marginTop: "var(--sp-5)", display: "flex", flexWrap: "wrap", gap: "var(--sp-2) var(--sp-5)" }}>
            <Link className="link-gold" href="/locations"><T th="ที่อยู่ เวลาเปิดทำการ และแผนที่ของทั้งสองสาขา" en={xrayEn.branchesLink} /></Link>
            {!en && <Link className="link-gold" href="/we-buy">รับซื้อทอง เพชร และนาฬิกาหรู</Link>}
          </p>
        </div>
      </section>
      {en ? <FaqSection groups={xrayEn.faq} title={xrayEn.faqH2} tone="white" lang="en" /> : <FaqSection groups={xrayFaq} tone="white" />}
      {/* Related articles are Thai-only, so they are not shown on the English page. */}
      {!en && (
        <section className="section section--white svc-guides">
          <div className="container">
            <ArticleList slugs={["how-to-check-real-gold", "sell-gold-diamonds-phuket"]} heading="บทความที่เกี่ยวข้อง" />
          </div>
        </section>
      )}
    </div>
  );
}
