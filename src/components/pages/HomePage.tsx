import Image from "next/image";
import Link from "@/components/i18n/LocalLink";
import type { Lang } from "@/components/i18n/LangProvider";
import { brand } from "@/data/brand";
import { branches, getBranch } from "@/data/branches";
import { buyCategories } from "@/data/webuy";
import { photos } from "@/data/photos";
import { getCategories, getVisibleProducts, toCardModel } from "@/lib/catalog";
import SectionHead from "@/components/ui/SectionHead";
import Photo from "@/components/ui/Photo";
import CategoryTile from "@/components/brand/CategoryTile";
import BranchCard from "@/components/brand/BranchCard";
import { HomeReviews } from "@/components/brand/GoogleReviews";
import { googleReviewsEnabled } from "@/lib/reviews-enabled";
import FactsBar from "@/components/brand/FactsBar";
import GoldPrice from "@/components/brand/GoldPrice";
import FaqSection from "@/components/brand/FaqSection";
import { homeFaq, homeFaqEn } from "@/data/service-faq";
import { getGold } from "@/lib/gold";
import { T } from "@/components/i18n/LangProvider";
import LineLink from "@/components/i18n/LineLink";
import SellMessage from "@/components/brand/SellMessage";
import { SELL_MESSAGE } from "@/lib/sell-message";
import ProductCard from "@/components/catalog/ProductCard";
import GreekIcon, { GreekKey } from "@/components/ui/GreekIcon";
import { jsonLd, organizationLd, ownerVideoLd, branchLd } from "@/lib/jsonld";
import { homeEn } from "@/data/en-pages";
import { ukSpelling } from "@/lib/uk";
import PawnTicketCard from "@/components/brand/PawnTicketCard";
import OwnerVideo from "@/components/brand/OwnerVideo";
import { ownerVideo } from "@/data/owner-video";

// Thai has no spaces, so the browser may break a line inside a phrase ("เรื่อง / ราว"). Keep the given ending phrase on one line.
const keepPhraseTogether = (text: string, phrase: string) =>
  text.endsWith(phrase) ? <>{text.slice(0, -phrase.length)}<span style={{ whiteSpace: "nowrap" }}>{phrase}</span></> : text;

// Verified facts only, as the visible page and the branch's Google Business Profile state them.
const FLORESTA_LD_DESCRIPTION_EN = "KAI RICHY is a premium jewelry store in Phuket for gold and diamonds, with two branches: KAI RICHY at Central Phuket Floresta and RICHY GOLD at Naka Market.";
const FLORESTA_LD_DESCRIPTION = "KAI RICHY (ร้านเพชรคุณไก่ริชชี่) ร้านทอง ร้านเพชร และเครื่องประดับ ชั้น 3 ศูนย์การค้าเซ็นทรัล ภูเก็ต ฟลอเรสต้า รับซื้อทอง เพชร และนาฬิกาหรู ตรวจสอบด้วยเครื่อง X-Ray";

