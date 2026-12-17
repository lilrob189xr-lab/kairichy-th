import Link from "@/components/i18n/LocalLink";
import Image from "next/image";
import type { CardModel } from "@/lib/catalog";
import DiamondMark from "./DiamondMark";
import { T } from "@/components/i18n/LangProvider";
import LineLink from "@/components/i18n/LineLink";
import { siteUrl } from "@/lib/site";
import { ukSpelling } from "@/lib/uk";
import { isEnProductSlug } from "@/lib/en-products";

/** `lang="en"` (English pages): the link label and image alt use the English product name when it exists.
 *  Product data is not changed; Thai pages pass no `lang` and render exactly as before. */
export default function ProductCard({ item, priority = false, lang }: { item: CardModel; priority?: boolean; lang?: "th" | "en" }) {
  const enName = lang === "en" ? item.titleEn : null;
  // data-mat marks a photo that is not 4:5, so a page layout may show it whole instead of cropping it (no effect by default).
  const shown = item.image ? (item.image.card ?? item.image) : null;
  const notFourFive = shown ? Math.abs(shown.width / shown.height - 0.8) / 0.8 > 0.03 : false;
  return (
    <article className={`pcard${item.isDraft ? " pcard--draft" : ""}`}>
      <Link href={`/products/${item.slug}`} className="pcard__media" aria-label={enName ?? item.title}>
        {item.image ? (
          <Image
            src={item.image.card?.src ?? item.image.src}
            alt={enName ? `${enName}, actual product photograph from KAI RICHY` : item.image.alt}
            fill
            sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw"
            style={{ objectFit: "cover", objectPosition: item.image.focus ?? "center" }}
            priority={priority}
            data-mat={notFourFive ? "1" : undefined}
          />
        ) : (
          <span className="placeholder"><DiamondMark /></span>
        )}
        {item.isDraft && <span className="badge-draft">ฉบับร่าง · รอเจ้าของร้านยืนยัน</span>}
      </Link>
      <div className="pcard__body">
        {item.categoryTh && <p className="pcard__cat label"><T th={<span className="label-th">{item.categoryTh}</span>} en={item.categoryEn ? ukSpelling(item.categoryEn) : <span className="label-th">{item.categoryTh}</span>} /></p>}
        <h3 className="pcard__title"><Link href={`/products/${item.slug}`}><T th={item.title} en={item.titleEn ?? item.title} /></Link></h3>
        {/* One tap to LINE, with this piece's name and page link copied for the chat. */}
        {!item.isDraft && (
          // English pages: the copied LINE message names the piece in English and links its English page when it has one.
          <LineLink className="link-gold pcard__cta" product={enName && isEnProductSlug(item.slug) ? { name: enName, url: `${siteUrl}/en/products/${item.slug}` } : { name: item.title, url: `${siteUrl}/products/${item.slug}` }}>
            <T th="สอบถามทาง LINE" en="Enquire on LINE" />
          </LineLink>
        )}
      </div>
    </article>
  );
}
