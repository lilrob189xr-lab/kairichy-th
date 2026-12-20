import type { FaqGroup } from "@/components/brand/FaqSection";
import { getBranch } from "./branches";

// Questions customers actually search for (Search Console, 2026-12-05), answered only with facts the site
// already states (branches.ts, services.ts). Anything not confirmed (fees, time, gemstone testing) is sent to the branch.
const fl = getBranch("kai-richy-floresta");
const nk = getBranch("richy-gold-naka");

export const xrayFaq: FaqGroup[] = [
  {
    items: [
      {
        // "ร้านทองปลอมใกล้ฉัน", "ตรวจทองแท้"
        q: "ตรวจทองแท้ เช็คทองปลอมในภูเก็ตได้ที่ไหน",
        a: [
          "KAI RICHY มีบริการตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray ทั้งสองสาขาในภูเก็ต",
          `สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า (${fl.brandName}): ${fl.locationNote} เปิด${fl.hours} โทร ${fl.phoneDisplay}`,
          `สาขาตลาดท้ายรถนาคา (${nk.brandName}): เปิด${nk.hours} โทร ${nk.phoneDisplay}`,
        ],
      },
      {
        q: "ตรวจด้วยเครื่อง X-Ray แล้วชิ้นงานเสียหายไหม",
        a: ["ไม่เสียหาย เป็นการตรวจสอบแบบไม่ทำลายชิ้นงาน ไม่ต้องขูด ตัด หรือหยดน้ำยาลงบนทอง"],
      },
      {
        q: "ตรวจได้ทั้งทองรูปพรรณและเครื่องประดับไหม",
        a: ["เครื่อง X-Ray ใช้ตรวจสอบโลหะมีค่า หากไม่แน่ใจว่าสินค้าของคุณตรวจได้หรือไม่ ส่งรูปหรือรายละเอียดทาง LINE เพื่อสอบถามก่อนได้"],
      },
      {
        q: "มีค่าบริการไหม ต้องนัดล่วงหน้าหรือไม่",
        a: ["กรุณาสอบถามค่าบริการและเวลาที่สะดวกกับสาขาที่ต้องการใช้บริการ ทาง LINE หรือโทรศัพท์"],
      },
    ],
  },
];

export const meltingFaq: FaqGroup[] = [
  {
    items: [
      {
        // "ร้านหลอมทองใกล้ฉัน", "หลอมทอง"
        q: "ร้านหลอมทองในภูเก็ตอยู่ที่ไหน",
        a: [
          `บริการหลอมทองของ KAI RICHY อยู่ที่สาขา RICHY GOLD (ริชชี่โกลด์ หลอมทอง) ตลาดท้ายรถนาคา: ${nk.address}`,
          `เปิด${nk.hours} โทร ${nk.phoneDisplay}`,
        ],
      },
      {
        q: "หลอมทองที่สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้าได้ไหม",
        a: ["ไม่ได้ บริการหลอมทองมีเฉพาะสาขาตลาดท้ายรถนาคา ส่วนสาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้ามีบริการตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray"],
      },
      {
        q: "หลอมทองแล้วขายต่อที่ร้านได้ไหม",
        a: ["RICHY GOLD มีบริการรับซื้อทองคำ ดูประเภททองที่รับซื้อได้ที่หน้ารับซื้อ (WE BUY) และสอบถามรายละเอียดการหลอมและการรับซื้อกับสาขาได้โดยตรง"],
      },
      {
        q: "ใช้เวลานานไหม มีค่าบริการเท่าไร",
        a: ["ขึ้นอยู่กับชิ้นงาน กรุณาสอบถามกับสาขาตลาดท้ายรถนาคาก่อนเดินทาง ทาง LINE หรือโทรศัพท์"],
      },
    ],
  },
];

// /locations (Local SEO Quick Win, owner-approved 2026-12-20): answered only with facts the site already states
// (branches.ts: location, hours, phones; LINE from contact.ts; gold melting at Naka only). No parking, fees or prices.
export const locationsFaq: FaqGroup[] = [
  {
    items: [
      {
        q: "KAI RICHY มีสาขาในภูเก็ตที่ไหนบ้าง",
        a: [
          "สาขา 01 KAI RICHY: " + fl.locationNote + " ที่อยู่ " + fl.address,
          "สาขา 02 " + nk.brandName + " (" + nk.nameTh + "): " + nk.address,
        ],
      },
      {
        q: "แต่ละสาขาเปิดกี่โมง",
        a: [
          "สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า (" + fl.brandName + ") เปิด" + fl.hours,
          "สาขาตลาดท้ายรถนาคา (" + nk.brandName + ") เปิด" + nk.hours,
        ],
      },
      {
        q: "หลอมทองได้ที่สาขาไหน",
        a: [
          "บริการหลอมทองมีเฉพาะสาขา " + nk.brandName + " ตลาดท้ายรถนาคา เปิด" + nk.hours + " โทร " + nk.phoneDisplay,
          "สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า (" + fl.brandName + ") มีบริการตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray",
        ],
      },
      {
        q: "ติดต่อสาขาทางโทรศัพท์หรือ LINE ได้อย่างไร",
        a: [
          "โทรสาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า (" + fl.brandName + ") " + fl.phoneDisplay + " หรือสาขาตลาดท้ายรถนาคา (" + nk.brandName + ") " + nk.phoneDisplay,
          "หรือกดปุ่มสอบถามทาง LINE บนเว็บไซต์ เพื่อส่งรูปหรือรายละเอียดมาสอบถามได้",
        ],
      },
    ],
  },
];
