import type { Metadata } from "next";
import { pageSocial } from "@/lib/seo";
import Link from "next/link";
import { photos } from "@/data/photos";
import Photo from "@/components/ui/Photo";
import { T } from "@/components/i18n/LangProvider";
import Icon from "@/components/ui/Icon";
import GreekIcon from "@/components/ui/GreekIcon";
import StoryVideo from "@/components/brand/StoryVideo";
import VideoGallery from "@/components/brand/VideoGallery";
import { ownerVideo } from "@/data/owner-video";
import { aboutVideoSection, aboutVideos } from "@/data/about-videos";
import { jsonLd, ownerVideoLd } from "@/lib/jsonld";

const pageTitle = "เรื่องราวของเรา";
const pageDescription =
  "เรื่องราวของ KAI RICHY กว่า 10 ปีแห่งความไว้วางใจ จากธุรกิจครอบครัวของคุณบีและคุณแม่ที่ภูเก็ต สู่การเติบโตและการสานต่อในวันนี้";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  ...pageSocial("/about", { title: pageTitle, description: pageDescription }),
};

/*
 * Copy: owner-approved Thai text (About Us brief). Wording refined only; facts unchanged. Do not add dates, awards or other claims.
 * Photos: IMG_3735 (family, main), IMG_3734 (brand sign). IMG_3732 was not supplied, IMG_3733 is excluded.
 * Khun Kai = mother and founder (GREEN dress). Khun Bee = daughter (PINK dress). Never reverse.
 */
