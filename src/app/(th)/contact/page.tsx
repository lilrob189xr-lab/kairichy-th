import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import Image from "next/image";
import { branches } from "@/data/branches";
import { contact } from "@/data/contact";
import SectionHead from "@/components/ui/SectionHead";
import OpenStatus from "@/components/i18n/OpenStatus";
import LineLink from "@/components/i18n/LineLink";
import BranchMap from "@/components/brand/BranchMap";
import { T } from "@/components/i18n/LangProvider";
import GreekIcon from "@/components/ui/GreekIcon";

const pageTitle = "ติดต่อเรา";
const pageDescription =
  "ช่องทางติดต่อ KAI RICHY สองสาขาในภูเก็ต: LINE โทรศัพท์ Facebook และแผนที่นำทาง";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...pageSocial("/contact", { title: pageTitle, description: pageDescription }),
};

export default function ContactPage() {
  return (
    <div className="air">
      <section className="page-hero">
        <div className="container">
          <p className="label gold"><GreekIcon name="wreath" size={18} />Contact Us</p>
          <h1><T th="ติดต่อเรา" en="Contact Us" /></h1>
          <p className="reading lead"><T th="ติดต่อเราทาง LINE โทรศัพท์ หรือแวะเยี่ยมชมที่สาขา" en="Reach us by LINE or telephone, or visit either branch." /></p>
        </div>
      </section>

      <section className="section section--white">
        <div className="container">
          <div className="contact-grid">
            {branches.map((b) => (
              <article key={b.id} className="mini mini--large contact-card">
                <p className="label gold"><T th={`สาขา ${b.number}`} en={`Branch ${b.number}`} /></p>
                <h3>{b.brandName}</h3>
                <p><T th={b.nameTh} en={b.nameEn ?? b.nameTh} /></p>
                <dl className="facts">
                  <dt><T th="ที่อยู่" en="Address" /></dt><dd>{b.address}</dd>
                  <dt><T th="เวลาเปิดทำการ" en="Opening hours" /></dt><dd><T th={b.hours} en={b.hoursEn} /></dd>
                  <dt><T th="สถานะ" en="Status" /></dt><dd><OpenStatus openMin={b.openMin} closeMin={b.closeMin} /></dd>
                  <dt><T th="โทรศัพท์" en="Telephone" /></dt><dd><a href={b.phoneHref}>{b.phoneDisplay}</a></dd>
                </dl>
                <div className="inquiry">
                  <a className="btn btn--primary" href={b.phoneHref} aria-label={`โทร ${b.phoneDisplay}`}><T th="โทรหาสาขา" en="Call" /></a>
                  <a className="btn btn--secondary" href={b.mapsUrl} target="_blank" rel="noopener noreferrer"><T th="นำทาง" en="Directions" /></a>
                  <a className="link-gold" href={b.mapsUrl} target="_blank" rel="noopener noreferrer"><T th="อ่านรีวิวลูกค้าบน Google" en="Customer reviews on Google" /></a>
                </div>
                <BranchMap branch={b} />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--green">
        <div className="container line-panel">
          <div>
            <SectionHead label="LINE" title="ติดต่อทาง LINE" onGreen>
              <p><T th="สแกน QR Code หรือกดปุ่มเพื่อเพิ่มเพื่อนและสอบถามสินค้า" en="Scan the QR code, or tap the button to add us on LINE and enquire about any piece." /></p>
            </SectionHead>
            <div className="stack-btns">
              <LineLink className="btn btn--on-green"><T th="เปิด LINE" en="Open LINE" /></LineLink>
              <a className="btn btn--on-green" href={contact.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
            </div>
          </div>
          {/* Original QR image: not cropped, recolored or overlaid. */}
          <div className="qr">
            <Image src={contact.line.qrImage} alt="QR Code LINE ของ KAI RICHY" width={contact.line.qrWidth} height={contact.line.qrHeight} sizes="320px" />
          </div>
        </div>
      </section>
    </div>
  );
}
