import type { FaqGroup } from "@/components/brand/FaqSection";
import { getBranch } from "./branches";
import { contact } from "./contact";

// WE BUY page content. Only confirmed facts are stated; anything that depends on the item or the branch
// directs the customer to the branch's official channels.
export interface BuyCategory { id: string; nameTh: string; nameEn: string; }

// The officially confirmed purchasing categories (owner, Nov 2026; old coins added by the owner 2026-12-05).
export const buyCategories: BuyCategory[] = [
  { id: "gold", nameTh: "ทองคำ", nameEn: "Gold" },
  { id: "diamond", nameTh: "เครื่องประดับเพชร", nameEn: "Diamond Jewelry" },
  { id: "luxury-branded", nameTh: "เครื่องประดับแบรนด์หรู", nameEn: "Luxury Branded Jewelry" },
  { id: "rings-necklaces-bracelets", nameTh: "แหวน สร้อยคอ และกำไล", nameEn: "Rings, Necklaces & Bracelets" },
  { id: "gemstones", nameTh: "อัญมณีและพลอย", nameEn: "Gemstones & Precious Stones" },
  { id: "amulets", nameTh: "พระเครื่องและกรอบพระ", nameEn: "Buddhist Amulets & Amulet Frames" },
  { id: "old-coins", nameTh: "เหรียญเก่า", nameEn: "Old Coins" },
  { id: "other", nameTh: "สินค้าอื่น ๆ", nameEn: "Other Items" },
];

export interface Step { no: string; title: string; text: string; }

// General inquiry process. States no prices, methods, timing or conditions.
export const buySteps: Step[] = [
  { no: "01", title: "แจ้งความสนใจ", text: "ติดต่อเราทาง LINE หรือโทรศัพท์ และแจ้งประเภทสินค้าที่สนใจขาย" },
  { no: "02", title: "เลือกสาขาที่สะดวก", text: "ดูที่อยู่ เวลาเปิดทำการ และแผนที่ของแต่ละสาขาได้ที่หน้าสาขาของเรา" },
  { no: "03", title: "ประเมินมูลค่า ณ สาขา", text: "เรามีบริการประเมินมูลค่าสินค้าหน้างาน สอบถามรายละเอียดเพิ่มเติมได้ที่สาขา" },
];


const fl = getBranch("kai-richy-floresta");
const nk = getBranch("richy-gold-naka");

