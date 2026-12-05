import { branches } from "@/data/branches";
import { T } from "@/components/i18n/LangProvider";
import LineLink, { type LineProduct } from "@/components/i18n/LineLink";

/** Inquiry only (LINE / phone). No purchasing functionality. `product` makes the LINE message name the piece. */
export default function InquiryActions({ compact = false, product }: { compact?: boolean; product?: LineProduct }) {
  return (
    <div className={`inquiry${compact ? " inquiry--compact" : ""}`}>
      <LineLink className="btn btn--primary" product={product}><T th="สอบถามทาง LINE" en="Enquire on LINE" /></LineLink>
      {!compact &&
        branches.map((b) => (
          <a key={b.id} className="btn btn--secondary" href={b.phoneHref}>
            <T th="โทร" en="Call" /> {b.brandName} {b.phoneDisplay}
          </a>
        ))}
    </div>
  );
}
