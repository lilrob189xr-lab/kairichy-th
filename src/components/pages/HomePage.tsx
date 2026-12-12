import Image from "next/image";
import Link from "@/components/i18n/LocalLink";
import type { Lang } from "@/components/i18n/LangProvider";
import { brand } from "@/data/brand";
import { branches } from "@/data/branches";
import { buyCategories } from "@/data/webuy";
import { photos, type Photo as PhotoData } from "@/data/photos";
import { getCategories, getVisibleProducts, toCardModel } from "@/lib/catalog";
import Photo from "@/components/ui/Photo";
import CategoryTile from "@/components/brand/CategoryTile";
import BranchCard from "@/components/brand/BranchCard";
import FactsBar from "@/components/brand/FactsBar";
import GoldPrice from "@/components/brand/GoldPrice";
import { T } from "@/components/i18n/LangProvider";
import ProductCard from "@/components/catalog/ProductCard";
import GreekIcon from "@/components/ui/GreekIcon";
import Icon from "@/components/ui/Icon";
import { jsonLd, organizationLd, ownerVideoLd } from "@/lib/jsonld";
import { homeEn } from "@/data/en-pages";
import { ukSpelling } from "@/lib/uk";
import PawnTicketCard from "@/components/brand/PawnTicketCard";
import OwnerVideo from "@/components/brand/OwnerVideo";
import { ownerVideo } from "@/data/owner-video";
import "./home.css";

// Thai has no spaces, so the browser may break a line inside a phrase ("เรื่อง / ราว"). Keep the given ending phrase on one line.
const keepPhraseTogether = (text: string, phrase: string) =>
  text.endsWith(phrase) ? <>{text.slice(0, -phrase.length)}<span style={{ whiteSpace: "nowrap" }}>{phrase}</span></> : text;

// Real photographs keep their own proportions (nothing cropped).
const nativeRatio = (p: PhotoData) => `${p.width} / ${p.height}`;

const Arrow = () => (
  <svg className="lux-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 12h15M14.5 7l5 5-5 5" /></svg>
);

