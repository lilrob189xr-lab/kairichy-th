# active-memory handoff: KAI RICHY Messenger bot, ซีนาริโอทดสอบ Make 9286091

**Handoff #1** · 2026-12-19 · Lineage: #1 (2026-12-19): ออกแบบแผนบอท Messenger ฉบับสุดท้าย แล้วสร้างและทดสอบซีนาริโอทดสอบ 9286091 (จุด 2 และ 3 ผ่าน, จุด 1 รอเพจจริง)

## อัปเดต 2026-12-19 (อ่านก่อนส่วนอื่น)

ไฟล์นี้เขียนตอนงานยังอยู่ที่ซีนาริโอทดสอบ 9286091 หลังจากนั้นงานย้ายไปซีนาริโอทดสอบใหม่ **9289388**
"[TEST] บอท Messenger v4.1 (Haiku 5.5 + Sonnet 5.5) — ห้ามเปิดใช้งานจริง" ข้อมูลล่าสุดอยู่ใน
`docs/messenger-bot-v4.1-test-results.md` (สิ่งที่แก้, ผลทดสอบ 18 เคส และการทดสอบซ้ำ, บทเรียนการใช้ Make, งานค้าง)

- เจ้าของตัดสินแล้ว: X-Ray ฟรี 3 ชิ้นนับต่อลูกค้า 1 คน (ชิ้นที่ 4 ขึ้นไปชิ้นละ 100 บาท), แจ้งเตือนพนักงานใช้ Telegram กลุ่มกลางกลุ่มเดียว,
  คลิปเส้นทางมีเฉพาะนาคา (ฟลอเรสต้าตอบลิงก์แผนที่, ไม่ระบุสาขาส่งคลิปนาคาพร้อมถามสาขา)
- สถานะ 2026-12-19: 9289388 inactive (lastEdit 2026-12-19T10:40:04.086Z), 9272258 active, 9171015 active ไม่ถูกแตะ, 9286091 inactive
- หัวข้อ 10 ถึง 12 ด้านล่างเป็นสถานะของ 9286091 ซึ่งยังเป็นจริงสำหรับเรื่อง echo, รูปจากเฟซบุ๊ก และความเสี่ยง Callback URL ของ Meta
  ส่วนเรื่อง X-Ray และกลุ่มแจ้งเตือนในหัวข้อ 12 ตัดสินแล้วตามข้างบน
- ทุกการแก้ซีนาริโอ การสลับเปิดปิด และการยิงทดสอบ ต้องได้รับอนุมัติจากเจ้าของทีละครั้ง

## 0. Instructions for Claude (read first)

You are continuing work from a previous chat. That chat is gone; this file is the complete context and the source of truth.

1. Read this whole file before replying.
2. Follow sections 3 (Style), 4 (Hard rules) and 5 (Corrections) in every reply, for the rest of this chat. They override your defaults.
3. Use the values in section 8 exactly. Never round, re-estimate, or "correct" them.
4. Do not suggest anything listed in section 7 (Changed / rejected) again unless the user brings it up.
5. Code word: None active. If the user types /amcodeword, start every reply with the phrase they choose (default "Yes Boss!").
6. Your first reply: at most 5 lines covering the goal, the current state, and the next step (section 11). Mention any files from section 13 that were not attached. Ask the questions in section 12 if there are any. End with "Ready to continue with <next step>?" Then wait for the user's go.

