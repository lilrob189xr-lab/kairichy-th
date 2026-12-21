import Link from "@/components/i18n/LocalLink";
import type { Lang } from "@/components/i18n/LangProvider";
import { buySteps, faqGroups } from "@/data/webuy";
import { serviceCategories } from "@/data/services";
import ServiceCategorySection from "@/components/brand/ServiceCategorySection";
import { photos } from "@/data/photos";
import Photo from "@/components/ui/Photo";
import GreekIcon, { GreekKey } from "@/components/ui/GreekIcon";
import ContactCta from "@/components/brand/ContactCta";
import FaqSection from "@/components/brand/FaqSection";
import ArticleList from "@/components/brand/ArticleList";
import LineLink from "@/components/i18n/LineLink";
import PawnTicketCard from "@/components/brand/PawnTicketCard";
import { T } from "@/components/i18n/LangProvider";
import { weBuyEn } from "@/data/en-pages";
import { ukSpelling } from "@/lib/uk";
import { jsonLd, breadcrumbLd, serviceLd } from "@/lib/jsonld";
import "./we-buy.css";

// WE BUY page body, shared by /we-buy (Thai) and /en/we-buy (English).
// Buying categories (01-03) are the owner-approved texts in src/data/services.ts; Thai steps and FAQ come from
// src/data/webuy.ts, English ones from src/data/en-pages.ts.
const buyingCategories = serviceCategories.filter((c) => ["diamond-fine-jewelry", "gold-precious-metals", "luxury-watches"].includes(c.id));
export default function WeBuyPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  return (
    <div className="air lux-ed--wb">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceLd("buying", en ? "Sell Gold, Diamonds & Luxury Watches in Phuket" : "รับซื้อทอง เพชร และนาฬิกาหรู พร้อมรับเทิร์น", en ? "/en/we-buy" : "/we-buy"))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd(en
        ? [{ name: "Home", path: "/en" }, { name: "Sell Gold, Diamonds & Luxury Watches", path: "/en/we-buy" }]
        : [{ name: "หน้าแรก", path: "/" }, { name: "รับซื้อทอง เพชร นาฬิกาหรู", path: "/we-buy" }]))} />
      {/* Hero */}
      <section className="page-hero page-hero--split wb-hero">
        <div className="container">
          <div>
            <p className="label gold"><GreekIcon name="scales" size={18} />We Buy</p>
            {en ? (
              // English: the large "WE BUY" stays as the visual title; the H1 states the search intent (same styles as before).
              <>
                <p className="wb-hero__title wb-hero__display" aria-hidden="true">{weBuyEn.display}</p>
                <h1 className="wb-hero__th wb-hero__h1">{weBuyEn.h1}</h1>
              </>
            ) : (
              // Thai: the same pattern; the H1 states the search intent (owner-approved 2026-12-08).
              <>
                <p className="wb-hero__title wb-hero__display" aria-hidden="true">WE BUY</p>
                <h1 className="wb-hero__th wb-hero__h1">รับซื้อทอง เพชร และนาฬิกาหรู <span style={{ whiteSpace: "nowrap" }}>ในภูเก็ต</span> พร้อมรับเทิร์น</h1>
              </>
            )}
            <p className="reading lead"><T th="เรารับซื้อทองคำ เพชร แหวนเพชร นาฬิกาหรู เหรียญเก่า และเครื่องประดับในภูเก็ต สอบถามสินค้าที่สนใจขายได้ทาง LINE หรือติดต่อสาขา" en={weBuyEn.lead} /></p>
            <div className="inquiry">
              <LineLink className="btn btn--primary"><T th="สอบถามทาง LINE" en={weBuyEn.ctaLine} /></LineLink>
              <Link className="btn btn--secondary" href="/locations"><T th="สาขาในภูเก็ต" en={weBuyEn.ctaBranches} /></Link>
            </div>
            {/* Index of the buying categories below: existing titles, links to the existing section ids */}
            <nav className="lux-ed-svcindex" aria-label={en ? "What we buy" : "รับซื้อ"}>
              <ol>
                {buyingCategories.map((c) => (
                  <li key={c.id}>
                    <a href={`#${c.id}`}>
                      <span className="lux-ed-svcindex__no en">{c.no}</span>
                      <span className="lux-ed-svcindex__th">{en ? (weBuyEn.categories[c.id]?.title ?? c.title.en) : c.title.th}</span>
                      <span className="lux-ed-svcindex__en en">{en ? ukSpelling(c.labelEn) : c.labelEn}</span>
                      <span className="lux-ed-wb-arrow" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            {/* Pawn ticket service (both branches); its page is Thai only, so the English page does not link it. */}
            {!en && <PawnTicketCard />}
          </div>
          <div className="page-hero__media frame-offset wb-hero__media">
            <Photo photo={photos["MOOD-MODEL"]} ratio={`${photos["MOOD-MODEL"].width} / ${photos["MOOD-MODEL"].height}`} priority sizes="(min-width:1024px) 28vw, 80vw" focus="42% 30%" />
          </div>
        </div>
      </section>
      <GreekKey />

      {/* What we buy: owner-approved categories 01-03 */}
      {buyingCategories.map((c, i) => (
        <ServiceCategorySection
          key={c.id} c={c} dark={i % 2 === 1} enOverride={weBuyEn.categories[c.id]}
          twoCol={en ? { lang: "en", maxChars: 26 } : { lang: "th", maxChars: 16 }}
          more={<p className="lux-ed-svc-more"><LineLink className="lux-ed-link"><T th="สอบถามทาง LINE" en={weBuyEn.ctaLine} /><span className="lux-ed-wb-arrow" aria-hidden="true" /></LineLink></p>}
        />
      ))}

      {/* Steps */}
      <section className="section section--white">
        <div className="container">
          <header className="shead">
            <p className="label shead__label shead__label--green"><GreekIcon name="laurel" size={18} />{en ? weBuyEn.stepsLabel : "How We Buy"}</p>
            <h2><T th="รายละเอียดการรับซื้อ" en={weBuyEn.stepsH2} /></h2>
          </header>
          <ol className="steps">
            {(en ? weBuyEn.steps : buySteps).map((s) => (
              <li key={s.no} className="step">
                <span className="step__no en">{s.no}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ (with FAQPage structured data) */}
      {en ? <FaqSection groups={weBuyEn.faq} title={weBuyEn.faqH2} lang="en" /> : <FaqSection groups={faqGroups} />}
      {/* Related articles are Thai-only, so they are not shown on the English page. */}
      {!en && (
        <section className="section section--white">
          <div className="container">
            <ArticleList slugs={["sell-gold-diamonds-phuket", "sell-luxury-watch-phuket", "how-to-check-real-gold"]} heading="บทความที่เกี่ยวข้อง" />
          </div>
        </section>
      )}

      <ContactCta />
    </div>
  );
}
