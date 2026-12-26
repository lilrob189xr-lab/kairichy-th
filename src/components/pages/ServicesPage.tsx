import Link from "next/link";
import type { Lang } from "@/components/i18n/LangProvider";
import { serviceCategories, servicesIntro, additionalServices, type ServiceCategory } from "@/data/services";
import { photos } from "@/data/photos";
import Photo from "@/components/ui/Photo";
import ServicesContact from "@/components/brand/ServicesContact";
import GoldPrice from "@/components/brand/GoldPrice";
import { getGold } from "@/lib/gold";
import { T } from "@/components/i18n/LangProvider";
import GreekIcon from "@/components/ui/GreekIcon";
import Icon from "@/components/ui/Icon";
import LineLink from "@/components/i18n/LineLink";
import FaqSection from "@/components/brand/FaqSection";
import { servicesFaq } from "@/data/service-faq";
import { servicesEn } from "@/data/en-pages";
import { isThaiOnlyHref, localizeHref } from "@/lib/i18n-routes";
import { ukSpelling } from "@/lib/uk";
import { jsonLd, breadcrumbLd } from "@/lib/jsonld";

/**
 * Services overview body for /services (Thai) and /en/services (English, owner-approved copy in src/data/en-pages.ts and the
 * English text already in src/data/services.ts). Thai markup is unchanged from the former app/(th)/services/page.tsx;
 * the page CSS (services.css) is imported by each route file, as before.
 */

/** Link props for an internal href: Thai pages keep the href as it was; English pages use the English URL where the
 *  page has one, and mark links to Thai-only pages hrefLang="th" (same rule as LocalLink). */
const linkTo = (href: string, en: boolean) =>
  en ? { href: localizeHref(href, "en"), ...(isThaiOnlyHref(href) ? { hrefLang: "th" } : {}) } : { href };

// Buying categories (01-03): their full texts are shown on /we-buy only. /services links to them instead of repeating them.
const BUYING_IDS = ["diamond-fine-jewelry", "gold-precious-metals", "luxury-watches"];
const buyingCategories = serviceCategories.filter((c) => BUYING_IDS.includes(c.id));
const otherCategories = serviceCategories.filter((c) => !BUYING_IDS.includes(c.id));
// One-line summaries made only from the owner-approved item lists in src/data/services.ts.
const buyingSummary: Record<string, string> = {
  "diamond-fine-jewelry": "เครื่องประดับเพชรแท้ เพชรร่วง เพชรเก่า พลอย และอัญมณีมีค่า",
  "gold-precious-metals": "ทองรูปพรรณ ทองแท่ง ทองเก่า ทองชำรุด รวมถึงนาก เงิน และแพลทินัม",
  "luxury-watches": "นาฬิกาหรูระดับ Hi-End เช่น Rolex, Patek Philippe และ Audemars Piguet",
};

function Category({ c, dark, en }: { c: ServiceCategory; dark: boolean; en: boolean }) {
  return (
    <section id={c.id} className={`section svcx ${dark ? "section--dark svcx--dark" : "section--ivory svcx--light"}`} aria-labelledby={`${c.id}-h`}>
      <div className="container svcx__grid">
        <header className="svcx__head">
          <span className="svcx__no en" aria-hidden="true">{c.no}</span>
          <p className="svcx__eyebrow en">{en ? ukSpelling(c.labelEn) : c.labelEn}</p>
          <h2 id={`${c.id}-h`} className="svcx__title"><T th={c.title.th} en={c.title.en} /></h2>
          <span className="eyebrow-rule" />
          <p className="svcx__intro"><T th={c.intro.th} en={c.intro.en} /></p>
        </header>
        <div className="svcx__body">
          {c.groups.map((g, gi) => (
            <div key={gi} className="svcx__group">
              {g.title && <h3 className="svcx__gtitle"><T th={g.title.th} en={g.title.en} /></h3>}
              <ul className={g.variant === "brands" ? "svcx__brands" : g.items.every((it) => it.th.length <= 16) ? "svcx__list lux-ed-2col" : "svcx__list"}>
                {g.items.map((it, ii) => (
                  <li key={ii}>{g.variant === "brands" ? <span className="en">{it.th}</span> : <T th={it.th} en={it.en} />}</li>
                ))}
              </ul>
            </div>
          ))}
          {c.callout && (
            <aside className="svcx__callout">
              <h3 className="svcx__gtitle"><T th={c.callout.title.th} en={c.callout.title.en} /></h3>
              <p><T th={c.callout.body.th} en={c.callout.body.en} /></p>
            </aside>
          )}
          <p className="lux-ed-svc-more"><LineLink className="lux-ed-link">{en ? servicesEn.enquireLine : "สอบถามทาง LINE"}<span className="lux-ed-svc-arrow" aria-hidden="true" /></LineLink></p>
        </div>
      </div>
    </section>
  );
}

