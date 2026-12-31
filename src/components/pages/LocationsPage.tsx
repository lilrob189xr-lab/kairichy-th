import type { Lang } from "@/components/i18n/LangProvider";
import { branches, branchGeo, type Branch } from "@/data/branches";
import { photosOf } from "@/data/photos";
import { siteName, siteUrl } from "@/lib/site";
import { jsonLd as ldScript, breadcrumbLd, branchNames, AREA_SERVED } from "@/lib/jsonld";
import Photo from "@/components/ui/Photo";
import OpenStatus from "@/components/i18n/OpenStatus";
import ContactCta from "@/components/brand/ContactCta";
import { BranchReviews } from "@/components/brand/GoogleReviews";
import { googleReviewsEnabled } from "@/lib/reviews-enabled";
import FaqSection from "@/components/brand/FaqSection";
import LineLink from "@/components/i18n/LineLink";
import { locationsFaqWithP1, locationsFaqEn } from "@/data/service-faq";
import BranchMap from "@/components/brand/BranchMap";
import { T } from "@/components/i18n/LangProvider";
import GreekIcon from "@/components/ui/GreekIcon";
import Link from "@/components/i18n/LocalLink";
import { locationsEn } from "@/data/en-pages";
import "@/app/contact-locations.css";

// Thin arrow for the branch index (decorative).
const Arrow = () => (
  <svg className="lux-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 12h15M14.5 7l5 5-5 5" /></svg>
);
// Every real photo is shown at its own file ratio (no crop). The rest go into two columns balanced by height.
const ratioOf = (p: { width: number; height: number }) => `${p.width} / ${p.height}`;
const twoColumns = <P extends { width: number; height: number }>(list: P[]) => {
  const cols: [P[], P[]] = [[], []]; const h = [0, 0];
  for (const p of list) { const k = h[0] <= h[1] ? 0 : 1; cols[k].push(p); h[k] += p.height / p.width; }
  return cols;
};

// Locations page body, shared by /locations (Thai) and /en/locations (English).
// Related pages under the Thai lead (the English list is locationsEn.related). The gold-melting page is Thai-only,
// so it is linked from the Thai page only.
const relatedTh = [
  { href: "/we-buy", label: "รับซื้อทอง เพชร และนาฬิกาหรู" },
  { href: "/services/x-ray", label: "ตรวจทองแท้ด้วยเครื่อง X-Ray" },
];

// Lead photograph per branch (the rest follow in a uniform grid).
const LEAD: Record<string, string> = { "kai-richy-floresta": "CEBE7D37", "richy-gold-naka": "636A36E8" };
const leadPhoto = (id: Branch["id"]) => { const all = photosOf(id); return all.find((p) => p.id === LEAD[id]) ?? all[0]; };

// Structured data uses verified branch facts only: no ratings, reviews or prices.
// English pages use the English branch names and addresses; hours, phones and maps are the same facts.
// Coordinates come from the owner-provided map embed URL; hours from the same numbers as the open/closed badge.
const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
// Postcode is read from the branch address, so the structured data cannot drift from the visible address.
const postcodeOf = (b: Branch) => b.address.match(/\d{5}/g)?.pop();
const EVERY_DAY = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const jsonLdFor = (lang: Lang) => branches.map((b) => {
  const geo = branchGeo(b);
  return {
    "@context": "https://schema.org",
    "@type": "JewelryStore",
    "@id": `${siteUrl}/locations#${b.id}`,
    // One name per language for each branch, shared with branchLd, so every page with this @id agrees.
    ...branchNames(b, lang),
    telephone: b.phoneHref.replace("tel:", ""),
    address: lang === "en"
      ? { "@type": "PostalAddress", streetAddress: b.addressEn ?? b.address, addressLocality: "Mueang Phuket", addressRegion: "Phuket", postalCode: postcodeOf(b), addressCountry: "TH" }
      : { "@type": "PostalAddress", streetAddress: b.address, addressLocality: "เมืองภูเก็ต", addressRegion: "ภูเก็ต", postalCode: postcodeOf(b), addressCountry: "TH" },
    ...(geo ? { geo: { "@type": "GeoCoordinates", latitude: geo.lat, longitude: geo.lng } } : {}),
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: EVERY_DAY, opens: hhmm(b.openMin), closes: hhmm(b.closeMin) }],
    hasMap: b.gbpUrl,
    // The branch's own Google Business Profile: tells Google this JewelryStore and that Maps listing are one entity.
    sameAs: [b.gbpUrl],
    ...(leadPhoto(b.id) ? { image: `${siteUrl}${leadPhoto(b.id).src}` } : {}),
    // url = the page the branch's Google Business Profile links to, same on every page that describes this @id.
    ...(siteUrl ? { url: `${siteUrl}${b.gbpWebsitePath}` } : {}),
    parentOrganization: { "@type": "Organization", "@id": `${siteUrl}/#organization`, name: siteName, url: siteUrl },
    areaServed: AREA_SERVED,
  };
});