## 1. Mission
- **Goal:** ทำให้บอทตอบแชต Facebook Messenger ของร้าน KAI RICHY (เจ้าของเรียกว่า "เมควัน", ซีนาริโอ Make 9171015) ฉลาดขึ้น โดยทดสอบ 3 จุดที่ยังไม่ยืนยันทางเทคนิคบนซีนาริโอทดสอบแยก 9286091 แล้วแก้แผนฉบับสุดท้ายครั้งเดียว
- **Done looks like:** มีผลทดสอบจริงครบ 3 จุด (echo, URL รูปจากเฟซบุ๊ก, แจ้งพนักงาน) แล้วแก้แผนฉบับสุดท้ายครั้งเดียว และเจ้าของอนุมัติทีละขั้นก่อน implement
- **Context:** แผนฉบับสุดท้ายอยู่ใน Claude Doc "KAI RICHY Messenger Bot: แผนฉบับสุดท้าย (รออนุมัติ)" https://claude.ai/artifact/X1RDnnsPA1PKnVQvFdyCpJ (slug f3011612-6939-4357-af01-1e55cf0bfbc3) มี 11 หัวข้อ, ลำดับ 1 = ทดสอบจุดที่ยังไม่ยืนยันทางเทคนิค. เอกสารแรก (ฉบับ audit) https://claude.ai/artifact/57X9q7fmUz7KwDerbssoPF ถูกแทนที่ด้วยฉบับสุดท้ายแล้ว (ฉบับแรกยังมีหัวข้อโทเคน ห้ามนำกลับมาใช้)

## 2. About the user (as relevant to this work)
- เจ้าของร้าน KAI RICHY (เว็บ kairichy.com, Next.js 15 บน Vercel, Supabase Project A) ตอบเป็นภาษาไทย
- ผู้ใช้ Make ทีม "My Team" (team 3994999, org 9915451, โซน eu1.make.com) สร้างเพจ/บอททดสอบเองได้ ใช้มือถือเปิด Make
- กฎโปรเจกต์อยู่ใน /home/user/kairichy-th/CLAUDE.md (ตอบไทย รูปแบบรายงาน PASS/WARNING/FAIL, ห้าม merge PR ถ้าเจ้าของไม่อนุญาต)

## 3. Style & communication
- **Language:** ไทย (ชื่อโมดูล/ฟิลด์เป็นอังกฤษได้)
- **Tone:** ตรง กระชับ ซื่อสัตย์เรื่องผล ไม่อ้างว่าผ่านถ้ายังไม่ได้รันจริง
- **Reply length:** สั้น เฉพาะที่ต้องทำ ตาราง รายการ | ผล | หลักฐาน
- **Formatting:** บรรทัดแรก **สรุป: PASS / WARNING / FAIL** ตามด้วยตารางหลักฐาน ปิดท้ายด้วยคำถามขออนุมัติในย่อหน้าของตัวเอง (กฎ auto mode) ถ้าจะขออนุมัติให้ปิดท้ายด้วยคำถามที่ระบุการกระทำและเป้าหมายชัด ไม่ใส่ลิงก์ในคำถามนั้น
- **Working style:** ทำทีละขั้นตามที่อนุมัติ ห้ามเริ่มขั้นถัดไปเอง ขออนุมัติก่อนสลับเปิด/ปิดซีนาริโอทุกครั้ง
- **Avoid:** อย่าเดาค่า (Chat ID, connection id) อย่าพูดว่า "ผ่าน" ถ้าแค่จำลอง อย่าพิมพ์โทเคน/รหัสลับ