// Home page body, shared by / (Thai) and /en (English draft). Thai output is unchanged; English copy is in src/data/en-pages.ts.
export default async function HomePage({ lang }: { lang: Lang }) {
  const t = (th: string, en: string) => (lang === "en" ? en : th);
  // Showcase uses published (owner-confirmed) products only; the section is hidden when there are none.
  const featuredIds = ["kr-001", "kr-004", "kr-v2-009", "kr-005"]; // best photographs first
  const categories = await getCategories();
  const visible = (await getVisibleProducts()).map((p) => toCardModel(p, categories)).filter((p) => !p.isDraft);
  const showcase = [...featuredIds.map((id) => visible.find((p) => p.id === id)), ...visible].filter((p, i, a): p is NonNullable<typeof p> => !!p && a.indexOf(p) === i).slice(0, 4);

  return (
    <div className="air lux-ed--home">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organizationLd())} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ownerVideoLd(lang))} />
      {/* 1. Hero: AI brand visuals (atmosphere only, no jewelry) beside a quiet statement on solid emerald. Text never sits on a photo. */}
      <section className="lux-ed-hero lux-ed-emerald lux-ed-goldhair">
        <div className="container lux-ed-hero__grid">
          <div className="lux-ed-hero__text">
            <p className="lux-ed-kicker en">{brand.tagline}</p>
            <h1><T th="ร้าน&#8288;ทองและร้าน&#8288;เพชรใน&#8288;ภูเก็ต" en={homeEn.h1} /></h1>
            <p className="lux-ed-hero__lead"><T th="KAI RICHY (ไก่ ริชชี่) ร้านทองและร้านเพชรที่เซ็นทรัล ภูเก็ต ฟลอเรสต้า พร้อม RICHY GOLD ร้านหลอมทองที่ตลาดท้ายรถนาคา" en={homeEn.lead} /></p>
            <div className="lux-ed-hero__cta">
              <Link className="btn btn--primary" href="/products"><T th="ชมคอลเลกชัน" en={homeEn.ctaCollection} /></Link>
              <Link className="btn btn--secondary" href="/locations"><T th="สาขาในภูเก็ต" en={homeEn.ctaBranches} /></Link>
            </div>
          </div>
          <div className="lux-ed-hero__art">
            <span className="lux-ed-hero__archline lux-ed-arch" aria-hidden="true" />
            <div className="lux-ed-hero__store lux-ed-arch">
              <Image src="/images/brand/hero-store.jpg" alt={t("บรรยากาศร้านเครื่องประดับโทนเขียวมรกตและทองเหลืองแชมเปญ (ภาพประกอบ)", homeEn.heroAlt)} width={975} height={1170} priority sizes="(min-width: 1024px) 34vw, 78vw" />
            </div>
            <div className="lux-ed-hero__hands">
              <Image src="/images/brand/hero-hands.jpg" alt="" aria-hidden="true" width={550} height={1020} sizes="(min-width: 1024px) 15vw, 34vw" />
            </div>
            <div className="lux-ed-hero__plant">
              <Image src="/images/brand/hero-plant.jpg" alt="" aria-hidden="true" width={595} height={920} sizes="(min-width: 1024px) 13vw, 30vw" />
            </div>
            <span className="lux-ed-hero__line" aria-hidden="true" />
            <Icon name="diamond" size={16} className="lux-ed-hero__mark" />
          </div>
        </div>
      </section>
      <div className="lux-ed-meander lux-ed-meander--dark" aria-hidden="true" />

      <FactsBar />

      {/* 2. Brand introduction: the owner's introduction video (owner-approved, see src/data/owner-video.ts) */}
      <section className="lux-ed-section lux-ed-paper lux-ed-story" aria-labelledby="our-story-title">
        <div className="container lux-ed-grid lux-ed-grid--5-7 lux-ed-grid--offset">
          <div>
            <p className="lux-ed-kicker en"><GreekIcon name="laurel" size={18} />Our Story</p>
            <h2 id="our-story-title" className="lux-ed-display"><T th={keepPhraseTogether(ownerVideo.title.th, "เรื่องราวของผู้ก่อตั้ง")} en={homeEn.videoTitle} /></h2>
            <p className="lux-ed-story__byline"><T th={ownerVideo.speaker.th} en={homeEn.videoByline} /></p>
            <span className="lux-ed-rule" />
            <p><T th="KAI RICHY คัดสรรเครื่องประดับเพชร ทองคำ และเครื่องประดับหลากหลายรูปแบบ พร้อมบริการด้านทองคำและโลหะมีค่าในจังหวัดภูเก็ต เราพร้อมให้คำแนะนำและดูแลทุกความต้องการ สองสาขาของเรา" en={homeEn.storyBody} /></p>
            <Link className="lux-ed-link" href="/about"><T th="เรื่องราวของเรา" en={homeEn.storyCta} /><Arrow /></Link>
          </div>
          <div className="lux-ed-story__media lux-ed-frame">
            <OwnerVideo
              src={ownerVideo.src}
              poster={ownerVideo.poster}
              durationLabel={t(`วิดีโอ ${ownerVideo.durationLabel.th}`, `Video, ${ownerVideo.durationLabel.en}`)}
              labels={{
                video: t(ownerVideo.title.th, homeEn.videoTitle),
                play: t("เล่นวิดีโอพร้อมเสียง", homeEn.videoPlay),
                pause: t("หยุดวิดีโอชั่วคราว", homeEn.videoPause),
                mute: t("ปิดเสียง", homeEn.videoMute),
                unmute: t("เปิดเสียง", homeEn.videoUnmute),
                replay: t("เล่นอีกครั้ง", homeEn.videoReplay),
                error: t("ไม่สามารถโหลดวิดีโอได้", homeEn.videoError),
                openFile: t("เปิดไฟล์วิดีโอ", homeEn.videoOpenFile),
              }}
            />
          </div>
        </div>
      </section>

      {/* 3. Categories: numbered editorial index (CategoryTile unchanged); the orchid is an AI accent only */}
      <section className="lux-ed-section lux-ed-paper lux-ed-cats">
        <div className="container">
          <header className="lux-ed-head lux-ed-head--accent">
            <p className="lux-ed-kicker en"><GreekIcon name="column" size={18} />Categories</p>
            <h2 className="lux-ed-display">{t("เลือกชมตามหมวดหมู่", homeEn.categoriesH2)}</h2>
            <div className="lux-ed-accent" aria-hidden="true"><Image src="/images/brand/lux-detail-orchid.jpg" alt="" width={315} height={330} sizes="(min-width: 1024px) 150px, 92px" /></div>
          </header>
          <div className="tiles">
            {categories.map((c, i) => <CategoryTile key={c.id} category={c} index={i} lang={lang} />)}
          </div>
          <p className="lux-ed-cats__more"><Link className="lux-ed-link" href="/categories"><T th="ทุกหมวดหมู่" en={homeEn.categoriesLink} /><Arrow /></Link></p>
        </div>
      </section>

      {/* Interlude: AI brand visuals only (atmosphere, no jewelry, no text on photos), native ratios */}
      <section className="lux-ed-paper lux-ed-interlude" aria-hidden="true">
        <div className="container lux-ed-band">
          <div className="lux-ed-band__wide lux-ed-frame"><Image src="/images/brand/lux-band-store.jpg" alt="" width={1000} height={610} sizes="(min-width: 1024px) 58vw, 100vw" /></div>
          <div className="lux-ed-band__hands"><Image src="/images/brand/lux-detail-hands.jpg" alt="" width={495} height={530} sizes="(min-width: 1024px) 24vw, 55vw" /></div>
          <div className="lux-ed-band__chand lux-ed-arch"><Image src="/images/brand/lux-detail-chandelier.jpg" alt="" width={300} height={450} sizes="(min-width: 1024px) 16vw, 32vw" /></div>
        </div>
      </section>
      <div className="lux-ed-meander" aria-hidden="true" />

      {/* 4. Product showcase (only real, confirmed products) */}
      {showcase.length > 0 && (
        <section className="lux-ed-section lux-ed-paper">
          <div className="container">
            <header className="lux-ed-head">
              <p className="lux-ed-kicker en"><GreekIcon name="laurel" size={18} />Selected</p>
              <h2 className="lux-ed-display">{t("สินค้าคัดสรร", homeEn.selectedH2)}</h2>
            </header>
            <div className="lux-ed-pgrid">{showcase.map((p) => <ProductCard key={p.id} item={p} lang={lang} />)}</div>
            <p className="lux-ed-selected__more"><Link className="btn btn--secondary" href="/products"><T th="ชมคอลเลกชันทั้งหมด" en={homeEn.selectedCta} /></Link></p>
          </div>
        </section>
      )}

      {/* 5. WE BUY on emerald */}
      <section className="lux-ed-section lux-ed-emerald lux-ed-goldhair lux-ed-webuy">
        <div className="container lux-ed-grid">
          <div>
            <p className="lux-ed-kicker en"><GreekIcon name="scales" size={18} />We Buy</p>
            <h2 className="lux-ed-display">WE BUY{lang === "th" && <> <em>รับซื้อ</em></>}</h2>
            <span className="lux-ed-rule" />
            <p><T th="เรารับซื้อทองคำ เพชร และเครื่องประดับ สอบถามสินค้าที่สนใจขายได้ทาง LINE หรือติดต่อสาขา" en={homeEn.weBuyBody} /></p>
            <div className="lux-ed-webuy__actions">
              <Link className="btn btn--primary" href="/we-buy"><T th="รายละเอียดการรับซื้อ" en={homeEn.weBuyCta} /></Link>
              <Link className="link-gold" href="/services/x-ray"><T th="ตรวจทองแท้ด้วยเครื่อง X-Ray" en={homeEn.weBuyXrayLink} /></Link>
            </div>
            {/* Pawn ticket service: both branches, Thai page only (no English version yet). */}
            {lang === "th" && <div className="lux-ed-pawn"><PawnTicketCard /></div>}
          </div>
          <div>
            <ul className="dlist">
              {buyCategories.map((c, i) => (
                <li key={c.id}>
                  <span className="dlist__no en">{String(i + 1).padStart(2, "0")}</span>
                  <span className="dlist__th">{lang === "en" ? ukSpelling(c.nameEn) : <>{c.nameTh}<span className="dlist__en en">{c.nameEn}</span></>}</span>
                </li>
              ))}
            </ul>
            <div className="lux-ed-webuy__palm lux-ed-arch" aria-hidden="true"><Image src="/images/brand/lux-detail-palm.jpg" alt="" width={490} height={540} sizes="170px" /></div>
          </div>
        </div>
      </section>

      {/* Gold price reference (Phase 7A.1): GoldPrice unchanged, framed on Gold Marble */}
      <div className="lux-ed-gp lux-ed-marble">
        <div className="container">
          <GoldPrice variant="home" />
        </div>
      </div>

      {/* 7. From our branches: real photographs at their native ratio, caption below the photo */}
      <section className="lux-ed-section lux-ed-paper">
        <div className="container">
          <header className="lux-ed-head">
            <p className="lux-ed-kicker en"><GreekIcon name="column" size={18} />Our Stores</p>
            <h2 className="lux-ed-display">{lang === "th" ? keepPhraseTogether("บรรยากาศร้าน KAI RICHY", "KAI RICHY") : homeEn.storesH2}</h2>
          </header>
          <div className="lux-ed-stores">
            <Photo className="lux-ed-stores__a" photo={photos["4329AD16"]} ratio={nativeRatio(photos["4329AD16"])} sizes="(min-width:1024px) 58vw, 100vw" caption={t("สาขาตลาดท้ายรถนาคา", homeEn.tags.naka)} />
            <Photo className="lux-ed-stores__b" photo={photos["636A36E8"]} ratio={nativeRatio(photos["636A36E8"])} sizes="(min-width:1024px) 33vw, 42vw" caption={t("หน้าร้านริชชี่โกลด์ หลอมทอง", homeEn.tags.storefront)} />
            <Photo className="lux-ed-stores__c" photo={photos["D7C57040"]} ratio={nativeRatio(photos["D7C57040"])} sizes="(min-width:1024px) 42vw, 58vw" caption={t("เคาน์เตอร์สาขาตลาดท้ายรถนาคา", homeEn.tags.counter)} />
          </div>
        </div>
      </section>

      {/* 8. Branches */}
      <section className="lux-ed-section lux-ed-paper lux-ed-branches-sec">
        <div className="container">
          <header className="lux-ed-head">
            <p className="lux-ed-kicker en"><Icon name="pin" size={18} />Our Branches</p>
            <h2 className="lux-ed-display">{t("สาขาในภูเก็ต", homeEn.branchesH2)}</h2>
          </header>
          <div className="lux-ed-branches">
            {branches.map((b) => <BranchCard key={b.id} branch={b} nativeRatio />)}
          </div>
        </div>
      </section>

    </div>
  );
}
