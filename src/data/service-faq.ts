import type { FaqGroup } from "@/components/brand/FaqSection";
import { getBranch } from "./branches";

// Questions customers actually search for (Search Console, 2026-12-05), answered only with facts the site
// already states (branches.ts, services.ts). X-Ray and melting fees confirmed by the shop
// 2026-12-26. Anything not confirmed (time, gemstone testing) is sent to the branch.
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
        a: [
          "ตรวจเปอร์เซ็นต์ทองด้วยเครื่อง X-Ray ฟรี 3 ชิ้นแรกต่อลูกค้าต่อครั้ง ชิ้นที่ 4 เป็นต้นไป 100 บาทต่อชิ้น",
          "กรุณาสอบถามเวลาที่สะดวกกับสาขาที่ต้องการใช้บริการ ทาง LINE หรือโทรศัพท์",
        ],
      },
      {
        // The example only applies the confirmed fee (3 free, then 100 THB each).
        q: "นำทองมาตรวจเกิน 3 ชิ้น คิดค่าบริการอย่างไร",
        a: [
          "คิดเฉพาะชิ้นที่ 4 เป็นต้นไป ชิ้นละ 100 บาท ส่วน 3 ชิ้นแรกฟรีต่อลูกค้าต่อครั้ง",
          "ตัวอย่าง: นำมาตรวจ 5 ชิ้นในครั้งเดียว ฟรี 3 ชิ้น และคิดค่าบริการ 2 ชิ้น รวม 200 บาท",
        ],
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
        a: [
          "ค่าบริการหลอมทอง 200–250 บาทต่อทองหนัก 1 บาท คิดจากน้ำหนักก่อนหลอม",
          "ระยะเวลาขึ้นอยู่กับชิ้นงาน กรุณาสอบถามกับสาขาตลาดท้ายรถนาคาก่อนเดินทาง ทาง LINE หรือโทรศัพท์",
        ],
      },
      {
        // The example only applies the confirmed fee (200–250 THB per baht-weight, weight before melting).
        q: "ค่าหลอมทองคิดจากน้ำหนักก่อนหรือหลังหลอม",
        a: [
          "คิดจากน้ำหนักทองก่อนหลอม ในอัตรา 200–250 บาทต่อทองหนัก 1 บาท",
          "ตัวอย่าง: ทองหนัก 2 บาทก่อนหลอม ค่าบริการ 400–500 บาท",
          `ให้บริการเฉพาะสาขาตลาดท้ายรถนาคา (${nk.brandName}) สอบถามอัตราสำหรับชิ้นงานของคุณได้ที่ ${nk.phoneDisplay}`,
        ],
      },
    ],
  },
];

