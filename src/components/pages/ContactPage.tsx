import type { Lang } from "@/components/i18n/LangProvider";
import Image from "next/image";
import { branches } from "@/data/branches";
import { contact } from "@/data/contact";
import SectionHead from "@/components/ui/SectionHead";
import OpenStatus from "@/components/i18n/OpenStatus";
import LineLink from "@/components/i18n/LineLink";
import BranchMap from "@/components/brand/BranchMap";
import { T } from "@/components/i18n/LangProvider";
import GreekIcon from "@/components/ui/GreekIcon";
import { jsonLd, breadcrumbLd } from "@/lib/jsonld";
import "@/app/contact-locations.css";

// Thin arrow for the branch index (decorative).
const Arrow = () => (
  <svg className="lux-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 12h15M14.5 7l5 5-5 5" /></svg>
);

export default function ContactPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  return (
    <div className="air lux-ed--contact">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd(en
        ? [{ name: "Home", path: "/en" }, { name: "Contact Us", path: "/en/contact" }]
        : [{ name: "หน้าแรก", path: "/" }, { name: "ติดต่อเรา", path: "/contact" }]))} />
      <section className="page-hero lux-ed-ct-hero">
        <div className="container">
          <div className="lux-ed-ct-hero__text">
          <p className="label gold"><GreekIcon name="wreath" size={18} />Contact Us</p>
          <h1><T th="ติดต่อเรา" en="Contact Us" /></h1>
          <p className="reading lead"><T th="ติดต่อเราทาง LINE โทรศัพท์ หรือแวะเยี่ยมชมที่สาขา" en="Reach us by LINE or telephone, or visit either branch." /></p>
          <div className="lux-ed-ct-cta">
            <LineLink className="btn btn--primary"><T th="สอบถามทาง LINE" en="Enquire on LINE" /></LineLink>
            <a className="btn btn--secondary" href="#branches"><T th="โทรหาสาขา" en="Call" /></a>
          </div>
          <nav className="lux-ed-ct-index" aria-label={en ? "Branches" : "สาขา"}>
            <ol>
              {branches.map((b) => (
                <li key={b.id}>
                  <a href={`#branch-${b.number}`}>
                    <span className="lux-ed-ct-index__no en">{b.number}</span>
                    <span className="lux-ed-ct-index__lb"><T th={`สาขา ${b.number}`} en={`Branch ${b.number}`} /></span>
                    <span className="lux-ed-ct-index__nm en">{b.brandName}</span>
                    <Arrow />
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          </div>
          {/* Decorative texture (IMG_5457, material only, not a branch photo): a thin band on phones, a framed panel on desktop. */}
          <figure className="lux-ed-ct-hero__art" aria-hidden="true">
            <picture>
              <source media="(min-width:1024px)" srcSet="/images/mood/travertine-tex-720.webp" type="image/webp" />
              <source media="(min-width:1024px)" srcSet="/images/mood/travertine-tex-720.jpg" />
              <source srcSet="/images/mood/travertine-band-780.webp" type="image/webp" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/mood/travertine-band-780.jpg" alt="" width={780} height={240} decoding="async" />
            </picture>
          </figure>
        </div>
      </section>

      <section className="section section--white" id="branches">
        <div className="container">
          <div className="contact-grid">
            {branches.map((b) => (
              <article key={b.id} id={`branch-${b.number}`} className="mini mini--large contact-card">
                <span className="lux-ed-ct-no en" aria-hidden="true">{b.number}</span>
                <p className="label gold"><T th={`สาขา ${b.number}`} en={`Branch ${b.number}`} /></p>
                <h3>{b.brandName}</h3>
                <p><T th={b.nameTh} en={b.nameEn ?? b.nameTh} /></p>
                <dl className="facts">
                  <dt><T th="ที่อยู่" en="Address" /></dt><dd>{en ? b.addressEn ?? b.address : b.address}</dd>
                  <dt><T th="เวลาเปิดทำการ" en="Opening hours" /></dt><dd><T th={b.hours} en={b.hoursEn} /></dd>
                  <dt><T th="สถานะ" en="Status" /></dt><dd><OpenStatus openMin={b.openMin} closeMin={b.closeMin} /></dd>
                  <dt><T th="โทรศัพท์" en="Telephone" /></dt><dd><a href={b.phoneHref}>{b.phoneDisplay}</a></dd>
                </dl>
                <div className="inquiry">
                  <a className="btn btn--primary" href={b.phoneHref} aria-label={en ? `Call ${b.phoneDisplay}` : `โทร ${b.phoneDisplay}`}><T th="โทรหาสาขา" en="Call" /></a>
                  <LineLink className="btn btn--secondary lux-ed-ct-line"><T th="สอบถามทาง LINE" en="Enquire on LINE" /></LineLink>
                  <a className="btn btn--secondary" href={b.mapsUrl} target="_blank" rel="noopener noreferrer"><T th="นำทาง" en="Directions" /></a>
                  <a className="link-gold" href={b.mapsUrl} target="_blank" rel="noopener noreferrer"><T th="อ่านรีวิวลูกค้าบน Google" en="Customer reviews on Google" /></a>
                </div>
                <BranchMap branch={b} lang={en ? "en" : "th"} />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--green lux-ed-ct-linep lux-ed-ct-tone">
        <div className="container line-panel">
          <div>
            <SectionHead label="LINE" title={en ? "Contact us on LINE" : "ติดต่อทาง LINE"} onGreen>
              <p><T th="สแกน QR Code หรือกดปุ่มเพื่อเพิ่มเพื่อนและสอบถามสินค้า" en="Scan the QR code, or tap the button to add us on LINE and enquire about any piece." /></p>
            </SectionHead>
            <div className="stack-btns">
              <LineLink className="btn btn--on-green"><T th="เปิด LINE" en="Open LINE" /></LineLink>
              <a className="btn btn--on-green" href={contact.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
            </div>
          </div>
          {/* Original QR image: not cropped, recolored or overlaid. */}
          <div className="qr">
            <Image src={contact.line.qrImage} alt={en ? "KAI RICHY LINE QR code" : "QR Code LINE ของ KAI RICHY"} width={contact.line.qrWidth} height={contact.line.qrHeight} sizes="320px" />
          </div>
        </div>
      </section>
    </div>
  );
}
