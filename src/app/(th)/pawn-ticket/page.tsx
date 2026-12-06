import type { Metadata } from "next";
import Link from "next/link";
import { getBranch } from "@/data/branches";
import { photos } from "@/data/photos";
import { pawnTicket as pt } from "@/data/pawn-ticket";
import { pageSocial } from "@/lib/seo";
import Photo from "@/components/ui/Photo";
import LineLink from "@/components/i18n/LineLink";
import OpenStatus from "@/components/i18n/OpenStatus";
import s from "./pawn-ticket.module.css";

// รับซื้อ–ไถ่ถอนตั๋วจำนำ: RICHY GOLD, Naka branch only (Thai page; no English version yet).
// Copy is owner-approved (src/data/pawn-ticket.ts). No structured data: nothing here is a rating, price or offer.
const pageTitle = { absolute: "รับซื้อ–ไถ่ถอนตั๋วจำนำ ภูเก็ต | RICHY GOLD สาขานาคา" };
const pageDescription =
  "รับพิจารณาซื้อตั๋วจำนำและรับดำเนินการไถ่ถอนทองคำ เพชร เครื่องประดับ และทรัพย์สินมีค่า ที่ RICHY GOLD สาขานาคา ภูเก็ต";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...pageSocial(pt.path, { title: pageTitle, description: pageDescription }),
};

const no = (i: number) => String(i + 1).padStart(2, "0");

