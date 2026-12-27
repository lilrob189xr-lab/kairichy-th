import Link from "next/link";
import Image from "next/image";
import type { Category } from "@/data/categories";
import type { ProductImage } from "@/data/products";
import DiamondMark from "./DiamondMark";
import { T } from "@/components/i18n/LangProvider";
import { categoryPath } from "@/lib/category-pages";
import { ukSpelling } from "@/lib/uk";
import { categoriesEn } from "@/data/en-pages";

/**
 * `index` (optional): shows a small 01, 02… number before the name (categories page layout). Default output unchanged.
 * `lang="en"` (/en/categories): English labels only, the link goes to the English category page or filtered collection, and `coverAlt` is the English alt of the photo.
 * Without `lang` the Thai page output is exactly as before.
 */
export default function CategoryCard({ category, count, cover, index, lang, coverAlt }: { category: Category; count: number; cover: ProductImage | null; index?: number; lang?: "en"; coverAlt?: string }) {
  if (lang === "en") {
    const name = ukSpelling(category.nameEn);
    const href = `/en${categoryPath(category.slug)}`;
    const text = count > 0 ? categoriesEn.items(count) : categoriesEn.comingSoon;
    if (!cover) {
      return (
        <Link href={href} className="tile">
          <span className="tile__th">{name}</span>
          <span className="ccard__count">{text}</span>
        </Link>
      );
    }
    return (
      <Link href={href} className="ccard">
        <span className="ccard__media">
          <Image src={cover.src} alt={coverAlt ?? categoriesEn.coverAlt(name)} fill sizes="(min-width:1024px) 33vw, 50vw" style={{ objectFit: "cover" }} />
        </span>
        <span className="ccard__body">
          {index !== undefined && <span className="lux-ed-cat__no en" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>}
          <span className="ccard__th">{name}</span>
          <span className="ccard__count">{text}</span>
        </span>
      </Link>
    );
  }
  if (!cover) {
    return (
      <Link href={categoryPath(category.slug)} className="tile">
        <span className="tile__th">{category.nameTh}</span>
        <span className="tile__en en">{category.nameEn}</span>
        <span className="ccard__count">{count > 0 ? <T th={`${count} รายการ`} en={`${count} items`} /> : <T th="กำลังจัดเตรียมสินค้า" en="Coming soon" />}</span>
      </Link>
    );
  }
  return (
    <Link href={categoryPath(category.slug)} className="ccard">
      <span className="ccard__media">
        {cover ? (
          <Image src={cover.src} alt={cover.alt} fill sizes="(min-width:1024px) 33vw, 50vw" style={{ objectFit: "cover" }} />
        ) : (
          <span className="placeholder placeholder--green"><DiamondMark size={44} /></span>
        )}
      </span>
      <span className="ccard__body">
        {index !== undefined && <span className="lux-ed-cat__no en" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>}
        <span className="ccard__th">{category.nameTh}</span>
        <span className="ccard__en en">{category.nameEn}</span>
        <span className="ccard__count">{count > 0 ? <T th={`${count} รายการ`} en={`${count} items`} /> : <T th="กำลังจัดเตรียมสินค้า" en="Coming soon" />}</span>
      </span>
    </Link>
  );
}
