# Google Reviews (รีวิวจาก Google) — KAI RICHY

แสดงรีวิวจริงจาก Google ของแต่ละสาขา ผ่าน **Google Places API (New) — Place Details**

## แสดงที่ไหน
| หน้า | สิ่งที่แสดง |
| --- | --- |
| หน้าแรก `/` และ `/en` | ส่วน "เสียงจากลูกค้าของเรา" แยกบล็อกสาขา 01 KAI RICHY และ 02 RICHY GOLD |
| `/locations` และ `/en/locations` | ใต้ข้อมูลของแต่ละสาขา เฉพาะรีวิวของสาขานั้น |

- คัดเฉพาะรีวิว **5 ดาว** สาขาละไม่เกิน 3 รีวิว ตามลำดับที่ Google ส่งมา (Google เป็นผู้เลือกรีวิวไม่เกิน 5 รายการต่อสถานที่ และไม่จำเป็นต้องเป็นรีวิวล่าสุด)
- ข้อความเป็นต้นฉบับของผู้รีวิว (`originalText`) ไม่แก้ไข ข้อความยาวย่อด้วย "อ่านต่อ" เท่านั้น
- แสดง: ชื่อผู้รีวิว (ลิงก์ไปโปรไฟล์ Google), รูปโปรไฟล์ (ถ้ามี), ดาว, วันที่, ลิงก์ไปรีวิวบน Google Maps, ลิงก์รายงานรีวิว, ลิงก์ "ดูรีวิวทั้งหมดบน Google Maps" และข้อความ attribution "Google Maps"
- มีหมายเหตุบอกผู้ชมว่าคัดเฉพาะ 5 ดาวจากรีวิวที่ Google เลือกแสดง
- สาขาที่มีรีวิว 5 ดาวน้อยกว่า 2 รายการ: ซ่อนบล็อกของสาขานั้น ถ้าไม่มีสาขาใดผ่าน: ไม่แสดงส่วนรีวิวเลย
- ไม่มี structured data ของคะแนน/รีวิว (Google ไม่ให้ดาวในผลค้นหาจากรีวิวที่ร้านแสดงเอง)

## การทำงาน
```
เบราว์เซอร์ (เมื่อเลื่อนใกล้ส่วนรีวิว) → GET /api/reviews?branch=<id>&lang=th|en → Places API (New) Place Details
```
- คีย์อยู่บนเซิร์ฟเวอร์เท่านั้น (`GOOGLE_PLACES_API_KEY`) ไม่ส่งถึงเบราว์เซอร์
- Field mask: `displayName,googleMapsUri,nationalPhoneNumber,internationalPhoneNumber,reviews`
- **ตรวจ Place ID ทุกครั้ง:** เบอร์โทรของสถานที่ต้องตรงกับเบอร์สาขาใน `src/data/branches.ts` ถ้าไม่ตรง ไม่แสดง (กันการแสดงรีวิวของร้านอื่น)
- ไม่มีคีย์ / ยังไม่มี Place ID / API error / timeout 6 วินาที / ถูกจำกัดโควตา → ไม่แสดงส่วนรีวิว เว็บไม่พัง
- **ไม่เก็บข้อมูลรีวิว:** ไม่มีฐานข้อมูลหรือ cache (ตอบ `Cache-Control: no-store`) เพราะเงื่อนไข Google ไม่อนุญาตให้ cache เนื้อหา Places ยกเว้น Place ID
  - ถ้าเจ้าของตรวจเงื่อนไขกับ Google แล้วว่าทำได้ ตั้ง `GOOGLE_REVIEWS_CACHE_SECONDS` (เช่น 3600) เพื่อเปิด cache ในหน่วยความจำแบบสั้น ๆ ลดค่าใช้จ่าย

