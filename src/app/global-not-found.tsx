import type { Metadata, Viewport } from "next";
import "./fonts.css";
import "./globals.css";
import "./gold-marble.css";
import SiteBody from "@/components/layout/SiteBody";
import NotFoundBody from "@/components/pages/NotFoundBody";
import { siteUrl } from "@/lib/site";
import { defaultSocial } from "@/lib/seo";

// Unknown URLs. With two root layouts ((th) and en) there is no single layout to wrap the 404 page, so this file
// renders the same Thai page chrome itself (next.config: experimental.globalNotFound). Next.js sends 404 and noindex.
const title = "ไม่พบหน้าที่คุณค้นหา | KAI RICHY";
const siteTitle = "KAI RICHY | ทองคำ เพชร และเครื่องประดับในภูเก็ต";
const description =
  "KAI RICHY คัดสรรทองคำ เพชร และเครื่องประดับ พร้อมบริการด้านทองคำและโลหะมีค่า ณ สองสาขาในภูเก็ต: เซ็นทรัล ภูเก็ต ฟลอเรสต้า และริชชี่โกลด์ หลอมทอง ตลาดท้ายรถนาคา";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  ...defaultSocial(siteTitle, description),
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B241D", viewportFit: "cover" };

export default function GlobalNotFound() {
  return (
    <html lang="th">
      <SiteBody lang="th"><NotFoundBody /></SiteBody>
    </html>
  );
}