export default async function ServicesPage({ lang }: { lang: Lang }) {
  // P1 gold price SSR: null on failure or timeout, then the client loads it as before.
  const gold = await getGold();
  const en = lang === "en";
  return (
    <div className="air lux-ed--svc">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd(en
        ? [{ name: "Home", path: "/en" }, { name: "Our Services", path: "/en/services" }]
        : [{ name: "หน้าแรก", path: "/" }, { name: "บริการของเรา", path: "/services" }]))} />
      <section className="page-hero">
        <div className="container">
          <p className="label gold"><GreekIcon name="laurel" size={18} />Our Services</p>
          <h1><T th="บริการของเรา" en="Our Services" /></h1>
          <p className="reading lead"><T th={servicesIntro.th} en={servicesIntro.en} /></p>
          <div className="lux-ed-svc-herocta">
            <LineLink className="btn btn--primary">{en ? servicesEn.enquireLine : "สอบถามทาง LINE"}</LineLink>
            <a className="btn btn--secondary" href="#svc-contact-h">{en ? servicesEn.callBranch : "โทรหาสาขา"}</a>
          </div>
          {/* Index of the sections below: existing titles, links to the existing ids */}
          <nav className="lux-ed-svcindex" aria-label={en ? "Our Services" : "บริการของเรา"}>
            <ol>
              {serviceCategories.map((c) => (
                <li key={c.id}>
                  <Link {...(BUYING_IDS.includes(c.id) ? linkTo(`/we-buy#${c.id}`, en) : { href: `#${c.id}` })}>
                    <span className="lux-ed-svcindex__no en">{c.no}</span>
                    <span className="lux-ed-svcindex__th"><T th={c.title.th} en={c.title.en} /></span>
                    <span className="lux-ed-svcindex__en en">{en ? ukSpelling(c.labelEn) : c.labelEn}</span>
                    <span className="lux-ed-svc-arrow" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ol>
            <p className="lux-ed-svcindex__label"><T th="บริการเสริม" en="Complementary Services" /></p>
            <ul>
              {additionalServices.map((s) => <li key={s.id}><a href={`#${s.id}`}><T th={s.title.th} en={s.title.en} /></a></li>)}
            </ul>
          </nav>
        </div>
      </section>

      {/* Buying (01-03): overview only, with links to the full texts on /we-buy */}
      <section id="buying" className="section svcx section--ivory svcx--light" aria-labelledby="buying-h">
        <div className="container svcx__grid">
          <header className="svcx__head">
            <p className="svcx__eyebrow en">We Buy</p>
            <h2 id="buying-h" className="svcx__title">{en ? servicesEn.buying.title : "รับซื้อและเทิร์น ทอง เพชร นาฬิกาหรู"}</h2>
            <span className="eyebrow-rule" />
            <p className="svcx__intro">{en ? servicesEn.buying.intro : "รายการที่รับซื้อ แบรนด์ และรายละเอียดทั้งหมดอยู่ที่หน้า WE BUY"}</p>
          </header>
          <div className="svcx__body">
            {buyingCategories.map((c) => (
              <div key={c.id} className="svcx__group">
                <h3 className="svcx__gtitle"><Link className="link-gold" {...linkTo(`/we-buy#${c.id}`, en)}>{en ? c.title.en : c.title.th}</Link></h3>
                <p>{en ? servicesEn.buying.summary[c.id] : buyingSummary[c.id]}</p>
              </div>
            ))}
            <p className="lux-ed-svc-more">
              <Link className="lux-ed-link" {...linkTo("/we-buy", en)}>{en ? servicesEn.buying.more : "ดูรายละเอียดการรับซื้อและเทิร์น ทอง เพชร นาฬิกาหรู ในภูเก็ต"}<span className="lux-ed-svc-arrow" aria-hidden="true" /></Link>
            </p>
          </div>
        </div>
      </section>

      {otherCategories.map((c, i) => <Category key={c.id} c={c} dark={i % 2 === 0} en={en} />)}

      <GoldPrice variant="services" initialData={gold.ok ? gold.data : null} />

      <section className="section section--forest svcx-extra" aria-labelledby="extra-h">
        <div className="container">
          <p className="label"><GreekIcon name="wreath" size={18} />Complementary Services</p>
          <h2 id="extra-h" className="ab-h2"><T th="บริการเสริม" en="Complementary Services" /></h2>
          <span className="eyebrow-rule" />
          <div className="svcx-extra__grid">
            {additionalServices.map((s) => (
              <article key={s.id} id={s.id} className="svcx-extra__item">
                {s.id === "xray" && (
                  <div className="svcx-extra__media">
                    <Photo photo={photos["XRAY"]} ratio={`${photos["XRAY"].width} / ${photos["XRAY"].height}`} sizes="(min-width:1024px) 24vw, 90vw" focus="center 60%" />
                  </div>
                )}
                {s.id === "melting" && (
                  <div className="svcx-extra__media">
                    <Photo photo={photos["84B55986"]} ratio={`${photos["84B55986"].width} / ${photos["84B55986"].height}`} sizes="(min-width:1024px) 24vw, 90vw" focus="center 40%" />
                  </div>
                )}
                {s.id === "consignment" && (
                  <div className="svcx-extra__media cn-extra-media" aria-hidden="true">
                    <Icon name="goldbar" size={40} /><Icon name="diamond" size={40} /><Icon name="watch" size={40} />
                  </div>
                )}
                {s.id === "pawn-ticket" && (
                  <div className="svcx-extra__media">
                    <Photo photo={photos["D7C57040"]} ratio={`${photos["D7C57040"].width} / ${photos["D7C57040"].height}`} sizes="(min-width:1024px) 24vw, 90vw" focus="center 60%" />
                  </div>
                )}
                <p className="svcx-extra__eyebrow en">{s.labelEn}</p>
                <h3><T th={s.title.th} en={s.title.en} /></h3>
                <p><T th={s.body.th} en={s.body.en} /></p>
                <p className="svcx-extra__tag"><T th={s.branch.th} en={s.branch.en} /></p>
                <Link className="link-gold" {...linkTo(s.href, en)}><T th="รายละเอียดและสาขาที่ให้บริการ" en="Details & branches" /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {en ? <FaqSection groups={servicesEn.faq} title={servicesEn.faqH2} tone="white" lang="en" /> : <FaqSection groups={servicesFaq} tone="white" />}

      <ServicesContact />
    </div>
  );
}
