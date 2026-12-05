# English SEO Pages: ฉบับร่างให้เจ้าของร้านตรวจ (Draft, ยังไม่ขึ้น Production)

สถานะ: **DRAFT / PREVIEW เท่านั้น** อยู่บน branch `claude/charming-curie-z9qzsy` ยังไม่ merge เข้า production
ข้อความภาษาไทยทุกหน้า **ไม่ถูกเปลี่ยน** (ตรวจเทียบ HTML กับเวอร์ชันเดิมแล้ว 11 หน้า ต่างกัน 0 บรรทัด)

## URL

| หน้า | ภาษาไทย (เดิม) | ภาษาอังกฤษ (ใหม่) |
|---|---|---|
| Homepage | `/` | `/en` |
| We Buy | `/we-buy` | `/en/we-buy` |
| Locations | `/locations` | `/en/locations` |
| X-Ray | `/services/x-ray` | `/en/services/x-ray` |

## SEO ที่ตั้งค่าแล้ว
- `<html lang="en">` บนหน้าอังกฤษ และ `lang="th"` บนหน้าไทย (อยู่ใน HTML จาก server ไม่ต้องรอ JavaScript)
- canonical ชี้หาตัวเองทุกหน้า
- hreflang `th`, `en`, `x-default` (x-default = หน้าไทย) ทั้ง 8 URL ชี้หากันสองทาง
- sitemap.xml เพิ่ม 4 URL อังกฤษ พร้อม hreflang alternates
- Open Graph `en_US` บนหน้าอังกฤษ (alternate `th_TH`)
- ข้อความภาษาอังกฤษ render บน server ทั้งหมด Google อ่านได้ทันที
- ปุ่ม TH/EN บน 4 หน้านี้เป็นลิงก์จริงไปหน้าคู่กัน (`/we-buy` ⇄ `/en/we-buy`) หน้าอื่นยังสลับภาษาในหน้าเหมือนเดิม
- เมนูและ footer บนหน้าอังกฤษลิงก์ไปหน้าอังกฤษของ 4 หน้านี้ หน้าที่ยังไม่มี URL อังกฤษลิงก์ไปหน้าเดิม

## SEO Metadata ภาษาอังกฤษ (ใหม่ ต้องอนุมัติ)

| หน้า | Title | Description |
|---|---|---|
| `/en` | KAI RICHY \| Fine Jewelry, Gold & Diamonds in Phuket | KAI RICHY presents gold, diamonds and jewelry, with precious-metal services, at two branches in Phuket: Central Phuket Floresta and Naka Market. |
| `/en/we-buy` | We Buy Gold, Diamonds & Luxury Watches in Phuket \| KAI RICHY | KAI RICHY buys gold, diamonds, jewelry and pre-owned luxury watches such as Rolex, Patek Philippe and Audemars Piguet in Phuket. X-Ray precious metal testing at both branches. Enquire on LINE or call a branch. |
| `/en/locations` | Our Branches in Phuket \| KAI RICHY | Two branches in Phuket: KAI RICHY at Central Phuket Floresta (3rd floor) and RICHY GOLD at Naka Market. Addresses, opening hours and phone numbers. |
| `/en/services/x-ray` | X-Ray Precious Metal Testing in Phuket \| KAI RICHY | Non-destructive precious metal testing with an X-Ray machine, available at both KAI RICHY branches in Phuket: Central Phuket Floresta and Naka Market. |

หมายเหตุ: description ภาษาไทยของหน้า We Buy มีคำว่า "ให้ราคาตามสมาคม" แต่ข้อความนี้ไม่มีในเนื้อหาหน้าเว็บ จึง**ไม่ได้ใส่**ในฉบับอังกฤษ ถ้าต้องการให้ใส่ กรุณายืนยัน

## คำแปลที่เพิ่มใหม่รอบนี้ (ต้องอนุมัติ)

ข้อความอังกฤษส่วนอื่น (hero, บริการ 01–03, X-Ray, ปุ่ม ฯลฯ) **มีอยู่แล้วในเว็บเดิม** (แสดงเมื่อกดปุ่ม EN) และนำมาใช้ตามเดิม ดูข้อความเต็มทุกหน้าได้ในหัวข้อถัดไป

