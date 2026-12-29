# Data Store

โครงสร้างเต็มอยู่ใน `automation/precious-metal-ai/data-structures.json` เป็นของใหม่ทั้ง 4 ชุด

| Data Store | คีย์ | ใช้ทำอะไร |
|---|---|---|
| `kairichy_precious_state` | PSID | สถานะสนทนา รูป น้ำหนัก ผลวิเคราะห์ เวลาหมดอายุ |
| `kairichy_precious_config` | `precious_ai` | โหมด, เพดานราคาที่ AUTO ส่งเองได้, `meta_app_secret` และ `telegram_webhook_secret` (ใส่ใน Make เท่านั้น ห้ามลง Git) |
| `kairichy_metal_pricing` | `ชนิด:เกรด` เช่น `gold:965` | ราคาที่ร้านยืนยันแล้ว |
| `kairichy_metal_history` | `item_id` | ประวัติการประเมิน หนึ่งรายการต่อทองหนึ่งชิ้น เขียนครั้งเดียว |

ชื่อในสภาพแวดล้อม TEST ขึ้นต้นด้วย `TEST_precious_` ถ้าเพิ่มข้อมูลผ่าน API ของ Make ระบบจะสุ่มคีย์ให้ ให้ใส่คีย์นั้นใน `configKey` และ `priceKeys` ของ `install.mjs`

## สถานะสนทนา
`waiting_weight` → `waiting_purity` (ถ้าจำเป็น) → `awaiting_approval` (ความบริสุทธิ์ยืนยันแล้วและมีราคา ตอนนี้ยังไม่เกิดขึ้น รอพนักงานกดปุ่ม ภายใน 2 ชั่วโมง) หรือ `staff_review` (ไม่มีราคา) → `done`
สถานะอื่น: `expired`, `handover`, `human` (พนักงานกำลังคุย)

## ตัวอย่างค่าตั้งต้น
```json
{ "config_key": "precious_ai", "mode": "PILOT_MODE", "auto_max_estimate_thb": 0 }
```

## ค่าที่เจ้าของต้องตั้งใน config (ว่าง = ปิดส่วนนั้น)
| ฟิลด์ | ความหมาย |
|---|---|
| `approver_ids` | Telegram ID ตัวเลขของผู้อนุมัติ คั่นด้วยจุลภาค |
| `approval_seal_secret` | ค่าสุ่ม 32 ตัวขึ้นไป ใส่ใน Make เท่านั้น |
| `fee_percent`, `fee_thb`, `fee_source`, `fee_approved_by`, `fee_updated_at` | นโยบายส่วนหัก ถ้าไม่หักต้องใส่ 0 |
| `ai_limit_day`, `ai_limit_month`, `ai_limit_month_thb` | วงเงิน AI ไม่เกิน 10, 100 และ 300 (วงเงินบาทต่ำกว่า 99 = ไม่เรียก AI เลย) |
| `ai_day`, `ai_day_count`, `ai_month`, `ai_month_count` | ตัวนับ ระบบเขียนเอง |
| `ai_month_thb`, `ai_month_left_thb` | ยอดเดือนนี้ (ใช้จริง + ที่จองค้าง) และยอดคงเหลือ ระบบเขียนเอง |
| `ai_items`, `ai_items_prev` | คำขอ AI ของเดือนนี้และเดือนก่อน แบบ `\|item_id:request_id:สถานะ\|` ระบบเขียนเอง |
| `ai_hold` | มีข้อความ = หยุดใช้ AI เพราะราคาหรือโมเดลผิดคาด ระบบเขียน **เจ้าของลบเองหลังตรวจ** |
| `ai_job_item`, `ai_job_request`, `ai_job_psid`, `ai_job_at`, `ai_job_status`, `ai_job_reserved_thb`, `ai_job_actual_thb` | การจองล่าสุด สถานะ `RESERVED`, `DONE`, `FAILED` หรือ `LOST` ระบบเขียนเอง |

`request_id` อยู่ทั้งในสถานะสนทนาและประวัติ ส่วน `handover_reason` ในสถานะสนทนาคือเหตุผลที่รายการไม่ได้ประเมิน

## ข้อมูลที่แยกที่มาในประวัติ
`obs_*` = AI เห็นจากภาพ, `est_*` = AI คาดการณ์, `cus_*` = ลูกค้าแจ้ง, `ai_estimate_thb` = ราคาประเมินภายใน (ไม่ใช่ราคาเสนอซื้อ), `offer_snapshot` และ `offer_hash` = ฉบับที่ผนึก, `decision`, `approved_by`, `approved_at`, `approved_offer_id`, `approval_hash` = การอนุมัติ, `ai_model`, `ai_tokens_*` = การใช้ AI

ฟิลด์ใหม่ทั้งหมดอยู่ใน `data-structures.json` **Data Store จริงใน TEST ยังไม่มี**

## กติกาของตารางราคา
- `pure_price_per_gram` = บาทต่อกรัมของ**เนื้อบริสุทธิ์** ส่วน `buy_price_per_gram` = บาทต่อกรัมของ**ชิ้นงานเกรดนั้น**ที่ร้านรับซื้อ
- `purity_fraction` เป็น 0 ถึง 1 เช่น 0.965
- ต้องมี `approved_by` (ชื่อผู้อนุมัติราคาของร้าน), `price_source`, `currency` = `THB`, `active` = true และ `updated_at` ไม่เกิน 24 ชั่วโมง ไม่เช่นนั้นระบบไม่แสดงราคา

## ประวัติ
สถานะสนทนาเพิ่มฟิลด์ `v_metal_confidence`, `purity_status` และ `offer_price_record` (ข้อมูลราคาที่ใช้ออกรายงาน ใช้เทียบตอนกดอนุมัติ) Data Store ใน TEST ยังไม่มีสามฟิลด์นี้

`purity_status` เป็น `UNCONFIRMED` เสมอ ส่วน `approved_by` และ `approved_at` บันทึกเมื่อพนักงานกดอนุมัติและส่งสำเร็จ

ยังไม่มีการกำหนดวันลบข้อมูล ต้องตัดสินใจก่อนเปิดใช้ (ดู `SECURITY_REVIEW.md`)
