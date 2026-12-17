import Link from "next/link";
import { T } from "@/components/i18n/LangProvider";
import LineLink from "@/components/i18n/LineLink";
import GreekIcon from "@/components/ui/GreekIcon";

// 404 body, used by (th)/not-found.tsx (notFound() inside Thai pages) and app/global-not-found.tsx (unknown URLs).
// `lang="en"`: en/not-found.tsx (notFound() inside English pages, e.g. /en/products/<slug> without an English page),
// same English wording as the on-page switch, links to the English pages. Thai callers pass nothing: unchanged.
export default function NotFoundBody({ lang }: { lang?: "en" }) {
  if (lang === "en") {
    return (
      <section className="page-hero not-found">
        <div className="container">
          <p className="label gold"><GreekIcon name="laurel" size={18} />404</p>
          <h1>Page not found</h1>
          <p className="reading lead">This page may have moved, or the piece is no longer shown on the website. Browse the collection, or ask us on LINE.</p>
          <div className="inquiry">
            <Link className="btn btn--primary" href="/en/products">Explore Collection</Link>
            <LineLink className="btn btn--secondary">Enquire on LINE</LineLink>
            <Link className="link-gold" href="/en">Back to Home</Link>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="page-hero not-found">
      <div className="container">
        <p className="label gold"><GreekIcon name="laurel" size={18} />404</p>
        <h1><T th="ไม่พบหน้าที่คุณค้นหา" en="Page not found" /></h1>
        <p className="reading lead">
          <T
            th="หน้านี้อาจถูกย้ายหรือสินค้าชิ้นนี้ไม่ได้แสดงบนเว็บไซต์แล้ว ชมสินค้าชิ้นอื่นในคอลเลกชัน หรือสอบถามทาง LINE ได้เลย"
            en="This page may have moved, or the piece is no longer shown on the website. Browse the collection, or ask us on LINE."
          />
        </p>
        <div className="inquiry">
          <Link className="btn btn--primary" href="/products"><T th="ชมคอลเลกชัน" en="Explore Collection" /></Link>
          <LineLink className="btn btn--secondary"><T th="สอบถามทาง LINE" en="Enquire on LINE" /></LineLink>
          <Link className="link-gold" href="/"><T th="กลับหน้าแรก" en="Back to Home" /></Link>
        </div>
      </div>
    </section>
  );
}
