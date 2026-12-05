"use client";

import { branches } from "@/data/branches";
import { T, useLang } from "@/components/i18n/LangProvider";
import Icon from "@/components/ui/Icon";

/**
 * Credibility strip built only from confirmed facts in branches.ts.
 * Phase 7A.2: single-line strip (daily opening, branch count, X-Ray) — replaces the separate Home highlights.
 */
export default function FactsBar() {
  const { lang } = useLang();
  const everyDay = branches.every((b) => b.hours.startsWith("ทุกวัน"));
  const xrayBoth = branches.every((b) => b.services.xray);
  return (
    <section className="facts-bar" aria-label={lang === "en" ? "At a glance" : "ข้อมูลโดยสรุป"}>
      <div className="container">
        <ul className="facts-bar__grid facts-bar__grid--inline">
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
        </ul>
      </div>
    </section>
  );
}
