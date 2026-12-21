"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { T, useLang } from "@/components/i18n/LangProvider";
import type { GoldPrices } from "@/lib/gold";
import { formatGoldStamp } from "@/lib/gold-format";

const REFRESH_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const SOURCE_SITE = "https://www.goldtraders.or.th/";

type State = { status: "loading" } | { status: "ok"; data: GoldPrices } | { status: "error"; last: GoldPrices | null };

/** Reference gold price (Home + Services). Prices come only from /api/gold; nothing is hard-coded. */
/** `label`: optional eyebrow text (the English home page passes its own); defaults to "Gold Price Reference". */
/** `initialData`: reference price fetched on the server for the first HTML (P1 SSR, owner-approved 2026-12-20).
 *  null/absent: starts in the loading state and the client fetches /api/gold, as before. */
export default function GoldPrice({ variant, label = "Gold Price Reference", initialData = null }: { variant: "home" | "services"; label?: string; initialData?: GoldPrices | null }) {
  const [state, setState] = useState<State>(initialData ? { status: "ok", data: initialData } : { status: "loading" });
  // English readers: the English We Buy page has the same gold-buying section (the services page is Thai-only).
  const { lang } = useLang();
  const buyingHref = lang === "en" ? "/en/we-buy#gold-precious-metals" : "/services#gold-precious-metals";

  useEffect(() => {
    let alive = true;
    let last: GoldPrices | null = null;
    const load = async () => {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), FETCH_TIMEOUT_MS);
      try {
        const res = await fetch("/api/gold", { cache: "no-store", signal: ctl.signal });
        const json = await res.json();
        if (!res.ok || !json?.ok || !json.data) throw new Error("bad");
        last = json.data as GoldPrices;
        if (alive) setState({ status: "ok", data: last });
      } catch {
        if (alive) setState({ status: "error", last });
      } finally {
        clearTimeout(t);
      }
    };
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const data = state.status === "ok" ? state.data : state.status === "error" ? state.last : null;
  // The table frame is always rendered (loading, error, ok) so the box never changes height when prices arrive.
  const allRows = [
    { key: "bar", th: "ทองคำแท่ง", en: "Gold bar", p: data?.bar ?? null },
    { key: "orn", th: "ทองรูปพรรณ", en: "Ornament gold", p: data?.ornament ?? null },
  ];
  const priced = allRows.filter((g) => g.p && (g.p.buy || g.p.sell));
  const rows = data && priced.length > 0 ? priced : allRows;

  return (
    <section className={`section section--ivory gp gp--${variant}`} aria-labelledby={`gp-h-${variant}`}>
      <div className="container gp__wrap">
        <header className="gp__head">
          <p className="label">{label}</p>
          <h2 id={`gp-h-${variant}`} className="gp__title"><T th="ราคาทองคำอ้างอิง" en="Reference Gold Price" /></h2>
          <p className="gp__stamp" aria-live="polite" style={{ minHeight: "3.2em" }}>
            {data ? (
              <>
                <T th="ประกาศล่าสุด" en="Latest announcement" /><br /><span>{formatGoldStamp(data.updateDate, data.updateTime, lang)}</span>
              </>
            ) : state.status === "loading" ? (
              <T th="กำลังอัปเดตราคาล่าสุด…" en="Syncing latest price…" />
            ) : null}
          </p>
        </header>

        <div className="gp__main">
          {state.status === "error" && (
            <p className="gp__warn" role="status">
              {data ? (
                <T
                  th={`ไม่สามารถอัปเดตราคาได้ในขณะนี้ ราคาด้านล่างเป็นข้อมูลที่ประกาศเมื่อ ${data.updateDate} ${data.updateTime} ไม่ใช่ราคาปัจจุบัน`}
                  en={`Prices could not be updated right now. The prices below were announced on ${formatGoldStamp(data.updateDate, data.updateTime, "en")} and are not current.`}
                />
              ) : (
                <T th="ขณะนี้ไม่สามารถแสดงราคาทองคำได้ กรุณาสอบถามราคาล่าสุดกับสาขา" en="Gold prices are unavailable at the moment. Please ask a branch for the latest price." />
              )}
            </p>
          )}

          <table className={`gp__tbl${state.status === "error" && data ? " gp__tbl--stale" : ""}`}>
              <caption className="sr-only"><T th="ราคาทองคำอ้างอิง หน่วยบาท" en="Reference gold prices in baht" /></caption>
              <thead>
                <tr>
                  <td><span className="sr-only"><T th="ประเภททอง" en="Type" /></span></td>
                  <th scope="col"><T th="รับซื้อ" en="We buy" /> <span className="gp__u">(<T th="บาท" en="THB" />)</span></th>
                  <th scope="col"><T th="ขายออก" en="Sell" /> <span className="gp__u">(<T th="บาท" en="THB" />)</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((g) => (
                  <tr key={g.key}>
                    <th scope="row"><T th={g.th} en={g.en} /> <span className="gp__pct en">96.5%</span></th>
                    <td className="en" style={{ fontVariantNumeric: "tabular-nums" }}>{data ? (g.p?.buy ?? "—") : "—"}</td>
                    <td className="en" style={{ fontVariantNumeric: "tabular-nums" }}>{data ? (g.p?.sell ?? "—") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="gp__fine">
              {data && (
                <>
                  <T th="แหล่งข้อมูล: " en="Source: " />
                  <a className="link-gold" href={SOURCE_SITE} target="_blank" rel="noopener noreferrer"><T th="สมาคมค้าทองคำแห่งประเทศไทย" en="Gold Traders Association of Thailand" /></a>
                  {" · "}
                </>
              )}
              <T
                th="ราคาที่แสดงเป็นราคาอ้างอิงจากสมาคมค้าทองคำแห่งประเทศไทย ราคาเสนอซื้อจริงขึ้นอยู่กับประเภทสินค้า น้ำหนัก เปอร์เซ็นต์ทอง และผลการตรวจสอบจากทางร้าน"
                en="Prices shown are reference prices from the Gold Traders Association of Thailand. Actual purchase offers depend on the type of item, weight, gold purity and the shop's inspection results."
              />
              {variant === "home" && (
                <>
                  {" "}
                  <Link className="link-gold" href={buyingHref}><T th="ดูบริการรับซื้อทองคำและโลหะมีค่า" en="View our gold & precious metals buying service" /></Link>
                </>
              )}
            </p>
        </div>

      </div>
    </section>
  );
}