## ไฟล์
| ไฟล์ | หน้าที่ |
| --- | --- |
| `src/app/api/reviews/route.ts` | API route ฝั่งเซิร์ฟเวอร์ |
| `src/lib/google-reviews.ts` | เรียก Places API, timeout, ตรวจเบอร์, รวมคำขอที่ซ้อนกัน |
| `src/lib/reviews-core.ts` | คัด 5 ดาว / ตรวจเบอร์ (ฟังก์ชันล้วน มีเทสต์) |
| `src/data/review-places.ts` | Place ID ของแต่ละสาขา (ตอนนี้ `null` = ยังไม่ยืนยัน) |
| `src/components/brand/GoogleReviews.tsx` + `.module.css` | ส่วนแสดงผล (`HomeReviews`, `BranchReviews`) |
| `scripts/find-place-ids.mjs` | หาและยืนยัน Place ID จากเบอร์โทร |
| `tests/reviews-core.test.mjs`, `tests/reviews-api.e2e.mjs` | เทสต์ |

## ขั้นตอนเปิดใช้งาน (เจ้าของ)
1. **Google Cloud** https://console.cloud.google.com/
   - สร้างโปรเจกต์ → เปิด billing → APIs & Services → Library → เปิด **Places API (New)**
   - Credentials → Create credentials → API key
   - แก้คีย์: **API restrictions → Restrict key → เลือก Places API (New) อย่างเดียว**
     (Application restrictions: เลือก None — คีย์ใช้จากเซิร์ฟเวอร์ Vercel ซึ่ง IP ไม่คงที่ จึงจำกัดด้วย API + โควตาแทน)
   - Quotas: Places API (New) → **Place Details requests per day = 100** (กันค่าใช้จ่ายเกิน เกินแล้วส่วนรีวิวจะซ่อนเอง)
   - Billing → Budgets & alerts → ตั้งงบ เช่น 500 บาท/เดือน แจ้งเตือนที่ 50%, 90%, 100%
2. **ยืนยัน Place ID** (ทำครั้งเดียว ห้ามเดา)
   - `GOOGLE_PLACES_API_KEY=<คีย์> node scripts/find-place-ids.mjs`
   - สคริปต์แสดง `VERIFIED (phone matches)` เมื่อเบอร์โทรของสถานที่ตรงกับเบอร์สาขา
   - ใส่ ID ที่ยืนยันแล้วใน `src/data/review-places.ts` (PR ใหม่) หรือ Vercel env `GOOGLE_PLACE_ID_FLORESTA`, `GOOGLE_PLACE_ID_NAKA`
3. **Vercel** → Project `kairichytesting` → Settings → Environment Variables (Production):
   `GOOGLE_PLACES_API_KEY` (Sensitive) และ Place ID สองตัวถ้าไม่ใส่ในไฟล์ → Redeploy
4. ห้าม commit คีย์ลง GitHub

## ค่าใช้จ่ายโดยประมาณ (ตรวจราคาจริงที่ https://developers.google.com/maps/billing-and-pricing/pricing ก่อนเปิดใช้)
- SKU: **Place Details Enterprise + Atmosphere** (เพราะขอ `reviews`) — ฟรี 1,000 ครั้ง/เดือน จากนั้นประมาณ **US$25 / 1,000 ครั้ง** (ข้อมูลจากแหล่งรวบรวมราคา ธ.ค. 2026)
- เรียก API เฉพาะเมื่อผู้ชมเลื่อนถึงส่วนรีวิว: หน้าแรก 2 ครั้ง (2 สาขา), หน้าสาขาสูงสุด 2 ครั้ง
- ตัวอย่าง: ผู้ชมเลื่อนถึงส่วนรีวิว 500 ครั้ง/เดือน ≈ 1,000 ครั้ง → อยู่ในโควตาฟรี
  2,000 ครั้ง/เดือน ≈ 4,000 ครั้ง → ≈ US$75/เดือน
- โควตา 100 ครั้ง/วัน จำกัดสูงสุดประมาณ 3,000 ครั้ง/เดือน ≈ US$50/เดือน
- ถ้าเปิด `GOOGLE_REVIEWS_CACHE_SECONDS=3600` (เมื่อได้รับอนุญาต) สูงสุดประมาณ 2 สาขา × 2 ภาษา × 24 × 30 ≈ 2,880 ครั้ง/เดือน ต่อ instance

## ทดสอบ
```
node --experimental-strip-types --test tests/reviews-core.test.mjs
pnpm build && node tests/reviews-api.e2e.mjs   # mock Places API ในเครื่อง ไม่ใช้คีย์จริง
```
