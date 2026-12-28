# สถาปัตยกรรม: KAI RICHY Precious AI

สถานะ: **ทดสอบออฟไลน์แล้ว สร้างใน Make เป็น TEST แบบปิดใช้งาน ยังไม่เคยรัน** (2026-12-28)

ระบบรับรูปโลหะมีค่าจาก Facebook Messenger อ่านตราประทับด้วย Vision AI คำนวณราคารับซื้อเบื้องต้นด้วยสูตรคงที่ แล้วส่งให้พนักงานหรือลูกค้าตามโหมด

```
ลูกค้า → Messenger → Webhook ใหม่ → ตรวจลายเซ็น → สถานะสนทนา (Data Store ใหม่)
                                      ↓ มีน้ำหนักแล้ว
                              Vision AI (OpenRouter) → ตารางตราประทับ → ราคา → สูตร
                                                                               ↓
                                      PILOT_MODE: พนักงาน (Telegram ใหม่)   AUTO_APPRAISAL_MODE: ลูกค้า
```

## แยกจากระบบเดิม
Webhook, Scenario, Data Store, บอท Telegram และ Connection ของ Page เป็นของใหม่ทั้งหมด ไม่อ่านและไม่เขียน `kairichy_conv_state` หรือ Scenario `[LIVE]`

## สองโหมด สลับด้วยค่าเดียว
Data Store `kairichy_precious_config` คีย์ `precious_ai` ฟิลด์ `mode` อ่านใหม่ทุกครั้งที่ประเมิน จึงสลับได้โดยไม่แก้ Scenario

| `mode` | ลูกค้าเห็น | พนักงานเห็น |
|---|---|---|
| `PILOT_MODE` (ค่าเริ่มต้น) | "ทีมงานกำลังตรวจสอบ" ไม่มีราคา | รายงานเต็มพร้อมราคา กดปุ่มอนุมัติให้ส่ง หรือตอบลูกค้าเอง |
| `AUTO_APPRAISAL_MODE` | ราคาเบื้องต้น เมื่อผ่านทุกเงื่อนไข | เฉพาะเคสที่ไม่ผ่านเงื่อนไข |

ค่าว่าง สะกดผิด หรืออ่านไม่ได้ ทำงานแบบ PILOT เสมอ

**AUTO ส่งราคาเองเมื่อครบทุกข้อ:** ไม่มีเหตุผล Insufficient Data, ชนิดและความบริสุทธิ์มาจากตราประทับในภาพ (ไม่ใช่คำบอกของลูกค้า), ความมั่นใจ `high` และราคาไม่เกิน `auto_max_estimate_thb` (ค่า 0 = ไม่ส่งเองเลย)

## ไฟล์
| ไฟล์ใน `automation/precious-metal-ai/` | หน้าที่ |
|---|---|
| `build.mjs` → `scenario.json` | ตัวสร้าง และข้อมูลนำเข้า `scenario_create` ของ Make (ไม่ใช่ blueprint ที่ import ในหน้าเว็บได้) |
| `vision-prompt.v1.txt`, `vision-schema.json` | คำสั่งและรูปแบบคำตอบของ AI |
| `data-structures.json` | โครงสร้าง Data Store 4 ชุด |
| `pricing.mjs` | แปลงหน่วยราคา และสูตรอ้างอิง |
| `install.mjs` | แทนค่า `__...__` จากไฟล์ติดตั้งที่เก็บนอก Git |
| `simulate.mjs`, `test.mjs` | ตัวจำลองและชุดทดสอบออฟไลน์ |
