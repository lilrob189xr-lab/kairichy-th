import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { brand } from "@/data/brand";
import { branches } from "@/data/branches";
import { categories } from "@/data/categories";
import { buyCategories } from "@/data/webuy";
import { photos } from "@/data/photos";
import { getVisibleProducts, toCardModel } from "@/lib/catalog";
import SectionHead from "@/components/ui/SectionHead";
import Photo from "@/components/ui/Photo";
import CategoryTile from "@/components/brand/CategoryTile";
import BranchCard from "@/components/brand/BranchCard";
import FactsBar from "@/components/brand/FactsBar";
import GoldPrice from "@/components/brand/GoldPrice";
import { T } from "@/components/i18n/LangProvider";
import ProductCard from "@/components/catalog/ProductCard";
import GreekIcon, { GreekKey } from "@/components/ui/GreekIcon";
import { siteUrl, siteName, defaultOgImage } from "@/lib/site";

const ogImageUrl = siteUrl + defaultOgImage.url;
// WebSite + WebPage with primaryImageOfPage so Google knows the page's main image.
const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${siteUrl}/#org`, name: siteName, url: siteUrl, logo: siteUrl + brand.logoArtwork.src, image: ogImageUrl },
    { "@type": "WebSite", "@id": `${siteUrl}/#website`, url: siteUrl, name: siteName, inLanguage: "th-TH", publisher: { "@id": `${siteUrl}/#org` } },
    {
      "@type": "WebPage",
      "@id": `${siteUrl}/#webpage`,
      url: siteUrl,
      name: "KAI RICHY | ทองคำ เพชร และเครื่องประดับในภูเก็ต",
      inLanguage: "th-TH",
      isPartOf: { "@id": `${siteUrl}/#website` },
      about: { "@id": `${siteUrl}/#org` },
      primaryImageOfPage: { "@type": "ImageObject", "@id": `${siteUrl}/#primaryimage`, url: ogImageUrl, contentUrl: ogImageUrl, width: defaultOgImage.width, height: defaultOgImage.height, caption: defaultOgImage.alt },
      image: { "@id": `${siteUrl}/#primaryimage` },
    },
  ],
};

export const metadata: Metadata = {
  title: { absolute: "KAI RICHY | ทองคำ เพชร และเครื่องประดับในภูเก็ต" },
  description: "KAI RICHY คัดสรรทองคำ เพชร และเครื่องประดับ พร้อมบริการด้านทองคำและโลหะมีค่า ณ สองสาขาในภูเก็ต: เซ็นทรัล ภูเก็ต ฟลอเรสต้า และตลาดท้ายรถนาคา",
};