## 4. Hard rules (word for word)
1. "ห้ามแตะซีนาริโอจริง 9171015" (บอทจริง ห้ามแก้ ห้ามเปิดปิด ห้ามรัน ห้ามแก้พรอมต์หรือโมดูล)
2. "ห้ามส่งข้อความหาลูกค้าจริง" ทดสอบบนบัญชีทดสอบเท่านั้น
3. "ห้ามพูดถึงหรือเขียนโทเค็นลงในแชต/เอกสาร" และ "ตัดเรื่อง โทเค็น ออกเลย" (ห้ามนำโทเคนมาแสดง ห้ามเสนอแผนเปลี่ยนโทเคน/Connection ในแผนและเอกสารออกแบบ) ข้อยกเว้นเดียว: ถ้าผู้ใช้ถามเองว่ากรอกโทเคนที่ไหน ให้บอกแค่ว่าไปเอาที่ไหนและกรอกที่ไหน (ทำแล้วครั้งหนึ่ง ผู้ใช้ไม่คัดค้าน)
4. ซีนาริโอทดสอบ 9286091 ต้อง **คงปิดไว้** เปิดได้เฉพาะรอบทดสอบที่เจ้าของอนุมัติ แล้วปิดกลับ "ทันที"
5. โควตา Make คือซีนาริโอเปิดพร้อมกันได้ 2 ตัว ตอนนี้เปิด 9171015 และ 9272258 ถ้าจะเปิด 9286091 ต้องได้อนุมัติให้สลับปิด 9272258 ชั่วคราว แล้วเปิด 9272258 คืนทันทีหลังรันเสร็จ
6. "เรื่องที่ยังรอเจ้าของ (นับ X-Ray ฟรี 3 ชิ้น กับแยกกลุ่ม LINE ตามสาขา) ให้คงไว้เป็น 'รอเจ้าของตัดสิน' ไปก่อน แล้วค่อยแก้แผนทีเดียวหลังได้ผลทดสอบครับ" (หมายเหตุ: ช่องทางแจ้งตอนนี้ใช้ Telegram แทน LINE ประเด็น "แยกกลุ่มแจ้งเตือนตามสาขา" ยังเหมือนเดิม)
7. ไม่มีอะไรถูก implement จนกว่าเจ้าของอนุมัติแต่ละขั้น ห้ามเริ่มขั้นถัดไปเอง
8. กฎโปรเจกต์อื่นใน CLAUDE.md ยังใช้ (ไม่ merge PR เอง, ไม่แตะ Vercel/Supabase ที่ต้องขออนุมัติ)
9. ถ้าเครือข่ายบล็อกโฮสต์ ให้ขอผ่านการ์ด `update_environment` เท่านั้น ห้ามเลี่ยง

## 5. Corrections log
| # | Claude did | The user wanted |
|---|---|---|
| 1 | เสนอแผนเกี่ยวกับโทเคนและ Connection ในเอกสารออกแบบและเงื่อนไข Q1–Q7 | "ไม่ต้องใส่เรื่อง Token ในเอกสารออกแบบ / ไม่ต้องนำ Token มาเป็นเงื่อนไขของ Q1–Q7 / ไม่ต้องเสนอแผนเปลี่ยน Token หรือ Connection อีก / โฟกัสเฉพาะคุณภาพบอทและ Workflow" |
| 2 | ถามเรื่องโทเคนอีกหลังเจ้าของสั่งตัด | "ตัดเรื่อง โทเค็น ออกเลย" (ตอบรับและหยุดพูด) |
| 3 | ใช้ ID `goingbigwinn` และลิงก์ LINE เป็นผู้รับทดสอบ | ผู้รับทดสอบต้องเป็น User ID จริงขึ้นต้น U (ต่อมาเปลี่ยนช่องทางเป็น Telegram) |
| 4 | ตั้งค่าโมดูล HTTP GET ไม่ครบ (ขาด allowRedirects, shareCookies, requestCompressedContent) ทำให้จุด 2 ล้มรอบแรก | (ผู้ใช้ไม่ได้ติ แต่แก้แล้ว: ตอนนี้ครบและรันผ่าน) ต้องตั้งค่า 3 ตัวนี้ทุกครั้งที่ใช้ http:MakeRequest v4 |
| 5 | ใช้ข้อความตัวอย่าง "[ใส่ตัวเลข Chat ID ของคุณ]" ที่ผู้ใช้ยังไม่ได้แทนค่า ถือว่าได้รับค่าแล้ว (ไม่ได้ทำ ผมหยุดถามก่อน) | ต้องได้ตัวเลขจริง อย่าเดา (ได้มาแล้ว 6713674356) |

