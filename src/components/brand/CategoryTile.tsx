import Link from "@/components/i18n/LocalLink";
import type { Category } from "@/data/categories";
import { categoryPath } from "@/lib/category-pages";
import { ukSpelling } from "@/lib/uk";

/** Typographic tile: no image needed, so it stays elegant while photos are pending.
 *  `lang="en"` (English pages) shows the English name as the main line and drops the duplicate small line. */
export default function CategoryTile({ category, index, lang = "th" }: { category: Category; index: number; lang?: "th" | "en" }) {
  return (
    <Link href={categoryPath(category.slug)} className="tile">
      <span className="tile__no en">{String(index + 1).padStart(2, "0")}</span>
      <span className="tile__th">{lang === "en" ? ukSpelling(category.nameEn) : category.nameTh}</span>
      {lang === "th" && <span className="tile__en en">{category.nameEn}</span>}
    </Link>
  );
}
