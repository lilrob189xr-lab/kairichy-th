import Link from "next/link";
import { articlesEn, articlesEnIndex as ui, type ArticleEn } from "@/data/en-articles";

/** English cards linking to the English guides. `slugs` picks and orders them; default: all. Mirrors ArticleList. */
export default function ArticleListEn({ slugs, heading }: { slugs?: string[]; heading?: string }) {
  const list = slugs ? slugs.map((s) => articlesEn.find((a) => a.slug === s)).filter((a): a is ArticleEn => !!a) : articlesEn;
  if (list.length === 0) return null;
  return (
    <div className="alist">
      {heading && <h2 className="alist__h">{heading}</h2>}
      <ul className="alist__grid">
        {list.map((a) => (
          <li key={a.slug} className="alist__item">
            <Link href={`/en/articles/${a.slug}`}>
              <span className="alist__title">{a.title}</span>
              <span className="alist__desc">{a.description}</span>
              <span className="alist__more">{ui.readMore}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
