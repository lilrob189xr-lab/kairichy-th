import Link from "next/link";
import { articles, type Article } from "@/data/articles";

/** Cards linking to guides. `slugs` picks and orders them; default: all. */
export default function ArticleList({ slugs, heading }: { slugs?: string[]; heading?: string }) {
  const list = slugs ? slugs.map((s) => articles.find((a) => a.slug === s)).filter((a): a is Article => !!a) : articles;
  if (list.length === 0) return null;
  return (
    <div className="alist">
      {heading && <h2 className="alist__h">{heading}</h2>}
      <ul className="alist__grid">
        {list.map((a) => (
          <li key={a.slug} className="alist__item">
            <Link href={`/articles/${a.slug}`}>
              <span className="alist__title">{a.title}</span>
              <span className="alist__desc">{a.description}</span>
              <span className="alist__more">อ่านต่อ</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