export default function LocationsPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const jsonLd = [
    ...jsonLdFor(lang),
    breadcrumbLd(en
      ? [{ name: "Home", path: "/en" }, { name: "Branches in Phuket", path: "/en/locations" }]
      : [{ name: "หน้าแรก", path: "/" }, { name: "สาขาในภูเก็ต", path: "/locations" }]),
  ];
  return (
    <div className="air lux-ed--locations">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(jsonLd)} />
      <section className="page-hero lux-ed-lc-hero">
        <div className="container">
          <p className="label gold"><GreekIcon name="column" size={18} />Our Branches</p>
          <h1><T th="ร้านทอง ร้านเพชร เซ็นทรัล ภูเก็ต ฟลอเรสต้า และร้านหลอมทอง นาคา" en={locationsEn.h1} /></h1>
          <p className="reading lead"><T th="KAI RICHY สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า ชั้น 3 (ตรงข้าม Boots) เปิดทุกวัน 10:00–20:00 น. และ RICHY GOLD ร้านหลอมทอง ตลาดท้ายรถนาคา เปิดทุกวัน 09:00–19:30 น. โทรหรือสอบถามทาง LINE ได้ทุกวัน" en={locationsEn.lead} /></p>
          <p className="reading" style={{ display: "flex", flexWrap: "wrap", gap: "var(--sp-2) var(--sp-5)" }}>
            {(en ? locationsEn.related : relatedTh).map((r) => <Link key={r.href} className="link-gold" href={r.href}>{r.label}</Link>)}
          </p>
          <nav className="lux-ed-ct-index lux-ed-ct-index--dark" aria-label={en ? "Branches" : "สาขา"}>
            <ol>
              {branches.map((b) => (
                <li key={b.id}>
                  <a href={`#${b.id}`}>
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
      </section>

      {branches.map((b, idx) => {
        const all = photosOf(b.id);
        const lead = all.find((p) => p.id === LEAD[b.id]) ?? all[0];
        // 394AFAAD (candid selfie) stays in the inventory but is not placed on this page.
        const rest = all.filter((p) => p !== lead && p.id !== "394AFAAD");
        return (
          <section key={b.id} id={b.id} className={`section ${idx % 2 === 0 ? "section--white" : "section--ivory"}`}>
            <div className="container loc-block">
              <div className="loc-block__info">
                <div className="lux-ed-lc-head">
                <p className="loc-no en">{b.number}</p>
                <p className="label"><T th={`สาขา ${b.number}`} en={`Branch ${b.number}`} /></p>
                <h2>{b.brandName}</h2>
                <p className="bcard__name"><T th={b.nameTh} en={b.nameEn ?? b.nameTh} /></p>
                {!en && b.gbpName && <p className="bcard__name">{b.brandName} ({b.gbpName})</p>}
                </div>
                <div className="lux-ed-lc-body">
                <dl className="facts facts--large">
                  {b.locationNote && (<><dt><T th="ตำแหน่ง" en="Location" /></dt><dd>{en ? b.locationNoteEn ?? b.locationNote : b.locationNote}</dd></>)}
                  <dt><T th="ที่อยู่" en="Address" /></dt><dd>{en ? b.addressEn ?? b.address : b.address}</dd>
                  <dt><T th="เวลาเปิดทำการ" en="Opening hours" /></dt><dd><T th={b.hours} en={b.hoursEn} /><OpenStatus openMin={b.openMin} closeMin={b.closeMin} /></dd>
                  <dt><T th="โทรศัพท์" en="Telephone" /></dt><dd><a href={b.phoneHref}>{b.phoneDisplay}</a></dd>
                  {b.services.xray && (<><dt><T th="ตรวจสอบด้วยเครื่อง X-Ray" en="X-Ray inspection" /></dt><dd><T th="มีบริการ" en="Available" /></dd></>)}
                  {b.services.consignment && (<><dt><T th="รับฝากขาย" en="Consignment" /></dt><dd><T th="มีบริการ" en="Available" />{!en && <> · <Link className="link-gold" href="/services/consignment">รายละเอียดบริการรับฝากขาย</Link></>}</dd></>)}
                  {b.services.pawnTicket && (<><dt><T th="รับซื้อและไถ่ถอนตั๋วจำนำ" en="Pawn ticket purchase & redemption" /></dt><dd><T th="มีบริการ" en="Available" />{!en && <> · <Link className="link-gold" href="/pawn-ticket">รายละเอียดบริการตั๋วจำนำ</Link></>}</dd></>)}
                  {b.services.goldMelting && (<><dt><T th="บริการหลอมทอง" en="Gold melting" /></dt><dd><T th="มีบริการ (เฉพาะสาขานี้)" en="Available (this branch only)" />{!en && <> · <Link className="link-gold" href="/services/gold-melting">รายละเอียดบริการหลอมทอง</Link></>}</dd></>)}
                </dl>
                <div className="inquiry">
                  <a className="btn btn--primary" href={b.phoneHref} aria-label={en ? `Call ${b.phoneDisplay}` : `โทร ${b.phoneDisplay}`}><T th="โทรหาสาขา" en="Call" /></a>
                  <a className="btn btn--secondary" href={b.mapsUrl} target="_blank" rel="noopener noreferrer"><T th="นำทางด้วย Google Maps" en="Directions on Google Maps" /></a>
                  {/* LINE enquiry for this branch (Local SEO Quick Win, owner-approved 2026-12-20). */}
                  <LineLink className="btn btn--secondary"><T th="สอบถามทาง LINE" en="Enquire on LINE" /></LineLink>
                  <a className="link-gold" href={b.mapsUrl} target="_blank" rel="noopener noreferrer"><T th="อ่านรีวิวลูกค้าบน Google" en="Customer reviews on Google" /></a>
                </div>
                <BranchMap branch={b} lang={en ? "en" : "th"} />
                </div>
              </div>
              <div className="loc-photos">
                <div className={`loc-photos__lead frame-offset lux-ed-lc-lead${lead.height > lead.width ? " lux-ed-lc-lead--p" : ""}`}>
                  <Photo photo={lead} ratio={ratioOf(lead)} priority={idx === 0} sizes="(min-width:1024px) 55vw, 100vw" />
                </div>
                <div className="lux-ed-lc-rest">
                  {twoColumns(rest).map((col, k) => (
                    <div key={k} className="lux-ed-lc-col">
                      {col.map((p) => <Photo key={p.id} photo={p} ratio={ratioOf(p)} sizes="(min-width:1024px) 27vw, 50vw" />)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* Hidden until GOOGLE_PLACES_API_KEY is set; the branch card still links to reviews on Google Maps. */}
            {googleReviewsEnabled() && <BranchReviews branchId={b.id} />}
          </section>
        );
      })}

      {/* Thai only: 4 branch FAQs with FAQPage JSON-LD, built from confirmed branch facts (no parking, fees or prices). */}
      {/* Branch FAQs with FAQPage JSON-LD, built from confirmed branch facts (no parking, fees or prices).
          Thai: 4 existing + 2 P1 questions. English: the same 6 questions (P1, owner-approved 2026-12-20). */}
      {en ? <FaqSection groups={locationsFaqEn} title="Frequently Asked Questions" tone="white" lang="en" /> : <FaqSection groups={locationsFaqWithP1} tone="white" />}

      <ContactCta />
    </div>
  );
}