// /services: which branch offers repair, design and ring resizing (confirmed by the shop 2026-12-26).
export const servicesFaq: FaqGroup[] = [
  {
    items: [
      {
        q: "ซ่อมเครื่องประดับได้ที่สาขาไหน",
        a: [
          "รับซ่อมเครื่องประดับทั้งสองสาขา นำชิ้นงานมาให้ร้านประเมินค่าใช้จ่ายได้ที่สาขา",
          `สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า (${fl.brandName}): เปิด${fl.hours} โทร ${fl.phoneDisplay}`,
          `สาขาตลาดท้ายรถนาคา (${nk.brandName}): เปิด${nk.hours} โทร ${nk.phoneDisplay}`,
        ],
      },
      {
        q: "ออกแบบเครื่องประดับและปรับขนาดแหวนได้ที่สาขาไหน",
        a: [
          `บริการออกแบบเครื่องประดับและปรับขนาดแหวนมีเฉพาะสาขาตลาดท้ายรถนาคา (${nk.brandName}) เปิด${nk.hours} โทร ${nk.phoneDisplay}`,
          "สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้ามีบริการซ่อมเครื่องประดับ แต่ไม่มีบริการออกแบบและปรับขนาดแหวน",
        ],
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

// P1 Q&A (owner-approved 2026-12-20): homepage questions customers search for (Search Console, 2026-12-18:
// "ร้านหลอมทองใกล้ฉัน", "ร้านทองในเซ็นทรัลภูเก็ต", "ร้านรับซื้อนาฬิกา ภูเก็ต"), answered only with facts the site already
// states (branches.ts, webuy.ts watch brands). No fees, parking or prices.
export const homeFaq: FaqGroup[] = [
  {
    items: [
      {
        q: "ร้านหลอมทองใกล้ฉันในภูเก็ตอยู่ที่ไหน",
        a: [
          "หลอมทองได้ที่สาขา RICHY GOLD (ริชชี่โกลด์ หลอมทอง) ตลาดท้ายรถนาคา ภูเก็ต ซึ่งเป็นสาขาเดียวที่มีบริการหลอมทอง ที่อยู่ " + nk.address +
            " เปิด" + nk.hours + " โทร " + nk.phoneDisplay + " ส่วนสาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้าไม่มีบริการหลอมทอง",
        ],
      },
      {
        q: "ร้านทองในเซ็นทรัลภูเก็ตอยู่ชั้นไหน",
        a: [
          "ร้านเพชรคุณไก่ริชชี่ (KAI RICHY) อยู่" + fl.locationNote + " เปิด" + fl.hours + " โทร " + fl.phoneDisplay +
            " มีบริการตรวจสอบโลหะมีค่าด้วยเครื่อง X-Ray และรับซื้อทอง เพชร และนาฬิกา หากต้องการหลอมทอง ให้ไปที่สาขา RICHY GOLD ตลาดท้ายรถนาคา",
        ],
      },
      {
        q: "รับซื้อนาฬิกาในภูเก็ตที่ไหน",
        a: [
          "KAI RICHY รับซื้อนาฬิกาหรูได้ทั้งสองสาขาในภูเก็ต ได้แก่ สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า ชั้น 3 (โทร " + fl.phoneDisplay +
            ") และสาขา RICHY GOLD ตลาดท้ายรถนาคา (โทร " + nk.phoneDisplay +
            ") แบรนด์ที่รับซื้อ ได้แก่ ROLEX, PATEK PHILIPPE, AUDEMARS PIGUET (AP) และ TAG HEUER ส่งรูปนาฬิกาทาง LINE เพื่อประเมินราคาเบื้องต้นได้",
        ],
      },
      {
        q: "สองสาขาของ KAI RICHY ต่างกันอย่างไร",
        a: [
          "สาขา 01 KAI RICHY อยู่ชั้น 3 เซ็นทรัล ภูเก็ต ฟลอเรสต้า เปิด" + fl.hours + " ส่วนสาขา 02 RICHY GOLD อยู่ที่ตลาดท้ายรถนาคา เปิด" + nk.hours +
            " และเป็นสาขาเดียวที่มีบริการหลอมทอง ทั้งสองสาขามีบริการตรวจโลหะมีค่าด้วยเครื่อง X-Ray และรับซื้อทอง เพชร และนาฬิกา",
        ],
      },
    ],
  },
];

/** The two P1 questions added to /locations (Thai); answers shared with the homepage. */
export const locationsFaqWithP1: FaqGroup[] = [
  { items: [...locationsFaq[0].items, { q: "ร้านทองในเซ็นทรัลภูเก็ตอยู่ตรงไหน", a: homeFaq[0].items[1].a }, { q: "รับซื้อนาฬิกาได้ที่สาขาไหน", a: homeFaq[0].items[2].a }] },
];

// English versions of the P1 Q&A and of the /locations branch FAQ (owner-approved 2026-12-20, Thai and English).
// Same facts as the Thai text, nothing added; English branch wording follows branches.ts (locationNoteEn, addressEn, hoursEn).
export const homeFaqEn: FaqGroup[] = [
  {
    items: [
      {
        q: "Where can I find a gold melting shop near me in Phuket?",
        a: [
          "At the RICHY GOLD branch, Naka Market, Phuket, the only KAI RICHY branch that offers gold melting. Address: " + nk.addressEn +
            ". " + nk.hoursEn + ". Tel. " + nk.phoneDisplay + ". The Central Phuket Floresta branch does not offer gold melting.",
        ],
      },
      {
        q: "Which floor is the gold shop in Central Phuket on?",
        a: [
          "KAI RICHY is on the " + fl.locationNoteEn!.replace(/^3rd Floor, /, "3rd floor of the ") + ". " + fl.hoursEn + ". Tel. " + fl.phoneDisplay +
            ". The branch offers precious metal testing with an X-Ray machine and buys gold, diamonds and watches. For gold melting, visit the RICHY GOLD branch at Naka Market.",
        ],
      },
      {
        q: "Where can I sell a watch in Phuket?",
        a: [
          "KAI RICHY buys luxury watches at both branches in Phuket: Central Phuket Floresta, 3rd floor (tel. " + fl.phoneDisplay +
            "), and RICHY GOLD, Naka Market (tel. " + nk.phoneDisplay +
            "). The brands we buy are ROLEX, PATEK PHILIPPE, AUDEMARS PIGUET (AP) and TAG HEUER. Send photos of your watch on LINE for an initial estimate.",
        ],
      },
      {
        q: "What is the difference between the two KAI RICHY branches?",
        a: [
          "Branch 01, KAI RICHY, is on the 3rd floor of Central Phuket Floresta and is open daily 10:00–20:00. Branch 02, RICHY GOLD, is at Naka Market, is open daily 09:00–19:30, and is the only branch that offers gold melting. Both branches offer precious metal testing with an X-Ray machine and buy gold, diamonds and watches.",
        ],
      },
    ],
  },
];

/** /en/locations: English versions of the 4 existing Thai branch FAQs plus the 2 P1 questions. */
export const locationsFaqEn: FaqGroup[] = [
  {
    items: [
      {
        q: "Where are the KAI RICHY branches in Phuket?",
        a: [
          "Branch 01, KAI RICHY: " + fl.locationNoteEn + ". Address: " + fl.addressEn,
          "Branch 02, " + nk.brandName + " (Naka Market): " + nk.addressEn,
        ],
      },
      {
        q: "What are the opening hours of each branch?",
        a: [
          "Central Phuket Floresta branch (" + fl.brandName + "): " + fl.hoursEn + ".",
          "Naka Market branch (" + nk.brandName + "): " + nk.hoursEn + ".",
        ],
      },
      {
        q: "Which branch offers gold melting?",
        a: [
          "Gold melting is available only at the " + nk.brandName + " branch, Naka Market. " + nk.hoursEn + ". Tel. " + nk.phoneDisplay + ".",
          "The Central Phuket Floresta branch (" + fl.brandName + ") offers precious metal testing with an X-Ray machine.",
        ],
      },
      {
        q: "How can I contact a branch by phone or LINE?",
        a: [
          "Call the Central Phuket Floresta branch (" + fl.brandName + ") on " + fl.phoneDisplay + ", or the Naka Market branch (" + nk.brandName + ") on " + nk.phoneDisplay + ".",
          "Or use the LINE enquiry button on this website to send photos or details.",
        ],
      },
      { q: "Where is the gold shop in Central Phuket?", a: homeFaqEn[0].items[1].a },
      { q: "Which branch buys watches?", a: homeFaqEn[0].items[2].a },
    ],
  },
];
