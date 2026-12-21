import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import ArticleList from "@/components/brand/ArticleList";
import GreekIcon from "@/components/ui/GreekIcon";
import { breadcrumbLd, jsonLd } from "@/lib/jsonld";
import "../../articles.css";

const pageTitle = "บทความและความรู้เรื่องทอง เพชร และนาฬิกา";
const pageDescription =
  "ความรู้จาก KAI RICHY ภูเก็ต: วิธีเช็คทองแท้ ขายทองและเพชรต้องเตรียมอะไร ขายนาฬิกาหรูมือสอง การหลอมทอง และการดูแลเครื่องประดับ";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...withLanguages("/articles", pageSocial("/articles", { title: pageTitle, description: pageDescription })),
};

export default function ArticlesPage() {
  const crumbs = breadcrumbLd([{ name: "หน้าแรก", path: "" }, { name: "บทความ", path: "/articles" }]);
  return (
    <div className="air lux-ed--art">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(crumbs)} />
      <section className="page-hero">
        <div className="container">
          <p className="label gold"><GreekIcon name="laurel" size={18} />Guides</p>
          <h1>บทความและความรู้</h1>
          <p className="reading lead">เรื่องที่ลูกค้าถามบ่อยเกี่ยวกับทอง เพชร นาฬิกา และการดูแลเครื่องประดับ</p>
        </div>
      </section>
      <section className="section section--white">
        <div className="container">
          <ArticleList />
        </div>
      </section>
    </div>
  );
}