### Homepage
| ไทย | English |
|---|---|
| เลือกชมตามหมวดหมู่ | Browse by Category |
| สินค้าคัดสรร | Selected Pieces |
| บรรยากาศร้าน KAI RICHY | Inside KAI RICHY |
| สาขาในภูเก็ต (หัวข้อส่วนสาขา) | Our Branches in Phuket |
| สาขาตลาดท้ายรถนาคา (ป้ายบนรูป) | Naka Market Branch |
| หน้าร้านริชชี่โกลด์หลอมทอง (ป้ายบนรูป) | RICHY GOLD Storefront |
| เคาน์เตอร์สาขาตลาดท้ายรถนาคา (ป้ายบนรูป) | Naka Market Branch Counter |
| WE BUY รับซื้อ | WE BUY (ตัดคำไทยออกในหน้าอังกฤษ) |
| หมวดหมู่สินค้า (ตัวใหญ่) | ใช้ชื่ออังกฤษที่มีอยู่แล้วใน categories.ts |

### We Buy: ขั้นตอน
| ไทย | English |
|---|---|
| แจ้งความสนใจ | Tell us what you have |
| ติดต่อเราทาง LINE หรือโทรศัพท์ และแจ้งประเภทสินค้าที่สนใจขาย | Contact us on LINE or by phone and let us know what type of item you would like to sell. |
| เลือกสาขาที่สะดวก | Choose a convenient branch |
| ดูที่อยู่ เวลาเปิดทำการ และแผนที่ของแต่ละสาขาได้ที่หน้าสาขาของเรา | See each branch's address, opening hours and map on our Branches page. |
| ประเมินมูลค่า ณ สาขา | Valuation at the branch |
| เรามีบริการประเมินมูลค่าสินค้าหน้างาน สอบถามรายละเอียดเพิ่มเติมได้ที่สาขา | We offer on-site valuation of your items. Ask the branch for more details. |

### We Buy: FAQ (11 ข้อ)
| ไทย | English |
|---|---|
| คำถามที่พบบ่อย | Frequently Asked Questions |
| สิ่งที่เรารับซื้อ / การประเมินมูลค่า / สาขาและการติดต่อ / บริการอื่น ๆ | What we buy / Valuation / Branches & contact / Other services |
| KAI RICHY รับซื้อสินค้าประเภทใดบ้าง | What types of items does KAI RICHY buy? |
| สินค้าของฉันไม่ตรงกับหมวดที่ระบุไว้ สอบถามได้หรือไม่ | My item is not in the listed categories. Can I still ask? |
| มีบริการประเมินมูลค่าสินค้าหรือไม่ | Do you offer item valuation? |
| มีบริการตรวจสอบโลหะมีค่าหรือไม่ | Do you offer precious metal testing? |
| ราคารับซื้อเป็นอย่างไร | How are buying prices set? |
| ต้องเตรียมเอกสาร วิธีรับชำระเงิน และระยะเวลาดำเนินการอย่างไร | What documents do I need, how am I paid, and how long does it take? |
| ติดต่อสอบถามก่อนเดินทางมาที่สาขาได้อย่างไร | How can I contact you before visiting a branch? |
| สาขาตั้งอยู่ที่ไหน และเปิดทำการเวลาใด | Where are the branches and when are they open? |
| ควรนำสินค้าไปที่สาขาใด | Which branch should I bring my item to? |
| มีบริการหลอมทองหรือไม่ | Do you offer gold melting? |
| สั่งซื้อหรือชำระเงินผ่านเว็บไซต์ได้หรือไม่ | Can I order or pay through the website? |

คำตอบภาษาอังกฤษทั้งหมดอยู่ในหัวข้อ "ข้อความเต็ม /en/we-buy" ด้านล่าง (แปลตามคำตอบภาษาไทยทีละประโยค ไม่เพิ่มข้อมูลใหม่)

### Locations / ที่อยู่สาขา (ถอดจากที่อยู่ไทยเดิม ไม่ได้เพิ่มข้อมูล)
| ไทย | English |
|---|---|
| ชั้น 3 ศูนย์การค้า Central Phuket Floresta ตรงข้าม Boots | 3rd Floor, Central Phuket Floresta shopping center, opposite Boots |
| 199 หมู่ 4 ถนนวิชิตสงคราม ตำบลวิชิต อำเภอเมืองภูเก็ต จังหวัดภูเก็ต ประเทศไทย | 199 Moo 4, Wichit Songkhram Road, Wichit Subdistrict, Mueang Phuket District, Phuket, Thailand |
| 97/148 ถนนวิรัชหงษ์หยก หมู่ 3 ตำบลวิชิต อำเภอเมืองภูเก็ต จังหวัดภูเก็ต 83120 ประเทศไทย | 97/148 Wirat Hongyok Road, Moo 3, Wichit Subdistrict, Mueang Phuket District, Phuket 83120, Thailand |

