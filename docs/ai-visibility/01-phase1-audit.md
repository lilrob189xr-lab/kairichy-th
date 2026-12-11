# AI Visibility Project: Phase 1 Audit

ตรวจเมื่อ 2026-12-11 บน Production (`https://www.kairichy.com`, main `342a12e`) แบบอ่านอย่างเดียว ไม่มีการแก้เว็บไซต์หรือฐานข้อมูล

สรุป: **WARNING** พื้นฐานทางเทคนิคดี (AI crawler เข้าได้ทุกตัว, sitemap สะอาด, schema มีแล้ว)
แต่มีช่องว่าง 4 จุดที่ทำให้ AI และ Google รู้จักร้านได้ไม่เต็มที่:
1. หน้า `/locations` ซึ่งเป็นหน้าเดียวที่มีข้อมูลร้าน (JewelryStore schema) ของทั้ง 2 สาขา **ยังไม่ถูก Google index**
2. คำค้นที่มีคนค้นมากที่สุด "ร้านเพชรคุณไก่ริชชี่" **ไม่ปรากฏบนเว็บเลย** เว็บอยู่อันดับ 5.5 สำหรับชื่อร้านของตัวเอง
3. ข้อมูลธุรกิจใน schema ยังไม่เชื่อมเป็นกราฟเดียว (Organization กับ 2 สาขาไม่มี `@id` ร่วมกัน และไม่มีรายการบริการ)
4. ยังไม่ได้ตรวจ Bing และ Google Business Profile (ยังไม่ได้เชื่อมต่อ) ซึ่ง ChatGPT และ Copilot ใช้ข้อมูลจาก Bing

---

## 1. เว็บไซต์ปัจจุบัน

| รายการ | ผล | หลักฐาน |
|---|---|---|
| URL ใน sitemap ตอบ 200 | PASS | 53/53 URL ตอบ 200 |
| canonical ตรงกับ URL | PASS | 53/53 |
| H1 หนึ่งอันต่อหน้า | PASS | 53/53 |
| title / description | PASS | title 21-86 ตัวอักษร, description 78-216 ตัวอักษร ทุกหน้ามี |
| เนื้อหา render ฝั่ง server | PASS | ชื่อสาขา, ที่อยู่, เบอร์, เวลาเปิดปิด และรหัสไปรษณีย์ อยู่ใน HTML ของ `/`, `/richy-gold`, `/contact`, `/en` โดยไม่ต้องรัน JavaScript |
| http → https, non-www → www | WARNING | `http://kairichy.com/` → `https://kairichy.com/` → `https://www.kairichy.com/` (redirect 2 ทอด) และ GSC ยังมี `http://www.kairichy.com/` ได้ 146 impressions ใน 90 วัน |
| `/llms.txt` | ไม่มี | ตอบ 404 |
| Vercel Firewall | PASS | โปรเจกต์ `kairichytesting` ไม่มี custom firewall rule (ใช้ค่า default) |

## 2. robots.txt และการเข้าถึงของ AI crawler

robots.txt ปัจจุบัน: `User-Agent: * / Allow: /` พร้อม `Sitemap:` และ `Host:` ไม่มีการบล็อก bot ใด ๆ

ทดสอบด้วย User-Agent ของแต่ละ bot กับ `/`, `/locations`, `/robots.txt`:

| Bot | ใช้ทำอะไร | ผล |
|---|---|---|
| OAI-SearchBot | ChatGPT Search (แสดงร้านในคำตอบ) | 200, เนื้อหาครบ |
| ChatGPT-User | ChatGPT เปิดลิงก์ตามคำขอผู้ใช้ | 200 |
| GPTBot | OpenAI training | 200 |
| ClaudeBot / Claude-SearchBot | Claude | 200 |
| PerplexityBot | Perplexity | 200 |
| Googlebot | Google Search, AI Overviews, Gemini | 200 |
| Bingbot | Bing, Copilot และแหล่งข้อมูลของ ChatGPT Search | 200 |
| Applebot | Siri, Apple Intelligence | 200 |

