# KAI RICHY: เชื่อมโยงเว็บไซต์ Facebook และ Google อย่างเป็นทางการ

เป้าหมาย: ให้ **https://www.kairichy.com**, Facebook Page และ Google (Search + Google Business Profile ทั้ง 2 สาขา)
อ้างอิงถึงกันและกันครบทุกทิศทาง เพื่อให้ Google และลูกค้ามั่นใจว่าเป็น KAI RICHY ตัวจริง

## สิ่งที่เว็บไซต์ทำให้แล้ว (ในโค้ด)
- โดเมนหลัก (canonical) ทุกหน้า = `https://www.kairichy.com/...` (`src/lib/site.ts`)
- Structured data (schema.org JSON-LD) ทุกหน้า (`src/lib/structured-data.ts`):
  - `Organization` KAI RICHY พร้อมโลโก้, เบอร์โทร และ `sameAs` → Facebook Page, LINE, Google Maps ของทั้ง 2 สาขา
  - `JewelryStore` 2 สาขา (ที่อยู่, เวลาเปิด, เบอร์โทร, `hasMap`) เชื่อมกับ Organization ด้วย `parentOrganization`
  - `WebSite` ระบุว่าเว็บไซต์นี้เป็นของ KAI RICHY
- รองรับ meta ยืนยันความเป็นเจ้าของ Google Search Console และ Facebook (Meta) Domain Verification ผ่าน environment variables
- Sitemap: `https://www.kairichy.com/sitemap.xml`, robots: `https://www.kairichy.com/robots.txt`

## สิ่งที่เจ้าของร้านต้องทำ (ทำครั้งเดียว)

### 1. Vercel: ให้ www เป็นโดเมนหลัก
Vercel → Project → Settings → Domains
- `www.kairichy.com` = Production (โดเมนหลัก)
- `kairichy.com` = **Redirect to www.kairichy.com (308)**

### 2. Google Search Console
1. ไปที่ https://search.google.com/search-console → Add property → **URL prefix** → `https://www.kairichy.com`
2. เลือกวิธี **HTML tag** คัดลอกค่า `content="..."`
3. Vercel → Settings → Environment Variables → เพิ่ม `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` = ค่าที่คัดลอก → Redeploy → กด Verify
   (หรือยืนยันแบบ Domain property ด้วย DNS TXT record ก็ได้ ครอบคลุมทั้ง www และไม่มี www)
4. Sitemaps → ส่ง `sitemap.xml`

### 3. Google Business Profile (ทั้ง 2 สาขา)
https://business.google.com → เลือกสาขา → Edit profile
- **Website**: `https://www.kairichy.com` (สาขา RICHY GOLD ใส่ `https://www.kairichy.com/richy-gold` ก็ได้)
- **Social profiles**: เพิ่ม Facebook `https://www.facebook.com/Kairichy8999/`
- ชื่อ ที่อยู่ เบอร์โทร และเวลาเปิด ต้องตรงกับเว็บไซต์ทุกตัวอักษร:
  - KAI RICHY ฟลอเรสต้า: 093-415-9898, ทุกวัน 10:00–20:00
  - RICHY GOLD นาคา: 082-974-4242, ทุกวัน 09:00–19:30
- ถ้าโปรไฟล์ยังไม่ได้ยืนยัน (Verify) ให้ยืนยันให้เรียบร้อย

### 4. Facebook Page (Kairichy8999)
- Page → Edit details / About → **Website**: `https://www.kairichy.com`
- ข้อมูลสาขา เบอร์โทร เวลาเปิด ให้ตรงกับเว็บไซต์
- (แนะนำ) Meta Business Suite → Settings → Brand safety → **Domains** → Add `kairichy.com` → เลือก Meta-tag
  → คัดลอกค่า → Vercel env `NEXT_PUBLIC_FACEBOOK_DOMAIN_VERIFICATION` → Redeploy → Verify
- (ถ้ามีสิทธิ์) ขอเครื่องหมายยืนยัน Meta Verified สำหรับธุรกิจ

### 5. ตรวจสอบผล
- https://search.google.com/test/rich-results → ใส่ `https://www.kairichy.com` ต้องเห็น Organization, LocalBusiness
- https://developers.facebook.com/tools/debug/ → ใส่ `https://www.kairichy.com` → Scrape Again
- ค้นหา "KAI RICHY" ใน Google หลังผ่านไป 1–4 สัปดาห์ ควรเห็นเว็บไซต์ + แผงข้อมูลธุรกิจ (Knowledge Panel)

> ถ้า URL Facebook Page หรือลิงก์ Google Maps เปลี่ยน ให้แก้ที่ `src/data/contact.ts` และ `src/data/branches.ts` ที่เดียว
