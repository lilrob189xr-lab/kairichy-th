export type BranchId = "kai-richy-floresta" | "richy-gold-naka";

export interface Branch {
  id: BranchId;
  number: "01" | "02";
  brandName: string;
  nameTh: string;
  nameEn?: string;
  locationNote?: string;
  /** English versions of locationNote / address for the English pages (transliterated from the Thai; street spelling and postcodes approved by the owner 2026-12-05). */
  locationNoteEn?: string;
  address: string;
  addressEn?: string;
  phoneDisplay: string;
  phoneHref: string;
  hours: string;
  /** English hours line and numeric hours (minutes after midnight, Phuket time) for the open/closed status. Must match `hours`. */
  hoursEn: string;
  openMin: number;
  closeMin: number;
  mapsUrl: string;
  services: { xray: boolean; goldMelting: boolean };
}

export const branches: Branch[] = [
  {
    id: "kai-richy-floresta",
    number: "01",
    brandName: "KAI RICHY",
    nameTh: "หน้าร้าน KAI RICHY ศูนย์การค้าเซ็นทรัล ภูเก็ต ฟลอเรสต้า (ชั้น 3)",
    nameEn: "KAI RICHY Boutique — Central Phuket Floresta (3rd Floor)",
    locationNote: "ชั้น 3 ศูนย์การค้า Central Phuket Floresta ตรงข้าม Boots",
    locationNoteEn: "3rd Floor, Central Phuket Floresta shopping centre, opposite Boots",
    address:
      "199 หมู่ 4 ถนนวิชิตสงคราม ตำบลวิชิต อำเภอเมืองภูเก็ต จังหวัดภูเก็ต 83000 ประเทศไทย",
    addressEn: "199 Moo 4, Wichit Songkhram Road, Wichit Subdistrict, Mueang Phuket District, Phuket 83000, Thailand",
    phoneDisplay: "093-415-9898",
    phoneHref: "tel:+66934159898",
    hours: "ทุกวัน 10:00–20:00 น.",
    hoursEn: "Open daily 10:00–20:00",
    openMin: 600,
    closeMin: 1200,
    mapsUrl: "https://maps.app.goo.gl/MbSLxKoVR9PvHVa8A?g_st=ic",
    services: { xray: true, goldMelting: false },
  },
  {
    id: "richy-gold-naka",
    number: "02",
    brandName: "RICHY GOLD",
    nameTh: "ริชชี่โกลด์หลอมทอง สาขาตลาดท้ายรถนาคา",
    nameEn: "RICHY GOLD — Naka Market Branch",
    address:
      "97/148 ถนนวิรัชหงษ์หยก หมู่ 3 ตำบลวิชิต อำเภอเมืองภูเก็ต จังหวัดภูเก็ต 83000 ประเทศไทย",
    addressEn: "97/148 Wirat Hong Yok Road, Moo 3, Wichit Subdistrict, Mueang Phuket District, Phuket 83000, Thailand",
    phoneDisplay: "082-974-4242",
    phoneHref: "tel:+66829744242",
    hours: "ทุกวัน 09:00–19:30 น.",
    hoursEn: "Open daily 09:00–19:30",
    openMin: 540,
    closeMin: 1170,
mapsUrl: "https://maps.app.goo.gl/i1pFU2b1dgCZgCMR6?g_st=ic",
    services: { xray: true, goldMelting: true },
  },
];

export const getBranch = (id: BranchId): Branch =>
  branches.find((b) => b.id === id)!;