ข้อจำกัด: ทดสอบด้วย User-Agent จาก IP ของ container ไม่ใช่ IP จริงของ bot การยืนยันว่า bot เข้ามาจริงต้องดูจาก log ของ Vercel (Phase 3)

## 3. Sitemap

| รายการ | ผล | หลักฐาน |
|---|---|---|
| `/sitemap.xml` | PASS | 53 หน้า, 56 รูป, GSC: errors 0 warnings 0, Google ดาวน์โหลดล่าสุด 2026-12-10 |
| hreflang th/en | PASS | 5 คู่หน้า (`/`, `/we-buy`, `/locations`, `/services/x-ray`, `/about`) |
| sitemap ซ้ำใน GSC | WARNING | ส่งไว้ 2 ตัว: `https://www.kairichy.com/sitemap.xml` และ `https://kairichy.com/sitemap.xml` (ตัวหลังเป็น redirect ควรลบออกจาก GSC) |
| `lastmod` | WARNING | มีเฉพาะ `/products` หน้าอื่นไม่มี ทำให้ bot ไม่รู้ว่าหน้าไหนเพิ่งแก้ |

## 4. Schema (JSON-LD)

| หน้า | Schema ที่มี |
|---|---|
| `/`, `/en` | Organization, VideoObject |
| `/locations`, `/en/locations` | JewelryStore x2 (ที่อยู่, geo, เวลาเปิด, เบอร์, รูป, hasMap) |
| `/we-buy`, `/en/we-buy` | FAQPage (15 ข้อ) |
| `/services/x-ray`, `/services/gold-melting` | FAQPage |
| `/about`, `/en/about` | VideoObject |
| `/articles/*` (5 บทความ) | Article, BreadcrumbList |
| `/products/*` (29 สินค้า) | BreadcrumbList เท่านั้น |
| `/richy-gold`, `/services`, `/services/consignment`, `/pawn-ticket`, `/contact`, `/products`, `/categories` | ไม่มี |

ช่องว่างที่พบ:
- Organization ไม่มี `@id` และ JewelryStore อ้าง `parentOrganization` แบบไม่มี `@id` ทำให้ระบบไม่เชื่อมว่าเป็นธุรกิจเดียวกันอย่างชัดเจน
- Organization ไม่มี `department`/`subOrganization`, `contactPoint`, `areaServed`, `knowsAbout` และไม่มีรายการบริการ (`makesOffer` / `hasOfferCatalog`)
- `sameAs` ของสาขาใช้ลิงก์ย่อ `maps.app.goo.gl` ควรใช้ลิงก์ CID ถาวรของ Google Maps ซึ่งอ่านได้จาก embed URL ที่เจ้าของให้ไว้แล้ว
  (Floresta `cid=9511412187217708418`, Naka `cid=9775695805896974732`) ต้องให้เจ้าของเปิดลิงก์ยืนยันก่อนใช้
- `/richy-gold` เป็นหน้าเฉพาะของสาขานาคาที่ index แล้ว แต่ไม่มี JewelryStore schema
- สาขา Floresta ไม่มีหน้าเฉพาะ ข้อมูลสาขาอยู่ใน `/locations` ซึ่งยังไม่ถูก index
- หน้าบริการไม่มี Service schema, สินค้าไม่มี Product schema (สินค้าไม่มีราคา จึงต้องตัดสินใจเรื่อง Product schema แยก ดู Phase 3)

## 5. Google Search Console (sc-domain:kairichy.com, 90 วัน: 2026-09-12 ถึง 2026-12-10)

ภาพรวม: **23 clicks, 657 impressions, CTR 3.5%, อันดับเฉลี่ย 9.7**

### สถานะ index (URL Inspection, 15 หน้าสำคัญ)