export default function HomePage() {
  // Showcase uses published (owner-confirmed) products only; the section is hidden when there are none.
  const featuredIds = ["kr-001", "kr-004", "kr-v2-009", "kr-005"]; // best photographs first
  const visible = getVisibleProducts().map(toCardModel).filter((p) => !p.isDraft);
  const showcase = [...featuredIds.map((id) => visible.find((p) => p.id === id)), ...visible].filter((p, i, a): p is NonNullable<typeof p> => !!p && a.indexOf(p) === i).slice(0, 4);

  return (
    <div className="air">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }} />
      {/* 1. Hero: AI brand visuals (atmosphere only, no jewelry) beside a quiet statement. Text never sits on a photo. */}
      <section className="lux-hero">
        <div className="container lux-hero__grid">
          <div className="lux-hero__text">
            <p className="lux-hero__label en">{brand.tagline}</p>
            <h1><T th="ทองคำ เพชร และเครื่องประดับใน&#8288;ภูเก็ต" en="Fine Jewelry, Gold & Diamonds in Phuket" /></h1>
            <p className="lux-hero__lead"><T th="KAI RICHY คัดสรรทองคำ เพชร และเครื่องประดับ พร้อมบริการด้านทองคำและโลหะมีค่า สองสาขาในจังหวัดภูเก็ต" en="Jewelry, gold and diamonds, with precious-metal services, at two branches in Phuket." /></p>
            <div className="inquiry">
              <Link className="btn btn--primary" href="/products"><T th="ชมคอลเลกชัน" en="Explore Collection" /></Link>
              <Link className="btn btn--secondary" href="/locations"><T th="สาขาในภูเก็ต" en="Our Branches" /></Link>
            </div>
          </div>
          <div className="lux-hero__art">
            <div className="lux-hero__store">
              <Image src="/images/brand/hero-store.jpg" alt="บรรยากาศร้านเครื่องประดับโทนเขียวมรกตและทองเหลืองแชมเปญ (ภาพประกอบ)" width={975} height={1170} priority sizes="(min-width: 1024px) 34vw, 78vw" />
            </div>
            <div className="lux-hero__hands">
              <Image src="/images/brand/hero-hands.jpg" alt="" aria-hidden="true" width={550} height={1020} sizes="(min-width: 1024px) 15vw, 34vw" />
            </div>
            <div className="lux-hero__plant">
              <Image src="/images/brand/hero-plant.jpg" alt="" aria-hidden="true" width={595} height={920} sizes="(min-width: 1024px) 13vw, 30vw" />
            </div>
          </div>
        </div>
      </section>
      <GreekKey className="greek-key--dark" />

      <FactsBar />

      {/* 2. Brand introduction */}
      <section className="section section--ivory">
        <div className="container editorial">
          <div className="frame-offset" style={{ maxWidth: 520 }}>
            <Photo photo={photos["9314B702"]} ratio="4 / 5" sizes="(min-width:1024px) 40vw, 100vw" focus="center 30%" />
          </div>
          <div className="editorial__text">
            <p className="label"><GreekIcon name="laurel" size={18} />Our Story</p>
            <h2 className="display"><T th="เครื่องประดับคัดสรร พร้อมการดูแลอย่างใส่ใจ" en="Considered Jewelry, Personal Care" /></h2>
            <span className="eyebrow-rule" />
            <p><T th="KAI RICHY คัดสรรเครื่องประดับเพชร ทองคำ และเครื่องประดับหลากหลายรูปแบบ พร้อมบริการด้านทองคำและโลหะมีค่าในจังหวัดภูเก็ต เราพร้อมให้คำแนะนำและดูแลทุกความต้องการ ณ สองสาขาของเรา" en="KAI RICHY presents a considered selection of diamond and gold jewelry, complemented by precious-metal services in Phuket. Discover our collections and receive personal assistance at our two locations." /></p>
            <Link className="btn btn--secondary" href="/about"><T th="เรื่องราวของเรา" en="Our Story" /></Link>
          </div>
        </div>
      </section>

      {/* 3. Categories */}
      <section className="section section--white">
        <div className="container lux-rel">
          <div className="lux-accent lux-accent--orchid" aria-hidden="true"><Image src="/images/brand/lux-detail-orchid.jpg" alt="" width={315} height={330} sizes="160px" /></div>
          <SectionHead label="Categories" title="เลือกชมตามหมวดหมู่" />
          <div className="tiles">
            {categories.map((c, i) => <CategoryTile key={c.id} category={c} index={i} />)}
          </div>
          <p style={{ marginTop: "var(--sp-5)" }}><Link className="link-gold" href="/categories"><T th="ทุกหมวดหมู่" en="All Categories" /></Link></p>
        </div>
      </section>

      {/* Interlude: AI brand visuals only (atmosphere, no jewelry, no text on photos) */}
      <section className="lux-band" aria-hidden="true">
        <div className="container lux-band__grid">
          <div className="lux-band__wide"><Image src="/images/brand/lux-band-store.jpg" alt="" width={1000} height={610} sizes="(min-width: 1024px) 66vw, 100vw" /></div>
          <div className="lux-band__hands"><Image src="/images/brand/lux-detail-hands.jpg" alt="" width={495} height={530} sizes="(min-width: 1024px) 30vw, 55vw" /></div>
          <div className="lux-band__chand"><Image src="/images/brand/lux-detail-chandelier.jpg" alt="" width={300} height={450} sizes="(min-width: 1024px) 22vw, 40vw" /></div>
        </div>
      </section>

      {/* 4. Product showcase (only real, confirmed products) */}
      {showcase.length > 0 && (
        <section className="section section--ivory">
          <div className="container">
            <SectionHead label="Selected" title="สินค้าคัดสรร" />
            <div className="pgrid">{showcase.map((p) => <ProductCard key={p.id} item={p} />)}</div>
            <p style={{ marginTop: "var(--sp-6)" }}><Link className="btn btn--secondary" href="/products"><T th="ชมคอลเลกชันทั้งหมด" en="Explore Collection" /></Link></p>
          </div>
        </section>
      )}

      {/* 5. WE BUY */}
      <section className="section section--white air-keep">
        <div className="container editorial editorial--wide-first">
          <div className="editorial__text">
            <p className="label"><GreekIcon name="scales" size={18} />We Buy</p>
            <h2 className="display">WE BUY <em>รับซื้อ</em></h2>
            <span className="eyebrow-rule" />
            <p><T th="เรารับซื้อทองคำ เพชร และเครื่องประดับ สอบถามสินค้าที่สนใจขายได้ทาง LINE หรือติดต่อสาขา" en="We buy gold, diamonds and jewelry. Ask about the pieces you would like to sell by LINE, or contact a branch." /></p>
            <Link className="btn btn--secondary" href="/we-buy"><T th="รายละเอียดการรับซื้อ" en="How We Buy" /></Link>
            <div className="lux-accent lux-accent--palm" aria-hidden="true"><Image src="/images/brand/lux-detail-palm.jpg" alt="" width={490} height={540} sizes="200px" /></div>
          </div>
          <ul className="dlist">
            {buyCategories.map((c, i) => (
              <li key={c.id}>
                <span className="dlist__no en">{String(i + 1).padStart(2, "0")}</span>
                <span className="dlist__th">{c.nameTh}<span className="dlist__en en">{c.nameEn}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Gold price reference (Phase 7A.1) */}
      <GoldPrice variant="home" />

      {/* 7. From our branches */}
      <section className="section section--white">
        <div className="container">
          <SectionHead label="Our Stores" title="บรรยากาศร้าน KAI RICHY" />
          <div className="mosaic">
            <div className="mosaic__a"><Photo photo={photos["4329AD16"]} ratio="4 / 3" sizes="(min-width:1024px) 60vw, 100vw" tag="สาขาตลาดท้ายรถนาคา" /></div>
            <div className="mosaic__b"><Photo photo={photos["636A36E8"]} ratio="4 / 5" sizes="(min-width:1024px) 30vw, 50vw" focus="center 30%" tag="หน้าร้านริชชี่โกลด์หลอมทอง" /></div>
            <div className="mosaic__c"><Photo photo={photos["D7C57040"]} ratio="4 / 5" sizes="(min-width:1024px) 30vw, 50vw" tag="เคาน์เตอร์สาขาตลาดท้ายรถนาคา" /></div>
          </div>
        </div>
      </section>

      {/* 8. Branches */}
      <section className="section section--ivory">
        <div className="container">
          <SectionHead label="Our Branches" title="สาขาในภูเก็ต" />
          <div className="bgrid">
            {branches.map((b) => <BranchCard key={b.id} branch={b} />)}
          </div>
        </div>
      </section>

    </div>
  );
}
