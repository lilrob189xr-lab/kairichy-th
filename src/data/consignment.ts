import type { BranchId } from "@/data/branches";

// Consignment service (รับฝากขาย): owner-confirmed terms (2026-12-08). English draft: consignmentEn in src/data/en-pages.ts.
// The customer leaves the item with the shop to sell and is paid when it sells. Both branches.
// Accepted: gold, diamonds and Rolex watches with box and papers. Not accepted: brand-name bags. Other watch brands
// are not listed yet. Never add amounts, fee rates, sale times or any promise of a price or return.
export const consignment = {
  branchIds: ["kai-richy-floresta", "richy-gold-naka"] as BranchId[],
  path: "/services/consignment",
  title: "รับฝากขายทองคำ เพชร และนาฬิกา Rolex",
  subtitle: "KAI RICHY · RICHY GOLD",
  lead: "นำทองคำ เพชร หรือนาฬิกา Rolex มาฝากให้ร้านช่วยขาย และรับเงินเมื่อขายได้ตามยอดสุทธิที่ตกลง ได้ทั้งสองสาขาในภูเก็ต",
  assetsIntro: "รับฝากขายทรัพย์สิน 3 ประเภท ทุกรายการผ่านการตรวจสอบและประเมินราคาที่สาขาก่อนรับฝากขาย",
  // Card rows (label | value). Owner chose 2026-12-08 to add the X-Ray line (gold) and "model and condition" (Rolex);
  // every other row repeats confirmed terms. No certification, authorised-dealer or price claims.
  assets: [
    { no: "I", icon: "goldbar", th: "ทองคำ", en: "Gold", rows: [
      { k: "การตรวจสอบ", v: "ตรวจด้วยเครื่อง X-Ray แบบไม่ทำลายชิ้นงาน ที่สาขา" },
      { k: "การประเมิน", v: "ประเมินราคาที่สาขาก่อนรับฝากขาย" },
    ] },
    { no: "II", icon: "diamond", th: "เพชร", en: "Diamonds", rows: [
      { k: "การตรวจสอบ", v: "ตรวจสอบที่สาขาก่อนรับฝากขาย" },
      { k: "การประเมิน", v: "ประเมินราคาที่สาขา" },
    ] },
    { no: "III", icon: "watch", th: "นาฬิกา Rolex", en: "Rolex Watches", featured: true, rows: [
      { k: "เงื่อนไข", v: "อุปกรณ์ครบ ได้แก่ กล่องและเอกสาร" },
      { k: "การพิจารณา", v: "พิจารณาจากรุ่นและสภาพนาฬิกา" },
      { k: "การประเมิน", v: "ตรวจสอบและประเมินราคาที่สาขาก่อนรับฝากขาย" },
    ] },
  ],
  highlights: ["ประเมินราคาที่สาขา", "ตรวจสอบก่อนรับฝากขาย", "ใช้บัตรประชาชนตัวจริง", "สัญญาเดือนต่อเดือน"],
  notAccepted: "ไม่รับฝากขายกระเป๋าแบรนด์เนม",
  terms: {
    intro: "การฝากขายทำเป็นสัญญาเดือนต่อเดือน โดยตกลงยอดสุทธิและค่าบริการกันก่อนทำสัญญา",
    contract: [
      "สัญญาเดือนต่อเดือน ขั้นต่ำ 1 เดือน",
      "หากครบกำหนดแล้วยังขายสินค้าไม่ได้ สามารถต่อสัญญารายเดือนได้",
    ],
    payment: [
      "ค่าบริการตามอัตราที่ตกลงเมื่อขายได้ หรือค่าบริการดูแลรายเดือนตามที่ตกลง",
      "ลูกค้าได้รับเงินค่าสินค้าเมื่อร้านขายได้แล้ว ตามยอดสุทธิที่ตกลง",
    ],
    documents: ["บัตรประชาชนตัวจริงของผู้ฝากขาย"],
  },
  steps: [
    { title: "ติดต่อสาขาที่สะดวก", body: "สอบถามทาง LINE หรือโทรหาสาขาใดก็ได้ แล้วนำทรัพย์สินพร้อมบัตรประชาชนตัวจริงมาที่ร้าน" },
    { title: "ตรวจสอบและประเมินราคา", body: "ร้านตรวจสอบทรัพย์สินและประเมินราคาที่หน้าร้าน" },
    { title: "ตกลงและทำสัญญา", body: "ตกลงยอดสุทธิและค่าบริการ แล้วทำสัญญาเดือนต่อเดือน ขั้นต่ำ 1 เดือน" },
    { title: "ร้านช่วยขาย", body: "ร้านนำสินค้าออกขาย หากครบกำหนดแล้วยังขายไม่ได้ สามารถต่อสัญญารายเดือนได้" },
    { title: "รับเงินเมื่อขายได้", body: "ลูกค้าได้รับเงินค่าสินค้าตามยอดสุทธิที่ตกลง เมื่อร้านขายได้แล้ว" },
  ],
  disclaimer: "ร้านจะตรวจสอบและประเมินทรัพย์สินก่อนรับฝากขาย ยอดสุทธิ ค่าบริการ และเงื่อนไขเป็นไปตามที่ตกลงในสัญญากับลูกค้าแต่ละราย",
  seo: {
    title: "รับฝากขายทองคำ เพชร นาฬิกา Rolex ภูเก็ต | KAI RICHY",
    description:
      "รับฝากขายทองคำ เพชร และนาฬิกา Rolex สัญญาเดือนต่อเดือน รับเงินเมื่อขายได้ตามยอดสุทธิที่ตกลง ที่ KAI RICHY เซ็นทรัล ภูเก็ต ฟลอเรสต้า และ RICHY GOLD ตลาดท้ายรถนาคา",
  },
} as const;
