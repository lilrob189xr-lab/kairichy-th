export interface NavItem {
  label: string;
  labelEn: string;
  href: string;
  children?: { label: string; labelEn: string; href: string }[];
}

// Every link points to a page that exists (src/app/services/x-ray, src/app/services/gold-melting,
// src/app/services/consignment, src/app/richy-gold).
export const mainNav: NavItem[] = [
  { label: "หน้าแรก", labelEn: "Home", href: "/" },
  { label: "สินค้าและเครื่องประดับ", labelEn: "Collection", href: "/products" },
  {
    label: "สินค้าและบริการ", labelEn: "Services",
    href: "/services",
    children: [
      { label: "บริการทั้งหมด", labelEn: "All services", href: "/services" },
      { label: "ตรวจสอบด้วยเครื่อง X-Ray", labelEn: "X-Ray testing", href: "/services/x-ray" },
      { label: "บริการหลอมทอง", labelEn: "Gold melting", href: "/services/gold-melting" },
      { label: "รับฝากขาย", labelEn: "Consignment", href: "/services/consignment" },
      { label: "RICHY GOLD รับซื้อและหลอมทอง", labelEn: "RICHY GOLD", href: "/richy-gold" },
      { label: "บทความและความรู้", labelEn: "Guides", href: "/articles" },
    ],
  },
  { label: "WE BUY รับซื้อ", labelEn: "We Buy", href: "/we-buy" },
  { label: "รู้จักเรา", labelEn: "About", href: "/about" },
  { label: "สาขาของเรา", labelEn: "Branches", href: "/locations" },
  { label: "ติดต่อเรา", labelEn: "Contact", href: "/contact" },
];
