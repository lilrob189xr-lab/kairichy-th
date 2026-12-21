import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articles, getArticle } from "@/data/articles";
import { pageSocial } from "@/lib/seo";
import { withLanguages } from "@/lib/i18n-routes";
import { siteName, siteUrl } from "@/lib/site";
import { brand } from "@/data/brand";
import { breadcrumbLd, jsonLd } from "@/lib/jsonld";
import ArticleList from "@/components/brand/ArticleList";
import LineLink from "@/components/i18n/LineLink";
import "../../../articles.css";

// Guides are written in src/data/articles.ts; every page is built ahead and unknown slugs are a 404.
export const dynamicParams = false;
export const generateStaticParams = () => articles.map((a) => ({ slug: a.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getArticle((await params).slug);
  if (!a) return {};
  const title = a.metaTitle ?? a.title;
  const description = a.metaDescription ?? a.description;
  return {
    title,
    description,
    ...withLanguages(`/articles/${a.slug}`, pageSocial(`/articles/${a.slug}`, { title, description })),
  };
}

const thaiDate = (iso: string) => new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Bangkok" });

export default async function ArticlePage({ params }: Props) {
  const a = getArticle((await params).slug);
  if (!a) notFound();
  const url = `${siteUrl}/articles/${a.slug}`;
  const org = { "@type": "Organization", name: siteName, url: siteUrl, logo: { "@type": "ImageObject", url: `${siteUrl}${brand.logoArtwork.src}` } };
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.title,
      description: a.description,
      datePublished: a.published,
      dateModified: a.published,
      inLanguage: "th",
      mainEntityOfPage: url,
      author: org,
      publisher: org,
    },
    breadcrumbLd([
      { name: "หน้าแรก", path: "" },
      { name: "บทความ", path: "/articles" },
      { name: a.title, path: `/articles/${a.slug}` },
    ]),
  ];
  const others = articles.filter((x) => x.slug !== a.slug).slice(0, 3).map((x) => x.slug);

  return (
    <div className="air lux-ed--art">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <section className="page-hero">
        <div className="container">
          <nav className="crumbs" aria-label="เส้นทาง"><Link href="/articles">บทความ</Link></nav>
          <h1 className="article__title">{a.title}</h1>
          <p className="article__meta">{siteName} · <time dateTime={a.published}>{thaiDate(a.published)}</time></p>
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
              <p><strong>สอบถาม KAI RICHY ได้ทาง LINE หรือที่สาขาในภูเก็ต</strong></p>
              <div className="inquiry">
                <LineLink className="btn btn--primary">สอบถามทาง LINE</LineLink>
                {a.related.map((r) => <Link key={r.href} className="btn btn--secondary" href={r.href}>{r.label}</Link>)}
              </div>
            </aside>
          </article>
          <ArticleList slugs={others} heading="บทความอื่น" />
        </div>
      </section>
    </div>
  );
}