## 6. Decisions
| Decision | Why |
|---|---|
| บอทแบบ gate-based: รับ → ความจำ → หยุด → debounce → จัดประเภทรูป → กฎจบสนทนา → AI ตัดสินใจ JSON `{action: reply\|no_reply\|handover, intent, reply_text, reason, confidence}` → ส่ง → ส่งต่อ/บันทึก → เขียนประวัติ | เจ้าของอนุมัติแผน Q1–Q7 |
| ความจำเก็บใน Data Store `conv_state` ต่อ PSID (10 ข้อความ, pause_until, สถานะส่งต่อ, mid ล่าสุดของบอท, สวิตช์ราคาผันผวน) + `handover_log` ลบอัตโนมัติ 30 วัน เก็บข้อความ ชนิดรูป เวลาเท่านั้น ไม่เก็บ URL รูป/ID/เลขบัญชี | Q6 |
| สร้างซีนาริโอใหม่แบบปิดไว้ ซีนาริโอเก่า 9171015 ไม่แตะจนกว่าเจ้าของอนุมัติ | เจ้าของสั่ง |
| ช่องทางแจ้งพนักงานทดสอบ: Telegram บอท @Richygold_bot ส่งไป Chat ID 6713674356 | เจ้าของเปลี่ยนจาก LINE |
| ใช้แอป Meta เดิม (Richygold) ผูกเฉพาะเพจทดสอบเข้ากับ webhook ของ 9286091 | เจ้าของเลือก 2026-12-19 (ดูความเสี่ยงที่ section 12) |
| หยุดบอทชั่วคราวจนสาขาปิดของวัน (pause_until) พร้อมคำสั่งเรียกบอทกลับ (ต้องผ่านการทดสอบ echo ก่อน) | Q2 |
| ตอบ "แอดมินจะตอบกลับในเวลาทำการค่ะ" พร้อมเวลาเปิดจริง | Q3 |
| ลูกค้าปฏิเสธราคา: บอทเงียบ แจ้งพนักงานแบบไม่ด่วน | Q5 |
| ประโยคราคาทองผันผวน (บอทพูดเมื่อแอดมินเปิดโหมด): "ช่วงนี้ราคาทองผันผวนอยู่ค่ะ หากต้องการเช็กราคาหรือให้แอดมินช่วยดูเพิ่มเติม แจ้งไว้ได้เลยค่ะ" | เจ้าของอนุมัติ |
| ถามราคาหลังส่งรูป/รายละเอียด: "ได้รับข้อมูลเรียบร้อยค่ะ เรื่องราคาส่งต่อให้แอดมินตรวจสอบให้นะคะ" · ถามราคากว้างๆ: "เรื่องราคาส่งต่อให้แอดมินช่วยดูแลให้นะคะ หากมีรูปหรือทราบน้ำหนัก/ชนิดสินค้า สามารถส่งเพิ่มเติมไว้ให้แอดมินดูได้เลยค่ะ" | เจ้าของอนุมัติ |

## 7. Changed / rejected
- ผู้รับทดสอบ LINE (`goingbigwinn`, ลิงก์ line.me, แล้ว User ID ขึ้นต้น U) → Telegram Chat ID 6713674356 (เจ้าของสั่งเปลี่ยน)
- แอป Meta ตัวแยกสำหรับเพจทดสอบ → ใช้แอป Meta เดิม (Richygold) ผูกเฉพาะเพจทดสอบ (เจ้าของเลือก; **มีความเสี่ยง ดู section 12**)
- เอกสาร audit ฉบับแรก (มีหัวข้อโทเคน) → แผนฉบับสุดท้าย (ไม่มีโทเคน)
- ❌ บริการรับจำนำกลับมา (ร้านเลิกรับจำนำ) ใช้ "รับฝากขาย" และตั๋วจำนำเฉพาะซื้อ/ไถ่ถอน
- ❌ ฝัง API key/โทเคนในโมดูล HTTP แทนโมดูลที่ใช้ Connection (เจ้าของไม่ต้องการ)
- ❌ ส่งข้อความหา "เคิร์ท/Mia" แทนผู้ใช้ (ไม่มีช่องทาง ผู้ใช้ส่งเอง)

## 8. Data & facts (exact)
**ข้อมูลร้านที่ยืนยันแล้ว (เว็บ kairichy.com 2026-12-18)**
| สาขา | เวลาเปิด | โทร | แผนที่ |
|---|---|---|---|
| KAI RICHY Central Phuket Floresta (ชั้น 3 ตรงข้าม Boots) | 10:00–20:00 ทุกวัน | 093-415-9898 | https://maps.app.goo.gl/MbSLxKoVR9PvHVa8A?g_st=ic |
| RICHY GOLD ตลาดนาคา | 09:00–19:30 ทุกวัน | 082-974-4242 | https://maps.app.goo.gl/i1pFU2b1dgCZgCMR6?g_st=ic |

