import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import Link from "next/link";
import { buySteps, faqGroups } from "@/data/webuy";
import { serviceCategories } from "@/data/services";
import ServiceCategorySection from "@/components/brand/ServiceCategorySection";
import { photos } from "@/data/photos";
import Photo from "@/components/ui/Photo";
import GreekIcon, { GreekKey } from "@/components/ui/GreekIcon";
import ContactCta from "@/components/brand/ContactCta";
import LineLink from "@/components/i18n/LineLink";
import { T } from "@/components/i18n/LangProvider";

// Rebuilt Nov 30 2026. Buying categories (01-03) are the owner-approved texts in src/data/services.ts, rendered verbatim;
// steps and FAQ come from src/data/webuy.ts; the hero line is the existing Home WE BUY copy.
const buyingCategories = serviceCategories.filter((c) => ["diamond-fine-jewelry", "gold-precious-metals", "luxury-watches"].includes(c.id));
// Absolute: the title already ends with the brand, so the layout's "%s | KAI RICHY" template must not add it again.
const pageTitle = { absolute: "รับซื้อทอง เพชร ภูเก็ต | รับซื้อนาฬิกา Rolex | KAI RICHY" };
const pageDescription =
  "รับซื้อทองคำ เพชร ทองเค ทองอิตาลี นาฬิกา Rolex Patek และเครื่องประดับในภูเก็ต ให้ราคาตามสมาคม มีบริการ X-Ray ตรวจสอบ สอบถาม LINE หรือโทรสาขา";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...pageSocial("/we-buy", { title: pageTitle, description: pageDescription }),
};
export default function WeBuyPage() {
  return (
    <div className="air">
      {/* Hero */}
      <section className="page-hero page-hero--split wb-hero">
        <div className="container">
          <div>
            <p className="label gold"><GreekIcon name="scales" size={18} />We Buy</p>
            <h1 className="wb-hero__title">WE BUY</h1>
            <p className="wb-hero__th">รับซื้อ</p>
            <p className="reading lead"><T th="เรารับซื้อทองคำ เพชร และเครื่องประดับ สอบถามสินค้าที่สนใจขายได้ทาง LINE หรือติดต่อสาขา" en="We buy gold, diamonds and jewelry. Ask about the pieces you would like to sell by LINE, or contact a branch." /></p>
            <div className="inquiry">
              <LineLink className="btn btn--primary"><T th="สอบถามทาง LINE" en="Enquire on LINE" /></LineLink>
              <Link className="btn btn--secondary" href="/locations"><T th="สาขาในภูเก็ต" en="Our Branches" /></Link>
            </div>
          </div>
          <div className="page-hero__media frame-offset wb-hero__media">
            <Photo photo={photos["MOOD-MODEL"]} ratio="1 / 1" priority sizes="(min-width:1024px) 28vw, 80vw" focus="42% 30%" />
          </div>
        </div>
      </section>
      <GreekKey />

      {/* What we buy: owner-approved categories 01-03 */}
      {buyingCategories.map((c, i) => <ServiceCategorySection key={c.id} c={c} dark={i % 2 === 1} />)}

      {/* Steps */}
      <section className="section section--white">
        <div className="container">
          <header className="shead">
            <p className="label shead__label shead__label--green"><GreekIcon name="laurel" size={18} />How We Buy</p>
            <h2><T th="รายละเอียดการรับซื้อ" en="How We Buy" /></h2>
          </header>
          <ol className="steps">
            {buySteps.map((s) => (
              <li key={s.no} className="step">
                <span className="step__no en">{s.no}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ */}
      <section className="section section--ivory">
        <div className="container">
          <div className="faq-layout">
            <header className="faq-aside shead">
              <p className="label shead__label"><GreekIcon name="column" size={18} />FAQ</p>
              <h2>คำถามที่พบบ่อย</h2>
            </header>
            <div>
              {faqGroups.map((g) => (
                <div key={g.title} className="faq-group">
                  <h3 className="faq-group__title">{g.title}</h3>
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

      <ContactCta />
    </div>
  );
}