export default function PawnTicketPage() {
  const b = getBranch(pt.branchId);
  return (
    <div className="air">
      {/* 1. Hero */}
      <section className="page-hero">
        <div className="container">
          <p className="label gold">Pawn Ticket Service</p>
          <h1>{pt.title}</h1>
          <p className={s.brand}><span className="en">{b.brandName}</span> · {pt.subtitle.replace("RICHY GOLD ", "")}</p>
          <p className="reading lead">{b.nameTh}</p>
          <div className="inquiry">
            <LineLink className="btn btn--primary">สอบถามทาง LINE</LineLink>
            <a className="btn btn--secondary" href={b.phoneHref}>โทร {b.phoneDisplay}</a>
          </div>
        </div>
      </section>

      {/* 2. Introduction + highlights */}
      <section className="section section--ivory" aria-labelledby="pt-intro">
        <div className="container editorial">
          <div className="frame-offset" style={{ maxWidth: 520 }}>
            <Photo photo={photos["D7C57040"]} ratio="4 / 3" priority sizes="(min-width:1024px) 40vw, 100vw" />
          </div>
          <div className="editorial__text">
            <p className="label">About the service</p>
            <h2 id="pt-intro" className="ab-h2">เกี่ยวกับบริการ</h2>
            <span className="eyebrow-rule" />
            <p>{pt.intro}</p>
            <ul className={s.checks}>
              {pt.highlights.map((h) => <li key={h}>{h}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* 3. Purchase */}
      <section className="section section--forest" aria-labelledby="pt-buy">
        <div className="container">
          <p className="label">Ticket Purchase</p>
          <h2 id="pt-buy" className="ab-h2">รับพิจารณาซื้อตั๋วจำนำ</h2>
          <span className="eyebrow-rule" />
          <div className={s.pair}>
            {pt.purchase.map((p, i) => (
              <article key={p.title} className={s.panel}>
                <span className={`${s.no} en`}>{no(i)}</span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </article>
            ))}
          </div>
          <p className={s.onDarkNote}>{pt.purchaseNote}</p>
        </div>
      </section>

      {/* 4. Redemption */}
      <section className="section section--ivory" aria-labelledby="pt-redeem">
        <div className="container ab-split">
          <div>
            <p className="label">Redemption Assistance</p>
            <h2 id="pt-redeem" className="ab-h2">รับดำเนินการไถ่ถอนแทนลูกค้า</h2>
            <span className="eyebrow-rule" />
            <p className={s.prose}>{pt.redemption.body}</p>
          </div>
          <div>
            <ul className={s.checks}>
              {pt.redemption.conditions.map((c) => <li key={c}>{c}</li>)}
            </ul>
            <p className="note">{pt.redemption.note}</p>
          </div>
        </div>
      </section>

      {/* 5. Assets */}
      <section className="section section--forest" aria-labelledby="pt-assets">
        <div className="container editorial editorial--wide-first">
          <div className="editorial__text">
            <p className="label">Assets</p>
            <h2 id="pt-assets" className="ab-h2">ประเภททรัพย์สิน</h2>
            <span className="eyebrow-rule" />
            <p>{pt.assetsNote}</p>
          </div>
          <ul className="dlist">
            {pt.assets.map((a, i) => (
              <li key={a.th}>
                <span className="dlist__no en">{no(i)}</span>
                <span className="dlist__th">{a.th}<span className="dlist__en en">{a.en}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6. Institutions */}
      <section className="section section--ivory" aria-labelledby="pt-inst">
        <div className="container">
          <p className="label">Institutions</p>
          <h2 id="pt-inst" className="ab-h2">ตั๋วและเอกสารจากสถาบันที่รับพิจารณา</h2>
          <span className="eyebrow-rule" />
          <div className={s.trio}>
            {pt.institutions.map((x) => (
              <article key={x.th} className="mini">
                <h3 className={s.miniH}>{x.th}</h3>
                <p className={s.miniP}>{x.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Preparation + 8. Maturity */}
      <section className="section section--forest" aria-labelledby="pt-prep">
        <div className={`container ${s.pair}`}>
          <div>
            <p className="label">What to bring</p>
            <h2 id="pt-prep" className="ab-h2">เอกสารที่ควรเตรียม</h2>
            <span className="eyebrow-rule" />
            <ul className={`${s.checks} ${s.checksDark}`}>
              {pt.preparation.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </div>
          <div>
            <p className="label">Ticket status</p>
            <h2 className="ab-h2">ตั๋วครบกำหนดและเลยกำหนด</h2>
            <span className="eyebrow-rule" />
            <p className={s.onDarkProse}>{pt.maturity}</p>
            <p className={s.onDarkNote}>{pt.maturityNote}</p>
          </div>
        </div>
      </section>

      {/* 9. How it works */}
      <section className="section section--ivory" aria-labelledby="pt-steps">
        <div className="container">
          <p className="label">How it works</p>
          <h2 id="pt-steps" className="ab-h2">ขั้นตอนการใช้บริการ</h2>
          <span className="eyebrow-rule" />
          <ol className={`steps ${s.steps}`}>
            {pt.steps.map((st, i) => (
              <li key={st.title} className="step">
                <span className="step__no en">{no(i)}</span>
                <h3 className={s.stepH}>{st.title}</h3>
                <p>{st.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 10. Branch + 11. Contact (Naka only) */}
      <section className="section section--forest" aria-labelledby="pt-branch">
        <div className="container">
          <p className="label">Branch</p>
          <h2 id="pt-branch" className="ab-h2">ให้บริการเฉพาะสาขานาคา</h2>
          <span className="eyebrow-rule" />
          <div className={s.branch}>
            <article className="mini mini--large contact-card svc-branch">
              <p className="label gold">สาขา {b.number}</p>
              <h3>{b.brandName}</h3>
              <p>{b.nameTh}</p>
              <p className="svc-branch__ok"><span aria-hidden="true">✓</span> มีบริการที่สาขานี้</p>
              <dl className="facts">
                <dt>ที่อยู่</dt><dd>{b.address}</dd>
                <dt>เวลาเปิดทำการ</dt><dd>{b.hours}</dd>
                <dt>สถานะ</dt><dd><OpenStatus openMin={b.openMin} closeMin={b.closeMin} /></dd>
                <dt>โทรศัพท์</dt><dd><a href={b.phoneHref}>{b.phoneDisplay}</a></dd>
              </dl>
              <div className="inquiry">
                <a className="btn btn--primary" href={b.phoneHref}>โทร {b.phoneDisplay}</a>
                <LineLink className="btn btn--secondary">สอบถามทาง LINE</LineLink>
                <a className="btn btn--secondary" href={b.mapsUrl} target="_blank" rel="noopener noreferrer">เปิด Google Maps</a>
              </div>
            </article>
            <div className="svc-branch__photo">
              <Photo photo={photos["636A36E8"]} ratio="4 / 3" sizes="(min-width:1024px) 40vw, 90vw" />
            </div>
          </div>
          <p className={s.onDarkNote}>บริการนี้ไม่มีที่สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า · <Link className="link-gold" href="/locations">ดูทุกสาขา</Link></p>
        </div>
      </section>

      {/* 12. Disclaimer */}
      <section className="section section--ivory" aria-labelledby="pt-legal">
        <div className="container">
          <div className={s.legal}>
            <h2 id="pt-legal" className={s.legalH}>เงื่อนไขการให้บริการ</h2>
            <p>{pt.disclaimer}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