ที่อยู่สาขาฟลอเรสต้าในข้อมูลเดิมไม่มีรหัสไปรษณีย์ จึงไม่ได้เติม เวลาเปิด เบอร์โทร และลิงก์แผนที่ใช้ข้อมูลเดิมทุกตัว

### Alt text รูปภาพ (สำหรับ Google Images)
| ไทย | English |
|---|---|
| ภายในร้านสาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า | Inside the Central Phuket Floresta branch |
| เคาน์เตอร์จัดแสดงเครื่องประดับ KAI RICHY ภายในศูนย์การค้า | KAI RICHY jewelry display counter inside the shopping center |
| หน้าร้านริชชี่โกลด์หลอมทอง สาขาตลาดท้ายรถนาคา | RICHY GOLD storefront, Naka Market branch |
| ภายในร้านสาขาตลาดท้ายรถนาคา | Inside the Naka Market branch |
| เคาน์เตอร์ภายในร้านสาขาตลาดท้ายรถนาคา | Counter inside the Naka Market branch |
| บริการหลอมทองที่สาขาตลาดท้ายรถนาคา | Gold melting service at the Naka Market branch |
| ภาพจากสาขาตลาดท้ายรถนาคา | Photo from the Naka Market branch |
| เครื่องตรวจสอบโลหะมีค่าด้วย X-Ray ของ KAI RICHY พร้อมคอมพิวเตอร์แสดงผล | KAI RICHY X-Ray precious metal testing machine with its display computer |
| ภาพประกอบ: เครื่องประดับเพชรบนนางแบบ (ภาพตกแต่ง) | Illustration: diamond jewelry worn by a model (decorative image) |
| บรรยากาศร้านเครื่องประดับโทนเขียวมรกตและทองเหลืองแชมเปญ (ภาพประกอบ) | Jewelry boutique atmosphere in emerald green and champagne brass (illustration) |
| คุณไก่ (เสื้อสีเขียว) และคุณบี (เสื้อสีชมพู) ... | Khun Kai (green shirt) and Khun Bee (pink shirt) standing together at the KAI RICHY counter in Central Phuket, with another woman on the right of the photo |
| ป้ายโลโก้ Kai Richy Diamond สีเขียวมรกตกรอบขาว ... | Emerald-green Kai Richy Diamond logo sign with a white frame at the storefront, with flowers in the foreground |

## จุดที่ขอให้ตรวจเป็นพิเศษ
1. **ชื่อถนน "วิรัชหงษ์หยก"** สะกดเป็น "Wirat Hongyok Road" ป้ายจริงหรือ Google Maps อาจสะกดต่างไป
2. **ศัพท์เฉพาะที่มีอยู่เดิม** (ทำเครื่องหมาย REVIEW ไว้ใน services.ts ตั้งแต่ก่อน): "ทองแห่ง" = Thong Haeng gold, "นาค" = Nak
3. หน้า X-Ray (ข้อความอังกฤษเดิม) เขียน "Naka market branch" (m ตัวเล็ก) ส่วนหน้าอื่นใช้ "Naka Market" ถ้าต้องการให้เหมือนกันจะแก้ให้
4. Title หน้า We Buy ภาษาไทย (ของเดิม) แสดงเป็น "... | KAI RICHY | KAI RICHY" (ชื่อซ้ำ) ยังไม่ได้แก้เพราะอยู่นอกขอบเขตรอบนี้ ถ้าอนุมัติจะแก้ให้
5. ชื่อสินค้าและ alt รูปสินค้าบนหน้าแรกมาจากข้อมูลสินค้า ซึ่งไม่ได้แตะตามเงื่อนไข ชื่ออังกฤษของสินค้าแสดงเฉพาะตัวที่เจ้าของร้านยืนยันชื่ออังกฤษ (`nameEn`) ไว้แล้ว ส่วน alt รูปสินค้ายังเป็นภาษาไทย

## สิ่งที่ไม่ได้แตะ
Supabase, ฐานข้อมูล, Authentication, ข้อมูลสินค้า (`products.ts`, `catalog-manifest.json`), ราคา และข้อความภาษาไทย

## ข้อความเต็มของหน้าอังกฤษ (ตามที่ Google เห็น ส่วนเนื้อหาหลัก)
ดูไฟล์ `docs/EN-DRAFT-FULLTEXT.txt`
