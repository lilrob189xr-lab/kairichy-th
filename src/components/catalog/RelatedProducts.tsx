import Link from "next/link";
import type { Product } from "@/data/products";

export interface RelatedLink { slug: string; title: string }

/**
 * Up to `count` other published pieces: same category first, then (when the category has fewer) other pieces, each in
 * catalogue order starting after the current piece and wrapping round, so each page links to different neighbours instead
 * of every page linking to the same first few. `onlySameCategory` is true when every link is in the same category.
 * Server-side only: the links are in the HTML Google crawls. Approved by เจเล่ 2026-12-31 (item 4).
 */
export function relatedInCategory(p: Product, all: Product[], sameCategory: (x: Product) => boolean, count = 4, exclude: string[] = []): { items: Product[]; onlySameCategory: boolean } {
  const at = all.findIndex((x) => x.id === p.id);
  const ordered = (at < 0 ? all : [...all.slice(at + 1), ...all.slice(0, at)])
    .filter((x) => x.id !== p.id && x.status === "published" && !exclude.includes(x.slug));
  const same = ordered.filter(sameCategory);
  const items = [...same, ...ordered.filter((x) => !sameCategory(x))].slice(0, count);
  return { items, onlySameCategory: items.length > 0 && items.length <= same.length };
}

/** Related pieces block. Thai pages pass a heading; English pages pass only an aria-label (no visible heading, owner request 2026-12-24). */
export default function RelatedProducts({ items, base, heading, label }: { items: RelatedLink[]; base: string; heading?: string; label: string }) {
  if (items.length === 0) return null;
  return (
    <section className="pdetail-related" aria-label={heading ? undefined : label} aria-labelledby={heading ? "pdetail-related-category-heading" : undefined}>
      {heading && <h2 id="pdetail-related-category-heading">{heading}</h2>}
      <ul className="pdetail-related__list">
        {items.map((x) => (
          <li key={x.slug}>
            <Link className="pdetail-related__card" href={`${base}/${x.slug}`}>
              <span className="pdetail-related__title">{x.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
