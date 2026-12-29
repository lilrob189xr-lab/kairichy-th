import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import Link from "next/link";
import type { ReactNode } from "react";
import { branches, getBranch } from "@/data/branches";
import { jsonLd, branchLd, breadcrumbLd } from "@/lib/jsonld";
import { photos } from "@/data/photos";
import Photo from "@/components/ui/Photo";
import GreekIcon, { GreekKey } from "@/components/ui/GreekIcon";
import BranchCard from "@/components/brand/BranchCard";
import GoldPrice from "@/components/brand/GoldPrice";
import { getGold } from "@/lib/gold";
import ContactCta from "@/components/brand/ContactCta";
import LineLink from "@/components/i18n/LineLink";
import FaqSection from "@/components/brand/FaqSection";
import ArticleList from "@/components/brand/ArticleList";
import { meltingFaq } from "@/data/service-faq";

// Search intent: the shop (ร้านหลอมทองภูเก็ต, รับซื้อทองคำ, RICHY GOLD), a KAI RICHY branch.
// /services/gold-melting covers the service details and steps; /we-buy covers buying in depth.
// Search intent: gold melting at the Naka branch. "รับซื้อทอง ภูเก็ต" is targeted by /we-buy, so it is not in this title.
// CTR update for preview (owner chose the recommended draft 2026-12-23, preview only, not approved for production).
// 2026-12-24 09:27: owner chose "B", the non-repeated Thai title (preview only, not approved for production).
// 2026-12-27: the melting fee is no longer shown (requested the same day, replaces #145); the title leads with the
// melting time instead. Preview only until the owner merges.
// og/twitter are built from pageTitle/pageDescription by pageSocial, so the share text follows the new strings
// automatically. schemaDescription below is unchanged.
const pageTitle = { absolute: "ร้านหลอมทองภูเก็ต ตลาดนาคา เตาในร้าน X-Ray ฟรี 3 ชิ้น | RICHY GOLD" };
const pageDescription =
  "หลอมทองเก่า ทองชำรุด เศษทอง ที่ตลาดท้ายรถนาคา ภูเก็ต ชั่งน้ำหนักให้ดูและแจ้งค่าใช้จ่ายก่อนหลอม งานทั่วไปประมาณ 10–20 นาที รับซื้อทองเก่า เปิดทุกวัน 09:00–19:30 ทัก LINE หรือโทร 082-974-4242";
// Structured data keeps the description it had before this change (no Schema edits in this round).
const schemaDescription =
  "RICHY GOLD (ริชชี่โกลด์ หลอมทอง) ร้านหลอมทองและรับซื้อทองคำในภูเก็ต อีกหนึ่งสาขาของ KAI RICHY ที่ตลาดท้ายรถนาคา รับหลอมทอง รับซื้อทองเก่า ทองชำรุด ตรวจเปอร์เซ็นต์ทองด้วย X-Ray โทร 082-974-4242";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/richy-gold", pageSocial("/richy-gold", { title: pageTitle, description: pageDescription })),
};