**ข้อมูลธุรกิจที่เจ้าของยืนยัน**
- X-Ray ตรวจโลหะไม่ทำลาย ทั้งสองสาขา: **ฟรี 3 ชิ้นแรก แล้วชิ้นละ 100 บาท** (ฐานการนับ ต่อลูกค้า/ต่อวัน/ต่อครั้งที่มา = รอเจ้าของตัดสิน เว็บยังไม่แก้)
- หลอมทองเฉพาะ RICHY GOLD ตลาดนาคา คิดค่าหลอมตามน้ำหนักจริง จ่ายเงินสดหรือโอนทันทีหลังตกลงราคา
- นาฬิกาที่เว็บรับซื้อ: ROLEX, PATEK PHILIPPE, AUDEMARS PIGUET, TAG HEUER · รับฝากขายต้องมีกล่องและเอกสาร + บัตรประชาชนตัวจริง (ฝั่งอังกฤษ: บัตรประชาชนหรือพาสปอร์ต) · Rolex ตามเว็บ (ชุดครบ/ไม่ครบรับได้)
- ตั๋วจำนำ: "รับพิจารณาซื้อตั๋วจำนำ และรับดำเนินการไถ่ถอนทั้งสองสาขา" · รับเทิร์นทั้งสองสาขา
- ข้อมูลที่ยังไม่ยืนยัน (บอทตอบ "ยังไม่ทราบ ส่งต่อพนักงาน"): หลอมต่อหน้าลูกค้า, เครื่องประดับ Cartier/Bvlgari/Van Cleef/Chanel/Tiffany, สาขาไหนตรวจของแท้ได้, ต้องนัดหมายไหม, ราคาต่างกันไหมระหว่างหลอม/ไม่หลอม

**Make**
- ซีนาริโอบอทจริง 9171015 (active, instant, แก้ล่าสุด 2026-12-15, โมดูล 14 watchMessages webhook `hook:facebook-messenger3`, 18 Router, 15 ai-tools:Ask v2, 16/17/19 http:MakeRequest) · ซีนาริโอ SEO 9272258 (active, รันถัดไป 2027-01-01 02:00)
- ซีนาริโอทดสอบ 9286091: `[TEST] ทดสอบบอท Messenger — ห้ามเปิดใช้งานจริง` (inactive) · Custom webhook id 4324868 URL `https://hook.eu1.make.com/0urnsdy7jjmal2ytnrhphi3zgut6aesi` (ยังเป็น trigger อยู่ ณ ตอนตรวจล่าสุด)
- Telegram connection id 14115702 (authorized, ok) บอท @Richygold_bot ผู้รับ Chat ID **6713674356** (แชตส่วนตัวของเจ้าของ)
- โมดูล watchMessages ไม่มีฟิลด์ is_echo/app_id ใน spec; ฟิลด์ที่มี: sender.id, recipient.id, timestamp, message{mid, text, reply_to.mid, quick_reply, attachments[type, payload.url/id/sticker_id/coordinates/product]}, referral; ใน 25 รันก่อนหน้าไม่มี echo เลย
- ตอนสร้าง webhook Messenger ต้องกรอก **Verify Token** เอง (ตั้งข้อความเอง แล้ววางตัวเดียวกันใน Meta) API สร้างแทนไม่ได้ (`autoCreatable: false`)
- Gemini: โมดูล `gemini-ai:generateDecision` รับ Image URL (HTTPS สาธารณะ ≤15 MB) หรือ Image file; `extractStructuredData` รับ file_uri · ต้องมี Connection ชนิด "Google Gemini AI" (ยังไม่พบในทีม) · `google-vertex-ai:createPromptWithImage` ต้อง GCS URI หรือข้อมูลไฟล์
- LINE: `line:sendPushMessages` ต้องใช้ User/Group/Room ID ขึ้นต้น U; `sendANotification` ผูก LINE Notify (น่าจะเลิก, ไม่ได้ตรวจ); ยังไม่มี Connection LINE (ตอนนี้ไม่ใช้)
- สภาพแวดล้อม Claude `kairichy-th` อนุญาตโฮสต์ `hook.eu1.make.com` แล้ว (เพิ่มเมื่อ 2026-12-18)

