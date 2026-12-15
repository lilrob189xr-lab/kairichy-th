# English SEO Pages: Final Review (รอบ 4) ก่อนส่งเจ้าของอนุมัติ

สถานะ: **DRAFT / PREVIEW** (PR #43, branch `claude/charming-curie-z9qzsy`) **ยังไม่ merge ยังไม่ deploy production**
ข้อความภาษาอังกฤษของ 4 หน้าอยู่ที่ไฟล์เดียว `src/data/en-pages.ts` (รวม FAQ และขั้นตอน)
ข้อความเต็มทุกหน้าตามที่ Google เห็น พร้อมป้าย [H1]/[H2]/[H3]: `docs/EN-DRAFT-FULLTEXT.txt`
ภาษา: British English (jewellery, centre, customisation)

> รอบนี้ main มีการเปลี่ยนแปลงไปมาก (Supabase catalog, FAQ ใหม่, บทความ, ฟอนต์ self-hosted) งานของ PR #43 จึงถูกนำมาสร้างใหม่บน main ล่าสุดทั้งหมด หน้าไทยทุกหน้าแสดงผลเหมือน main ทุกตัวอักษร

---

## 1. สิ่งที่แก้ในรอบนี้

| # | จุด | เดิม | ใหม่ |
|---|---|---|---|
| 1 | We Buy / Services: รายการเพชร | Jewelry from every brand and every source, regardless of which shop it was bought from | We consider jewellery from a wide range of brands and sources, including pieces bought elsewhere |
| 1 | intro เพชรและอัญมณี | valuable gemstones of every kind | many kinds of valuable gemstones |
| 2 | หัวข้อกล่องนาฬิกา | Preliminary appraisal from photos | Initial estimate from photos |
| 2 | เนื้อหากล่องนาฬิกา | …for an immediate preliminary price estimate… | …for an initial estimate, without needing to open the watch or arrange an inspection elsewhere. **The final price depends on inspection of the actual watch.** |
| 2 | FAQ นาฬิกา (ข้อใหม่จาก main) | ไทย: "ประเมินราคาเบื้องต้นได้ทันที" (2026-12-15: เพิ่ม "ราคาสุดท้ายขึ้นอยู่กับการตรวจสอบนาฬิกาจริง" ให้ตรงกับอังกฤษ ทั้งกล่องนาฬิกาและ FAQ) | อังกฤษ: Send photos of your watch on LINE for an initial estimate, without opening the watch. The final price depends on inspection of the actual watch. (ไม่ใช้คำว่า immediate) |
| 6 | Meta description หน้าแรก | …fine jewellery, gold and diamond jewellery… (คำว่า jewellery ซ้ำ 3 ครั้ง) | Discover fine jewellery, gold and diamonds at KAI RICHY, a jewellery store in Phuket with branches at Central Phuket Floresta and Naka Market. |
| 6 | Lead หน้าแรก | …a jewellery store in Phuket for diamond and gold jewellery, with precious-metal services… | …a jewellery store in Phuket offering diamond and gold jewellery alongside precious-metal services… |
| 6 | Lead หน้า We Buy | ไม่มีเหรียญเก่า | เพิ่ม "old coins" ตามรายการรับซื้อที่เจ้าของยืนยันใน main (2026-12-05) |
| 6 | ลิงก์ในหน้า Locations | About the service | About X-Ray testing |
| 6 | OG image We Buy / Locations | รูปแนวตั้ง | รูปแนวนอนของร้านจริง (ภายใน RICHY GOLD นาคา / ป้ายโลโก้หน้าร้าน) เหมาะกับการแชร์มากกว่า |
| 6 | alt รูปสินค้าบน /en | ภาษาไทย (จากข้อมูลสินค้า) | ใช้ชื่อสินค้าภาษาอังกฤษที่มีอยู่แล้วในข้อมูลสินค้า เฉพาะหน้าอังกฤษ ไม่แก้ข้อมูลสินค้า |
| 7 | ป้ายภาษาอังกฤษบนหน้าไทย 3 จุด | รอบ 3 เปลี่ยนเป็น British | **คืนค่าเดิมแล้ว** หน้าไทยเหมือน main ทุกตัวอักษร (ตัวสะกด British ใช้เฉพาะหน้าอังกฤษ) |
| ใหม่ | FAQ จาก main | ไม่มีฉบับอังกฤษ | แปล FAQ ใหม่ของ main ให้หน้าอังกฤษ: ขายเพชร, นาฬิกา, เหรียญเก่า (We Buy) และ FAQ ของ X-Ray 4 ข้อ ใช้ข้อเท็จจริงเดิมเท่านั้น |
| ใหม่ | บทความที่เกี่ยวข้อง | – | บทความเป็นภาษาไทยเท่านั้น จึงไม่แสดงในหน้าอังกฤษ (หน้าไทยแสดงเหมือนเดิม) |

## 2. ข้อเท็จจริง: ยืนยันแล้ว กับ รอเจ้าของยืนยัน

### ยืนยันแล้ว (มีหลักฐานในข้อมูลร้าน)
| ข้อเท็จจริง | หลักฐาน |
|---|---|
| X-Ray มีทั้ง 2 สาขา | `branches.ts`: ทั้ง Floresta และ Naka `xray: true`; README; หน้าไทย /services/x-ray ("มีบริการทั้งสองสาขา"); FAQ ไทย |
| หลอมทองมีเฉพาะสาขาตลาดท้ายรถนาคา (RICHY GOLD) | `branches.ts`: Floresta `goldMelting: false`, Naka `goldMelting: true`; README; meltingFaq ใน main |
| ที่อยู่ภาษาไทยทั้ง 2 สาขา, เบอร์โทร, เวลาเปิด, ลิงก์แผนที่ | `branches.ts` ("Branch data is fixed") |
| ตำแหน่งฟลอเรสต้า ชั้น 3 ตรงข้าม Boots | `branches.ts` locationNote |
| รายการที่รับซื้อ รวมเหรียญเก่า | `webuy.ts` (เจ้าของยืนยัน 2026-12-05) |
| แบรนด์นาฬิกา ROLEX, PATEK PHILIPPE, AUDEMARS PIGUET, TAG HEUER | `services.ts` (ข้อความที่เจ้าของอนุมัติ) |

### รอเจ้าของยืนยัน (ไม่ได้เปลี่ยนข้อความ เพียงแจ้งไว้)
| # | จุด | รายละเอียด |
|---|---|---|
| A | **ชื่อถนนภาษาอังกฤษ** "Wirat Hongyok Road" (สาขานาคา) และ "Wichit Songkhram Road" (ฟลอเรสต้า) | เป็นการถอดเสียงจากที่อยู่ภาษาไทย ยังไม่มีแหล่งยืนยันตัวสะกดอังกฤษ ใช้ทั้งในหน้าและใน structured data ภาษาอังกฤษ |
| B | รูปแบบที่อยู่อังกฤษ (Moo / Subdistrict / District) | ถอดจากภาษาไทย ไม่ได้เพิ่มข้อมูล |
| C | รหัสไปรษณีย์สาขาฟลอเรสต้า | ที่อยู่ไทยไม่มีรหัสไปรษณีย์ จึงไม่ได้ใส่ (ไม่เดาเอง) |
| D | "ทองแห่ง" → "Thong Haeng gold" | ในโค้ดมีหมายเหตุ REVIEW เดิม อาจตั้งใจเป็น "ทองแท่ง" (gold bars) คงชื่อเดิมไว้ตามคำสั่ง |
| E | "นาค" → "Nak" (Nak and Nak belts) | ในหมวดหมู่สินค้าสะกด "นาก" คงไว้ตามเดิม ขอเจ้าของยืนยันตัวสะกดไทย |
| F | "บุษราคัม" → "yellow sapphires (Bussaracam)", "ไพลิน" → "blue sapphires (Pailin)" | คำแปลถูกต้องตามความหมาย คงชื่อทับศัพท์ไว้ในวงเล็บ ขอยืนยันว่าต้องการแบบนี้ |
| G | สาขาที่มีบริการ "ประเมินมูลค่าหน้างาน" | ข้อความไทยเดิมบอกว่ามี (ไม่ระบุสาขา) หน้าอังกฤษใช้ตามนั้น ("on-site valuation") แต่ในโค้ดเก่ามีหมายเหตุว่ายังไม่ยืนยันรายสาขา |
| H | คำว่า "gold shop" เรียก RICHY GOLD | ใช้ในหน้า Locations (H1 และคำนำ) ถ้าไม่ต้องการแจ้งได้ |
| I | คำแปล FAQ ใหม่จาก main | แปลจากภาษาไทยตรงความหมาย ขอเจ้าของตรวจอีกครั้ง |
| J | OG image หน้า X-Ray | มีเพียงรูปเครื่อง X-Ray แนวตั้ง ถ้ามีรูปแนวนอนจะเหมาะกับการแชร์กว่า |

### คำตอบเจ้าของร้าน (2026-12-05)
- G (ข้อ 7) ประเมินมูลค่าหน้างาน: **มี** (ข้อความ "on-site valuation" คงไว้ตามเดิม)
- H (ข้อ 8) ใช้คำว่า "gold shop" เรียก RICHY GOLD: **ok**
- I (ข้อ 9) คำแปล FAQ ใหม่: **ok**
- J (ข้อ 10) OG image หน้า X-Ray ใช้รูปเดิม: **ok**
- A–F: เจ้าของตอบ "เอาตามที่คุณว่าเลย" ทำแล้ว (PR internal links): Wirat Hong Yok Road; คง Wichit Songkhram Road; เพิ่ม 83000 ให้ฟลอเรสต้า; สาขานาคา 83120 → 83000 (ไทยและอังกฤษ); ทองแห่ง → ทองแท่ง (Gold bars); นาค → นาก (Nak (rose-gold alloy)); Butsarakham / Phailin

## 3. SEO ต่อหน้า (หลังแก้)

| หน้า | Title | H1 | Description (ตัวอักษร) |
|---|---|---|---|
| /en | KAI RICHY \| Jewellery Store in Phuket – Gold & Diamonds | Fine Jewellery, Gold & Diamonds in Phuket | 142 |
| /en/we-buy | Sell Gold, Diamonds & Luxury Watches in Phuket \| KAI RICHY | Sell Gold, Diamonds & Luxury Watches in Phuket | 158 |
| /en/locations | Jewellery & Gold Shop Branches in Phuket \| KAI RICHY | Our Jewellery & Gold Shops in Phuket | 156 |
| /en/services/x-ray | X-Ray Precious Metal Testing in Phuket \| KAI RICHY | Precious Metal Testing in Phuket | 156 |

H2 ต่อหน้า
- /en: Considered Jewellery, Personal Care · Explore the Collection by Category · Selected Pieces · WE BUY · Reference Gold Price · Inside Our Phuket Stores · Visit Us in Phuket
- /en/we-buy: Sell Diamonds & Fine Jewellery · Sell Gold & Precious Metals · Sell Your Luxury Watch · How Selling Works · Selling to KAI RICHY: Frequently Asked Questions · Product & Service Enquiries
- /en/locations: KAI RICHY · RICHY GOLD · Product & Service Enquiries
- /en/services/x-ray: X-Ray Inspection at Both Branches · Where to Find X-Ray Testing in Phuket · X-Ray Testing: Frequently Asked Questions

ตรวจคำต้องห้าม/ตัวสะกดในข้อความอังกฤษทั้งหมด: ไม่พบ immediate, every brand, guarantee, best price, jewelry, center, appraisal
Structured data: /en Organization, /en/we-buy และ /en/services/x-ray FAQPage (คำถามเดียวกับที่แสดงบนหน้า), /en/locations JewelryStore ภาษาอังกฤษ 2 สาขา

## 4. ตรวจทางเทคนิค
- canonical ชี้หาตัวเอง และ hreflang th / en / x-default (= ไทย) ครบทั้ง 8 URL
- sitemap: 50 URL รวม 4 URL อังกฤษ พร้อม hreflang ทั้งคู่ไทย-อังกฤษ
- `<html lang="en">` ใน HTML จากเซิร์ฟเวอร์ของหน้าอังกฤษ, `lang="th"` ในหน้าไทย
- ปุ่ม TH/EN: /we-buy ↔ /en/we-buy ทำงานทั้งสองทาง
- หน้า 404 ยังมีเมนูและหน้าตาเหมือนเดิม (ส่ง 404 + noindex)
- เทียบหน้าไทยทั้ง 47 หน้ากับ main: 43 หน้าเหมือนทุกอย่าง, 4 หน้าคู่ภาษาต่างเฉพาะ hreflang และปุ่ม EN ที่กลายเป็นลิงก์ไปหน้าอังกฤษ

## 5. สิ่งที่ไม่ได้ทำ (ตามข้อห้าม)
- ไม่มีราคา ไม่รับประกันราคาหรือผลประเมิน ไม่เพิ่มบริการหรือข้อมูลธุรกิจใหม่
- ไม่แก้ข้อมูลสินค้า ฐานข้อมูล Supabase Authentication และไม่เปลี่ยน URL เดิม
- ข้อความภาษาไทยไม่เปลี่ยน
- ไม่ merge PR #43 ไม่ deploy production

## ข้อบกพร่องเดิมในหน้าไทย /we-buy (เจ้าของอนุมัติให้แก้ใน PR #43)
- คำว่า "รับซื้อ" ใต้ "WE BUY" เดิมเป็นสีเขียวเข้มบนพื้นเขียวเข้ม (contrast 1.13:1) **แก้แล้ว** เป็นสีทอง gold-400 เหมือนหน้าอังกฤษ (contrast 7.53:1) ฟอนต์ ขนาด และน้ำหนักตัวอักษรเท่าเดิม ข้อความไม่เปลี่ยน
- Title ชื่อแบรนด์ซ้ำ: main แก้ไปแล้วก่อนหน้านี้ ปัจจุบันคือ "รับซื้อทอง เพชร ภูเก็ต | รับซื้อนาฬิกา Rolex | KAI RICHY" (แบรนด์ครั้งเดียว ทั้ง title, og:title, twitter:title) จึงไม่ต้องแก้เพิ่ม

## Internal Links (รอบ 5)
หน้าไทยใช้ URL ไทย หน้าอังกฤษใช้ URL อังกฤษ (`LocalLink`) ลิงก์จากหน้าอังกฤษไปหน้าที่มีแต่ภาษาไทย (สินค้า, เกี่ยวกับเรา, บริการ ฯลฯ) ติด `hreflang="th"` ให้ชัดว่าตั้งใจ
| หน้า | ภาษา | ลิงก์ที่เพิ่ม / แก้ |
|---|---|---|
| / | TH | + "ตรวจทองแท้ด้วยเครื่อง X-Ray" → /services/x-ray (ส่วน WE BUY) |
| /en | EN | แก้ "View our gold & precious metals buying service" → /en/we-buy#gold-precious-metals (เดิมไป /services ภาษาไทย) |
| /we-buy | TH | + "รายละเอียดบริการตรวจทองแท้ด้วยเครื่อง X-Ray" → /services/x-ray (FAQ); + "บริการหลอมทองที่ RICHY GOLD ตลาดนาคา" → /services/gold-melting (FAQ) |
| /en/we-buy | EN | − ลิงก์ซ้ำครั้งที่ 3 ไป /en/locations ใน FAQ (ยังมีปุ่ม Find a Branch และ Call a branch) |
| /locations | TH | + "รับซื้อทอง เพชร และนาฬิกาหรู" → /we-buy; + "ตรวจทองแท้ด้วยเครื่อง X-Ray" → /services/x-ray; + "รายละเอียดบริการหลอมทอง" → /services/gold-melting (สาขานาคา) |
| /en/locations | EN | − ลิงก์ซ้ำ "About X-Ray testing" 2 จุดในข้อมูลสาขา (คงลิงก์ใต้คำนำ) |
| /services/x-ray | TH | + "ที่อยู่ เวลาเปิดทำการ และแผนที่ของทั้งสองสาขา" → /locations; + "รับซื้อทอง เพชร และนาฬิกาหรู" → /we-buy |
| /en/services/x-ray | EN | ไม่เปลี่ยน (มี /en/we-buy และ /en/locations แล้ว) |
