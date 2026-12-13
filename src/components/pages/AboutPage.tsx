import Link from "@/components/i18n/LocalLink";
import type { Lang } from "@/components/i18n/LangProvider";
import { photos } from "@/data/photos";
import Photo from "@/components/ui/Photo";
import { T } from "@/components/i18n/LangProvider";
import Icon from "@/components/ui/Icon";
import GreekIcon, { type GreekIconName } from "@/components/ui/GreekIcon";
import StoryVideo from "@/components/brand/StoryVideo";
import VideoGallery from "@/components/brand/VideoGallery";
import { ownerVideo } from "@/data/owner-video";
import { aboutVideoSection, aboutVideos } from "@/data/about-videos";
import { aboutEn, homeEn } from "@/data/en-pages";
import { jsonLd, ownerVideoLd } from "@/lib/jsonld";
import "./about.css";

// About page body, shared by /about (Thai) and /en/about (English, owner-approved translation 2026-12-08).

/*
 * Copy: owner-approved Thai text (About Us rewrite, 2026-12-08). Facts come from the owner: dates, services and
 * "one of the first in Phuket" are owner-confirmed. Do not add other dates, awards or claims.
 * Services: both branches offer the same services, including consignment (รับฝากขาย: gold, diamonds and Rolex watches;
 * no bags) and pawn tickets. The shop no longer takes pawns: "จำนำ" stays only in the history paragraph.
 * Gold melting is RICHY GOLD (Naka) only.
 * Photos: IMG_3735 (family, main), IMG_3734 (brand sign). IMG_3732 was not supplied, IMG_3733 is excluded.
 * Khun Kai = mother and founder (GREEN dress). Khun Bee = daughter (PINK dress). Never reverse.
 * The third person in the family photo (floral dress) is Khun Kan, Khun Kai's eldest daughter (owner, 2026-12-08).
 * The caption names all three, left to right; U+2060 (word joiner) between คุณ and กานต์ keeps the name on one line.
 */
const journey = [
  {
    when: { th: "ประมาณ 5 ปี", en: "About 5 years" },
    place: { th: "บ้าน ย่านดาวรุ่ง", en: "Home, Dao Rueng area" },
    text: { th: "เริ่มรับซื้อทองคำและทรัพย์สินมีค่า สั่งสมประสบการณ์และความไว้วางใจจากลูกค้า", en: "Began buying gold and valuables, building experience and the trust of customers." },
  },
  {
    when: { th: "ประมาณ 3 ปี", en: "About 3 years" },
    place: { th: "ไทวัสดุ (เดิมบ้านแอนด์บียอน)", en: "Thai Watsadu (formerly Baan & Beyond)" },
    text: { th: "ก้าวสู่หน้าร้านอย่างเป็นทางการ พัฒนาการบริการและขยายฐานลูกค้า", en: "Moved into a proper storefront, improving service and growing the customer base." },
  },
  {
    when: { th: "7 มิถุนายน 2567", en: "7 June 2024" },
    place: { th: "KAI RICHY เซ็นทรัล ภูเก็ต ฟลอเรสต้า ชั้น 3", en: "KAI RICHY, Central Phuket Floresta, 3rd floor" },
    text: { th: "เปิดสาขาในศูนย์การค้า", en: "Opened a branch in the shopping centre." },
  },
  {
    when: { th: "3 ตุลาคม 2569", en: "3 October 2026" },
    place: { th: "RICHY GOLD ตลาดท้ายรถนาคา", en: "RICHY GOLD, Naka Market" },
    text: { th: "เพิ่มอีกหนึ่งสาขา ให้ลูกค้าเข้าถึงบริการได้สะดวกยิ่งขึ้น", en: "One more branch, so customers can reach us more easily." },
  },
];

/* Video player wording: the same Thai labels as the home page player (owner-approved). */
const videoLabels = {
  play: "เล่นวิดีโอพร้อมเสียง",
  pause: "หยุดวิดีโอชั่วคราว",
  mute: "ปิดเสียง",
  unmute: "เปิดเสียง",
  replay: "เล่นอีกครั้ง",
  error: "ไม่สามารถโหลดวิดีโอได้",
  openFile: "เปิดไฟล์วิดีโอ",
};
/* English player wording: the same labels as the English home page player. */
const videoLabelsEn = {
  play: homeEn.videoPlay,
  pause: homeEn.videoPause,
  mute: homeEn.videoMute,
  unmute: homeEn.videoUnmute,
  replay: homeEn.videoReplay,
  error: homeEn.videoError,
  openFile: homeEn.videoOpenFile,
};

