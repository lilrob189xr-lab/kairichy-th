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

export const metadata: Metadata = {
  title: { absolute: "KAI RICHY | ทองคำ เพชร และเครื่องประดับในภูเก็ต" },
  description: "KAI RICHY คัดสรรทองคำ เพชร และเครื่องประดับ พร้อมบริการด้านทองคำและโลหะมีค่า ณ สองสาขาในภูเก็ต: เซ็นทรัล ภูเก็ต ฟลอเรสต้า และตลาดท้ายรถนาคา",
};

export default function HomePage() {
  // Showcase uses published (owner-confirmed) products only; the section is hidden when there are none.
  const featuredIds = ["kr-001", "kr-004", "kr-v2-009", "kr-005"]; // best photographs first
  const visible = getVisibleProducts().map(toCardModel).filter((p) => !p.isDraft);
  const showcase = [...featuredIds.map((id) => visible.find((p) => p.id === id)), ...visible].filter((p, i, a): p is NonNullable<typeof p> => !!p && a.indexOf(p) === i).slice(0, 4);
  const logo = brand.logoArtwork;

  return (
    <div className="air">
      {/* 1. Hero: green brand panel | store photograph | marble collage (Nov 30 2026 redesign; copy unchanged) */}
      <section className="mk-hero">
        <div className="mk-hero__panel">
          <div className="mk-hero__logo">
            <Image src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} priority sizes="150px" />
          </div>
          <div className="mk-hero__copy">
            <p className="label en">{brand.tagline}</p>
            <h1><T th="ทองคำ เพชร และเครื่องประดับใน&#8288;ภูเก็ต" en="Fine Jewelry, Gold & Diamonds in Phuket" /></h1>
            <span className="eyebrow-rule" />
            <p className="reading lead"><T th="KAI RICHY คัดสรรทองคำ เพชร และเครื่องประดับ พร้อมบริการด้านทองคำและโลหะมีค่า สองสาขาในจังหวัดภูเก็ต" en="Jewelry, gold and diamonds, with precious-metal services, at two branches in Phuket." /></p>
            <div className="inquiry">
              <Link className="btn btn--primary" href="/products"><T th="ชมคอลเลกชัน" en="Explore Collection" /></Link>
              <Link className="btn btn--secondary" href="/locations"><T th="สาขาในภูเก็ต" en="Our Branches" /></Link>
            </div>
          </div>
        </div>
        <div className="mk-hero__store">
          <Photo photo={photos["HERO-STORE"]} ratio="4 / 5" priority sizes="(min-width: 1024px) 26vw, 100vw" focus="center 50%" />
        </div>
        <div className="mk-hero__collage">
          <div className="mk-frame mk-frame--hands">
            <Photo photo={photos["MOOD-MODEL"]} ratio="3 / 5" priority sizes="(min-width: 1024px) 24vw, 50vw" focus="42% 30%" />
          </div>
          <div className="mk-frame mk-frame--plant">
            <Photo photo={photos["HERO-PLANT"]} ratio="3 / 4" sizes="(min-width: 1024px) 22vw, 50vw" />
          </div>
          <div className="mk-frame mk-frame--ring">
            <Photo photo={photos["MOOD-RING"]} ratio="3 / 4" sizes="(min-width: 1024px) 14vw, 40vw" focus="center 45%" />
          </div>
          <span className="mk-badge mk-badge--a"><GreekIcon name="wreath" size={34} /></span>
          <span className="mk-badge mk-badge--b"><GreekIcon name="scales" size={30} /></span>
        </div>
      </section>
      <GreekKey />

      <FactsBar />

      {/* 2. Brand introduction */}
      <section className="section section--ivory">
        <div className="container editorial story">
          <div className="story__collage">
            <div className="story__main frame-offset">
              <Photo photo={photos["9314B702"]} ratio="4 / 5" sizes="(min-width:1024px) 38vw, 100vw" focus="center 30%" />
            </div>
            <div className="story__ring">
              <Photo photo={photos["MOOD-RING"]} ratio="3 / 4" sizes="(min-width:1024px) 14vw, 36vw" focus="center 45%" />
            </div>
            <span className="mk-badge story__badge"><GreekIcon name="laurel" size={30} /></span>
          </div>
          <div className="editorial__text story__card">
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
        <div className="container">
          <SectionHead label="Categories" title="เลือกชมตามหมวดหมู่" />
          <div className="tiles">
            {categories.map((c, i) => <CategoryTile key={c.id} category={c} index={i} />)}
          </div>
          <p style={{ marginTop: "var(--sp-5)" }}><Link className="link-gold" href="/categories"><T th="ทุกหมวดหมู่" en="All Categories" /></Link></p>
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