// Home page body, shared by / (Thai) and /en (English). Thai output is unchanged; English copy is in src/data/en-pages.ts.
export default async function HomePage({ lang }: { lang: Lang }) {
  // P1 gold price SSR (owner-approved 2026-12-20): server-side reference price for the first HTML; null on failure, then the client loads it as before.
  const gold = await getGold();
  const t = (th: string, en: string) => (lang === "en" ? en : th);
  // Showcase uses published (owner-confirmed) products only; the section is hidden when there are none.
  const featuredIds = ["kr-001", "kr-004", "kr-v2-009", "kr-005"]; // best photographs first
  const categories = await getCategories();
  const visible = (await getVisibleProducts()).map((p) => toCardModel(p, categories)).filter((p) => !p.isDraft);
  const showcase = [...featuredIds.map((id) => visible.find((p) => p.id === id)), ...visible].filter((p, i, a): p is NonNullable<typeof p> => !!p && a.indexOf(p) === i).slice(0, 4);

  return (
    <div className="air">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organizationLd())} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ownerVideoLd(lang))} />
      {/* The Floresta branch's Google Business Profile lists the home page as its website, so the branch is described here too (same @id as /locations). */}
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(branchLd(getBranch("kai-richy-floresta"), lang === "en" ? "/en" : "/", lang === "en" ? FLORESTA_LD_DESCRIPTION_EN : FLORESTA_LD_DESCRIPTION, lang))} />
      {/* 1. Hero: AI brand visuals (atmosphere only, no jewelry) beside a quiet statement. Text never sits on a photo. */}
      <section className="lux-hero">
        <div className="container lux-hero__grid">
          <div className="lux-hero__text">
            <p className="lux-hero__label en">{brand.tagline}</p>
            <h1><T th="ร้าน&#8288;ทองและร้าน&#8288;เพชรใน&#8288;ภูเก็ต" en={homeEn.h1} /></h1>
            {lang === "en" ? (
              <>
                <p className="lux-hero__lead">{homeEn.lead}</p>
                <div className="lux-hero__cta">
                  <LineLink className="btn btn--primary lux-hero__cta-line" gaEvent="homepage_line_sell_click">Enquire / Get a Valuation on LINE</LineLink>
                  <div className="lux-hero__cta-row">
                    <Link className="btn btn--secondary" href="/products" data-ga-event="homepage_product_click">{homeEn.ctaCollection}</Link>
                    <Link className="btn btn--secondary" href="/locations" data-ga-event="homepage_location_click">{homeEn.ctaBranches}</Link>
                  </div>
                  <Link className="lux-hero__webuy" href="/we-buy" data-ga-event="homepage_we_buy_click">Looking to sell gold, diamonds, or luxury watches? See We Buy →</Link>
                </div>
              </>
            ) : (
              <>
                <p className="lux-hero__lead">รับซื้อและขายทอง เพชร นาฬิกาหรู ที่เซ็นทรัล ภูเก็ต ฟลอเรสต้า ชั้น 3 และร้านหลอมทอง RICHY GOLD ตลาดท้ายรถนาคา</p>
                <div className="lux-hero__cta">
                  <LineLink className="btn btn--primary lux-hero__cta-line" message={SELL_MESSAGE} gaEvent="homepage_line_sell_click">
                    <span><span className="lux-hero__nowrap">ขายทอง เพชร นาฬิกา:</span> <span className="lux-hero__nowrap">ส่งรูปประเมินทาง LINE</span></span>
                  </LineLink>
                  <SellMessage />
                  <div className="lux-hero__cta-row">
                    <Link className="btn btn--secondary" href="/products" data-ga-event="homepage_product_click">ชมสินค้า</Link>
                    <Link className="btn btn--secondary" href="/locations" data-ga-event="homepage_location_click">สาขาและแผนที่</Link>
                  </div>
                  <p className="lux-hero__note">
                    ประเมินเบื้องต้นจากรูป ราคาจริงขึ้นอยู่กับน้ำหนัก เปอร์เซ็นต์ทอง และผลตรวจที่ร้าน{" "}
                    <Link className="lux-hero__webuy" href="/we-buy" data-ga-event="homepage_we_buy_click">ดูขั้นตอนการรับซื้อ</Link>
                  </p>
                </div>
              </>
            )}
          </div>
          <div className="lux-hero__art">
            <div className="lux-hero__store">
              <Image src="/images/brand/hero-store.jpg" alt={t("บรรยากาศร้านเครื่องประดับโทนเขียวมรกตและทองเหลืองแชมเปญ (ภาพประกอบ)", homeEn.heroAlt)} width={975} height={1170} priority sizes="(min-width: 1024px) 34vw, 78vw" />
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

      {/* Gold price reference (Phase 7A.1): directly under the facts bar, one instance only */}
      <GoldPrice variant="home" initialData={gold.ok ? gold.data : null} {...(lang === "en" ? { label: homeEn.goldPriceLabel } : {})} />

      {/* 2. Brand introduction: the owner's introduction video (owner-approved, see src/data/owner-video.ts) */}
      <section className="section section--ivory" aria-labelledby="our-story-title">
        <div className="container owner-story">
          <div className="owner-story__head editorial__text">
            <p className="label"><GreekIcon name="laurel" size={18} />Our Story</p>
            <h2 id="our-story-title" className="display owner-story__title"><T th={keepPhraseTogether(ownerVideo.title.th, "เรื่องราวของผู้ก่อตั้ง")} en={homeEn.videoTitle} /></h2>
            <p className="owner-story__byline"><T th={ownerVideo.speaker.th} en={homeEn.videoByline} /></p>
            <span className="eyebrow-rule" />
          </div>
          <div className="owner-story__media">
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
          <div className="owner-story__body editorial__text">
            <p><T th="KAI RICHY คัดสรรเครื่องประดับเพชร ทองคำ และเครื่องประดับหลากหลายรูปแบบ พร้อมบริการด้านทองคำและโลหะมีค่าในจังหวัดภูเก็ต เราพร้อมให้คำแนะนำและดูแลทุกความต้องการ สองสาขาของเรา" en={homeEn.storyBody} /></p>
            <Link className="btn btn--secondary" href="/about"><T th="เรื่องราวของเรา" en={homeEn.storyCta} /></Link>
          </div>
        </div>
      </section>

      {/* 3. Categories */}
      <section className="section section--white">
        <div className="container lux-rel">
          <div className="lux-accent lux-accent--orchid" aria-hidden="true"><Image src="/images/brand/lux-detail-orchid.jpg" alt="" width={315} height={330} sizes="160px" /></div>
          <SectionHead label="Categories" title={t("เลือกชมตามหมวดหมู่", homeEn.categoriesH2)} />
          <div className="tiles">
            {categories.map((c, i) => <CategoryTile key={c.id} category={c} index={i} lang={lang} />)}
          </div>
          <p style={{ marginTop: "var(--sp-5)" }}><Link className="link-gold" href="/categories"><T th="ทุกหมวดหมู่" en={homeEn.categoriesLink} /></Link></p>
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
            <SectionHead label="Selected" title={t("สินค้าคัดสรร", homeEn.selectedH2)} />
            <div className="pgrid">{showcase.map((p) => <ProductCard key={p.id} item={p} lang={lang} />)}</div>
            <p style={{ marginTop: "var(--sp-6)" }}><Link className="btn btn--secondary" href="/products"><T th="ชมคอลเลกชันทั้งหมด" en={homeEn.selectedCta} /></Link></p>
          </div>
        </section>
      )}

      {/* 5. WE BUY */}
      <section className="section section--white air-keep">
        <div className="container editorial editorial--wide-first">
          <div className="editorial__text">
            <p className="label"><GreekIcon name="scales" size={18} />{lang === "en" ? homeEn.weBuyLabel : "We Buy"}</p>
            <h2 className="display">WE BUY{lang === "th" && <> <em>รับซื้อ</em></>}</h2>
            <span className="eyebrow-rule" />
            <p><T th="เรารับซื้อทองคำ เพชร และเครื่องประดับ สอบถามสินค้าที่สนใจขายได้ทาง LINE หรือติดต่อสาขา" en={homeEn.weBuyBody} /></p>
            <Link className="btn btn--secondary" href="/we-buy"><T th="รายละเอียดการรับซื้อ" en={homeEn.weBuyCta} /></Link>
            <p style={{ marginTop: "var(--sp-4)" }}><Link className="link-gold" href="/services/x-ray"><T th="ตรวจทองแท้ด้วยเครื่อง X-Ray" en={homeEn.weBuyXrayLink} /></Link></p>
            {/* Pawn ticket service: both branches, Thai page only (no English version yet). */}
            {lang === "th" && <PawnTicketCard />}
            <div className="lux-accent lux-accent--palm" aria-hidden="true"><Image src="/images/brand/lux-detail-palm.jpg" alt="" width={490} height={540} sizes="200px" /></div>
          </div>
          <ul className="dlist">
            {buyCategories.map((c, i) => (
              <li key={c.id}>
                <span className="dlist__no en">{String(i + 1).padStart(2, "0")}</span>
                <span className="dlist__th">{lang === "en" ? ukSpelling(c.nameEn) : <>{c.nameTh}<span className="dlist__en en">{c.nameEn}</span></>}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 7. From our branches */}
      <section className="section section--white">
        <div className="container">
          <SectionHead label="Our Stores" title={t("บรรยากาศร้าน KAI RICHY", homeEn.storesH2)} />
          <div className="mosaic">
            <div className="mosaic__a"><Photo photo={photos["4329AD16"]} ratio="4 / 3" sizes="(min-width:1024px) 60vw, 100vw" tag={t("สาขาตลาดท้ายรถนาคา", homeEn.tags.naka)} /></div>
            <div className="mosaic__b"><Photo photo={photos["636A36E8"]} ratio="4 / 5" sizes="(min-width:1024px) 30vw, 50vw" focus="center 30%" tag={t("หน้าร้านริชชี่โกลด์ หลอมทอง", homeEn.tags.storefront)} /></div>
            <div className="mosaic__c"><Photo photo={photos["D7C57040"]} ratio="4 / 5" sizes="(min-width:1024px) 30vw, 50vw" tag={t("เคาน์เตอร์สาขาตลาดท้ายรถนาคา", homeEn.tags.counter)} /></div>
          </div>
        </div>
      </section>

      {/* 8. Branches */}
      <section className="section section--ivory">
        <div className="container">
          <SectionHead label="Our Branches" title={t("สาขาในภูเก็ต", homeEn.branchesH2)} />
          <div className="bgrid">
            {branches.map((b) => <BranchCard key={b.id} branch={b} />)}
          </div>
        </div>
      </section>

      {/* P1 Q&A (owner-approved 2026-12-20): 4 questions with FAQPage JSON-LD, built from confirmed branch facts. */}
      {lang === "en" ? <FaqSection groups={homeFaqEn} title="Frequently Asked Questions" tone="white" lang="en" /> : <FaqSection groups={homeFaq} tone="white" />}

      {/* 9. Google reviews per branch (client-loaded via /api/reviews, no-store). Hidden until GOOGLE_PLACES_API_KEY is set. */}
      {googleReviewsEnabled() && <HomeReviews />}

    </div>
  );
}
