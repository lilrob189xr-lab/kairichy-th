# English SEO Pages: ฉบับร่างรอบ 2 (SEO สำหรับลูกค้าต่างชาติในภูเก็ต)

สถานะ: **DRAFT / PREVIEW** อยู่บน branch `claude/charming-curie-z9qzsy` ยังไม่ merge และยังไม่ deploy production
ข้อความภาษาอังกฤษทั้งหมดของ 4 หน้ารวมอยู่ที่ไฟล์เดียว: `src/data/en-pages.ts` (คำถาม/ตอบ FAQ และขั้นตอนอยู่ใน `src/data/webuy.ts` ช่อง `*En`)
ข้อความเต็มทุกหน้าตามที่ Google เห็น พร้อมป้าย [H1]/[H2]/[H3]: `docs/EN-DRAFT-FULLTEXT.txt`

ภาษา: British English (jewellery, centre, customisation)

---

## 1. Homepage: `/en`

| | |
|---|---|
| **SEO Title** | KAI RICHY \| Jewellery Store in Phuket – Gold & Diamonds |
| **Meta Description** | Discover fine jewellery, gold and diamond jewellery at KAI RICHY, a jewellery store in Phuket with branches at Central Phuket Floresta and Naka Market. |
| **H1** | Fine Jewellery, Gold & Diamonds in Phuket |
| **Primary keyword** | jewellery store Phuket |
| **Secondary** | fine jewellery Phuket, diamond jewellery Phuket, gold and diamonds Phuket, Central Phuket Floresta jewellery |
| **OG image** | รูปเคาน์เตอร์จริงสาขาฟลอเรสต้า (CEBE7D37) |

โครงหัวข้อ
- H1 Fine Jewellery, Gold & Diamonds in Phuket
  - H2 Considered Jewellery, Personal Care
  - H2 Explore the Collection by Category
  - H2 Selected Pieces → H3 ชื่อสินค้า (จากข้อมูลสินค้า ไม่ได้แก้)
  - H2 WE BUY
  - H2 Reference Gold Price
  - H2 Inside Our Phuket Stores
  - H2 Visit Us in Phuket → H3 KAI RICHY / H3 RICHY GOLD

Internal links ใหม่: /en/we-buy ("Sell to KAI RICHY"), /en/services/x-ray ("X-Ray precious metal testing"), /en/locations

## 2. We Buy: `/en/we-buy`

| | |
|---|---|
| **SEO Title** | Sell Gold, Diamonds & Luxury Watches in Phuket \| KAI RICHY |
| **Meta Description** | Sell gold, diamond jewellery and luxury watches such as Rolex in Phuket. KAI RICHY offers on-site valuation and X-Ray precious metal testing. Enquire on LINE. |
| **H1** | Sell Gold, Diamonds & Luxury Watches in Phuket (ตัวใหญ่ "WE BUY" ยังอยู่เหมือนเดิม เป็นส่วนตกแต่ง) |
| **Primary keyword** | sell gold Phuket |
| **Secondary** | sell diamonds Phuket, sell Rolex Phuket, sell luxury watches Phuket, jewellery buyer Phuket |
| **OG image** | หน้าร้าน RICHY GOLD นาคา (636A36E8) |

โครงหัวข้อ
- H1 Sell Gold, Diamonds & Luxury Watches in Phuket
  - H2 Sell Diamonds & Fine Jewellery
  - H2 Sell Gold & Precious Metals → H3 Types of gold / H3 Other precious metals
  - H2 Sell Your Luxury Watch → H3 Brands we buy / H3 Preliminary appraisal from photos
  - H2 How Selling Works → H3 Tell us about your piece / Choose a branch / On-site valuation
  - H2 Selling to KAI RICHY: Frequently Asked Questions → H3 What we buy / Valuation / Branches & contact / Other services
  - H2 Product & Service Enquiries