/* Line breaking only: keep each occurrence of the given phrases (names) on one line. The text is unchanged. */
const keepTogether = (text: string, phrases: string[]) =>
  text.split(new RegExp(`(${phrases.join("|")})`)).map((part, i) =>
    phrases.includes(part) ? <span key={i} style={{ whiteSpace: "nowrap" }}>{part}</span> : part);
/* Brand names and Thai compounds that must not break across lines in the About copy (text unchanged). */
const KEEP = ["KAI RICHY", "RICHY GOLD", "ฟลอเรสต้า", "ท้ายรถนาคา", "ไทวัสดุ", "ดาวรุ่ง", "ความพยายาม", "สองมือ", "ความไว้วางใจ", "ช่องทางออนไลน์", "การเติบโต", "รุ่นแม่", "รุ่นลูก", "ยกระดับ", "ความเชื่อมั่น"];

export default function AboutPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const labels = en ? videoLabelsEn : videoLabels;
  /* Approved Design Preview (2026-12-11): five numbered chapters. The Roman numerals and English kickers are
     decoration (numerals aria-hidden); every text, link, photo, alt text and the JSON-LD are unchanged. */
  const chapter = (no: string, icon: GreekIconName, kicker: string) => (
    <div className="lux-ed-chapter">
      <span className="lux-ed-chapter__no en" aria-hidden="true">{no}</span>
      <p className="lux-ed-kicker en"><GreekIcon name={icon} size={18} className="lux-icon" />{kicker}</p>
    </div>
  );
  return (
    <div className={`lux-ed lux-ed--about${en ? " lux-ed--about-en" : ""}`}>
      {/* The same owner video as the home page: same file, poster and structured data (src/data/owner-video.ts). */}
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ownerVideoLd(lang))} />
      {/* 1. Hero */}
      <section className="lux-ed-abhero lux-ed-emerald lux-ed-goldhair">
        <div className="container lux-ed-abhero__grid">
          <div className="lux-ed-abhero__head">
            <p className="lux-ed-kicker en"><GreekIcon name="laurel" size={18} className="lux-icon" />Our Story</p>
            <h1>KAI RICHY</h1>
            <p className="lux-ed-abhero__lede">
              <T
                th="กว่า 10 ปีแห่งความไว้วางใจ จากธุรกิจครอบครัวสู่การเติบโตในวันนี้"
                en="More than ten years of trust, growing from a family business into KAI RICHY today."
              />
            </p>
          </div>
          {/* Real photograph at its native ratio (2048 x 1365): nothing is cropped. */}
          <Photo
            photo={photos["ABOUT-BRAND"]}
            ratio={`${photos["ABOUT-BRAND"].width} / ${photos["ABOUT-BRAND"].height}`}
            priority
            sizes="(min-width:1024px) 46vw, 100vw"
            focus="center 45%"
            className="lux-ed-abhero__media lux-ed-frame"
          />
          <p className="lux-ed-abhero__reading">
            <T
              th={keepTogether("เรื่องราวของ KAI RICHY (ไก่ ริชชี่) เริ่มต้นขึ้นเมื่อกว่า 10 ปีก่อน จากความตั้งใจของคุณไก่ ผู้ก่อตั้ง ในย่านดาวรุ่ง จังหวัดภูเก็ต", KEEP)}
              en="The story of KAI RICHY began more than ten years ago with the determination of its founder, Khun Kai, in the Dao Rueng area of Phuket."
            />
          </p>
        </div>
      </section>
      <div className="lux-ed-meander lux-ed-meander--band lux-ed-meander--dark" aria-hidden="true" />

      {/* Owner's Story: owner-approved wording (Thai) and translation (English). Click to play; pauses when scrolled away. */}
      <section className="lux-ed-section lux-ed-paper lux-ed-owner" aria-labelledby="owner-story-title">
        <div className="container lux-ed-owner__grid">
          <div className="lux-ed-owner__text">
            {chapter("I", "laurel", "Owner’s Story")}
            <h2 id="owner-story-title" className="lux-ed-h2"><T th="เรื่องราวจากเจ้าของร้าน" en={aboutEn.ownerH2} /></h2>
            <p className="lux-ed-owner__byline">{en ? ownerVideo.speaker.en : ownerVideo.speaker.th}</p>
            <span className="lux-ed-rule" />
            <div className="lux-ed-prose">
              <p>{en ? aboutEn.ownerBody : keepTogether("คุณไก่ ผู้ก่อตั้ง KAI RICHY เล่าเรื่องราวของ KAI RICHY และสองสาขาในภูเก็ต ได้แก่ KAI RICHY เซ็นทรัล ภูเก็ต ฟลอเรสต้า และ RICHY GOLD นาคา", ["KAI RICHY", "RICHY GOLD", "ฟลอเรสต้า"])}</p>
            </div>
          </div>
          <div className="lux-ed-owner__media">
            <StoryVideo
              id="owner-story"
              src={ownerVideo.src}
              poster={ownerVideo.poster}
              durationLabel={en ? `Video, ${ownerVideo.durationLabel.en}` : `วิดีโอ ${ownerVideo.durationLabel.th}`}
              labels={{ ...labels, video: en ? ownerVideo.title.en : ownerVideo.title.th }}
            />
          </div>
        </div>
      </section>

      {/* 2. Where It Began */}
      <section className="lux-ed-section lux-ed-paper" style={{ paddingTop: 0 }}>
        <div className="container lux-ed-split">
          <div>
            {chapter("II", "column", "Where It Began")}
            <h2 className="lux-ed-h2"><T th={keepTogether("จุดเริ่มต้นจากสองมือและความจริงใจ", KEEP)} en="Built by Hand, With Sincerity" /></h2>
            <span className="lux-ed-rule" />
          </div>
          <div className="lux-ed-prose">
            <p>
              <T
                th={keepTogether("KAI RICHY ไม่ได้เริ่มต้นจากความพร้อม แต่เริ่มจากความพยายามและความตั้งใจของคุณไก่ คนภูเก็ตดั้งเดิมที่ผ่านการทำธุรกิจมาหลายรูปแบบ ตั้งแต่ร้านขนมจีนหม้อดิน งานเฟอร์นิเจอร์ไม้ไผ่ ไปจนถึงร้านกล้วยไม้ที่บ้านย่านดาวรุ่ง", KEEP)}
                en="KAI RICHY did not begin with everything in place. It began with the effort and determination of Khun Kai, a native of Phuket who had run many kinds of business, from a clay-pot khanom jeen shop and bamboo furniture to an orchid shop at home in the Dao Rueng area."
              />
            </p>
            <p>
              <T
                th={keepTogether("จุดเปลี่ยนเกิดขึ้นเมื่อคนรอบตัวนำทองคำและเพชรมาฝากขายและจำนำ คุณไก่จึงเริ่มเรียนรู้จากศูนย์ โดยยึดความซื่อสัตย์และความจริงใจเป็นหลัก และพัฒนาความเชี่ยวชาญในการรับซื้อทองเคและทองคำจากต่างประเทศ ซึ่งเป็นหนึ่งในกลุ่มแรก ๆ ในจังหวัดภูเก็ต จนเกิดเป็นความไว้วางใจที่บอกต่อกันจากรุ่นสู่รุ่น", KEEP)}
                en="The turning point came when people around her brought their gold and diamonds to sell on consignment and to pawn. Khun Kai began learning from scratch, holding to honesty and sincerity, and built expertise in buying K gold and gold from abroad, among the first in Phuket to do so. That trust has been passed on from generation to generation."
              />
            </p>
          </div>
        </div>
      </section>

      {/* 3. The Journey */}
      <section className="lux-ed-section lux-ed-emerald lux-ed-goldhair" id="journey">
        <div className="container">
          <div className="lux-ed-split">
            <div>
              {chapter("III", "laurel", "The Journey")}
              <h2 className="lux-ed-h2"><T th={keepTogether("เส้นทางของความพยายามและการเติบโต", KEEP)} en="A Path of Effort and Growth" /></h2>
              <span className="lux-ed-rule" />
            </div>
            <div className="lux-ed-prose">
              <p>
                <T
                  th={keepTogether("หลังจากดำเนินธุรกิจที่บ้านมาประมาณ 5 ปี ธุรกิจจึงก้าวสู่หน้าร้านอย่างเป็นทางการที่ไทวัสดุ (เดิมบ้านแอนด์บียอน) ประมาณ 3 ปี ก่อนเปิดสาขาที่เซ็นทรัล ภูเก็ต ฟลอเรสต้า และ RICHY GOLD ตลาดท้ายรถนาคา", KEEP)}
                  en="After about five years at home, the business moved into a proper storefront at Thai Watsadu (formerly Baan & Beyond) for about three years, before opening branches at Central Phuket Floresta and RICHY GOLD, Naka Market."
                />
              </p>
            </div>
          </div>
          <ol className="lux-ed-tl" aria-label={en ? aboutEn.journeyLabel : "เส้นทางการเติบโตของ KAI RICHY"}>
            {journey.map((j) => (
              <li key={j.place.th}>
                <span className="lux-ed-tl__when"><T th={j.when.th} en={j.when.en} /></span>
                <h3><T th={keepTogether(j.place.th, KEEP)} en={j.place.en} /></h3>
                <p><T th={j.text.th} en={j.text.en} /></p>
              </li>
            ))}
          </ol>
          <div className="lux-ed-journey__services">
            <div className="lux-ed-prose">
              <p>
                <T
                  th={keepTogether("ทั้งสองสาขาให้บริการซื้อ ขาย และแลกเปลี่ยนเพชรแท้และทองคำ รับซื้อทองคำ นาก เงิน และนาฬิกา รับฝากขายทองคำ เพชร และนาฬิกา Rolex รวมถึงรับซื้อและไถ่ถอนตั๋วจำนำ ส่วนบริการหลอมทองมีที่สาขา RICHY GOLD", KEEP)}
                  en="Both branches buy, sell and exchange diamonds and gold; buy gold, pink gold, silver and watches; sell gold, diamonds and Rolex watches on consignment; and buy and redeem pawn tickets. Gold melting is offered at RICHY GOLD."
                />
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Two Generations */}
      <section className="lux-ed-section lux-ed-paper lux-ed-family">
        <div className="container">
          {chapter("IV", "wreath", "Two Generations")}
          <h2 className="lux-ed-h2"><T th={keepTogether("สานต่อจากรุ่นแม่ ยกระดับสู่รุ่นลูก", KEEP)} en="Founded by a Mother, Carried Forward by a Daughter" /></h2>
          <span className="lux-ed-rule" />
          <Photo
            photo={photos["ABOUT-FAMILY"]}
            ratio="2048 / 1226"
            priority
            sizes="(min-width:1280px) 1180px, 96vw"
            className="lux-ed-family__photo"
            caption={en ? aboutEn.familyCaption : "จากซ้าย: คุณบี (เสื้อสีชมพู) คุณไก่ (เสื้อสีเขียว) และคุณ⁠กานต์ ลูกสาวคนโต (ชุดลายดอก) สองรุ่นของครอบครัวที่ร่วมกันสร้างและสานต่อ KAI RICHY"}
          />
          <div className="lux-ed-family__body">
            <dl className="lux-ed-people">
              <div>
                <GreekIcon name="laurel" className="lux-icon" />
                <dt><T th="คุณไก่" en="Khun Kai" /></dt>
                <dd><T th="ผู้บุกเบิกและวางรากฐาน สร้างธุรกิจด้วยความซื่อสัตย์ ความแม่นยำ และการบริการด้วยหัวใจ" en="The pioneer who laid the foundation, building the business on honesty, precision and heartfelt service" /></dd>
              </div>
              <div>
                <GreekIcon name="wreath" className="lux-icon" />
                <dt><T th="คุณบี" en="Khun Bee" /></dt>
                <dd><T th={keepTogether("ผู้สานต่อและพัฒนาธุรกิจ นำประสบการณ์มาผสานกับเทคโนโลยีและช่องทางออนไลน์ เพื่อให้ลูกค้าเข้าถึงบริการได้สะดวกและทันสมัยยิ่งขึ้น", KEEP)} en="Carries the business forward, pairing experience with technology and online channels so customers can reach our services more easily" /></dd>
              </div>
            </dl>
            <div className="lux-ed-family__close lux-ed-prose">
              <p>
                <T
                  th="จากจุดเริ่มต้นเล็ก ๆ ในบ้าน สู่หน้าร้านในวันนี้ สิ่งที่เรายังคงรักษาไว้เสมอคือความจริงใจ และการดูแลลูกค้าเสมือนคนในครอบครัว"
                  en="From a small start at home to our storefronts today, what we always keep is sincerity, and caring for every customer as family."
                />
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Our Promise */}
      <section className="lux-ed-promise lux-ed-marble">
        <div className="container">
          <div className="lux-ed-promise__panel lux-ed-split">
            <div>
              {chapter("V", "scales", "Our Promise")}
              <h2 className="lux-ed-h2"><T th={keepTogether("มาตรฐานความเชื่อมั่นที่เราตั้งใจรักษา", KEEP)} en="A Standard of Trust We Keep" /></h2>
              <span className="lux-ed-rule" />
            </div>
            <div className="lux-ed-prose">
              <p>
                <T
                  th="เพราะทรัพย์สินทุกชิ้นมีทั้งมูลค่าและคุณค่าทางจิตใจ เราจึงให้ความสำคัญกับการตรวจสอบและประเมินอย่างโปร่งใส พร้อมใช้เครื่อง X-Ray ตรวจสอบองค์ประกอบของโลหะมีค่าอย่างละเอียด"
                  en="Every item carries both monetary and sentimental value, so we examine and appraise transparently, using an X-Ray machine to check the composition of precious metals in detail."
                />
              </p>
              <p>
                <T
                  th={keepTogether("สำหรับเรา KAI RICHY ไม่ใช่เพียงธุรกิจซื้อขายทองคำและเพชร แต่คือเรื่องราวของความพยายาม ความซื่อสัตย์ และความไว้วางใจที่ส่งต่อจากรุ่นสู่รุ่น", KEEP)}
                  en="To us, KAI RICHY is more than a business that trades in gold and diamonds. It is a story of effort, honesty and trust, passed from generation to generation."
                />
              </p>
              <p>
                <Link className="link-gold" href="/services/x-ray"><T th="บริการตรวจสอบด้วยเครื่อง X-Ray" en="X-Ray testing service" /></Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* More videos (store, services, RICHY GOLD): hidden until real clips and owner-approved wording exist (src/data/about-videos.ts). */}
      {aboutVideoSection && aboutVideos.length > 0 && (
        <section className="section section--white" aria-labelledby="about-videos-title">
          <div className="container">
            <div className="ab-split">
              <div>
                <p className="label"><GreekIcon name="laurel" size={18} />{aboutVideoSection.label}</p>
                <h2 id="about-videos-title" className="ab-h2">{aboutVideoSection.heading}</h2>
                <span className="eyebrow-rule" />
              </div>
              {aboutVideoSection.intro && <div className="ab-prose"><p>{aboutVideoSection.intro}</p></div>}
            </div>
            <VideoGallery videos={aboutVideos} labels={labels} listLabel={aboutVideoSection.heading} />
          </div>
        </section>
      )}

      {/* 6. Closing statement: Brand Signature (kept verbatim) */}
      <section className="lux-ed-close lux-ed-emerald lux-ed-goldhair">
        <div className="container lux-ed-close__inner">
          <Icon name="diamond" size={30} className="lux-icon" />
          <p className="lux-ed-kicker en" style={{ margin: 0 }}>THE ART OF TIMELESS VALUE</p>
          <p className="lux-ed-close__line"><T th="ความไว้วางใจที่เติบโตจากรุ่นสู่รุ่น" en="Trust that grows from generation to generation" /></p>
          <div className="lux-ed-close__cta">
            <Link className="btn btn--primary" href="/locations"><T th="สาขาในภูเก็ต" en="Our Branches" /></Link>
            <Link className="btn btn--secondary" href="/contact"><T th="ติดต่อเรา" en="Contact Us" /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
