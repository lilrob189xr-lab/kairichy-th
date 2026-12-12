import Link from "next/link";
import Image from "next/image";
import type { Category } from "@/data/categories";
import type { ProductImage } from "@/data/products";
import DiamondMark from "./DiamondMark";
import { T } from "@/components/i18n/LangProvider";

/** `index` (optional): shows a small 01, 02… number before the name (categories page layout). Default output unchanged. */
export default function CategoryCard({ category, count, cover, index }: { category: Category; count: number; cover: ProductImage | null; index?: number }) {
  if (!cover) {
    return (
      <Link href={`/products?category=${category.slug}`} className="tile">
        <span className="tile__th">{category.nameTh}</span>
        <span className="tile__en en">{category.nameEn}</span>
        <span className="ccard__count">{count > 0 ? <T th={`${count} รายการ`} en={`${count} items`} /> : <T th="กำลังจัดเตรียมสินค้า" en="Coming soon" />}</span>
      </Link>
    );
  }
  return (
    <Link href={`/products?category=${category.slug}`} className="ccard">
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
