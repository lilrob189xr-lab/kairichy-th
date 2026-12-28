# โมดูลใน Make

Scenario `[TEST] KAI RICHY - Precious AI (Messenger)` มี 121 โมดูล รวมตัวจัดการข้อผิดพลาด หนึ่งข้อความใช้เพียงบางเส้นทาง

| ID | โมดูล | หน้าที่ |
|---|---|---|
| 1, 2, 10 | Webhook, Router, WebhookRespond | รับข้อความ และตอบการยืนยันของ Meta เมื่อ verify token ตรง |
| 3, 5 | Data Store Get, Router | อ่านสถานะด้วย PSID แล้วแยกเส้นทาง |
| 11 | Data Store Add | พนักงานตอบเอง → บอทพัก 30 นาที |
| 12, 13, 14 | HTTP, Data Store | รูปใหม่: ถามน้ำหนัก / รูปเพิ่ม (สูงสุด 3) |
| 15-17 | Telegram, HTTP, Data Store | เกิน 5 รายการใน 24 ชม. แจ้งพนักงานครั้งเดียว |
| 4, 6, 7 | SetVariables, Router | แยกน้ำหนัก ชนิด และเปอร์เซ็นต์จากข้อความ |
| 20-26 | HTTP, Telegram, Data Store | หมดเวลา / ถามน้ำหนักใหม่ / ส่งต่อพนักงาน |
| 30-35 | WebhookRespond, OpenRouter, ParseJSON | ตอบ 200 ก่อน แล้ววิเคราะห์ภาพ ถามความบริสุทธิ์ถ้ายังไม่รู้ |
| 40-51, 60-71 | ชุดประเมิน 2 เส้น | ผลจากภาพใหม่ / ผลที่เก็บไว้ (โค้ดชุดเดียวใน `build.mjs`) |
| 80-87 | Telegram, HTTP, Data Store | AI ล้มเหลว → ส่งต่อพนักงาน |
| 200+ | Resume, Ignore, แจ้งพนักงาน | ตัวจัดการข้อผิดพลาด |

## ค่าที่ต้องใส่ตอนติดตั้ง
`__TEAM_ID__`, `__PAGE_ID__`, `__VERIFY_TOKEN__`, `__GRAPH_VERSION__`, `__PAGE_INBOX_APP_ID__`, `__PAGE_TOKEN_HTTP_CONNECTION_ID__`, `__OPENROUTER_CONNECTION_ID__`, `__STAFF_TELEGRAM_CONNECTION_ID__`, `__STAFF_CHAT_ID__`, `__DS_STATE__`, `__DS_CONFIG__`, `__DS_PRICING__`, `__DS_HISTORY__`

- `__PAGE_INBOX_APP_ID__`: ผลค้นหาจากเอกสาร Meta ให้ค่า `26390203743090` ต้องยืนยันกับข้อความจริงตอนทดสอบ
- `__GRAPH_VERSION__`: เลือกเวอร์ชันที่ยังรองรับในวันติดตั้ง

## Operations (นับจากการจำลอง ไม่ใช่ใบเรียกเก็บของ Make)
| กรณี | Operations |
|---|---|
| AUTO จบใน 2 ข้อความ | 18 |
| PILOT จบใน 2 ข้อความ | 19 |
| PILOT ต้องถามความบริสุทธิ์เพิ่ม | 25 |
| ข้อความที่ไม่เกี่ยวข้อง | 2 ต่อข้อความ |
| Echo จากบอทเอง | 1 ต่อข้อความ |
| **ข้อความที่ใช้มากที่สุด** | **15** |

ทุกข้อความอยู่ในเป้าไม่เกิน 15 operations และมีเทสต์คุมไว้ ส่วนยอดต่อรายการสูงกว่านั้นเพราะหนึ่งรายการมี 2-3 ข้อความ
