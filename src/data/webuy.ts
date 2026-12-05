import { getBranch } from "./branches";
import { contact } from "./contact";

// WE BUY page content. Only confirmed facts are stated; anything that depends on the item or the branch
// directs the customer to the branch's official channels.
export interface BuyCategory { id: string; nameTh: string; nameEn: string; }

// The seven officially confirmed purchasing categories (owner, Nov 2026).
export const buyCategories: BuyCategory[] = [
  { id: "gold", nameTh: "ทองคำ", nameEn: "Gold" },
  { id: "diamond", nameTh: "เครื่องประดับเพชร", nameEn: "Diamond Jewelry" },
  { id: "luxury-branded", nameTh: "เครื่องประดับแบรนด์หรู", nameEn: "Luxury Branded Jewelry" },
  { id: "rings-necklaces-bracelets", nameTh: "แหวน สร้อยคอ และกำไล", nameEn: "Rings, Necklaces & Bracelets" },
  { id: "gemstones", nameTh: "อัญมณีและพลอย", nameEn: "Gemstones & Precious Stones" },
  { id: "amulets", nameTh: "พระเครื่องและกรอบพระ", nameEn: "Buddhist Amulets & Amulet Frames" },
  { id: "other", nameTh: "สินค้าอื่น ๆ", nameEn: "Other Items" },
];

// *En fields: English versions for /en/we-buy (draft, awaiting owner approval). Thai stays authoritative.
export interface Step { no: string; title: string; text: string; titleEn: string; textEn: string; }

// General inquiry process. States no prices, methods, timing or conditions.
export const buySteps: Step[] = [
  { no: "01", title: "แจ้งความสนใจ", text: "ติดต่อเราทาง LINE หรือโทรศัพท์ และแจ้งประเภทสินค้าที่สนใจขาย",
    titleEn: "Tell us what you have", textEn: "Contact us on LINE or by phone and let us know what type of item you would like to sell." },
  { no: "02", title: "เลือกสาขาที่สะดวก", text: "ดูที่อยู่ เวลาเปิดทำการ และแผนที่ของแต่ละสาขาได้ที่หน้าสาขาของเรา",
    titleEn: "Choose a convenient branch", textEn: "See each branch's address, opening hours and map on our Branches page." },
  { no: "03", title: "ประเมินมูลค่า ณ สาขา", text: "เรามีบริการประเมินมูลค่าสินค้าหน้างาน สอบถามรายละเอียดเพิ่มเติมได้ที่สาขา",
    titleEn: "Valuation at the branch", textEn: "We offer on-site valuation of your items. Ask the branch for more details." },
];

export interface FaqItem { q: string; a: string[]; qEn: string; aEn: string[]; }
export interface FaqGroup { title: string; titleEn: string; items: FaqItem[]; }

const fl = getBranch("kai-richy-floresta");
const nk = getBranch("richy-gold-naka");