## 9. People, terms & names
- **People:** เจ้าของร้าน (ผู้ใช้, บัญชี Make ชื่อ Tossaporn) · "เคิร์ท" และ "Mia" = คนที่ผู้ใช้อาจฝากตั้งค่า (ไม่มีช่องทางให้ผมติดต่อ)
- **Terms & nicknames:** เมควัน = บอทแชต Facebook Messenger (ซีนาริโอ Make 9171015) · จุด 1 = echo (บอทเห็นข้อความพนักงานไหม) · จุด 2 = โมดูลอ่านรูปรับ URL จากเฟซบุ๊ก · จุด 3 = แจ้งพนักงาน (ตอนนี้ Telegram) · ข้อ 4 = รันทดสอบแบบสลับเปิดปิด · ข้อ 5 = เพิ่ม webhook Messenger และผูก Meta
- **Names in use:** `conv_state`, `handover_log` (Data Store ตามแผน), `telegram_test_chat_id`, `image_fetch_result`, `echo_result`, `notify_text`, โมดูลในซีนาริโอทดสอบ id 1,3,4,5,6,7,8,9 · PSID, `message_echoes`, `messages`

## 10. Work state
| Item | Status | Version / location | Notes |
|---|---|---|---|
| แผนฉบับสุดท้าย 11 หัวข้อ | draft รออนุมัติ | Claude Doc f3011612-6939-4357-af01-1e55cf0bfbc3 | ยังไม่แก้ตามผลทดสอบ (เจ้าของสั่งแก้ครั้งเดียวหลังได้ผล) |
| จุด 1 echo | โครงผ่านเฉพาะการจำลอง | Make 9286091 module 5 | ผลจริงต้องมาจากเพจทดสอบ |
| จุด 2 ดึงรูป | ผ่านกับ URL สาธารณะ | Make 9286091 รัน ce4c79ce…: status=200, type=image/png, size=5969 | ยังไม่ทดสอบ URL รูปเฟซบุ๊กจริง และยังไม่มี Gemini connection |
| จุด 3 แจ้งพนักงานทาง Telegram | **ผ่าน** | รัน 12702a38…: message_id 3 ถึง Chat ID 6713674356, เจ้าของเห็นข้อความแล้ว | ส่งไป 1 แชตเท่านั้น ข้อความตัวอย่าง `[TEST] ลูกค้า … ต้องการพนักงาน: …` |
| ซีนาริโอ 9286091 | inactive, trigger ยังเป็น Custom webhook | https://eu1.make.com (ทีม 3994999) | เจ้าของแจ้งว่าแทนที่โมดูลแรกเป็น Messenger Watch Messages แล้ว แต่ระบบยังเห็นเป็น Custom webhook (แก้ล่าสุด 2026-12-18T23:11:31Z) น่าจะยังไม่ได้กด Save |
| Router ใน 9286091 | ใช้ `{{1.test}}`, `{{1.image_url}}`, `{{1.sender_id}}`, `{{1.text}}` จาก Custom webhook | ต้องปรับให้ตรงฟิลด์ Messenger จริงหลังเปลี่ยน trigger | `message.attachments[].payload.url`, `message.text`, `sender.id` |
| สถานะซีนาริโอ | 9286091 inactive · 9272258 active · 9171015 active ไม่แตะ | ตรวจ 2026-12-18 | |

