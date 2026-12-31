/**
 * Owner-approved search titles and descriptions for product pages (WP-1B, approved 2026-12-15).
 * `title` is the page title without the brand: the layout template adds " | KAI RICHY".
 * Used for <title>, <meta name="description"> and the og/twitter title and description. The page itself
 * (heading, description, specs) is unchanged. Products not listed here keep their current behaviour.
 *
 * `en` is stored for the English product pages; no /en/products route exists yet, so it is not rendered.
 */
export interface ProductSeo { title: string; description: string }

export const productSeo: Record<string, { th: ProductSeo; en: ProductSeo }> = {
  "gold-butterfly-necklace-and-earrings-set": {
    th: { title: "สร้อยคอและต่างหูทองลายผีเสื้อ พลอยและไข่มุก", description: "สร้อยคอและต่างหูทองคำลายผีเสื้อ ประดับพลอยและไข่มุก ปีกฉลุโปร่ง ต่างหูระย้าดอกไม้ 5 กลีบ สินค้าแท้ตรวจสอบโดย KAI RICHY ภูเก็ต สอบถามทาง LINE" },
    en: { title: "Gold Butterfly Necklace & Earrings Set", description: "Openwork gold butterfly necklace and 5-petal floral drop earrings set with gemstones and pearls. Verified authentic by KAI RICHY Phuket. Enquire via LINE." },
  },
  "gold-butterfly-necklace-03-earrings-set": {
    th: { title: "เซ็ตสร้อยคอและต่างหูระย้าทองคำ 96.5% ลายผีเสื้อ", description: "เซ็ตสร้อยคอและต่างหูระย้าทองคำ 96.5% ลายผีเสื้อฉลุโปร่ง คั่นดอกไม้ 5 กลีบ ผิวขัดด้านตัดขอบเงา สินค้าแท้ตรวจสอบโดย KAI RICHY ภูเก็ต" },
    en: { title: "96.5% Gold Butterfly Necklace & Drop Earrings", description: "96.5% gold openwork butterfly necklace and drop earrings with 5-petal floral accents and satin-matte finish. Verified authentic by KAI RICHY Phuket." },
  },
  "selected-gold-diamond-jewelry-set-4-pcs": {
    th: { title: "เครื่องประดับทองคำและเพชรคัดสรร 4 ชิ้น", description: "สร้อยข้อมือลายเลส แหวนเพชรทรงสี่เหลี่ยม และกำไลทองประดับเพชร 2 แบบ ตรวจโลหะมีค่าด้วยเครื่อง X-Ray คัดสรรโดย KAI RICHY ภูเก็ต สอบถามทาง LINE" },
    en: { title: "Curated 4-Piece Gold & Diamond Jewellery Set", description: "Curated 4-piece set: chain bracelet, square-cut diamond ring, and two diamond-set gold bangles. X-Ray tested by KAI RICHY Phuket. Enquire via LINE." },
  },
  "luxury-gold-gemstone-pearl-jewelry-sets-3-boxes": {
    th: { title: "ชุดเครื่องประดับทอง พลอย ไข่มุก 3 เซ็ต", description: "ชุดเครื่องประดับทองคำแท้พร้อมกล่อง 3 เซ็ต ลายผีเสื้อประดับพลอย ลายดอกไม้พลอยแดง และลายใบไม้ไข่มุก สินค้าแท้ตรวจสอบโดย KAI RICHY ภูเก็ต" },
    en: { title: "3-Box Gold, Gemstone & Pearl Jewellery Set", description: "Three boxed authentic gold jewellery sets featuring butterfly gemstone, red-stone floral, and pearl leaf motifs. Verified by KAI RICHY Phuket." },
  },
  "gold-amulet-frames": {
    th: { title: "กรอบพระทองคำ และแหวนประดับอัญมณี 3 วง", description: "กรอบพระทองคำหลายทรง พร้อมแหวนประดับอัญมณี 3 วง สินค้าแท้ตรวจสอบโดย KAI RICHY ดูสภาพจริงได้ที่สาขาภูเก็ต หรือสอบถามทาง LINE" },
    en: { title: "Gold Amulet Frames & 3 Gemstone Rings", description: "Assorted gold amulet frames with three gemstone-set rings. Verified authentic by KAI RICHY. Inspect in person at our Phuket branch or enquire via LINE." },
  },
  "gold-diamond-collection-lot": {
    th: { title: "ทองคำแท่ง ทองหลอม และเครื่องประดับทองประดับเพชร", description: "ทองคำแท่ง ทองหลอม และเครื่องประดับทองคำแท้ ทั้งสร้อยคอ สร้อยข้อมือฝังเพชร แหวนพลอย และจี้ ตรวจเปอร์เซ็นต์ทองด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต" },
    en: { title: "Gold Bullion, Melted Gold & Diamond Jewellery", description: "Authentic gold bullion, melted gold, diamond necklace and bracelet, gemstone ring, and pendant. X-Ray purity tested at KAI RICHY Phuket." },
  },
  "rolex-oyster-perpetual-green": {
    th: { title: "นาฬิกา Rolex Oyster Perpetual 41 มม. สีเขียว", description: "Rolex Oyster Perpetual 41 มม. หน้าปัดสีเขียว ตัวเรือนและสาย Oystersteel กลไก Calibre 3230 พร้อมกล่อง การ์ดรับประกัน และเหรียญเขียว ที่ KAI RICHY ภูเก็ต" },
    en: { title: "Rolex Oyster Perpetual 41mm Green Dial", description: "Rolex Oyster Perpetual 41mm, green dial, Oystersteel case and bracelet, Calibre 3230 movement, with box, warranty card, and green seal at KAI RICHY Phuket." },
  },
  "cartier-love-white-gold02": {
    th: { title: "แหวน Cartier Love Ring ทองคำขาว 18K ไซซ์ 58 ของแท้ ภูเก็ต", description: "แหวน Cartier Love Ring ทองคำขาว 18K (Au750 White Gold) ไซซ์ 58 ลายสกรูเอกลักษณ์ สินค้าแท้คัดสรรและตรวจสอบด้วย X-Ray โดย KAI RICHY ภูเก็ต สอบถามราคาทาง LINE" },
    en: { title: "Cartier Love Ring 18K White Gold", description: "Cartier Love Ring in 18K white gold with iconic screw motifs. Unisex everyday luxury piece, verified authentic by KAI RICHY Phuket. Enquire via LINE." },
  },
  "thai-openwork-nak-belt": {
    th: { title: "เข็มขัดนากโบราณฉลุลายไทย หัวดอกไม้นูน", description: "เข็มขัดนากโบราณฉลุลายไทย หัวเข็มขัดทรงกลมลายดอกไม้ฉลุโปร่ง เหมาะกับชุดไทยและชุดบาบ๋า-ย่าหยา ตรวจด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต" },
    en: { title: "Antique Thai Openwork Nak Belt", description: "Antique Thai openwork Nak (rose-gold alloy) belt with floral round buckle. Ideal for traditional Thai or Baba-Nyonya attire. X-Ray tested at KAI RICHY Phuket." },
  },
  "jubilee-heart-diamond-ring": {
    th: { title: "แหวนเพชร Jubilee Heart 1 กะรัต ใบเซอร์ GIA", description: "แหวนเพชร Jubilee Diamond Heart Brilliant 1 กะรัต ทองคำขาว ดีไซน์หัวใจและมงกุฎ ล้อมเพชรหยดน้ำ พร้อมกล่อง Jubilee และใบเซอร์ GIA ที่ KAI RICHY ภูเก็ต" },
    en: { title: "Jubilee 1ct Heart Diamond Ring (GIA Certified)", description: "Jubilee 1-carat heart-brilliant diamond ring in white gold with crown halo, pear side stones, Jubilee box, and GIA certificate at KAI RICHY Phuket." },
  },
  "piaget-multi-row-diamond-ring": {
    th: { title: "แหวนเพชร Piaget ทองคำ 18K ดีไซน์แถวกว้าง", description: "แหวนเพชร Piaget หน้ากว้าง เพชรแท้ฝังเรียงหลายแถวบนตัวเรือนทองคำ 18K ตรวจโลหะมีค่าด้วยเครื่อง X-Ray คัดสรรโดย KAI RICHY ภูเก็ต สอบถามทาง LINE" },
    en: { title: "Piaget 18K Gold Multi-Row Diamond Ring", description: "Wide-band Piaget ring set with multiple rows of natural diamonds in 18K gold. X-Ray tested and curated by KAI RICHY Phuket. Enquire via LINE." },
  },
  "flush-set-diamond-gold-ring": {
    th: { title: "แหวนทองคำ 18K ประดับเพชรฝังจมเรียงเม็ด", description: "แหวนทองคำทรงมนผิวเงา ประดับเพชรแท้ฝังจมเรียบ ไม่เกี่ยวเสื้อผ้า ใส่ทุกวันหรือเป็นแหวนคู่ได้ ตรวจด้วยเครื่อง X-Ray คัดสรรโดย KAI RICHY ภูเก็ต" },
    en: { title: "18K Gold Flush-Set Diamond Band Ring", description: "Smooth rounded 18K gold band flush-set with natural diamonds for snag-free daily wear or as a wedding band. X-Ray tested at KAI RICHY Phuket." },
  },
  "solitaire-diamond-gold-ring": {
    th: { title: "แหวนทองหน้ากว้าง เพชรเม็ดเดี่ยวกรอบสี่เหลี่ยม", description: "แหวนทองคำหน้ากว้างประดับเพชรแท้เม็ดเดี่ยวในกรอบสี่เหลี่ยม เรียบหรู ใส่ได้ทั้งชายและหญิง ตรวจด้วยเครื่อง X-Ray คัดสรรโดย KAI RICHY ภูเก็ต" },
    en: { title: "Wide Gold Square-Bezel Solitaire Diamond Ring", description: "Wide gold band featuring a square-bezel natural solitaire diamond. Refined unisex design, X-Ray tested and curated by KAI RICHY Phuket." },
  },
  "lukfook-snake-head-diamond-necklace": {
    th: { title: "สร้อยคอจี้หัวงู Lukfook ทองคำ 18K ฝังเพชร", description: "สร้อยคอ Lukfook ทองคำ 18K จี้หัวงูฝังเพชรแท้พาเว่ ดวงตาอัญมณีสีเขียว ข้อต่อฝังเพชรบนสาย ตรวจด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต สอบถามทาง LINE" },
    en: { title: "Lukfook 18K Gold Diamond Snake Pendant Necklace", description: "Lukfook 18K gold necklace with pavé diamond snake-head pendant, green gemstone eyes, and diamond-set chain links. X-Ray tested at KAI RICHY Phuket." },
  },
  "panthere-de-cartier-earrings": {
    th: { title: "ต่างหู Panthère de Cartier ทองคำ 18K", description: "ต่างหู Cartier รุ่น Panthère de Cartier ทองคำ 18K ดีไซน์เสือแพนเตอร์อันเป็นเอกลักษณ์ ตรวจด้วยเครื่อง X-Ray คัดสรรโดย KAI RICHY ภูเก็ต สอบถามทาง LINE" },
    en: { title: "Panthère de Cartier 18K Gold Earrings", description: "Cartier Panthère de Cartier earrings in 18K gold featuring the iconic panther motif. X-Ray tested by KAI RICHY Phuket. Enquire via LINE." },
  },
  // EN title/description: "Engraved" -> "Embossed" (2026-12-31) to match the H1 and the low-relief handles in the product specs.
  "vintage-silver-cutlery-set": {
    th: { title: "ชุดช้อนส้อมเงินแท้โบราณ ลายยุโรป พร้อมกล่อง", description: "ชุดช้อนส้อมเงินแท้โบราณพร้อมกล่องกำมะหยี่ ด้ามแกะลายดอกไม้และเถาวัลย์สไตล์ยุโรป ใช้ในโอกาสพิเศษหรือเก็บสะสม ตรวจด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต" },
    en: { title: "Antique European Embossed Silver Cutlery Set", description: "Boxed antique sterling silver cutlery set with European floral and vine-embossed handles in a velvet case. X-Ray tested at KAI RICHY Phuket." },
  },
  "diamond-jewelry-collection-set": {
    th: { title: "รวมเครื่องประดับเพชรแท้ สร้อย ต่างหู จี้ แหวน", description: "สร้อยข้อมือเพชรลายดอกไม้ ต่างหูเพชรทรงสี่เหลี่ยม จี้เพชร 2 แบบ และแหวนเพชร 4 วง บนทองคำและทองคำขาว ตรวจสอบโดย KAI RICHY ภูเก็ต สอบถามทาง LINE" },
    en: { title: "Curated Diamond Bracelet, Earrings & Rings", description: "Floral diamond bracelet, square diamond earrings, two pendants, and four diamond rings in yellow and white gold. Verified by KAI RICHY Phuket." },
  },
  "gold-solitaire-pave-ring": {
    th: { title: "แหวนเพชรเม็ดเดี่ยว Jubilee ทองคำ บ่าฝังเพชร", description: "แหวนเพชรเม็ดเดี่ยว Jubilee ชู 4 เตยบนทองคำ บ่าฝังเพชรเรียงแถว เหมาะเป็นแหวนหมั้นหรือใส่ในวันสำคัญ ตรวจด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต" },
    en: { title: "Jubilee Gold Solitaire Ring with Pavé Band", description: "Jubilee 4-prong solitaire diamond ring in gold with a pavé-set band, ideal for engagements or milestone occasions. X-Ray tested at KAI RICHY Phuket." },
  },
  "cartier-love-ring-18k": {
    th: { title: "แหวน Cartier Love Ring ทองคำ 18K ราคา 34,000 บาท", description: "แหวน Cartier Love Ring ทองคำแท้ 18K (Au750) ไซซ์ 60 ราคา 34,000 บาท พร้อมกล่อง Cartier สินค้าแท้ตรวจด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต สอบถามทาง LINE" },
    en: { title: "Cartier Love Ring 18K Yellow Gold (Au750)", description: "Classic Cartier Love Ring in 18K yellow gold (Au750) with signature screw motif. Unisex daily piece with Cartier box at KAI RICHY Phuket. Enquire via LINE." },
  },
  "oval-halo-diamond-ring": {
    th: { title: "แหวนเพชรล้อมทรงรี (Oval Halo) ทองคำขาว", description: "แหวนเพชรแท้ทรงรีล้อมเพชร (Oval Halo) ตัวเรือนทองคำขาว ก้านฝังเพชรแถวเรียง ช่วยให้นิ้วดูเรียว ตรวจด้วยเครื่อง X-Ray คัดสรรโดย KAI RICHY ภูเก็ต" },
    en: { title: "Oval Halo Diamond Ring in White Gold", description: "Oval-cut natural diamond halo ring in white gold with a diamond-set band for a slender silhouette. X-Ray tested by KAI RICHY Phuket." },
  },
  "bvlgari-diamond-drop-earrings": {
    th: { title: "ต่างหูระย้า BVLGARI BVLGARI ทองคำ 18K ฝังเพชร", description: "ต่างหูระย้า BVLGARI BVLGARI ทูโทนทองคำและทองคำขาว 18K วงกลมซ้อนชั้นสลักโลโก้ ล้อมเพชรแท้ ตรวจด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต สอบถามทาง LINE" },
    en: { title: "BVLGARI BVLGARI 18K Gold Diamond Drop Earrings", description: "Two-tone 18K yellow and white gold BVLGARI BVLGARI drop earrings with logo-engraved discs and diamond halos. X-Ray tested at KAI RICHY Phuket." },
  },
  "bvlgari-bzero1-ring": {
    th: { title: "แหวน BVLGARI B.zero1 (1-Band) ทองคำ 18K", description: "แหวน BVLGARI B.zero1 (1-Band) ทองคำ 18K ขอบสลักโลโก้ BVLGARI รอบวง เรียบหรู ใส่ได้ทุกวันทั้งชายและหญิง สินค้าแท้ตรวจสอบโดย KAI RICHY ภูเก็ต" },
    en: { title: "BVLGARI B.zero1 1-Band 18K Gold Ring", description: "BVLGARI B.zero1 1-band ring in 18K gold with iconic double-logo engraved edges. Refined unisex everyday design, verified authentic by KAI RICHY Phuket." },
  },
  "jubilee-halo-diamond-necklace": {
    th: { title: "สร้อยคอจี้เพชร Jubilee Diamond ทองคำขาว", description: "สร้อยคอจี้เพชร Jubilee Diamond ทองคำขาว เพชรกลมเม็ดกลางล้อมเพชร 4 เตย สายสร้อยฝังเพชรสองข้าง ตรวจด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต สอบถามทาง LINE" },
    en: { title: "Jubilee Diamond White Gold Halo Pendant Necklace", description: "Jubilee Diamond white gold necklace with a 4-prong round halo diamond pendant and diamond-accented chain. X-Ray tested at KAI RICHY Phuket." },
  },
  "van-cleef-alhambra": {
    th: { title: "เซ็ต Van Cleef & Arpels Vintage Alhambra มุกขาว", description: "สร้อยคอและต่างหู Van Cleef & Arpels Vintage Alhambra ทองคำ 18K ประดับเปลือกหอยมุกสีขาว ลายโคลเวอร์ 4 แฉก สินค้าแท้ตรวจสอบโดย KAI RICHY ภูเก็ต" },
    en: { title: "Van Cleef & Arpels Vintage Alhambra MOP Set", description: "Van Cleef & Arpels Vintage Alhambra 18K gold necklace and earrings set with white mother-of-pearl four-leaf clovers. Verified by KAI RICHY Phuket." },
  },
  "tiffany-t-wire-bracelet": {
    th: { title: "กำไล Tiffany T Wire ทองคำ 18K มุกและเพชร", description: "กำไล Tiffany & Co. รุ่น Tiffany T Wire ทองคำ 18K ประดับเปลือกหอยมุกคู่เพชรแท้ที่ปลายตัว T ตรวจด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต สอบถามทาง LINE" },
    en: { title: "Tiffany T Wire 18K Gold MOP & Diamond Bracelet", description: "Tiffany & Co. Tiffany T Wire bracelet in 18K gold tipped with mother-of-pearl and natural diamonds. X-Ray tested at KAI RICHY Phuket. Enquire via LINE." },
  },
  "cc-diamond-stud-earrings": {
    th: { title: "ต่างหูเพชรโลโก้ CC ทองคำขาว", description: "ต่างหูเพชรติดหูโลโก้ CC ไขว้ ทองคำขาวประดับเพชรเต็มหน้า ใส่ได้ทุกวัน พร้อมใบรับรองการตรวจสอบความแท้ ตรวจด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต" },
    en: { title: "CC Logo Pavé Diamond White Gold Stud Earrings", description: "Interlocking CC logo stud earrings in white gold pavé-set with natural diamonds for daily wear. Includes certificate and X-Ray check at KAI RICHY Phuket." },
  },
  "vintage-solitaire-diamond-ring": {
    th: { title: "แหวนเพชรเม็ดเดี่ยวสไตล์วินเทจ ทองคำขาว", description: "แหวนเพชรเม็ดเดี่ยวสไตล์วินเทจ ทองคำขาว กระเปาะฉลุลาย บ่าประดับเพชรขอบมิลเกรน งดงามเหนือกาลเวลา ตรวจด้วยเครื่อง X-Ray คัดสรรโดย KAI RICHY ภูเก็ต" },
    en: { title: "Vintage-Style Solitaire Diamond White Gold Ring", description: "Vintage-inspired solitaire diamond ring in white gold with openwork gallery and milgrain diamond-set shoulders. X-Ray tested at KAI RICHY Phuket." },
  },
  "rose-gold-ceramic-rings-pair": {
    th: { title: "แหวน BVLGARI B.zero1 โรสโกลด์ 2 วง", description: "แหวน BVLGARI B.zero1 สีโรสโกลด์ 2 วง วงกว้างแกนเซรามิกสีดำ และวงแคบ 1-Band ขอบสลักโลโก้รอบวง ตรวจด้วยเครื่อง X-Ray ที่ KAI RICHY ภูเก็ต" },
    en: { title: "Pair of BVLGARI B.zero1 Rose Gold Rings", description: "Pair of BVLGARI B.zero1 rings in rose gold: wide black ceramic core band and narrow 1-band with engraved logos. X-Ray tested at KAI RICHY Phuket." },
  },
  "chanel-j12-white-diamond": {
    th: { title: "นาฬิกา Chanel J12 เซรามิกขาว 38 มม. หลักเพชร", description: "นาฬิกาผู้หญิง Chanel J12 เซรามิกสีขาว 38 มม. ระบบ Automatic หลักชั่วโมงเพชรแท้ 12 เม็ด มีช่องวันที่ สินค้าแท้ตรวจสอบโดย KAI RICHY ภูเก็ต" },
    en: { title: "Chanel J12 White Ceramic 38mm Diamond Watch", description: "Ladies' Chanel J12 38mm white ceramic automatic watch with 12 diamond hour markers and date display. Verified authentic by KAI RICHY Phuket." },
  },
};