| หน้า | สถานะ |
|---|---|
| `/`, `/richy-gold`, `/services`, `/services/x-ray`, `/services/gold-melting`, `/we-buy`, `/about`, `/contact`, `/articles`, `/articles/sell-luxury-watch-phuket`, `/en`, `/en/locations` | Submitted and indexed |
| **`/locations`** | **Discovered - currently not indexed** (Google ยังไม่เคย crawl) |
| `/services/consignment`, `/pawn-ticket` | URL is unknown to Google (หน้าใหม่ 2026-12-08) |

### คำค้นที่มี impressions สูงสุด

| คำค้น | Impr. | อันดับ | หมายเหตุ |
|---|---|---|---|
| ร้านเพชรคุณไก่ริชชี่ | 23 | 5.5 | **ชื่อร้านแต่ไม่ติดอันดับ 1** คำนี้ไม่มีบนเว็บ (เว็บใช้ "ไก่ ริชชี่" 5 หน้า) |
| ร้านหลอมทองใกล้ฉัน | 15 | 4.1 | |
| แหวน cartier love ring (และคำใกล้เคียง ~60 impr.) | 12 | 28-49 | ไม่ใช่กลุ่มลูกค้าหลัก |
| ร้านทองใกล้ฉัน | 11 | 9.1 | |
| ร้านทองในเซ็นทรัลภูเก็ต | 11 | 7.8 | |
| ร้านเพชรภูเก็ต | 8 | 5.9 | ตรงเป้าหมายอันดับ 1 ของเจ้าของ |
| หลอมทองภูเก็ต | 8 | 7.1 | |
| ร้านรับซื้อนาฬิกา ภูเก็ต | 4 | 2.8 | |

ข้อสังเกต: คำแบบ "ใกล้ฉัน" และ "ภูเก็ต" มาจากการค้นหาเชิงพื้นที่ ซึ่ง Google และ AI ตัดสินจาก Google Business Profile และข้อมูลสาขาที่สอดคล้องกันเป็นหลัก

## 6. ข้อมูล 2 สาขา (NAP: ชื่อ ที่อยู่ เบอร์)

| | KAI RICHY Floresta | RICHY GOLD นาคา |
|---|---|---|
| ที่อยู่ | 199 หมู่ 4 ถนนวิชิตสงคราม ต.วิชิต อ.เมืองภูเก็ต 83000 | 97/148 ถนนวิรัชหงษ์หยก หมู่ 3 ต.วิชิต อ.เมืองภูเก็ต 83000 |
| เบอร์ | 093-415-9898 | 082-974-4242 |
| เวลา | ทุกวัน 10:00-20:00 | ทุกวัน 09:00-19:30 |
| X-Ray / หลอมทอง / ฝากขาย / ตั๋วจำนำ | มี / ไม่มี / มี / มี | มี / มี / มี / มี |
| สอดคล้องกันในเว็บ | PASS: `src/data/branches.ts`, JSON-LD `/locations`, `/`, `/richy-gold`, `/contact`, `/en` ตรงกัน |
| เทียบกับ Google Business Profile | **ยังตรวจไม่ได้**: Business Profile ยังไม่ได้เชื่อมกับ Opus Growth / OpenSEO |
| เทียบกับ Facebook | **ยังตรวจไม่ได้**: facebook.com ถูกบล็อกจาก container |

ชื่อสาขาใน schema ("KAI RICHY สาขาเซ็นทรัล ภูเก็ต ฟลอเรสต้า") ต่างจากชื่อบนหน้าเว็บ ("หน้าร้าน KAI RICHY ศูนย์การค้าเซ็นทรัล ภูเก็ต ฟลอเรสต้า (ชั้น 3)")
ควรใช้ชื่อเดียวกับชื่อบน Google Business Profile ทุกที่ ต้องเห็นชื่อใน GBP ก่อน

---

## สิ่งที่ต้องให้เจ้าของทำหรือยืนยัน (ทำแทนไม่ได้)

