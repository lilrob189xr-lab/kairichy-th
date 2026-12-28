# Data Store

โครงสร้างเต็มอยู่ใน `automation/precious-metal-ai/data-structures.json` เป็นของใหม่ทั้ง 4 ชุด

| Data Store | คีย์ | ใช้ทำอะไร |
|---|---|---|
| `kairichy_precious_state` | PSID | สถานะสนทนา รูป น้ำหนัก ผลวิเคราะห์ เวลาหมดอายุ |
| `kairichy_precious_config` | `precious_ai` | โหมด, เพดานราคาที่ AUTO ส่งเองได้, `meta_app_secret` และ `telegram_webhook_secret` (ใส่ใน Make เท่านั้น ห้ามลง Git) |
| `kairichy_metal_pricing` | `ชนิด:เกรด` เช่น `gold:965` | ราคาที่ร้านยืนยันแล้ว |
| `kairichy_metal_history` | `PSID:รหัสข้อความรูป` | ประวัติการประเมินทุกครั้ง |

ชื่อในสภาพแวดล้อม TEST ขึ้นต้นด้วย `TEST_precious_` ถ้าเพิ่มข้อมูลผ่าน API ของ Make ระบบจะสุ่มคีย์ให้ ให้ใส่คีย์นั้นใน `configKey` และ `priceKeys` ของ `install.mjs`

## สถานะสนทนา
`waiting_weight` → `waiting_purity` (ถ้าจำเป็น) → `awaiting_approval` (ความบริสุทธิ์ยืนยันแล้วและมีราคา ตอนนี้ยังไม่เกิดขึ้น รอพนักงานกดปุ่ม ภายใน 2 ชั่วโมง) หรือ `staff_review` (ไม่มีราคา) → `done`
สถานะอื่น: `expired`, `handover`, `human` (พนักงานกำลังคุย)

## ตัวอย่างค่าตั้งต้น
```json
{ "config_key": "precious_ai", "mode": "PILOT_MODE", "auto_max_estimate_thb": 0 }
```

## กติกาของตารางราคา
- `pure_price_per_gram` = บาทต่อกรัมของ**เนื้อบริสุทธิ์** ส่วน `buy_price_per_gram` = บาทต่อกรัมของ**ชิ้นงานเกรดนั้น**ที่ร้านรับซื้อ
- `purity_fraction` เป็น 0 ถึง 1 เช่น 0.965
- ต้องมี `approved_by` (ชื่อผู้อนุมัติราคาของร้าน), `price_source`, `currency` = `THB`, `active` = true และ `updated_at` ไม่เกิน 24 ชั่วโมง ไม่เช่นนั้นระบบไม่แสดงราคา

## ประวัติ
สถานะสนทนาเพิ่มฟิลด์ `v_metal_confidence`, `purity_status` และ `offer_price_record` (ข้อมูลราคาที่ใช้ออกรายงาน ใช้เทียบตอนกดอนุมัติ) Data Store ใน TEST ยังไม่มีสามฟิลด์นี้

`purity_status` เป็น `UNCONFIRMED` เสมอ ส่วน `approved_by` และ `approved_at` บันทึกเมื่อพนักงานกดอนุมัติและส่งสำเร็จ

ยังไม่มีการกำหนดวันลบข้อมูล ต้องตัดสินใจก่อนเปิดใช้ (ดู `SECURITY_REVIEW.md`)
