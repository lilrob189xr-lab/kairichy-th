import type { Metadata } from "next";
import ArticleListEn from "@/components/brand/ArticleListEn";
import GreekIcon from "@/components/ui/GreekIcon";
import { articlesEnIndex as t } from "@/data/en-articles";
import { enMetadata } from "@/lib/en-metadata";
import { defaultShareImage } from "@/lib/seo";
import { breadcrumbLd, jsonLd } from "@/lib/jsonld";
import "../../articles.css";

// English guides index (owner-approved 2026-12-18). Mirrors the Thai page (src/app/(th)/articles/page.tsx).
export const metadata: Metadata = enMetadata("/articles", {
  title: t.seo.title,
  description: t.seo.description,
  ogImage: { src: defaultShareImage.url, width: defaultShareImage.width, height: defaultShareImage.height, alt: "Kai Richy Diamond logo on emerald green with the line The Art of Timeless Value" },
  keywords: { primary: "gold guides Phuket", secondary: ["how to check real gold", "sell gold Phuket", "sell luxury watch Phuket", "gold melting Phuket"] },
});

export default function ArticlesEnPage() {
  const crumbs = breadcrumbLd([{ name: t.home, path: "/en" }, { name: t.crumb, path: "/en/articles" }]);
  return (
    <div className="air lux-ed--art">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(crumbs)} />
      <section className="page-hero">
        <div className="container">
          <p className="label gold"><GreekIcon name="laurel" size={18} />{t.label}</p>
          <h1>{t.h1}</h1>
          <p className="reading lead">{t.intro}</p>
        </div>
      </section>
      <section className="section section--white">
        <div className="container">
          <ArticleListEn />
        </div>
      </section>
    </div>
  );
}
