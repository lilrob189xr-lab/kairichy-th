import Link from "@/components/i18n/LocalLink";
import type { Lang } from "@/components/i18n/LangProvider";
import { branches } from "@/data/branches";
import { contact } from "@/data/contact";
import { jsonLd, breadcrumbLd } from "@/lib/jsonld";
import "./privacy.css";

// Privacy Policy body, shared by /privacy (Thai) and /en/privacy (English).
// PDPA contact details approved by the owner via Seo (2026-12-20): email info@kairichy.com, LINE and both branches.
// Describes only what the website actually does: contact links (LINE, phone, Facebook), embedded Google Maps on the
// branch pages, Vercel Analytics and Google Analytics 4 (loaded only when NEXT_PUBLIC_GA_ID is set). No contact forms.

const EMAIL = "info@kairichy.com";

type Item = { th: string; en: string };
type Section = { id: string; title: Item; paragraphs?: Item[]; items?: Item[] };

const sections: Section[] = [
  {
    id: "who",
    title: { th: "1. ผู้ควบคุมข้อมูลส่วนบุคคล", en: "1. Who controls your personal data" },
    paragraphs: [
      {
        th: "นโยบายความเป็นส่วนตัวนี้ใช้กับเว็บไซต์ kairichy.com และบริการของ KAI RICHY ทั้งสองสาขาในจังหวัดภูเก็ต ได้แก่ ร้านเพชรคุณไก่ริชชี่ (KAI RICHY) ศูนย์การค้าเซ็นทรัล ภูเก็ต ฟลอเรสต้า และ ริชชี่โกลด์ หลอมทอง (RICHY GOLD) สาขาตลาดท้ายรถนาคา",
        en: "This Privacy Policy applies to the website kairichy.com and to the services of KAI RICHY at its two branches in Phuket: ร้านเพชรคุณไก่ริชชี่ (KAI RICHY Boutique) at Central Phuket Floresta, and RICHY GOLD gold melting at the Naka Market branch.",
      },
    ],
  },
  {
    id: "collect",
    title: { th: "2. ข้อมูลส่วนบุคคลที่เราเก็บรวบรวม", en: "2. Personal data we collect" },
    paragraphs: [
      {
        th: "เว็บไซต์นี้ไม่มีแบบฟอร์มให้กรอกข้อมูล เราได้รับข้อมูลส่วนบุคคลในกรณีต่อไปนี้",
        en: "This website has no contact forms. We receive personal data in the following cases:",
      },
    ],
    items: [
      {
        th: "เมื่อคุณติดต่อเราทาง LINE โทรศัพท์ อีเมล หรือ Facebook เราอาจได้รับชื่อหรือชื่อที่แสดง รูปโปรไฟล์ หมายเลขโทรศัพท์ อีเมล ข้อความ รูปภาพหรือข้อมูลที่คุณส่งมา เช่น รูปสินค้าที่ต้องการขายหรือสอบถาม",
        en: "When you contact us by LINE, telephone, email or Facebook, we may receive your name or display name, profile picture, phone number, email address, messages, and photos or other information you send, such as photos of items you want to sell or ask about.",
      },
      {
        th: "เมื่อคุณเข้ามาใช้บริการที่หน้าร้าน เราอาจได้รับข้อมูลที่จำเป็นต่อการซื้อขาย เช่น ชื่อและข้อมูลในเอกสารที่กฎหมายกำหนดให้ตรวจสอบ",
        en: "When you visit a branch, we may receive information needed to complete a transaction, such as your name and details from documents that the law requires us to check.",
      },
      {
        th: "เมื่อคุณเข้าชมเว็บไซต์ ระบบอาจบันทึกข้อมูลทางเทคนิค เช่น หมายเลข IP ประเภทเบราว์เซอร์และอุปกรณ์ หน้าที่เข้าชม และหน้าที่เชื่อมโยงมายังเว็บไซต์ ผ่านคุกกี้และเครื่องมือวิเคราะห์การใช้งาน (ดูหัวข้อ 7)",
        en: "When you browse the website, technical data such as your IP address, browser and device type, pages visited and the referring page may be recorded through cookies and usage analytics tools (see section 7).",
      },
    ],
  },
  {
    id: "purposes",
    title: { th: "3. วัตถุประสงค์ในการใช้ข้อมูล", en: "3. Purposes of use" },
    items: [
      { th: "ตอบคำถาม ให้ข้อมูลสินค้า บริการ และประเมินราคาตามที่คุณสอบถาม", en: "To answer your questions and give information about products, services and valuations you ask about." },
      { th: "ให้บริการซื้อ ขาย เทิร์น หลอมทอง รับฝากขาย และบริการอื่นของร้าน", en: "To provide buying, selling, trade-in, gold melting, consignment and other shop services." },
      { th: "ปฏิบัติตามกฎหมายที่เกี่ยวข้อง เช่น กฎหมายว่าด้วยการค้าของเก่าและการป้องกันการฟอกเงิน", en: "To comply with applicable laws, such as laws on second-hand goods trading and anti-money laundering." },
      { th: "ดูแลความปลอดภัยและปรับปรุงเว็บไซต์และการให้บริการ", en: "To keep the website secure and to improve the website and our services." },
    ],
    paragraphs: [
      {
        th: "เราใช้ข้อมูลบนฐานทางกฎหมายที่พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 กำหนด เช่น การปฏิบัติตามสัญญา ความจำเป็นเพื่อประโยชน์โดยชอบด้วยกฎหมาย การปฏิบัติตามกฎหมาย หรือความยินยอมของคุณ แล้วแต่กรณี",
        en: "We use personal data on the legal bases set out in the Personal Data Protection Act B.E. 2562 (2019), such as performance of a contract, legitimate interests, compliance with a legal obligation, or your consent, as applicable.",
      },
    ],
  },
  {
    id: "sharing",
    title: { th: "4. การเปิดเผยข้อมูล", en: "4. Sharing your data" },
    paragraphs: [
      {
        th: "เราไม่ขายข้อมูลส่วนบุคคลของคุณ เราอาจเปิดเผยข้อมูลเท่าที่จำเป็นแก่ผู้ให้บริการที่ช่วยเราดำเนินงาน เช่น ผู้ให้บริการโฮสติ้งเว็บไซต์และเครื่องมือวิเคราะห์การใช้งาน ผู้ให้บริการแพลตฟอร์มที่คุณใช้ติดต่อเรา (เช่น LINE และ Facebook ซึ่งมีนโยบายความเป็นส่วนตัวของตนเอง) และหน่วยงานของรัฐเมื่อกฎหมายกำหนด",
        en: "We do not sell your personal data. We may share data only as necessary with service providers that help us operate, such as website hosting and usage analytics providers, the platform you use to contact us (such as LINE and Facebook, which have their own privacy policies), and government authorities when required by law.",
      },
    ],
  },
  {
    id: "retention",
    title: { th: "5. ระยะเวลาในการเก็บรักษาข้อมูล", en: "5. How long we keep data" },
    paragraphs: [
      {
        th: "เราเก็บข้อมูลส่วนบุคคลไว้เท่าที่จำเป็นตามวัตถุประสงค์ข้างต้น หรือตามระยะเวลาที่กฎหมายกำหนด จากนั้นจะลบหรือทำให้ไม่สามารถระบุตัวบุคคลได้",
        en: "We keep personal data only for as long as needed for the purposes above, or for the period required by law. After that, it is deleted or anonymised.",
      },
    ],
  },
  {
    id: "security",
    title: { th: "6. การรักษาความปลอดภัยของข้อมูล", en: "6. Data security" },
    paragraphs: [
      {
        th: "เราใช้มาตรการที่เหมาะสมเพื่อป้องกันการเข้าถึง ใช้ เปิดเผย หรือเปลี่ยนแปลงข้อมูลส่วนบุคคลโดยไม่ได้รับอนุญาต และจำกัดการเข้าถึงเฉพาะผู้ที่เกี่ยวข้องกับการให้บริการ",
        en: "We use appropriate measures to prevent unauthorised access, use, disclosure or alteration of personal data, and limit access to people involved in providing our services.",
      },
    ],
  },
  {
    id: "cookies",
    title: { th: "7. คุกกี้และการวิเคราะห์การใช้งานเว็บไซต์", en: "7. Cookies and website analytics" },
    items: [
      {
        th: "เว็บไซต์ใช้ Google Analytics 4 และ Vercel Analytics เพื่อดูสถิติการเข้าชม เช่น จำนวนผู้เข้าชม หน้าที่เข้าชม และการคลิกปุ่มติดต่อ (LINE โทรศัพท์ แผนที่) เพื่อปรับปรุงเว็บไซต์",
        en: "The website uses Google Analytics 4 and Vercel Analytics to understand visits, such as the number of visitors, pages viewed and clicks on contact buttons (LINE, telephone, directions), so we can improve the website.",
      },
      {
        th: "เบราว์เซอร์ของคุณอาจบันทึกภาษาที่คุณเลือกไว้ (ไทยหรืออังกฤษ) ในพื้นที่จัดเก็บของเบราว์เซอร์",
        en: "Your browser may store the language you choose (Thai or English) in its local storage.",
      },
      {
        th: "หน้าสาขาและติดต่อเราอาจแสดงแผนที่จาก Google Maps ซึ่งอาจมีการใช้คุกกี้ตามนโยบายของ Google",
        en: "The branch and contact pages may show maps from Google Maps, which may use cookies under Google's policies.",
      },
      {
        th: "เว็บไซต์อาจแสดงรีวิวของลูกค้าจาก Google Business Profile ของแต่ละสาขา โดยดึงข้อมูลจาก Google Places API ของ Google เมื่อแสดงรีวิว เบราว์เซอร์ของคุณอาจโหลดรูปโปรไฟล์ของผู้รีวิวจากเซิร์ฟเวอร์ของ Google ซึ่งอาจทำให้ Google ได้รับข้อมูลทางเทคนิค เช่น หมายเลข IP ตามนโยบายความเป็นส่วนตัวของ Google (https://policies.google.com/privacy) เราไม่ได้นำข้อมูลรีวิวไปเก็บไว้ในฐานข้อมูลของเว็บไซต์",
        en: "The website may display customer reviews from each branch's Google Business Profile, retrieved through Google's Places API. When reviews are shown, your browser may load reviewers' profile photos from Google's servers, which may allow Google to receive technical data such as your IP address, in accordance with the Google Privacy Policy (https://policies.google.com/privacy). We do not store review data in the website's database.",
      },
      {
        th: "คุณสามารถลบหรือบล็อกคุกกี้ได้จากการตั้งค่าเบราว์เซอร์ ซึ่งอาจทำให้บางส่วนของเว็บไซต์ทำงานได้ไม่เต็มที่",
        en: "You can delete or block cookies in your browser settings, which may stop some parts of the website from working fully.",
      },
    ],
  },
  {
    id: "rights",
    title: { th: "8. สิทธิของเจ้าของข้อมูลส่วนบุคคล", en: "8. Your rights under the PDPA" },
    paragraphs: [
      {
        th: "ภายใต้พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 คุณมีสิทธิดังต่อไปนี้",
        en: "Under Thailand's Personal Data Protection Act B.E. 2562 (2019), you have the following rights:",
      },
    ],
    items: [
      { th: "สิทธิได้รับแจ้งเกี่ยวกับการเก็บรวบรวม ใช้ หรือเปิดเผยข้อมูลส่วนบุคคล", en: "The right to be informed about how your personal data is collected, used or disclosed." },
      { th: "สิทธิขอเข้าถึงและขอรับสำเนาข้อมูลส่วนบุคคลของตน", en: "The right to access and obtain a copy of your personal data." },
      { th: "สิทธิขอให้โอนข้อมูลส่วนบุคคลไปยังผู้ควบคุมข้อมูลรายอื่น", en: "The right to data portability to another data controller." },
      { th: "สิทธิคัดค้านการเก็บรวบรวม ใช้ หรือเปิดเผยข้อมูลส่วนบุคคล", en: "The right to object to the collection, use or disclosure of your personal data." },
      { th: "สิทธิขอให้ลบ ทำลาย หรือทำให้ข้อมูลส่วนบุคคลไม่สามารถระบุตัวบุคคลได้", en: "The right to request erasure, destruction or anonymisation of your personal data." },
      { th: "สิทธิขอให้ระงับการใช้ข้อมูลส่วนบุคคล", en: "The right to request restriction of the use of your personal data." },
      { th: "สิทธิขอให้แก้ไขข้อมูลส่วนบุคคลให้ถูกต้อง เป็นปัจจุบัน สมบูรณ์ และไม่ก่อให้เกิดความเข้าใจผิด", en: "The right to have your personal data corrected so it is accurate, up to date, complete and not misleading." },
      { th: "สิทธิถอนความยินยอม เมื่อเราใช้ข้อมูลโดยอาศัยความยินยอมของคุณ", en: "The right to withdraw consent where we rely on your consent." },
      { th: "สิทธิร้องเรียนต่อสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล", en: "The right to lodge a complaint with the Office of the Personal Data Protection Committee." },
    ],
  },
  {
    id: "contact",
    title: { th: "9. ติดต่อเราเรื่องข้อมูลส่วนบุคคล", en: "9. Contact us about your personal data" },
    paragraphs: [
      {
        th: "หากต้องการใช้สิทธิหรือมีคำถามเกี่ยวกับนโยบายนี้ ติดต่อเราได้ทางอีเมล LINE โทรศัพท์ หรือที่สาขา",
        en: "To exercise your rights or ask about this policy, contact us by email, LINE, telephone or at either branch.",
      },
    ],
  },
  {
    id: "changes",
    title: { th: "10. การเปลี่ยนแปลงนโยบาย", en: "10. Changes to this policy" },
    paragraphs: [
      {
        th: "เราอาจปรับปรุงนโยบายนี้เป็นครั้งคราว โดยจะเผยแพร่ฉบับล่าสุดไว้ที่หน้านี้",
        en: "We may update this policy from time to time. The latest version will be published on this page.",
      },
    ],
  },
];