const journey = [
  {
    when: { th: "ประมาณ 5 ปี", en: "About 5 years" },
    place: { th: "ที่บ้าน ย่านดาวรุ่ง", en: "At home, Dao Rueng area" },
    text: { th: "รับซื้อทองคำและทรัพย์สินมีค่าที่บ้าน ควบคู่กับร้านกล้วยไม้ของครอบครัว", en: "Buying gold and valuables from home, alongside the family's orchid shop." },
  },
  {
    when: { th: "ประมาณ 3 ปี", en: "About 3 years" },
    place: { th: "ไทวัสดุ (เดิมบ้านแอนด์บียอน)", en: "Thai Watsadu (formerly Baan & Beyond)" },
    text: { th: "ขยายสู่หน้าร้านอย่างเป็นทางการ", en: "Expanded into a proper storefront." },
  },
  {
    when: { th: "กำลังก้าวเข้าสู่ปีที่ 3", en: "Entering its 3rd year" },
    place: { th: "Central Phuket", en: "Central Phuket" },
    text: { th: "ย้ายและขยายธุรกิจมายังศูนย์การค้า", en: "Moved and grew into the shopping centre." },
  },
  {
    when: { th: "ขยายสาขาเพิ่มเติม", en: "A further branch" },
    place: { th: "ตลาดท้ายรถนาคา", en: "Naka Market" },
    text: { th: "เพื่อให้เข้าถึงและดูแลลูกค้าได้มากยิ่งขึ้น", en: "To reach and care for more customers." },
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

/* Line breaking only: keep each occurrence of the given phrases (names) on one line. The text is unchanged. */
const keepTogether = (text: string, phrases: string[]) =>
  text.split(new RegExp(`(${phrases.join("|")})`)).map((part, i) =>
    phrases.includes(part) ? <span key={i} style={{ whiteSpace: "nowrap" }}>{part}</span> : part);

export default function AboutPage() {
  return (
    <>
      {/* The same owner video as the home page: same file, poster and structured data (src/data/owner-video.ts). */}
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ownerVideoLd())} />
      {/* 1. Hero */}
      <section className="section section--dark ab-hero">
        <div className="container ab-hero__grid">
          <div className="ab-hero__text">
            <p className="label"><GreekIcon name="laurel" size={18} />Our Story</p>
            <h1 className="ab-title">KAI RICHY</h1>
            <p className="ab-lede">
              <T
                th="กว่า 10 ปีแห่งความไว้วางใจ จากธุรกิจครอบครัวสู่การเติบโตในวันนี้"
                en="More than ten years of trust, growing from a family business into KAI RICHY today."
              />
            </p>
            <p className="reading">
              <T
                th="เรื่องราวของ KAI RICHY เริ่มต้นขึ้นเมื่อกว่า 10 ปีก่อน จากธุรกิจครอบครัวของคุณบีและคุณแม่ ในย่านดาวรุ่ง จังหวัดภูเก็ต"
                en="The story of KAI RICHY began more than ten years ago, as the family business of Khun Bee and her mother in the Dao Rueng area of Phuket."
              />
            </p>
          </div>
          <div className="ab-hero__media">
            <Photo photo={photos["ABOUT-BRAND"]} ratio="4 / 3" priority sizes="(min-width:1024px) 46vw, 100vw" focus="center 45%" />
          </div>
        </div>
      </section>

      {/* Owner's Story: owner-approved wording (Thai only). Click to play; pauses when scrolled away. */}
      <section className="section section--white" aria-labelledby="owner-story-title">
        <div className="container owner-story">
          <div className="owner-story__head">
            <p className="label"><GreekIcon name="laurel" size={18} />Owner’s Story</p>
            <h2 id="owner-story-title" className="ab-h2">เรื่องราวจากเจ้าของร้าน</h2>
            <p className="owner-story__byline">{ownerVideo.speaker.th}</p>
            <span className="eyebrow-rule" />
          </div>
          <div className="owner-story__media">
            <StoryVideo
              id="owner-story"
              src={ownerVideo.src}
              poster={ownerVideo.poster}
              durationLabel={`วิดีโอ ${ownerVideo.durationLabel.th}`}
              labels={{ ...videoLabels, video: ownerVideo.title.th }}
            />
          </div>
          <div className="owner-story__body ab-prose">
            <p>{keepTogether("คุณไก่ ผู้ก่อตั้ง KAI RICHY เล่าเรื่องราวของ KAI RICHY และสองสาขาในภูเก็ต ได้แก่ KAI RICHY เซ็นทรัล ภูเก็ต ฟลอเรสต้า และ RICHY GOLD นาคา", ["KAI RICHY", "RICHY GOLD", "ฟลอเรสต้า"])}</p>
          </div>
        </div>
      </section>

      {/* 2. Where It Began */}
      <section className="section section--ivory">
        <div className="container ab-split">
          <div>
            <p className="label"><GreekIcon name="column" size={18} />Where It Began</p>
            <h2 className="ab-h2"><T th="จุดเริ่มต้นของครอบครัว" en="A Family Beginning" /></h2>
            <span className="eyebrow-rule" />
          </div>
          <div className="ab-prose">
            <p>
              <T
                th="ในช่วงแรก ครอบครัวดำเนินธุรกิจร้านกล้วยไม้ควบคู่กับการรับซื้อทองคำและทรัพย์สินมีค่าที่บ้าน เป็นจุดเริ่มต้นเล็ก ๆ ที่ค่อย ๆ เติบโตจากประสบการณ์ ความตั้งใจ และความไว้วางใจของลูกค้าที่บอกต่อกันมา"
                en="In the early days, the family ran an orchid shop alongside buying gold and valuables from home. It was a small beginning, grown steadily through experience, dedication and the trust of customers who spread the word."
              />
            </p>
          </div>
        </div>
      </section>

      {/* 3. The Journey */}
      <section className="section section--white" id="journey">
        <div className="container">
          <div className="ab-split">
            <div>
              <p className="label"><GreekIcon name="laurel" size={18} />The Journey</p>
              <h2 className="ab-h2"><T th="จากจุดเริ่มต้น สู่การเติบโต" en="From a Small Start to Today" /></h2>
              <span className="eyebrow-rule" />
            </div>
            <div className="ab-prose">
              <p>
                <T
                  th="หลังจากดำเนินธุรกิจที่บ้านมาประมาณ 5 ปี ความต้องการของลูกค้าที่เพิ่มขึ้นทำให้ธุรกิจเริ่มขยายสู่หน้าร้านอย่างเป็นทางการที่ไทวัสดุ (เดิมบ้านแอนด์บียอน) ก้าวสำคัญที่ดำเนินต่อเนื่องประมาณ 3 ปี"
                  en="After about five years of running the business from home, growing customer demand led it into a proper storefront at Thai Watsadu (formerly Baan & Beyond), an important step that continued for about three years."
                />
              </p>
              <p>
                <T
                  th="จากนั้นจึงย้ายและขยายธุรกิจมายังศูนย์การค้า Central Phuket ซึ่งกำลังก้าวเข้าสู่ปีที่ 3 พร้อมขยายสาขาเพิ่มเติมที่ตลาดท้ายรถนาคา เพื่อให้เข้าถึงและดูแลลูกค้าได้มากยิ่งขึ้น"
                  en="The business then moved to Central Phuket, now entering its third year there, and opened a further branch at Naka Market to reach and care for more customers."
                />
              </p>
            </div>
          </div>
          <ol className="ab-tl" aria-label="เส้นทางการเติบโตของ KAI RICHY">
            {journey.map((j) => (
              <li key={j.place.th} className="ab-tl__item">
                <span className="ab-tl__when"><T th={j.when.th} en={j.when.en} /></span>
                <h3 className="ab-tl__place"><T th={j.place.th} en={j.place.en} /></h3>
                <p><T th={j.text.th} en={j.text.en} /></p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Two Generations */}
      <section className="section section--forest ab-family">
        <div className="container">
          <p className="label"><GreekIcon name="wreath" size={18} />Two Generations</p>
          <h2 className="ab-h2"><T th="ธุรกิจที่ส่งต่อจากรุ่นแม่สู่รุ่นลูก" en="A Business Passed From Mother to Daughter" /></h2>
          <span className="eyebrow-rule" />
          <Photo
            photo={photos["ABOUT-FAMILY"]}
            ratio="2048 / 1226"
            priority
            sizes="(min-width:1280px) 1180px, 96vw"
            className="ab-family__photo"
            caption="คุณไก่และคุณบี — สองรุ่นของครอบครัวที่ร่วมกันสานต่อความไว้วางใจและเติบโตเป็น KAI RICHY ในวันนี้"
          />
          <div className="ab-split ab-family__body">
            <dl className="ab-people">
              <div>
                <dt><T th="คุณไก่" en="Khun Kai" /></dt>
                <dd><T th="ผู้ริเริ่มและวางรากฐานธุรกิจ" en="Founder, who laid the foundation of the business" /></dd>
              </div>
              <div>
                <dt><T th="คุณบี" en="Khun Bee" /></dt>
                <dd><T th="ลูกสาว สานต่อและต่อยอดธุรกิจให้เติบโตขึ้น" en="Daughter, who carries the business forward and helps it grow" /></dd>
              </div>
            </dl>
            <div className="ab-prose">
              <p>
                <T
                  th="KAI RICHY เติบโตจากประสบการณ์ของคนในครอบครัว โดยคุณไก่เป็นผู้ริเริ่มและวางรากฐาน ก่อนที่คุณบี ลูกสาว จะเข้ามาสานต่อและต่อยอดธุรกิจให้เติบโตขึ้น"
                  en="KAI RICHY grew from the experience of one family. Khun Kai started the business and laid its foundation, before her daughter, Khun Bee, took it forward and helped it grow."
                />
              </p>
              <p>
                <T
                  th="จากการรับซื้อที่บ้านในวันแรก สู่หน้าร้านและสาขาในวันนี้ เรายังคงยึดมั่นในความใส่ใจ ความโปร่งใส และความจริงใจต่อลูกค้า"
                  en="From buying at home on the first day to storefronts and branches today, we hold on to care, transparency and sincerity toward every customer."
                />
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Our Promise */}
      <section className="section section--ivory">
        <div className="container ab-split">
          <div>
            <p className="label"><GreekIcon name="scales" size={18} />Our Promise</p>
            <h2 className="ab-h2"><T th="ความไว้วางใจที่เราตั้งใจรักษา" en="Trust We Are Committed to Keeping" /></h2>
            <span className="eyebrow-rule" />
          </div>
          <div className="ab-prose">
            <p>
              <T
                th="เราให้ความสำคัญกับการตรวจสอบและประเมินทรัพย์สินอย่างรอบคอบ พร้อมบริการตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray เพื่อความมั่นใจของลูกค้า"
                en="We examine and appraise every item with care, and offer precious metal testing with an X-Ray machine for added peace of mind."
              />
            </p>
            <p>
              <T
                th="สำหรับเรา KAI RICHY ไม่ใช่เพียงร้านรับซื้อทองคำ แต่คือเรื่องราวของครอบครัว ประสบการณ์ และความไว้วางใจที่ส่งต่อกันมา"
                en="To us, KAI RICHY is more than a place that buys gold. It is a story of family, experience and trust, handed down."
              />
            </p>
            <p>
              <Link className="link-gold" href="/services/x-ray"><T th="บริการตรวจสอบด้วยเครื่อง X-Ray" en="X-Ray testing service" /></Link>
            </p>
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
            <VideoGallery videos={aboutVideos} labels={videoLabels} listLabel={aboutVideoSection.heading} />
          </div>
        </section>
      )}

      {/* 6. Closing statement: Brand Signature (kept verbatim) */}
      <section className="section section--dark ab-close">
        <div className="container ab-close__inner">
          <Icon name="diamond" size={30} />
          <p className="label">THE ART OF TIMELESS VALUE</p>
          <p className="ab-close__line"><T th="ความไว้วางใจที่เติบโตจากรุ่นสู่รุ่น" en="Trust that grows from generation to generation" /></p>
          <div className="inquiry inquiry--center">
            <Link className="btn btn--primary" href="/locations"><T th="สาขาในภูเก็ต" en="Our Branches" /></Link>
            <Link className="btn btn--secondary" href="/contact"><T th="ติดต่อเรา" en="Contact Us" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
