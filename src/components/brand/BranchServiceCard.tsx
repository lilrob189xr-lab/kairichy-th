import type { Branch } from "@/data/branches";
import { T } from "@/components/i18n/LangProvider";
import OpenStatus from "@/components/i18n/OpenStatus";

/**
 * Branch card for a service page. Renders only if the branch offers the service (flags live in branches.ts).
 * pawnTicket (รับซื้อและไถ่ถอนตั๋วจำนำ) is offered at both branches (owner-confirmed 2026-12-08), so it has no flag.
 */
export default function BranchServiceCard({ branch: b, service, lang = "th" }: { branch: Branch; service: "xray" | "melting" | "pawnTicket"; lang?: "th" | "en" }) {
  const available = service === "pawnTicket" ? true : service === "xray" ? b.services.xray : b.services.goldMelting;
  if (!available) return null;
  return (
    <article className="mini mini--large contact-card svc-branch">
      <p className="label gold"><T th={`สาขา ${b.number}`} en={`Branch ${b.number}`} /></p>
      <h3>{b.brandName}</h3>
      <p><T th={b.nameTh} en={b.nameEn ?? b.nameTh} /></p>
      <p className="svc-branch__ok"><span aria-hidden="true">✓</span> <T th="มีบริการที่สาขานี้" en="Available at this branch" /></p>
      <dl className="facts">
        <dt><T th="ที่อยู่" en="Address" /></dt><dd>{lang === "en" ? b.addressEn ?? b.address : b.address}</dd>
        <dt><T th="เวลาเปิดทำการ" en="Hours" /></dt><dd><T th={b.hours} en={b.hoursEn} /></dd>
        <dt><T th="สถานะ" en="Status" /></dt><dd><OpenStatus openMin={b.openMin} closeMin={b.closeMin} /></dd>
        <dt><T th="โทรศัพท์" en="Phone" /></dt><dd><a href={b.phoneHref}>{b.phoneDisplay}</a></dd>
      </dl>
      <div className="inquiry">
        <a className="btn btn--primary" href={b.phoneHref}><T th="โทร" en="Call" /> {b.phoneDisplay}</a>
        <a className="btn btn--secondary" href={b.mapsUrl} target="_blank" rel="noopener noreferrer"><T th="เปิด Google Maps" en="Open Google Maps" /></a>
      </div>
    </article>
  );
}