export const faqGroups: FaqGroup[] = [
  {
    title: "สิ่งที่เรารับซื้อ",
    titleEn: "What we buy",
    items: [
      {
        q: "KAI RICHY รับซื้อสินค้าประเภทใดบ้าง",
        a: ["KAI RICHY รับซื้อทองคำ เครื่องประดับเพชร เครื่องประดับแบรนด์หรู แหวน สร้อยคอ และกำไล อัญมณีและพลอย พระเครื่องและกรอบพระ รวมถึงสินค้าอื่น ๆ"],
        qEn: "What types of items does KAI RICHY buy?",
        aEn: ["KAI RICHY buys gold, diamond jewelry, luxury branded jewelry, rings, necklaces and bracelets, gemstones and precious stones, Buddhist amulets and amulet frames, as well as other items."],
      },
      {
        q: "สินค้าของฉันไม่ตรงกับหมวดที่ระบุไว้ สอบถามได้หรือไม่",
        a: ["สอบถามได้ เรารับซื้อสินค้าอื่น ๆ ด้วย หากไม่แน่ใจว่าสินค้าของคุณอยู่ในรายการที่รับซื้อหรือไม่ กรุณาแจ้งรายละเอียดผ่าน LINE หรือโทรสอบถามสาขาได้โดยตรง"],
        qEn: "My item is not in the listed categories. Can I still ask?",
        aEn: ["Yes. We also buy other items. If you are not sure whether we buy your item, please send us the details on LINE or call a branch directly."],
      },
    ],
  },
  {
    title: "การประเมินมูลค่า",
    titleEn: "Valuation",
    items: [
      {
        q: "มีบริการประเมินมูลค่าสินค้าหรือไม่",
        a: ["มี เรามีบริการประเมินมูลค่าสินค้าหน้างาน สอบถามรายละเอียดสำหรับสินค้าของคุณได้ที่สาขา"],
        qEn: "Do you offer item valuation?",
        aEn: ["Yes. We offer on-site valuation. Ask the branch for details about your item."],
      },
      {
        q: "มีบริการตรวจสอบโลหะมีค่าหรือไม่",
        a: ["มี ทั้งสองสาขามีบริการตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray แบบไม่ทำลายชิ้นงาน"],
        qEn: "Do you offer precious metal testing?",
        aEn: ["Yes. Both branches offer non-destructive precious metal testing with an X-Ray machine."],
      },
      {
        q: "ราคารับซื้อเป็นอย่างไร",
        a: ["เว็บไซต์นี้ไม่ได้แสดงราคารับซื้อ เนื่องจากสินค้าแต่ละชิ้นมีรายละเอียดแตกต่างกัน กรุณาติดต่อสาขาเพื่อสอบถามสินค้าที่คุณสนใจขาย"],
        qEn: "How are buying prices set?",
        aEn: ["This website does not show buying prices, because every item is different. Please contact a branch to ask about the item you would like to sell."],
      },
      {
        q: "ต้องเตรียมเอกสาร วิธีรับชำระเงิน และระยะเวลาดำเนินการอย่างไร",
        a: ["เพื่อให้ได้ข้อมูลที่ถูกต้องตรงกับสินค้าของคุณ กรุณาสอบถามเรื่องเอกสาร วิธีรับชำระเงิน และระยะเวลาดำเนินการกับสาขาที่คุณสะดวกใช้บริการ ผ่าน LINE หรือโทรศัพท์"],
        qEn: "What documents do I need, how am I paid, and how long does it take?",
        aEn: ["To get accurate information for your item, please ask the branch you plan to visit about documents, payment methods and processing time, on LINE or by phone."],
      },
    ],
  },
  {
    title: "สาขาและการติดต่อ",
    titleEn: "Branches & contact",
    items: [
      {
        q: "ติดต่อสอบถามก่อนเดินทางมาที่สาขาได้อย่างไร",
        a: [
          "ติดต่อได้ทาง LINE ของเรา หรือโทรหาสาขาโดยตรง",
          `สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า (${fl.brandName}): ${fl.phoneDisplay}`,
          `สาขาตลาดท้ายรถนาคา (ริชชี่โกลด์หลอมทอง): ${nk.phoneDisplay}`,
        ],
        qEn: "How can I contact you before visiting a branch?",
        aEn: [
          "Contact us on LINE, or call a branch directly.",
          `Central Phuket Floresta branch (${fl.brandName}): ${fl.phoneDisplay}`,
          `Naka Market branch (${nk.brandName}): ${nk.phoneDisplay}`,
        ],
      },
      {
        q: "สาขาตั้งอยู่ที่ไหน และเปิดทำการเวลาใด",
        a: [
          `สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า (${fl.brandName}): ${fl.locationNote} เปิด${fl.hours}`,
          `สาขาตลาดท้ายรถนาคา (ริชชี่โกลด์หลอมทอง): ${nk.address} เปิด${nk.hours}`,
          "ดูแผนที่ของแต่ละสาขาได้ที่หน้าสาขาของเรา",
        ],
        qEn: "Where are the branches and when are they open?",
        aEn: [
          `Central Phuket Floresta branch (${fl.brandName}): ${fl.locationNoteEn}. ${fl.hoursEn}.`,
          `Naka Market branch (${nk.brandName}): ${nk.addressEn}. ${nk.hoursEn}.`,
          "See the map for each branch on our Branches page.",
        ],
      },
      {
        q: "ควรนำสินค้าไปที่สาขาใด",
        a: ["เพื่อความสะดวกและความแน่ใจ กรุณาติดต่อสาขาที่ต้องการใช้บริการก่อนเดินทาง พร้อมแจ้งประเภทสินค้าที่ต้องการขาย"],
        qEn: "Which branch should I bring my item to?",
        aEn: ["For your convenience and peace of mind, please contact the branch you would like to visit before you travel, and tell them what type of item you want to sell."],
      },
    ],
  },
  {
    title: "บริการอื่น ๆ",
    titleEn: "Other services",
    items: [
      {
        q: "มีบริการหลอมทองหรือไม่",
        a: [`มี บริการหลอมทองเปิดให้บริการเฉพาะที่สาขาตลาดท้ายรถนาคา (ริชชี่โกลด์หลอมทอง) โทร ${nk.phoneDisplay}`],
        qEn: "Do you offer gold melting?",
        aEn: [`Yes. Gold melting is available only at the Naka Market branch (${nk.brandName}). Call ${nk.phoneDisplay}.`],
      },
      {
        q: "สั่งซื้อหรือชำระเงินผ่านเว็บไซต์ได้หรือไม่",
        a: ["ไม่ได้ เว็บไซต์นี้ใช้สำหรับชมสินค้าและข้อมูลของ KAI RICHY เท่านั้น ไม่มีระบบสั่งซื้อหรือชำระเงินออนไลน์ หากสนใจสินค้าหรือบริการ กรุณาสอบถามทาง LINE หรือโทรหาสาขา"],
        qEn: "Can I order or pay through the website?",
        aEn: ["No. This website is only for viewing KAI RICHY's products and information. There is no online ordering or payment. If you are interested in a product or service, please ask on LINE or call a branch."],
      },
    ],
  },
];

export const lineUrl = contact.line.url;