Internal links ใหม่: /en/locations (ปุ่ม Find a Branch + FAQ), /en/services/x-ray (FAQ ข้อการตรวจสอบ)
FAQ ข้อ "สาขาตั้งอยู่ที่ไหน" ย่อลง และลิงก์ไปหน้า Locations แทนการพิมพ์ที่อยู่ซ้ำ

## 3. Locations: `/en/locations`

| | |
|---|---|
| **SEO Title** | Jewellery & Gold Shop Branches in Phuket \| KAI RICHY |
| **Meta Description** | Visit KAI RICHY at Central Phuket Floresta (3rd floor, opposite Boots) or RICHY GOLD at Naka Market. Addresses, opening hours, phone numbers and directions. |
| **H1** | Our Jewellery & Gold Shops in Phuket |
| **Primary keyword** | jewellery Central Phuket Floresta |
| **Secondary** | gold shop Phuket, jewellery shop Phuket, RICHY GOLD Naka Market, jewellery store opening hours Phuket |
| **OG image** | ภายในร้านสาขาฟลอเรสต้า (9314B702) |

โครงหัวข้อ: H1 → H2 KAI RICHY / H2 RICHY GOLD / H2 Product & Service Enquiries
Structured data (JewelryStore): "KAI RICHY – Central Phuket Floresta", "RICHY GOLD – Naka Market" ที่อยู่ เบอร์ เวลาเปิด และแผนที่ใช้ข้อมูลเดิม
Internal links ใหม่: /en/we-buy, /en/services/x-ray (ใต้คำนำ และในช่อง X-Ray ของแต่ละสาขา)

หมายเหตุเรื่อง keyword: หน้าแรกเป็นเจ้าของคำว่า "jewellery store Phuket" ส่วนหน้า Locations ใช้ชื่อสาขาและ "gold shop" เพื่อไม่ให้สองหน้าแย่งคำเดียวกัน

## 4. X-Ray: `/en/services/x-ray`

| | |
|---|---|
| **SEO Title** | X-Ray Precious Metal Testing in Phuket \| KAI RICHY |
| **Meta Description** | Non-destructive X-Ray inspection of precious metals at KAI RICHY in Phuket, available at both branches: Central Phuket Floresta and RICHY GOLD, Naka Market. |
| **H1** | Precious Metal Testing in Phuket |
| **Primary keyword** | precious metal testing Phuket |
| **Secondary** | X-Ray inspection Phuket, non-destructive precious metal testing, X-Ray metal testing Central Phuket Floresta |
| **OG image** | รูปเครื่อง X-Ray จริง |

โครงหัวข้อ: H1 → H2 X-Ray Inspection at Both Branches / H2 Where to Find X-Ray Testing in Phuket → H3 KAI RICHY / H3 RICHY GOLD
Internal links ใหม่: /en/we-buy (ปุ่ม "Sell Gold & Diamonds"), /en/locations

---

## ตรวจความซ้ำซ้อนของเนื้อหา
ตรวจทุกประโยคที่ยาวตั้งแต่ 6 คำขึ้นไปใน 4 หน้า ประโยคที่ซ้ำกันมีเฉพาะข้อมูลสาขาที่ต้องเหมือนกันอยู่แล้ว ได้แก่ ชื่อสาขา ที่อยู่ (Locations และ X-Ray) และประโยคในกล่องติดต่อด้านล่าง "Reach us on LINE or call the branch most convenient for you." (Locations และ We Buy) **ไม่มีย่อหน้าเนื้อหาซ้ำกัน** ข้อความ WE BUY บนหน้าแรกและหน้า We Buy เดิมเหมือนกันทุกคำ รอบนี้เขียนแยกกันแล้ว

จำนวนครั้งที่ keyword ปรากฏในเนื้อหาหลัก (ใช้ตามธรรมชาติ ไม่ยัดคำ)

