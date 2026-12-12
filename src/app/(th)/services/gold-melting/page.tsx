import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import Link from "next/link";
import { branches } from "@/data/branches";
import { photos } from "@/data/photos";
import Photo from "@/components/ui/Photo";
import BranchServiceCard from "@/components/brand/BranchServiceCard";
import LineLink from "@/components/i18n/LineLink";
import { T } from "@/components/i18n/LangProvider";
import FaqSection from "@/components/brand/FaqSection";
import ArticleList from "@/components/brand/ArticleList";
import { meltingFaq } from "@/data/service-faq";
import "../../../services.css";

// Search intent: the service itself (บริการหลอมทอง, หลอมทองภูเก็ต). The shop page is /richy-gold.
// Only facts already on the site; no service steps until the owner confirms them.
const pageTitle = { absolute: "บริการหลอมทอง ภูเก็ต รายละเอียดและคำถามที่พบบ่อย | RICHY GOLD" };
const pageDescription =
  "รายละเอียดบริการหลอมทองในภูเก็ต ที่ RICHY GOLD (ริชชี่โกลด์ หลอมทอง) ตลาดท้ายรถนาคา: การหลอมทองคืออะไร สาขาที่ให้บริการ และคำถามที่พบบ่อย โทร 082-974-4242 หรือสอบถามทาง LINE";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...pageSocial("/services/gold-melting", { title: pageTitle, description: pageDescription }),
};

export default function GoldMeltingPage() {
  const offering = branches.filter((b) => b.services.goldMelting);
  return (
    <div className="air lux-ed--svc">
      <section className="page-hero">
        <div className="container">
          <p className="label gold">Gold Melting</p>
          <h1><T th="บริการหลอมทอง" en="Gold melting service" /></h1>
          <p className="reading lead"><T th="การหลอมทองคือการใช้ความร้อนสูงทำให้ทองละลาย แล้วเทขึ้นรูปใหม่เป็นแท่งหรือก้อน ช่วยรวมทองเก่าหรือทองชำรุดเป็นชิ้นเดียวและเห็นเนื้อทองจริง บริการนี้มีเฉพาะที่ร้าน RICHY GOLD ตลาดท้ายรถนาคา" en="Gold melting uses high heat to melt gold and recast it as a bar or nugget, combining old or broken gold into one piece and showing its true gold content. The service is available only at RICHY GOLD, Naka Market." /></p>
          <div className="lux-ed-svc-herocta">
            <LineLink className="btn btn--primary">สอบถามทาง LINE</LineLink>
            <a className="btn btn--secondary" href="#branches">โทรหาสาขา</a>
          </div>
        </div>
      </section>

      <section className="section section--forest">
        <div className="container editorial xray">
          <div className="xray__media" style={{ maxWidth: 560 }}>
            <Photo photo={photos["84B55986"]} ratio={`${photos["84B55986"].width} / ${photos["84B55986"].height}`} priority sizes="(min-width:1024px) 40vw, 90vw" />
          </div>
          <div>
            <p className="label">About the service</p>
            <h2 className="ab-h2"><T th="มีบริการเฉพาะสาขา RICHY GOLD — Naka" en="Available only at RICHY GOLD — Naka" /></h2>
            <span className="eyebrow-rule" />
            <div className="ab-prose">
              <p><T th="ร้านมีบริการหลอมทอง โดยให้บริการเฉพาะที่สาขา RICHY GOLD (ริชชี่โกลด์ หลอมทอง สาขาตลาดท้ายรถนาคา ภูเก็ต) เท่านั้น" en="The shop offers gold melting, provided only at the RICHY GOLD branch (Naka market branch)." /></p>
              <p><T th="สอบถามรายละเอียดการใช้บริการได้ทาง LINE หรือโทรหาสาขา" en="Ask for details on LINE or call the branch." /></p>
            </div>
            <div className="inquiry" style={{ marginTop: "var(--sp-5)" }}>
              <LineLink className="btn btn--on-green"><T th="สอบถามทาง LINE" en="Enquire on LINE" /></LineLink>
              <Link className="btn btn--on-green" href="/services"><T th="บริการทั้งหมด" en="All services" /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--ivory" aria-labelledby="melt-branch" id="branches">
        <div className="container">
          <p className="label">Branch</p>
          <h2 id="melt-branch" className="ab-h2"><T th="สาขาที่ให้บริการหลอมทอง" en="Branch offering gold melting" /></h2>
          <span className="eyebrow-rule" />
          <div className="contact-grid contact-grid--single" style={{ marginTop: "var(--sp-5)" }}>
            {offering.map((b) => <BranchServiceCard key={b.id} branch={b} service="melting" />)}
            <div className="svc-branch__photo">
              <Photo photo={photos["636A36E8"]} ratio={`${photos["636A36E8"].width} / ${photos["636A36E8"].height}`} sizes="(min-width:1024px) 40vw, 90vw" />
            </div>
          </div>
        </div>
      </section>
      <FaqSection groups={meltingFaq} tone="white" />
      <section className="section section--white svc-guides">
        <div className="container">
          <ArticleList slugs={["gold-melting-guide", "how-to-check-real-gold"]} heading="บทความที่เกี่ยวข้อง" />
        </div>
      </section>
    </div>
  );
}
