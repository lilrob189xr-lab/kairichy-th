import { branches } from "@/data/branches";
import { T } from "@/components/i18n/LangProvider";
import LineLink from "@/components/i18n/LineLink";
import Icon from "@/components/ui/Icon";

/** `art` + `className` (optional, products page): a decorative image beside the same copy and buttons. Default output unchanged. */
export default function ContactCta({ art, className }: { art?: React.ReactNode; className?: string } = {}) {
  const inner = (
    <div className={art ? "cta__inner" : "container cta__inner"}>
      <p className="label" style={{ color: "var(--gold-400)" }}>Contact</p>
      <h2><T th="สอบถามสินค้าและบริการ" en="Product & Service Enquiries" /></h2>
      <p className="reading"><T th="ติดต่อเราทาง LINE หรือโทรหาสาขาที่สะดวก" en="Reach us on LINE or call the branch most convenient for you." /></p>
      <div className="inquiry inquiry--center">
        <LineLink className="btn btn--on-green"><T th="สอบถามทาง LINE" en="Enquire on LINE" /></LineLink>
        {branches.map((b) => (
          <a key={b.id} className="btn btn--on-green" href={b.phoneHref}>
            <Icon name="phone" size={16} /><T th="โทร" en="Call" /> {b.brandName} {b.phoneDisplay}
          </a>
        ))}
      </div>
    </div>
  );
  if (!art) return <section className="section section--green cta lux-ed-ct-tone">{inner}</section>;
  return (
    <section className={`section section--green cta lux-ed-ct-tone ${className ?? ""}`.trim()}>
      <div className="container lux-ed-pr-close__grid">{art}{inner}</div>
    </section>
  );
}
