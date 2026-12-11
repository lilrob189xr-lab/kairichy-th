"use client";

import { branches } from "@/data/branches";
import { T, useLang } from "@/components/i18n/LangProvider";
import Icon from "@/components/ui/Icon";

/**
 * Credibility strip built only from confirmed facts in branches.ts.
 * Phase 7A.2: daily opening, branch count, X-Ray. 2026-12-11 (owner request): adds gold and diamond buying
 * (both branches) and gold melting, which only the RICHY GOLD Naka Market branch offers.
 * Layout: 2 columns on mobile (an odd last item spans both), 5 in one row from 1024px.
 */
export default function FactsBar() {
  const { lang } = useLang();
  const everyDay = branches.every((b) => b.hours.startsWith("ทุกวัน"));
  const xrayBoth = branches.every((b) => b.services.xray);
  const meltingBranch = branches.find((b) => b.services.goldMelting);
  return (
    <section className="facts-bar" aria-label={lang === "en" ? "At a glance" : "ข้อมูลโดยสรุป"}>
      <div className="container">
        <ul className="facts-bar__grid facts-bar__grid--five">
          {everyDay && (
            <li className="facts-bar__item">
              <Icon name="clock" className="facts-bar__icon" />
              <span className="facts-bar__k"><T th="เปิดทุกวัน" en="Open Daily" /></span>
              <span className="facts-bar__v"><T th="ทั้งสองสาขา" en="Both branches" /></span>
            </li>
          )}
          <li className="facts-bar__item">
            <Icon name="pin" className="facts-bar__icon" />
            <span className="facts-bar__k"><T th={`${branches.length} สาขา`} en={`${branches.length} Branches`} /></span>
            <span className="facts-bar__v"><T th="ในภูเก็ต" en="Based in Phuket" /></span>
          </li>
          {xrayBoth && (
            <li className="facts-bar__item">
              <Icon name="shield" className="facts-bar__icon" />
              <span className="facts-bar__k en">X-Ray</span>
              <span className="facts-bar__v"><T th="ตรวจสอบโลหะมีค่า" en="Precious Metal Inspection" /></span>
            </li>
          )}
          <li className="facts-bar__item">
            <Icon name="diamond" className="facts-bar__icon" />
            <span className="facts-bar__k"><T th={<>รับซื้อ<span style={{ whiteSpace: "nowrap" }}>ทองและเพชร</span></>} en="We Buy Gold & Diamonds" /></span>
            <span className="facts-bar__v"><T th="บริการรับซื้อ" en="Buying service" /></span>
          </li>
          {meltingBranch && (
            <li className="facts-bar__item">
              <Icon name="goldbar" className="facts-bar__icon" />
              <span className="facts-bar__k"><T th={<>บริการ<span style={{ whiteSpace: "nowrap" }}>หลอมทอง</span></>} en="Gold Melting" /></span>
              <span className="facts-bar__v"><T th={<>RICHY GOLD <span style={{ whiteSpace: "nowrap" }}>สาขาตลาดท้ายรถนาคา</span></>} en="RICHY GOLD, Naka Market branch" /></span>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