export const faqGroups: FaqGroup[] = [
  {
    title: "สิ่งที่เรารับซื้อ",
    items: [
      {
        q: "KAI RICHY รับซื้อสินค้าประเภทใดบ้าง",
        a: ["KAI RICHY รับซื้อทองคำ เครื่องประดับเพชร เครื่องประดับแบรนด์หรู แหวน สร้อยคอ และกำไล อัญมณีและพลอย นาฬิกาหรู พระเครื่องและกรอบพระ เหรียญเก่า รวมถึงสินค้าอื่น ๆ"],
      },
      {
        // Search Console (2026-12-05): "ขายเพชรได้ที่ไหน", "รับซื้อแหวนเพชร ใกล้ฉัน".
        q: "ขายเพชร หรือขายแหวนเพชรในภูเก็ตได้ที่ไหน",
        a: [
          "KAI RICHY รับซื้อเครื่องประดับเพชรแท้ แหวนเพชร เพชรร่วง และเพชรเก่า ทั้งที่มีใบรับรอง (Certificate) และไม่มีใบรับรอง ไม่จำกัดว่าซื้อมาจากร้านใด",
          `ร้านอยู่ในภูเก็ต 2 สาขา: ศูนย์การค้าเซ็นทรัล ภูเก็ต ฟลอเรสต้า ชั้น 3 และตลาดท้ายรถนาคา กรุณาติดต่อสาขาก่อนเดินทาง (${fl.phoneDisplay} / ${nk.phoneDisplay}) หรือสอบถามทาง LINE`,
        ],
      },
      {
        // "ร้านรับซื้อนาฬิกาใกล้ฉัน"
        q: "รับซื้อนาฬิกาหรูมือสองในภูเก็ตไหม",
        a: [
          "รับซื้อ แบรนด์ที่รับซื้อ ได้แก่ ROLEX, PATEK PHILIPPE, AUDEMARS PIGUET (AP) และ TAG HEUER ทั้งนาฬิกาที่มีอุปกรณ์ครบชุดและไม่มีอุปกรณ์",
          "ส่งรูปนาฬิกาทาง LINE เพื่อประเมินราคาเบื้องต้นได้ทันที โดยไม่ต้องแกะเครื่อง ราคาสุดท้ายขึ้นอยู่กับการตรวจสอบนาฬิกาจริง",
        ],
      },
      {
        // Trade-in (เทิร์น): owner confirmed 2026-12-08 for gold, diamonds and watches, at both branches; no bill needed (shop, 2027-01-02). No rates or terms stated.
        q: "รับเทิร์นทอง เพชร และนาฬิกาไหม",
        a: ["รับ KAI RICHY รับเทิร์นทองคำ เพชร และนาฬิกา ได้ทั้งสองสาขา ไม่ต้องมีบิลหรือใบรับประกัน นำสินค้ามาที่สาขาได้เลย"],
      },
      {
        // "ร้านรับซื้อเหรียญเก่า ใกล้ฉัน" (owner confirmed 2026-12-05)
        q: "รับซื้อเหรียญเก่าไหม",
        a: ["รับซื้อ กรุณาแจ้งรายละเอียดหรือส่งรูปเหรียญทาง LINE หรือโทรสอบถามสาขาก่อนเดินทาง"],
      },
      {
        q: "สินค้าของฉันไม่ตรงกับหมวดที่ระบุไว้ สอบถามได้หรือไม่",
        a: ["สอบถามได้ เรารับซื้อสินค้าอื่น ๆ ด้วย หากไม่แน่ใจว่าสินค้าของคุณอยู่ในรายการที่รับซื้อหรือไม่ กรุณาแจ้งรายละเอียดผ่าน LINE หรือโทรสอบถามสาขาได้โดยตรง"],
      },
    ],
  },
  {
    title: "การประเมินมูลค่า",
    items: [
      {
        q: "มีบริการประเมินมูลค่าสินค้าหรือไม่",
        // Free valuation, no charge if not sold (shop, 2027-01-02). Large quantity = about 6-10 pieces or more (shop, 2027-01-02); terms not given.
        a: ["มี ประเมินมูลค่าสินค้าหน้างานฟรี ประเมินแล้วไม่ขายก็ไม่มีค่าใช้จ่าย หากนำสินค้ามาประเมินจำนวนมาก (ประมาณ 6-10 ชิ้นขึ้นไป) กรุณาสอบถามสาขาก่อนเดินทาง"],
      },
      {
        q: "มีบริการตรวจสอบโลหะมีค่าหรือไม่",
        a: ["มี ทั้งสองสาขามีบริการตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray แบบไม่ทำลายชิ้นงาน"],
        link: { href: "/services/x-ray", label: "รายละเอียดบริการตรวจทองแท้ด้วยเครื่อง X-Ray" },
      },
      {
        q: "ราคารับซื้อเป็นอย่างไร",
        a: ["เว็บไซต์นี้ไม่ได้แสดงราคารับซื้อ เนื่องจากสินค้าแต่ละชิ้นมีรายละเอียดแตกต่างกัน กรุณาติดต่อสาขาเพื่อสอบถามสินค้าที่คุณสนใจขาย"],
      },
      {
        q: "ต้องเตรียมเอกสาร วิธีรับชำระเงิน และระยะเวลาดำเนินการอย่างไร",
        // ID card: confirmed by the shop 2026-12-26. Passport or driving licence, payment and timing: shop, 2027-01-02.
        // Selling only; pawn tickets and consignment list their own documents.
        a: [
          "การขายสินค้าให้ร้านใช้บัตรประชาชนเพียงใบเดียว ลูกค้าชาวต่างชาติใช้พาสปอร์ตหรือใบขับขี่ได้",
          "รับเงินเป็นเงินสดหรือโอนเงินได้ตามที่ลูกค้าสะดวก ส่วนใหญ่ร้านโอนเงินให้",
          "การซื้อขายใช้เวลาไม่เกิน 10 นาที",
        ],
      },
    ],
  },
  {
    title: "สาขาและการติดต่อ",
    items: [
      {
        q: "ติดต่อสอบถามก่อนเดินทางมาที่สาขาได้อย่างไร",
        a: [
          "ติดต่อได้ทาง LINE ของเรา หรือโทรหาสาขาโดยตรง",
          `สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า (${fl.brandName}): ${fl.phoneDisplay}`,
          `สาขาตลาดท้ายรถนาคา (ริชชี่โกลด์ หลอมทอง): ${nk.phoneDisplay}`,
        ],
      },
      {
        q: "สาขาตั้งอยู่ที่ไหน และเปิดทำการเวลาใด",
        a: [
          `สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า (${fl.brandName}): ${fl.locationNote} เปิด${fl.hours}`,
          `สาขาตลาดท้ายรถนาคา (ริชชี่โกลด์ หลอมทอง): ${nk.address} เปิด${nk.hours}`,
          "ดูแผนที่ของแต่ละสาขาได้ที่หน้าสาขาของเรา",
        ],
      },
      {
        q: "ควรนำสินค้าไปที่สาขาใด",
        // Both branches buy the same categories (shop, 2027-01-02).
        a: ["ทั้งสองสาขารับซื้อสินค้าประเภทเดียวกัน เลือกสาขาที่สะดวกได้เลย"],
      },
    ],
  },
  {
    title: "บริการอื่น ๆ",
    items: [
      {
        q: "มีบริการหลอมทองหรือไม่",
        a: [`มี บริการหลอมทองเปิดให้บริการเฉพาะที่สาขาตลาดท้ายรถนาคา (ริชชี่โกลด์ หลอมทอง) โทร ${nk.phoneDisplay}`],
        link: { href: "/services/gold-melting", label: "บริการหลอมทองที่ RICHY GOLD ตลาดนาคา" },
      },
      {
        q: "สั่งซื้อหรือชำระเงินผ่านเว็บไซต์ได้หรือไม่",
        a: ["ไม่ได้ เว็บไซต์นี้ใช้สำหรับชมสินค้าและข้อมูลของ KAI RICHY เท่านั้น ไม่มีระบบสั่งซื้อหรือชำระเงินออนไลน์ หากสนใจสินค้าหรือบริการ กรุณาสอบถามทาง LINE หรือโทรหาสาขา"],
      },
    ],
  },
];

export const lineUrl = contact.line.url;