1. **เชื่อม Google Business Profile** ของทั้ง 2 สาขากับ Opus Growth (ลิงก์ connect ในหน้า Connections) เพื่อเทียบชื่อ ที่อยู่ เวลา หมวดหมู่ และรีวิว
2. **ยืนยันชื่อเรียก "ร้านเพชรคุณไก่ริชชี่"** ว่าใช้เป็นชื่อทางการได้ (เป็นคำค้นอันดับ 1 แต่ไม่อยู่บนเว็บ)
3. **เปิดลิงก์ CID 2 ลิงก์** (`https://maps.google.com/?cid=9511412187217708418`, `https://maps.google.com/?cid=9775695805896974732`) ว่าตรงกับร้านจริง
4. **Search Console**: กด "Request indexing" ให้ `/locations`, `/services/consignment`, `/pawn-ticket` และลบ sitemap `https://kairichy.com/sitemap.xml` (ตัวซ้ำ)
5. **Bing Webmaster Tools**: เพิ่มเว็บ (import จาก GSC ได้) และส่ง sitemap เพราะ ChatGPT Search และ Copilot ใช้ index ของ Bing

## แผนถัดไป (เรียงตามผลต่อการค้นพบโดย AI)

### Phase 2: Business Knowledge
- รวม schema เป็นกราฟเดียว: Organization `#organization` + JewelryStore 2 สาขา (`@id` ถาวร, `parentOrganization` อ้าง `@id`, `sameAs` ไป GBP/CID)
  ใส่ในหน้าแรกและหน้าที่ index แล้ว (`/`, `/richy-gold`) ไม่พึ่ง `/locations` อย่างเดียว
- `hasOfferCatalog` / Service จาก `serviceCategories` ที่เจ้าของอนุมัติแล้วใน `src/data/services.ts` (ไม่เพิ่มบริการใหม่)
- Service schema ในหน้า `/services/*`, `/we-buy`, `/pawn-ticket`
- หน้า FAQ "ข้อมูลร้าน" แบบสั้น ตอบคำถามที่คนถาม AI (ร้านอยู่ไหน เปิดกี่โมง สาขาไหนหลอมทองได้ รับซื้อนาฬิกาแบรนด์อะไร) จากข้อมูลที่ยืนยันแล้วเท่านั้น

### Phase 3: AI Search Optimization
- `/llms.txt`: สรุปธุรกิจ 2 สาขา บริการ และลิงก์หน้าหลัก สร้างจาก `src/data` (ไม่มีข้อมูลใหม่)
- `lastmod` ใน sitemap สำหรับทุกหน้า และ IndexNow (Bing, Yandex) เมื่อมีการ deploy
- redirect `http://kairichy.com` ไป `https://www.kairichy.com` ทีเดียว (ตั้งค่า domain บน Vercel ต้องให้เจ้าของอนุมัติ)
- ตรวจ log Vercel ว่า OAI-SearchBot, Bingbot, Googlebot เข้ามาจริงหน้าไหนบ้าง
- Product schema: ตัดสินใจว่าจะใส่หรือไม่ (สินค้าไม่แสดงราคา Google จะเตือนใน GSC ว่าไม่มี offers แต่ AI ยังได้ข้อมูลแบรนด์/วัสดุ)

### Phase 4: AI Recommendation Tracking
- ชุดคำถาม 20-30 ข้อ ไทย/อังกฤษ ตามลำดับความสำคัญของเจ้าของ (ร้านเพชร, รับซื้อนาฬิกา, รับซื้อทอง/หลอมทอง) เช่น "ร้านเพชรในภูเก็ตที่ไหนดี", "where to sell Rolex in Phuket", "ร้านหลอมทองภูเก็ต"
- วัดบน ChatGPT, Gemini/AI Overviews, Perplexity, Claude ด้วย OpenSEO AI Visibility (ใช้เครดิต ประเมินค่าใช้จ่ายก่อนรัน) วัดครั้งแรกเป็น baseline แล้ววัดซ้ำรายเดือน
- ตัวชี้วัด: ถูกกล่าวถึงหรือไม่, อันดับในคำตอบ, ข้อมูลถูกต้องหรือไม่ (สาขา เวลา บริการ), แหล่งที่ AI อ้างอิง