export default function PrivacyPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const t = (i: Item) => (en ? i.en : i.th);
  return (
    <div className="privacy-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd(en
        ? [{ name: "Home", path: "/en" }, { name: "Privacy Policy", path: "/en/privacy" }]
        : [{ name: "หน้าแรก", path: "/" }, { name: "นโยบายความเป็นส่วนตัว", path: "/privacy" }]))} />
      <section className="page-hero">
        <div className="container">
          <p className="label gold">Privacy Policy</p>
          <h1>{en ? "Privacy Policy" : "นโยบายความเป็นส่วนตัว"}</h1>
          <p className="reading lead">
            {en
              ? "How KAI RICHY collects, uses and protects your personal data under Thailand's Personal Data Protection Act B.E. 2562 (PDPA)."
              : "KAI RICHY เก็บรวบรวม ใช้ และคุ้มครองข้อมูลส่วนบุคคลของคุณอย่างไร ตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA)"}
          </p>
        </div>
      </section>

      <section className="section section--white">
        <div className="container">
          <div className="reading privacy-body">
            {sections.map((s) => (
              <section key={s.id} className="privacy-section" aria-labelledby={`privacy-${s.id}`}>
                <h2 id={`privacy-${s.id}`}>{t(s.title)}</h2>
                {s.paragraphs?.map((p, i) => <p key={i}>{t(p)}</p>)}
                {s.items && (
                  <ul>
                    {s.items.map((it, i) => <li key={i}>{t(it)}</li>)}
                  </ul>
                )}
                {s.id === "contact" && (
                  <ul className="privacy-contact">
                    <li>
                      {en ? "Email: " : "อีเมล: "}
                      <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
                    </li>
                    <li>
                      LINE: <a href={contact.line.url} target="_blank" rel="noopener noreferrer">{contact.line.url}</a>
                    </li>
                    {branches.map((b) => (
                      <li key={b.id}>
                        <strong>{en ? b.nameEn ?? b.nameTh : b.nameTh}</strong>
                        <br />
                        {en ? b.addressEn ?? b.address : b.address}
                        <br />
                        {en ? "Tel: " : "โทร: "}
                        <a href={b.phoneHref}>{b.phoneDisplay}</a>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            <p className="privacy-back">
              <Link href="/contact">{en ? "Other ways to contact us" : "ช่องทางติดต่ออื่น ๆ"}</Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