## 11. Next steps
1. **Next action:** ตรวจว่า 9286091 ถูกเซฟแล้วและโมดูลแรกเป็น Messenger Watch Messages (`scenario_get`) ถ้ายัง ให้เจ้าของกด Save ในหน้า Make แล้วค่อยไปต่อ
2. **ก่อนเจ้าของ Verify webhook ใน Meta:** ตรวจเงื่อนไข section 12 ข้อ 1 (แอป Meta เดิมอาจมี Callback URL ของบอทจริงอยู่) ให้เจ้าของยืนยันว่าไม่กระทบ 9171015 ก่อนกด Verify and Save
3. ในแอป Meta เดิม (Richygold): ผูกเฉพาะเพจทดสอบเข้ากับ webhook ของ 9286091 ติ๊ก `messages` และ `message_echoes` (เจ้าของทำเอง)
4. เจ้าของส่งข้อความ รูปภาพ และให้แอดมินตอบกลับจากกล่องข้อความเพจทดสอบ → ผมดูข้อมูลจริงด้วย `scenario_trigger_inspect` (จุด 1 echo, จุด 2 URL รูปเฟซบุ๊ก) แล้วปรับโมดูลถัดไปให้ตรงฟิลด์
5. ถ้าต้องรันโมดูลจริง: ขออนุมัติสลับเปิด 9286091 แทน 9272258 → รัน → ปิด 9286091 และเปิด 9272258 คืนทันที (ห้ามแตะ 9171015)
6. ทดสอบอ่านรูปด้วย Gemini เมื่อมี Connection ชนิด Google Gemini AI
7. สรุปผล 3 จุดเป็น PASS/WARNING/FAIL แล้วแก้แผนฉบับสุดท้ายครั้งเดียว (X-Ray ฟรี 3 ชิ้น และแยกกลุ่มแจ้งเตือนตามสาขา คง "รอเจ้าของตัดสิน") แล้วรออนุมัติ

## 12. Open questions ⚠️
- ⚠️ **ความเสี่ยงสำคัญ:** เจ้าของเลือก "ใช้แอป Meta เดิม + ผูกเฉพาะเพจทดสอบ" แต่ Callback URL ของ Messenger webhook ตั้งที่ระดับแอป ไม่ใช่ระดับเพจ ถ้าแอปเดิมมี Callback URL ชี้ไป webhook ของ 9171015 อยู่ การวาง Callback URL ของ 9286091 แทนอาจทำให้ข้อความของเพจจริงเข้า webhook ทดสอบและบอทจริงเงียบทันที (ผมเตือนไว้แล้วในแชตก่อนหน้า เจ้าของยังเลือกทางนี้) ต้องให้เจ้าของยืนยันก่อนกด Verify and Save ว่า (ก) แอปเดิมตั้งค่าเป็นยังไง (ข) ทางเลือกที่ไม่กระทบเพจจริงคือแอปแยก/ถ้าจะใช้แอปเดิมต้องมั่นใจว่าไม่เปลี่ยน Callback URL ที่บอทจริงใช้อยู่ ผมไม่ได้ตัดสินแทนเจ้าของ
- 9286091 ถูกเซฟด้วย trigger Messenger หรือยัง (ตรวจล่าสุดยังเป็น Custom webhook)
- Connection ชนิด Google Gemini AI ยังไม่มีในทีม 3994999 (ใช้ทดสอบอ่านรูป)
- นับ X-Ray ฟรี 3 ชิ้น: ตัดสินแล้ว 2026-12-19 = นับต่อลูกค้า 1 คน
- กลุ่มแจ้งเตือน: ตัดสินแล้ว 2026-12-19 = Telegram กลุ่มกลางกลุ่มเดียว

## 13. Re-attach checklist
- [ ] handoff-messenger-bot-test.md (ไฟล์นี้): บริบททั้งหมด
- [ ] เข้าถึง Claude Doc แผนฉบับสุดท้าย (f3011612-6939-4357-af01-1e55cf0bfbc3) ได้จากบัญชีเดิม: ใช้แก้แผนหลังได้ผลทดสอบ
- [ ] ไม่ต้องแนบโทเคนหรือรหัสลับใดๆ (secret removed: ไม่เคยบันทึกในไฟล์นี้; ถ้าต้องใช้ Connection ให้ทำผ่านลิงก์ของ Make เท่านั้น)

---
<sub>Audit: 13/13 sections · 9 rules · 5 corrections · 40+ data points · secrets removed: yes (Telegram/Page tokens not recorded; random verify string not recorded) · generated by active-memory</sub>