| keyword | /en | /en/we-buy | /en/locations | /en/services/x-ray |
|---|---|---|---|---|
| jewellery store | 1 | 0 | 0 | 0 |
| diamond jewellery | 5 | 5 | 0 | 0 |
| gold shop | 0 | 0 | 2 | 0 |
| sell | 2 | 9 | 1 | 1 |
| rolex | 1 | 2 | 0 | 0 |
| precious metal | 3 | 7 | 2 | 3 |
| x-ray | 2 | 2 | 4 | 5 |
| Central Phuket Floresta | 3 | 2 | 3 | 2 |
| จำนวนคำทั้งหน้า | 361 | 752 | 188 | 191 |

## SEO ที่ยังคงไว้และตรวจแล้ว
- canonical ชี้หาตัวเอง และ hreflang th/en/x-default ทั้ง 8 URL
- sitemap มี URL อังกฤษพร้อม hreflang
- Open Graph ครบทุกหน้าอังกฤษ: title, description, url, image (รูปจริงของร้าน), locale en_GB, alternate th_TH และ Twitter card
- ทุกหน้ายังเป็น static, build และ typecheck ผ่าน

## สิ่งที่ไม่ได้ทำ (ตามข้อห้าม)
- ไม่มีราคา ไม่รับประกันราคาหรือผลประเมิน ไม่เพิ่มบริการหรือข้อมูลธุรกิจใหม่
- ไม่แก้ข้อมูลสินค้า, categories.ts, ฐานข้อมูล, Supabase, Authentication และไม่เปลี่ยน URL
- ข้อความภาษาไทยไม่เปลี่ยน

## จุดที่ขอให้เจ้าของร้านตัดสินใจ
1. **Jewellery กับ Jewelry:** ใช้ตัวสะกดอังกฤษแบบ British ตามที่สั่ง แต่คำค้นที่ให้มาเป็นแบบอเมริกัน ("Jewelry Store Phuket") Google ส่วนใหญ่ถือว่าเป็นคำเดียวกัน จึงไม่น่ามีผลมาก
2. **ข้อความภาษาอังกฤษบนหน้าไทยเปลี่ยน 3 จุด:** เปลี่ยนเป็นตัวสะกด British ตามมาด้วย ได้แก่ "Diamond Jewellery" และ "Luxury Branded Jewellery" (ป้ายภาษาอังกฤษตัวเล็กใต้รายการรับซื้อในหน้าแรกไทย) และ "Diamond & Fine Jewellery" (หัวข้อภาษาอังกฤษในหน้า /we-buy และ /services ภาษาไทย) ข้อความไทยไม่เปลี่ยน
3. **ชื่อสินค้า "Van Cleef Fine Jewelry Set"** ยังสะกดแบบอเมริกัน เพราะเป็นข้อมูลสินค้าที่ห้ามแก้
4. **"gold shop" สำหรับ RICHY GOLD:** ใช้เรียก RICHY GOLD (ริชชี่โกลด์หลอมทอง) ในหน้า Locations ถ้าไม่ต้องการคำนี้แจ้งได้
5. **หน้า X-Ray ภาษาอังกฤษไม่ได้แปลตรงตัวจากภาษาไทยแล้ว:** เรียบเรียงใหม่เพื่อ SEO แต่ใช้ข้อเท็จจริงเดิมทั้งหมด (ตรวจโลหะมีค่าด้วยเครื่อง X-Ray ไม่ทำลายชิ้นงาน มีทั้งสองสาขา สอบถามทาง LINE หรือโทร)
6. **ชื่อถนน "Wirat Hongyok Road":** ยังรอยืนยันตัวสะกด

## ข้อบกพร่องที่มีอยู่เดิมในหน้าไทย (ยังไม่ได้แก้ แจ้งไว้เพื่อทราบ)
- หน้า /we-buy ภาษาไทย คำว่า "รับซื้อ" ใต้ "WE BUY" เป็นสีเขียวเข้มบนพื้นเขียวเข้ม แทบมองไม่เห็น (หน้าอังกฤษแก้แล้ว)
- Title หน้า /we-buy ภาษาไทยแสดงชื่อแบรนด์ซ้ำ "… | KAI RICHY | KAI RICHY"
