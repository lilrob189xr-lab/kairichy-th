import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticle } from "@/data/articles";
import { articlesEn, articlesEnIndex as ui, getArticleEn } from "@/data/en-articles";
import { defaultShareImage } from "@/lib/seo";
import { localeAlternates } from "@/lib/i18n-routes";
import { siteName, siteUrl } from "@/lib/site";
import { brand } from "@/data/brand";
import { breadcrumbLd, jsonLd } from "@/lib/jsonld";
import ArticleListEn from "@/components/brand/ArticleListEn";
import LocalLink from "@/components/i18n/LocalLink";
import LineLink from "@/components/i18n/LineLink";
import "../../../articles.css";

// English guides (owner-approved 2026-12-18). Mirrors the Thai page (src/app/(th)/articles/[slug]/page.tsx);
// text comes from src/data/en-articles.ts, dates and related links from the Thai data. Unknown slugs are a 404.
export const dynamicParams = false;
export const generateStaticParams = () => articlesEn.map((a) => ({ slug: a.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getArticleEn((await params).slug);
  if (!a) return {};
  const path = `/en/articles/${a.slug}`;
  const description = a.metaDescription ?? a.description;
  const title = `${a.metaTitle ?? a.title} | KAI RICHY`;
  const image = { ...defaultShareImage, alt: "Kai Richy Diamond logo on emerald green with the line The Art of Timeless Value" };
  return {
    title: a.metaTitle ?? a.title,
    description,
    alternates: localeAlternates(`/articles/${a.slug}`, "en"),
    openGraph: { type: "article", locale: "en_GB", alternateLocale: ["th_TH"], siteName: "KAI RICHY", title, description, url: path, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

const enDate = (iso: string) => new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Bangkok" });

export default async function ArticleEnPage({ params }: Props) {
  const slug = (await params).slug;
  const a = getArticleEn(slug);
  const th = getArticle(slug);
  if (!a || !th) notFound();
  const url = `${siteUrl}/en/articles/${a.slug}`;
  const org = { "@type": "Organization", name: siteName, url: siteUrl, logo: { "@type": "ImageObject", url: `${siteUrl}${brand.logoArtwork.src}` } };
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.title,
      description: a.description,
      datePublished: th.published,
      dateModified: th.published,
      inLanguage: "en",
      mainEntityOfPage: url,
      author: org,
      publisher: org,
    },
    breadcrumbLd([
      { name: ui.home, path: "/en" },
      { name: ui.crumb, path: "/en/articles" },
      { name: a.title, path: `/en/articles/${a.slug}` },
    ]),
  ];
  const others = articlesEn.filter((x) => x.slug !== a.slug).slice(0, 3).map((x) => x.slug);

  return (
    <div className="air lux-ed--art">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <section className="page-hero">
        <div className="container">
          <nav className="crumbs" aria-label={ui.breadcrumbLabel}><Link href="/en/articles">{ui.crumb}</Link></nav>
          <h1 className="article__title">{a.title}</h1>
          <p className="article__meta">{siteName} · <time dateTime={th.published}>{enDate(th.published)}</time></p>
        </div>
      </section>
      <section className="section section--white">
        <div className="container">
          <article className="article">
            <p className="lead">{a.intro}</p>
            {a.sections.map((s) => (
              <section key={s.h}>
                <h2>{s.h}</h2>
                {s.p?.map((t, i) => <p key={i}>{t}</p>)}
                {s.list && <ul>{s.list.map((t, i) => <li key={i}>{t}</li>)}</ul>}
                {s.after?.map((t, i) => <p key={i}>{t}</p>)}
              </section>
            ))}
            <aside className="article__cta">
              <p><strong>{ui.ctaLead}</strong></p>
              <div className="inquiry">
                <LineLink className="btn btn--primary">{ui.ctaLine}</LineLink>
                {th.related.map((r, i) => <LocalLink key={r.href} className="btn btn--secondary" href={r.href}>{a.relatedLabels[i]}</LocalLink>)}
              </div>
            </aside>
          </article>
          <ArticleListEn slugs={others} heading={ui.others} />
        </div>
      </section>
    </div>
  );
}
