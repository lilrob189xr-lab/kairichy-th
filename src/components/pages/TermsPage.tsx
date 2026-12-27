import Link from "@/components/i18n/LocalLink";
import type { Lang } from "@/components/i18n/LangProvider";
import { jsonLd, breadcrumbLd } from "@/lib/jsonld";
import "./privacy.css";

// Terms of Use page body, shared by /terms (Thai) and /en/terms (English).
// Includes the owner-approved Google Maps Platform & Google Places API terms notice.
export default function TermsPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  return (
    <div className="privacy-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbLd(
            en
              ? [
                  { name: "Home", path: "/en" },
                  { name: "Terms of Use", path: "/en/terms" },
                ]
              : [
                  { name: "หน้าแรก", path: "/" },
                  { name: "ข้อกำหนดการใช้งาน", path: "/terms" },
                ]
          )
        )}
      />
      <section className="page-hero">
        <div className="container">
          <p className="label gold">Terms of Use</p>
          <h1>{en ? "Terms of Use" : "ข้อกำหนดการใช้งาน"}</h1>
          <p className="reading lead">
            {en
              ? "Terms governing use of the kairichy.com website and Google Maps features displayed on the site."
              : "ข้อกำหนดการใช้งานเว็บไซต์ kairichy.com รวมถึงฟีเจอร์และเนื้อหาของ Google Maps ที่แสดงบนเว็บไซต์"}
          </p>
        </div>
      </section>

      <section className="section section--white">
        <div className="container">
          <div className="reading privacy-body">
            <section className="privacy-section" aria-labelledby="terms-google-maps">
              <h2 id="terms-google-maps">
                {en ? "Google Maps Features and Content" : "ฟีเจอร์และเนื้อหาของ Google Maps"}
              </h2>
              {en ? (
                <p>
                  The kairichy.com website includes Google Maps features and content, including Google reviews. Use of
                  Google Maps features and content is subject to the Google Maps End User Additional Terms of Service (
                  <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener noreferrer">
                    https://maps.google.com/help/terms_maps/
                  </a>
                  ) and the Google Privacy Policy (
                  <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
                    https://policies.google.com/privacy
                  </a>
                  ).
                </p>
              ) : (
                <p>
                  เว็บไซต์ kairichy.com มีฟีเจอร์และเนื้อหาของ Google Maps รวมถึงรีวิวจาก Google
                  การใช้ฟีเจอร์และเนื้อหาของ Google Maps อยู่ภายใต้ข้อกำหนดเพิ่มเติมสำหรับผู้ใช้ปลายทางของ Google Maps (
                  <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener noreferrer">
                    https://maps.google.com/help/terms_maps/
                  </a>
                  ) และนโยบายความเป็นส่วนตัวของ Google (
                  <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
                    https://policies.google.com/privacy
                  </a>
                  )
                </p>
              )}
            </section>

            <p className="privacy-back">
              <Link href="/privacy">{en ? "Read our Privacy Policy" : "อ่านนโยบายความเป็นส่วนตัว"}</Link>
              {" · "}
              <Link href="/contact">{en ? "Contact us" : "ติดต่อเรา"}</Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
