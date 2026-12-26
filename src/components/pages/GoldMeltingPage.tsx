import Link from "@/components/i18n/LocalLink";
import { jsonLd, serviceLd } from "@/lib/jsonld";
import type { Lang } from "@/components/i18n/LangProvider";
import { T } from "@/components/i18n/LangProvider";
import { branches } from "@/data/branches";
import { photos } from "@/data/photos";
import Photo from "@/components/ui/Photo";
import BranchServiceCard from "@/components/brand/BranchServiceCard";
import LineLink from "@/components/i18n/LineLink";
import FaqSection from "@/components/brand/FaqSection";
import ArticleList from "@/components/brand/ArticleList";
import { meltingFaq } from "@/data/service-faq";
import { meltingEn } from "@/data/en-pages";

// Gold melting page body, shared by /services/gold-melting (Thai) and /en/services/gold-melting (English).
// Search intent: the service itself (บริการหลอมทอง, หลอมทองภูเก็ต). The shop page is /richy-gold.
// Only facts already on the site; no service steps until the owner confirms them.
// The route files import services.css (same CSS order as before).
export default function GoldMeltingPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const offering = branches.filter((b) => b.services.goldMelting);
  return (
    <div className="air lux-ed--svc">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceLd("goldMelting", en ? "Gold Melting in Phuket" : "บริการหลอมทอง", en ? "/en/services/gold-melting" : "/services/gold-melting"))} />
      <section className="page-hero">
        <div className="container">
          <p className="label gold">{en ? meltingEn.eyebrow : "Gold Melting"}</p>
          <h1><T th="บริการหลอมทอง" en={meltingEn.h1} /></h1>
          <p className="reading lead"><T th="การหลอมทองคือการใช้ความร้อนสูงทำให้ทองละลาย แล้วเทขึ้นรูปใหม่เป็นแท่งหรือก้อน ช่วยรวมทองเก่าหรือทองชำรุดเป็นชิ้นเดียวและเห็นเนื้อทองจริง บริการนี้มีเฉพาะที่ร้าน RICHY GOLD ตลาดท้ายรถนาคา" en={meltingEn.lead} /></p>
          <div className="lux-ed-svc-herocta">
            <LineLink className="btn btn--primary">{en ? meltingEn.ctaLine : "สอบถามทาง LINE"}</LineLink>
            <a className="btn btn--secondary" href="#branches">{en ? meltingEn.ctaCall : "โทรหาสาขา"}</a>
          </div>
        </div>
      </section>

      <section className="section section--forest">
        <div className="container editorial xray">
          <div className="xray__media" style={{ maxWidth: 560 }}>
            <Photo photo={photos["84B55986"]} ratio={`${photos["84B55986"].width} / ${photos["84B55986"].height}`} priority sizes="(min-width:1024px) 40vw, 90vw" />
          </div>
          <div>
            <p className="label">{en ? meltingEn.aboutLabel : "About the service"}</p>
            <h2 className="ab-h2"><T th="มีบริการเฉพาะสาขา RICHY GOLD — Naka" en={meltingEn.aboutH2} /></h2>
            <span className="eyebrow-rule" />
            <div className="ab-prose">
              <p><T th="ร้านมีบริการหลอมทอง โดยให้บริการเฉพาะที่สาขา RICHY GOLD (ริชชี่โกลด์ หลอมทอง สาขาตลาดท้ายรถนาคา ภูเก็ต) เท่านั้น" en={meltingEn.aboutBody[0]} /></p>
              <p><T th="ค่าบริการหลอมทอง 200–250 บาทต่อทองหนัก 1 บาท คิดจากน้ำหนักก่อนหลอม" en={meltingEn.aboutBody[2]} /></p>
              <p><T th="สอบถามรายละเอียดการใช้บริการได้ทาง LINE หรือโทรหาสาขา" en={meltingEn.aboutBody[1]} /></p>
            </div>
            <div className="inquiry" style={{ marginTop: "var(--sp-5)" }}>
              <LineLink className="btn btn--on-green"><T th="สอบถามทาง LINE" en={meltingEn.ctaLine} /></LineLink>
              <Link className="btn btn--on-green" href="/richy-gold"><T th="ข้อมูลร้านหลอมทอง RICHY GOLD นาคา" en="RICHY GOLD Naka branch" /></Link>
              <Link className="btn btn--on-green" href="/services"><T th="บริการทั้งหมด" en={meltingEn.ctaAll} /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--ivory" aria-labelledby="melt-branch" id="branches">
        <div className="container">
          <p className="label">{en ? meltingEn.branchLabel : "Branch"}</p>
          <h2 id="melt-branch" className="ab-h2"><T th="สาขาที่ให้บริการหลอมทอง" en={meltingEn.branchH2} /></h2>
          <span className="eyebrow-rule" />
          <div className="contact-grid contact-grid--single" style={{ marginTop: "var(--sp-5)" }}>
            {offering.map((b) => <BranchServiceCard key={b.id} branch={b} service="melting" lang={lang} />)}
            <div className="svc-branch__photo">
              <Photo photo={photos["636A36E8"]} ratio={`${photos["636A36E8"].width} / ${photos["636A36E8"].height}`} sizes="(min-width:1024px) 40vw, 90vw" />
            </div>
          </div>
        </div>
      </section>
      {en ? <FaqSection groups={meltingEn.faq} title={meltingEn.faqH2} tone="white" lang="en" /> : <FaqSection groups={meltingFaq} tone="white" />}
      {/* Related articles are Thai-only, so they are not shown on the English page. */}
      {!en && (
        <section className="section section--white svc-guides">
          <div className="container">
            <ArticleList slugs={["gold-melting-guide", "how-to-check-real-gold"]} heading="บทความที่เกี่ยวข้อง" />
          </div>
        </section>
      )}
    </div>
  );
}
