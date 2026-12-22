# สรุปส่งต่อ: Google Data (GSC, GBP, GA4) วันที่ 22 ธ.ค. 2026

## เป้าหมาย
วิเคราะห์ SEO, Google Maps, รีวิว และเส้นทางลูกค้าของ kairichy.com แบบอ่านอย่างเดียว

## เชื่อมแล้ว
- **GSC:** OpenSEO, project `3ec7306b-680a-457d-863e-2460a7eafb72`, property `sc-domain:kairichy.com`
- **GBP Central (เพชรคุณไก่ริชชี่):** Windsor Social, `locations/13519517810276966885`, Place ID `ChIJwfImlSYxUDARgsVum_1S_4M`
- **GBP Naka (RICHY GOLD):** Windsor Social, `locations/9682483577880608588`, Place ID `ChIJiQxQ6tcxUDARjOHDpoo_qoc`
- **GA4:** Windsor, property `571075950` (kairichy.com), Measurement ID `G-CJPHD6X856`

## ข้อมูลที่มี
- GSC (21 พ.ย. – 18 ธ.ค.): 42 คลิก, 1,803 การแสดงผล, CTR 2.3%
  - หน้าแรกได้ 784 การแสดงผล, `/richy-gold` 288, สินค้า Cartier Love Ring 18K 267 แต่อันดับ 38 และ 0 คลิก
  - "หลอมทองภูเก็ต" 61 การแสดงผล อันดับ 6.7
- GBP (21 พ.ย. – 18 ธ.ค.): Central การแสดงผล 2,265 โทร 54 เส้นทาง 271 เข้าเว็บ 41 / Naka การแสดงผล 975 โทร 11 เส้นทาง 64 เข้าเว็บ 2
- รีวิว: Central 136 รีวิว 4.6 ดาว (ใหม่ 11 รายการ) / Naka 25 รีวิว 4.8 ดาว (ใหม่ 1 รายการ) รีวิวใหม่ทุกรายการมีคำตอบแล้ว
- GA4 (เริ่มเก็บ 20 ธ.ค.): 13 sessions, 9 users, 38 page views, กด LINE 1 ครั้ง, แหล่งที่มาคือ Direct, Google, github.com

## ยังไม่มี / ค้างอยู่
- ตั้ง Key Events ใน GA4 ยังไม่เสร็จ: `line_click`, `phone_click`, `whatsapp_click`, `directions_click`, `google_review_click` (เจ้าของอนุญาตให้แก้แล้ว แต่เครื่องมือที่ใช้ได้ยังไม่มีคำสั่งสร้าง)
- Opus Growth ถูกล็อกหลังช่วงทดลองหมด ห้ามเรียกซ้ำจนเจ้าของบอกว่าเลือกแพ็กเกจแล้ว เรื่องเปลี่ยนอีเมลยังไม่ได้ตรวจ
- Windsor ย้อนหลังได้ 30 วัน ต้องบันทึกตัวเลขเก็บเอง
- รีวิวเก่าที่ยังไม่ตอบ ดึงไม่ได้ (เครดิต OpenSEO ไม่พอ)
- รอบวิเคราะห์เส้นทางลูกค้าเต็มรูปแบบ: ราววันที่ 28 ธ.ค. หลังมีข้อมูล GA4 ครบ 1 สัปดาห์

## กติกา
- Read-only ทั้งหมด ไม่ตอบรีวิว ไม่สร้างหรือแก้โพสต์ GBP ไม่แก้ Business Info, GA4, GSC หรือโค้ด
- ห้าม Commit, Push, Merge, Deploy
- ตอบเป็นภาษาไทย ตารางสั้น เน้นผลลัพธ์
- ไม่เก็บ Token หรือลิงก์เชื่อมต่อใน repo

## เริ่มงานต่อ
1. ดึง GA4 รอบ 1 สัปดาห์ (หลัง 28 ธ.ค.) เพื่อดู Search → หน้าเว็บ → LINE
2. ถ้าเจ้าของตั้ง Key Events แล้ว ตรวจว่ามีข้อมูลขึ้นใน GA4 ผ่าน Windsor
