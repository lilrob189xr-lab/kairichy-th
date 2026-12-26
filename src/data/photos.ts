import type { BranchId } from "./branches";

export interface Photo {
  id: string; // asset id (see assets.ts)
  src: string;
  alt: string;
  /** English alt text for the English pages. */
  altEn?: string;
  width: number;
  height: number;
  branch?: BranchId;
}

// Branch photos follow the owner's Branch 01 / Branch 02 files. Only owner-approved photos.
export const photos: Record<string, Photo> = {
  "CEBE7D37": { id: "CEBE7D37", src: "/images/branches/CEBE7D37.jpg", alt: "เคาน์เตอร์จัดแสดงเครื่องประดับ KAI RICHY ภายในศูนย์การค้า", altEn: "KAI RICHY jewellery display counter at Central Phuket Floresta", width: 1320, height: 982, branch: "kai-richy-floresta" },
  "9314B702": { id: "9314B702", src: "/images/branches/9314B702.jpg", alt: "ภายในร้านสาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า", altEn: "Inside the KAI RICHY jewellery boutique at Central Phuket Floresta", width: 1108, height: 1477, branch: "kai-richy-floresta" },
  "394AFAAD": { id: "394AFAAD", src: "/images/branches/394AFAAD.jpg", alt: "ภายในร้านสาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า", altEn: "Inside the KAI RICHY jewellery boutique at Central Phuket Floresta", width: 1108, height: 1477, branch: "kai-richy-floresta" },
  "636A36E8": { id: "636A36E8", src: "/images/branches/636A36E8.jpg", alt: "หน้าร้านริชชี่โกลด์ หลอมทอง สาขาตลาดท้ายรถนาคา ภูเก็ต", altEn: "RICHY GOLD storefront at Naka Market, Phuket", width: 924, height: 1466, branch: "richy-gold-naka" },
  "4329AD16": { id: "4329AD16", src: "/images/branches/4329AD16.jpg", alt: "ภายในร้านสาขาตลาดท้ายรถนาคา", altEn: "Inside RICHY GOLD at Naka Market, Phuket", width: 1477, height: 1108, branch: "richy-gold-naka" },
  "FEC832B8": { id: "FEC832B8", src: "/images/branches/FEC832B8.jpg", alt: "ภายในร้านสาขาตลาดท้ายรถนาคา", altEn: "Inside RICHY GOLD at Naka Market", width: 1108, height: 1477, branch: "richy-gold-naka" },
  "D7C57040": { id: "D7C57040", src: "/images/branches/D7C57040.jpg", alt: "เคาน์เตอร์ภายในร้านสาขาตลาดท้ายรถนาคา", altEn: "Counter inside RICHY GOLD, Naka Market", width: 1477, height: 1108, branch: "richy-gold-naka" },
  "84B55986": { id: "84B55986", src: "/images/branches/84B55986.jpg", alt: "บริการหลอมทองที่สาขาตลาดท้ายรถนาคา", altEn: "Gold melting service at RICHY GOLD, Naka Market", width: 928, height: 1600, branch: "richy-gold-naka" },
  "4FAB235C": { id: "4FAB235C", src: "/images/branches/4FAB235C.jpg", alt: "ภาพจากสาขาตลาดท้ายรถนาคา", altEn: "RICHY GOLD, Naka Market branch", width: 1280, height: 1280, branch: "richy-gold-naka" },
  // Owner-approved genuine store photo (KR-STORE) for the About page; not a product image.
  // About page photographs supplied by the owner (originals in assets-original/06-ABOUT-US).
  // Identities per owner: Khun Kai (mother, founder) wears the GREEN dress; Khun Bee (daughter) wears the PINK dress.
  // Khun Kan, the eldest daughter (floral dress, right), named as in the approved caption (owner, 2026-12-08).
  "ABOUT-FAMILY": { id: "IMG_3735", src: "/images/about/kai-and-bee.jpg", alt: "คุณไก่ (เสื้อสีเขียว) และคุณบี (เสื้อสีชมพู) ยืนเคียงกันหน้าเคาน์เตอร์ KAI RICHY ที่ศูนย์การค้า Central Phuket พร้อมคุณกานต์ ลูกสาวคนโต (ชุดลายดอก) ทางขวาของภาพ", altEn: "Khun Kai (green shirt) and Khun Bee (pink shirt) standing together at the KAI RICHY counter in Central Phuket, with Khun Kan, the eldest daughter (floral dress), on the right of the photo", width: 2048, height: 1226, branch: "kai-richy-floresta" },
  "ABOUT-BRAND": { id: "IMG_3734", src: "/images/about/brand-sign.jpg", alt: "ป้ายโลโก้ Kai Richy Diamond สีเขียวมรกตกรอบขาวที่หน้าร้าน มีดอกไม้อยู่เบื้องหน้า", altEn: "Emerald-green Kai Richy Diamond logo sign with a white frame at the storefront, with flowers in the foreground", width: 2048, height: 1365, branch: "kai-richy-floresta" },
  // X-Ray testing machine (owner photo IMG_3621, originals in assets-original/07-SERVICES-XRAY).
  // Brand mood imagery (generated illustrations supplied by the owner, Nov 30 2026). Decorative only, not photographs of the real shops.
  "MOOD-RING": { id: "MOOD-RING", src: "/images/mood/mood-ring.jpg", alt: "ภาพประกอบ: แหวนเพชรบนกำมะหยี่สีเขียว (ภาพตกแต่ง)", width: 264, height: 475 },
  "MOOD-MODEL": { id: "MOOD-MODEL", src: "/images/mood/mood-model.jpg", alt: "ภาพประกอบ: เครื่องประดับเพชรบนนางแบบ (ภาพตกแต่ง)", altEn: "Illustration: diamond jewellery worn by a model (decorative image)", width: 450, height: 475 },
  "MOOD-BOUTIQUE": { id: "MOOD-BOUTIQUE", src: "/images/mood/mood-boutique.jpg", alt: "ภาพประกอบบรรยากาศบูติกเครื่องประดับ (ภาพตกแต่ง ไม่ใช่ภาพร้านจริง)", width: 818, height: 475 },
  "MOOD-PACKAGING": { id: "MOOD-PACKAGING", src: "/images/mood/mood-packaging.jpg", alt: "ภาพประกอบ: กล่องสีเขียวและกำไลเพชรบนหินอ่อน (ภาพตกแต่ง)", width: 729, height: 386 },
  "XRAY": { id: "IMG_3621", src: "/images/services/xray-machine.jpg", alt: "เครื่องตรวจสอบโลหะมีค่าด้วย X-Ray ของ KAI RICHY พร้อมคอมพิวเตอร์แสดงผล", altEn: "X-Ray precious metal testing machine and display at KAI RICHY", width: 1108, height: 1477 },
  // Consignment card on Services: shop photo IMG_6955 supplied 2026-12-27. Only light, colour and sharpness adjusted; the watches are unaltered. Photo use and English alt text approved 2026-12-27.
  "CONSIGNMENT": { id: "IMG_6955", src: "/images/services/consignment-watches.jpg", alt: "นาฬิกา Rolex 4 เรือนบนกล่องสีเขียว พร้อมถุง KAI RICHY DIAMOND", altEn: "Four Rolex watches on a green box with a KAI RICHY DIAMOND bag", width: 960, height: 960 },
  "KR-STORE": { id: "KR-STORE_01_main", src: "/images/catalog/KR-STORE/KR-STORE_01_main-gallery.jpg", alt: "ทีมงานหน้าร้าน KAI RICHY", width: 600, height: 800 },
};

export const photosOf = (branch: BranchId): Photo[] =>
  Object.values(photos).filter((p) => p.branch === branch);
