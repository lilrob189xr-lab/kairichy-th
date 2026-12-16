export type BranchId = "kai-richy-floresta" | "richy-gold-naka";

export interface Branch {
  id: BranchId;
  number: "01" | "02";
  brandName: string;
  nameTh: string;
  nameEn?: string;
  /** Name of the branch's Google Business Profile when it differs from the website brand (owner-confirmed 2026-12-15: GBP name stays as is). */
  gbpName?: string;
  locationNote?: string;
  /** English versions of locationNote / address for the English pages (transliterated from the Thai; street spelling and postcodes approved by the owner 2026-12-05;
   *  Naka nameTh, Thai address (ถนนวิรัชหงส์หยก, 83120) follow its Google Maps profile, owner-confirmed 2026-12-11). */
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
  /** Permanent Google Business Profile link (cid), used in structured data. The short mapsUrl stays for visible buttons.
   *  cid values read from each branch's Google Business Profile 2026-12-15; they match the ids in mapEmbedUrl. */
  gbpUrl: string;
  /** Path of the page the branch's Google Business Profile lists as its website, used as the schema `url`
   *  so Google matches the website branch and the Maps listing. Floresta GBP set to the home page 2026-12-16 (owner-approved). */
  gbpWebsitePath: string;
  /** Google Maps embed URL for the in-page map (owner-provided "Embed a map" code, 2026-12-06). */
  mapEmbedUrl: string;
  /** consignment (รับฝากขาย) and pawnTicket: both branches, owner-confirmed 2026-12-08. The shop no longer takes pawns.
   *  Gold melting stays Naka only. */
  services: { xray: boolean; goldMelting: boolean; consignment: boolean; pawnTicket: boolean };
}

export const branches: Branch[] = [
  {
    id: "kai-richy-floresta",
    number: "01",
    brandName: "KAI RICHY",
    nameTh: "หน้าร้าน KAI RICHY ศูนย์การค้าเซ็นทรัล ภูเก็ต ฟลอเรสต้า (ชั้น 3)",
    nameEn: "KAI RICHY Boutique — Central Phuket Floresta (3rd Floor)",
    gbpName: "ร้านเพชรคุณไก่ริชชี่",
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
    gbpUrl: "https://www.google.com/maps?cid=9511412187217708418",
    gbpWebsitePath: "/",
    mapEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3952.0350012320537!2d98.36625040000001!3d7.891407099999994!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x305031269526f2c1%3A0x83ff52fd9b6ec582!2z4Lij4LmJ4Liy4LiZ4LmA4Lie4LiK4Lij4LiE4Li44LiT4LmE4LiB4LmI4Lij4Li04LiK4LiK4Li14LmI!5e0!3m2!1sth!2sth!4v1796549019087!5m2!1sth!2sth",
    services: { xray: true, goldMelting: false, consignment: true, pawnTicket: true },
  },
  {
    id: "richy-gold-naka",
    number: "02",
    brandName: "RICHY GOLD",
    nameTh: "ริชชี่โกลด์ หลอมทอง สาขาตลาดท้ายรถนาคา ภูเก็ต",
    nameEn: "RICHY GOLD — Naka Market Branch",
    address:
      "97/148 ถนนวิรัชหงส์หยก หมู่ 3 ตำบลวิชิต อำเภอเมืองภูเก็ต จังหวัดภูเก็ต 83120",
    addressEn: "97/148 Wirat Hong Yok Road, Moo 3, Wichit Subdistrict, Mueang Phuket District, Phuket 83120, Thailand",
    phoneDisplay: "082-974-4242",
    phoneHref: "tel:+66829744242",
    hours: "ทุกวัน 09:00–19:30 น.",
    hoursEn: "Open daily 09:00–19:30",
    openMin: 540,
    closeMin: 1170,
    mapsUrl: "https://maps.app.goo.gl/i1pFU2b1dgCZgCMR6?g_st=ic",
    gbpUrl: "https://www.google.com/maps?cid=9775695805896974732",
    gbpWebsitePath: "/richy-gold",
    mapEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3952.1341704080496!2d98.37178039999999!3d7.8810276999999935!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x305031d7ea500c89%3A0x87aa3f8aa6c3e18c!2z4Lij4Li04LiK4LiK4Li14LmI4LmC4LiB4Lil4LiU4LmMIOC4q-C4peC4reC4oeC4l-C4reC4hyDguKrguLLguILguLLguJXguKXguLLguJTguJfguYnguLLguKLguKPguJbguJnguLLguITguLIg4Lig4Li54LmA4LiB4LmH4LiV!5e0!3m2!1sth!2sth!4v1796548882794!5m2!1sth!2sth",
    services: { xray: true, goldMelting: true, consignment: true, pawnTicket: true },
  },
];

/** Latitude/longitude of a branch, read from its owner-provided embed URL (`!2d<lng>!3d<lat>`). */
export const branchGeo = (b: Branch): { lat: number; lng: number } | null => {
  const m = b.mapEmbedUrl.match(/!2d(-?\d+(?:\.\d+)?)!3d(-?\d+(?:\.\d+)?)/);
  return m ? { lat: Number(Number(m[2]).toFixed(6)), lng: Number(Number(m[1]).toFixed(6)) } : null;
};

export const getBranch = (id: BranchId): Branch =>
  branches.find((b) => b.id === id)!;
