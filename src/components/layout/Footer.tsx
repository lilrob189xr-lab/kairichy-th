"use client";

import Link from "@/components/i18n/LocalLink";
import Image from "next/image";
import { branches } from "@/data/branches";
import { contact } from "@/data/contact";
import { brand } from "@/data/brand";
import { T, useLang } from "@/components/i18n/LangProvider";
import { GreekKey } from "@/components/ui/GreekIcon";

const quickLinks = [
  { label: "คอลเลกชัน", en: "Collection", href: "/products" },
  { label: "หมวดหมู่", en: "Categories", href: "/categories" },
  { label: "บริการของเรา", en: "Services", href: "/services" },
  { label: "RICHY GOLD", en: "RICHY GOLD", href: "/richy-gold" },
  { label: "รับซื้อทอง เพชร นาฬิกา", en: "We Buy", href: "/we-buy" },
  { label: "รับซื้อและไถ่ถอนตั๋วจำนำ", en: "Pawn Tickets", href: "/pawn-ticket" },
  { label: "บทความ", en: "Guides", href: "/articles" },
  { label: "เรื่องราวของเรา", en: "Our Story", href: "/about" },
  { label: "สาขาในภูเก็ต", en: "Our Branches", href: "/locations" },
  { label: "ติดต่อเรา", en: "Contact Us", href: "/contact" },
];

export default function Footer() {
  const { lang } = useLang();
  const en = lang === "en";
  return (
    <footer className="site-footer">
      <GreekKey className="greek-key--dark" />
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" aria-label={en ? "KAI RICHY home" : "KAI RICHY หน้าแรก"}>
              <Image src={brand.logoArtwork.src} alt={en ? "Kai Richy Diamond logo" : brand.logoArtwork.alt} width={brand.logoArtwork.width} height={brand.logoArtwork.height} sizes="132px" />
            </Link>
            <p className="en">{brand.tagline}</p>
            <p><T th={brand.taglineTh} en={brand.taglineEn} /></p>
          </div>

          {branches.map((b) => (
            <section key={b.id} className="footer-branch" aria-label={en ? b.nameEn ?? b.nameTh : b.nameTh}>
              <span className="label"><T th={`สาขา ${b.number}`} en={`Branch ${b.number}`} /></span>
              <h3>{b.brandName}</h3>
              <address>
                <strong><T th={b.nameTh} en={b.nameEn ?? b.nameTh} /></strong>
                {b.locationNote && <><br />{en ? b.locationNoteEn ?? b.locationNote : b.locationNote}</>}
                <br />
                {en ? b.addressEn ?? b.address : b.address}
              </address>
              <dl>
                <dt><T th="เวลาเปิดทำการ" en="Opening hours" /></dt>
                <dd><T th={b.hours} en={b.hoursEn} /></dd>
                <dt><T th="โทรศัพท์" en="Telephone" /></dt>
                <dd><a href={b.phoneHref}>{b.phoneDisplay}</a></dd>
                <dt><T th="แผนที่" en="Map" /></dt>
                <dd><a href={b.mapsUrl} target="_blank" rel="noopener noreferrer"><T th="นำทางด้วย Google Maps" en="Directions on Google Maps" /></a></dd>
              </dl>
            </section>
          ))}

          <nav className="footer-links" aria-label={en ? "Quick links" : "ลิงก์ด่วน"}>
            <h3><T th="เมนู" en="Menu" /></h3>
            <ul>
              {quickLinks.map((l) => (
                <li key={l.href}><Link href={l.href}><T th={l.label} en={l.en} /></Link></li>
              ))}
              <li><a href={contact.line.url} target="_blank" rel="noopener noreferrer">LINE</a></li>
              <li><a href={contact.facebook} target="_blank" rel="noopener noreferrer">Facebook</a></li>
            </ul>
          </nav>
        </div>

        <div className="footer-bottom"><span>© {new Date().getFullYear()} KAI RICHY. <T th="สงวนลิขสิทธิ์" en="All rights reserved" /></span>{" "}<Link href="/privacy" className="footer-privacy"><T th="นโยบายความเป็นส่วนตัว" en="Privacy Policy" /></Link>{" · "}<Link href="/terms" className="footer-privacy"><T th="ข้อกำหนดการใช้งาน" en="Terms of Use" /></Link></div>
      </div>
    </footer>
  );
}