/* Decorative line icons (24px grid, currentColor), matching GreekIcon's stroke style. */
type IconName = "bar" | "ring" | "flame" | "refine" | "scan" | "pin" | "diamond" | "shield" | "ticket";
const PATHS: Record<IconName, ReactNode> = {
  bar: (<><path d="M3.5 17.5 6 10h12l2.5 7.5z" /><path d="M8.5 10 7.5 6.5h9L15.5 10" /></>),
  ring: (<><circle cx="12" cy="15" r="5.5" /><path d="M9.5 6.5 12 3l2.5 3.5L12 10z" /></>),
  flame: (<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.3 1.2.9 2 1.7 2.4C10.5 8.5 11 6 12 3z" />),
  refine: (<><path d="M12 3c3 4 5.5 6.6 5.5 10a5.5 5.5 0 0 1-11 0C6.5 9.6 9 7 12 3z" /><path d="M9.5 14a2.6 2.6 0 0 0 2 2.4" /></>),
  scan: (<><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /><path d="m8 10.5 1.8 1.8L13 9" /></>),
  pin: (<><path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0C5.5 15.4 12 21 12 21z" /><circle cx="12" cy="10" r="2.3" /></>),
  diamond: (<path d="M6 3h12l4 6-10 12L2 9zM2 9h20M9 3 7 9l5 12 5-12-2-6" />),
  shield: (<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5" />),
  ticket: (<><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" /><path d="M15 7v10" strokeDasharray="1.5 2" /></>),
};
function Icon({ name, size = 30 }: { name: IconName; size?: number }) {
  return (
    <svg className="greek-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>
  );
}

/** Section header: gold eyebrow, Thai headline, English line (both languages always shown). */
function Head({ icon, label, th, en, green }: { icon: ReactNode; label: string; th: string; en: string; green?: boolean }) {
  return (
    <header className="shead">
      <p className={`label shead__label${green ? " shead__label--green" : ""}`}>{icon}{label}</p>
      <h2>{th}</h2>
      <p className="reading lead" style={{ fontStyle: "italic", marginTop: 4 }}>{en}</p>
    </header>
  );
}

const services = [
  { icon: "bar", th: "รับซื้อทองคำทุกประเภท", en: "Gold Buying",
    dth: "ทองคำแท้ ทองเก่า ทองโบราณ และทองชำรุด ให้ราคายุติธรรม อธิบายที่มาของราคาได้ชัดเจนทุกขั้นตอน",
    den: "Genuine, vintage, antique and damaged gold, at fair prices with the basis of every price clearly explained.",
    href: "/we-buy", link: "รายละเอียดการรับซื้อทอง เพชร นาฬิกาหรู ในภูเก็ต" },
  { icon: "ring", th: "รับซื้อทองรูปพรรณ", en: "Gold Jewelry Buying",
    dth: "เครื่องประดับทองทุกรูปแบบ ทุกแหล่งที่มา ประเมินอย่างเที่ยงตรงตามน้ำหนักและความบริสุทธิ์ ราคาโปร่งใส",
    den: "Gold jewelry of every design and origin, valued precisely by weight and purity, at transparent prices." },
  { icon: "flame", th: "บริการหลอมทอง", en: "Gold Melting",
    dth: "บริการหลอมทองที่ชัดเจน ตรวจสอบได้ ให้บริการเฉพาะสาขา RICHY GOLD ตลาดท้ายรถนาคา",
    den: "Clear, verifiable gold melting, offered exclusively at our RICHY GOLD branch, Naka Market.",
    href: "/services/gold-melting", link: "รายละเอียดบริการหลอมทองและคำถามที่พบบ่อย" },
  { icon: "refine", th: "วิเคราะห์และแปรรูปทอง", en: "Gold Refining",
    dth: "วิเคราะห์คุณภาพทองอย่างแม่นยำ และแปรรูปให้ตรงความต้องการ โปร่งใสทุกขั้นตอน",
    den: "Precise gold analysis and refining to your exact needs, transparent at every step." },
  { icon: "scan", th: "ตรวจสอบเปอร์เซ็นต์ทอง", en: "Gold Purity Testing",
    dth: "ตรวจเปอร์เซ็นต์ทองอย่างแม่นยำด้วยเครื่อง X-Ray แบบไม่ทำลายชิ้นงาน เพื่อความมั่นใจสูงสุด ที่ทั้งสองสาขา",
    den: "Accurate gold-purity testing with non-destructive X-Ray, for complete confidence, at both branches." },
  // Owner-confirmed 2026-12-08: both branches offer these; only gold melting is Naka only.
  { icon: "diamond", th: "ซื้อ ขาย และแลกเปลี่ยนเพชรแท้และทองคำ", en: "Diamonds & Gold: Buy, Sell, Exchange",
    dth: "ซื้อ ขาย และแลกเปลี่ยนเพชรแท้และทองคำ ที่ทั้งสองสาขา",
    den: "We buy, sell and exchange genuine diamonds and gold, at both branches." },
  { icon: "shield", th: "รับฝากขาย", en: "Consignment",
    dth: "รับฝากขายทองคำ เพชร และนาฬิกา Rolex ที่ทั้งสองสาขา",
    den: "We sell gold, diamonds and Rolex watches on consignment, at both branches.",
    href: "/services/consignment", link: "รายละเอียดบริการรับฝากขาย" },
  { icon: "ticket", th: "รับซื้อและไถ่ถอนตั๋วจำนำ", en: "Pawn Ticket Purchase & Redemption",
    dth: "รับพิจารณาซื้อตั๋วจำนำและรับดำเนินการไถ่ถอนทรัพย์สินมีค่า ที่ทั้งสองสาขา",
    den: "We consider buying pawn tickets and can handle the redemption of valuables, at both branches." },
] as const;

const reasons: { icon: ReactNode; th: string; en: string }[] = [
  { icon: <GreekIcon name="scales" size={26} />, th: "ราคายุติธรรม โปร่งใสทุกขั้นตอน", en: "Fair, transparent pricing at every step" },
  { icon: <Icon name="scan" size={26} />, th: "ตรวจสอบแม่นยำด้วย X-Ray แบบไม่ทำลายชิ้นงาน", en: "Precise, non-destructive X-Ray testing" },
  { icon: <GreekIcon name="column" size={26} />, th: "ราคาอ้างอิงจากสมาคมค้าทองคำแห่งประเทศไทย ตรวจสอบได้", en: "Verifiable reference prices from the Gold Traders Association of Thailand" },
  { icon: <Icon name="bar" size={26} />, th: "บริการประเมินมูลค่าสินค้า ณ สาขา อธิบายผลได้ชัดเจน", en: "On-site valuation at the branch, with results clearly explained" },
  { icon: <Icon name="pin" size={26} />, th: "สองสาขาในภูเก็ต ดูแลทาง LINE และโทรศัพท์", en: "Two Phuket branches, with personal service on LINE and by phone" },
];

// Melting steps supplied 2026-12-27. Weighing is in front of the customer; never claim that the melting itself is.
const meltingSteps = [
  { title: "ตรวจและแยกประเภทชิ้นงาน", body: "ดูว่าเป็นทองรูปพรรณ ทองเก่า ทองชำรุด หรือเศษทอง" },
  { title: "ชั่งน้ำหนักต่อหน้าลูกค้า", body: "เห็นน้ำหนักก่อนหลอมพร้อมกัน" },
  { title: "แยกวัสดุที่ไม่ใช่ทอง", body: "เช่น พลอยหรือชิ้นส่วนอื่น และคืนให้ลูกค้า" },
  { title: "ตรวจเปอร์เซ็นต์ทอง", body: "ด้วยเครื่อง X-Ray (XRF) แบบไม่ทำลายชิ้นงาน ฟรี 3 ชิ้นแรก" },
  { title: "แจ้งทางเลือกและค่าใช้จ่าย", body: "ลูกค้าตัดสินใจก่อน แล้วจึงเริ่มหลอม น้ำหนักหลังหลอมอาจต่างจากก่อนหลอม ทางร้านจะอธิบายให้ทราบก่อนเริ่มงาน" },
  { title: "หลอมด้วยเตาในร้าน", body: "งานทั่วไปประมาณ 10–20 นาที หากมีหลายชิ้นหรือต้องคัดแยกเพิ่มอาจนานกว่านั้น" },
  { title: "ชั่งและตรวจอีกครั้งหลังหลอม", body: "แจ้งน้ำหนักและเปอร์เซ็นต์ทองให้ทราบ" },
];

const gallery = ["4329AD16", "84B55986", "D7C57040", "XRAY"] as const;

export default async function RichyGoldPage() {
  // P1 gold price SSR: null on failure or timeout, then the client loads it as before.
  const gold = await getGold();
  const naka = branches.filter((b) => b.services.goldMelting);
  const nk = getBranch("richy-gold-naka");
  const ld = [
    branchLd(nk,"/richy-gold", schemaDescription),
    breadcrumbLd([{ name: "หน้าแรก", path: "/" }, { name: "RICHY GOLD หลอมทอง ภูเก็ต", path: "/richy-gold" }]),
  ];
  return (
    <div className="air">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      {/* Hero */}
      <section className="page-hero page-hero--split wb-hero">
        <div className="container">
          <div>
            <p className="label gold"><GreekIcon name="wreath" size={18} />RICHY GOLD · by KAI RICHY</p>
            <h1><span style={{ whiteSpace: "nowrap" }}>ร้านหลอมทองภูเก็ต</span> <span style={{ whiteSpace: "nowrap" }}>RICHY GOLD</span> <span style={{ whiteSpace: "nowrap" }}>ตลาดท้ายรถนาคา</span></h1>
            <p className="reading lead"><strong>มีเตาหลอมและเครื่อง X-Ray (XRF) ในร้าน งานทั่วไปใช้เวลาประมาณ 10–20 นาที</strong> สอบถามค่าบริการตามชิ้นงานได้ทาง LINE หรือโทร {nk.phoneDisplay}</p>
            <p className="reading lead"><strong>ตรวจเปอร์เซ็นต์ทองด้วยเครื่อง X-Ray ฟรี 3 ชิ้นแรก</strong> ต่อลูกค้าต่อครั้ง ชิ้นที่ 4 เป็นต้นไป 100 บาทต่อชิ้น</p>
            <p className="reading lead">ริชชี่โกลด์ หลอมทอง อีกหนึ่งสาขาของ KAI RICHY ในภูเก็ต ที่ตลาดท้ายรถนาคา ดูแลตั้งแต่การหลอมทอง การรับซื้อทองคำ การแปรรูป ไปจนถึงการตรวจสอบความบริสุทธิ์ ด้วยราคายุติธรรมและความโปร่งใสทุกขั้นตอน</p>
            <p className="reading lead">ต้องการขายทอง เพชร หรือนาฬิกา? ดูรายละเอียดที่หน้า <Link className="link-gold" href="/we-buy">รับซื้อทอง เพชร และนาฬิกาหรู ในภูเก็ต</Link></p>
            <div className="inquiry">
              <LineLink className="btn btn--primary">ประเมินราคาทอง</LineLink>
              <a className="btn btn--secondary" href={nk.phoneHref}>โทร {nk.phoneDisplay}</a>
            </div>
          </div>
          <div className="page-hero__media frame-offset wb-hero__media">
            <Photo photo={photos["4329AD16"]} ratio="4 / 3" priority sizes="(min-width:1024px) 40vw, 90vw" />
          </div>
        </div>
      </section>
      <GreekKey />

      {/* Services */}
      <section className="section section--ivory" id="services">
        <div className="container">
          <Head icon={<GreekIcon name="laurel" size={18} />} label="Our Services" th="บริการของ RICHY GOLD" en="Fair prices and precise testing for every gold need" />
          <ul className="svc">
            {services.map((s) => (
              <li key={s.en} className="svc__item">
                <span className="svc__no"><Icon name={s.icon} /></span>
                <div>
                  <span className="svc__th">{s.th}</span>
                  <span className="svc__en">{s.en}</span>
                  <p style={{ margin: "8px 0 2px" }}>{s.dth}</p>
                  <p style={{ margin: 0, fontStyle: "italic", opacity: 0.8 }}>{s.den}</p>
                  {"href" in s && <p style={{ margin: "8px 0 0" }}><Link className="link-gold" href={s.href}>{s.link}</Link></p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <GreekKey />

      {/* Why */}
      <section className="section section--forest" id="why">
        <div className="container">
          <Head icon={<GreekIcon name="column" size={18} />} label="Why RICHY GOLD" th="ทำไมต้อง RICHY GOLD" en="Trust, built on transparent pricing and precise testing" />
          <ul className="dlist">
            {reasons.map((r, i) => (
              <li key={i} style={{ gridTemplateColumns: "44px 1fr" }}>
                <span className="dlist__no">{r.icon}</span>
                <span>
                  <span className="dlist__th">{r.th}</span>
                  <span className="dlist__en">{r.en}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Melting steps (WE BUY markup) */}
      <section className="section section--white" id="melting-steps">
        <div className="container">
          <header className="shead">
            <p className="label shead__label"><Icon name="flame" size={18} />How It Works</p>
            <h2>ขั้นตอนหลอมทองที่ RICHY GOLD</h2>
            <p className="reading lead">ชั่งน้ำหนักต่อหน้า แจ้งค่าใช้จ่ายก่อนหลอมทุกครั้ง</p>
          </header>
          <ol className="steps">
            {meltingSteps.map((s, i) => (
              <li key={s.title} className="step">
                <span className="step__no en">{String(i + 1).padStart(2, "0")}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="inquiry" style={{ marginTop: "var(--sp-6)" }}>
            <LineLink className="btn btn--primary">ถามทาง LINE</LineLink>
            <a className="btn btn--secondary" href={nk.phoneHref}>โทร {nk.phoneDisplay}</a>
          </div>
        </div>
      </section>

      {/* Live reference price (fetches /api/gold; nothing hard-coded) */}
      <GoldPrice variant="home" initialData={gold.ok ? gold.data : null} />

      {/* Gallery: owner-approved photos only */}
      <section className="section section--white" id="gallery">
        <div className="container">
          <Head icon={<GreekIcon name="wreath" size={18} />} label="Gallery" th="ภาพจากสาขา" en="A glimpse inside our branch" />
          <div style={{ display: "grid", gap: "var(--sp-4)", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
            {gallery.map((k) => (
              <Photo key={k} photo={photos[k]} ratio="4 / 3" sizes="(min-width:1024px) 25vw, 90vw" />
            ))}
          </div>
        </div>
      </section>

      {/* Branch that offers melting */}
      <section className="section section--ivory" id="branch">
        <div className="container">
          <Head icon={<GreekIcon name="scales" size={18} />} label="Branch" th="สาขาหลอมทอง RICHY GOLD" en="RICHY GOLD melting branch, Naka Market" />
          <div className="contact-grid contact-grid--single">
            {naka.map((b) => <BranchCard key={b.id} branch={b} cover={photos["636A36E8"]} />)}
          </div>
        </div>
      </section>

      {/* 4 existing gold-melting FAQs (with FAQPage JSON-LD via FaqSection) */}
      <FaqSection groups={meltingFaq} tone="white" />

      {/* Natural internal links to the gold-melting guide & related gold article */}
      <section className="section section--ivory svc-guides">
        <div className="container">
          <ArticleList slugs={["gold-melting-guide", "how-to-check-real-gold"]} heading="บทความที่เกี่ยวข้องกับการหลอมทอง" />
        </div>
      </section>

      <ContactCta />
    </div>
  );
}

// P1 gold price SSR (owner-approved 2026-12-20): regenerate so the reference price in the first HTML stays fresh.
export const revalidate = 300;
