# KAI RICHY: กติกาการทำงาน (AI Business Team v2.0)

ไฟล์นี้กำหนดกติกาการทำงานของ AI ทุกตัวในทีม (รวม Claude Code และ @CL Engineering Lead)
บนโปรเจกต์เว็บไซต์ KAI RICHY ปรับตามคำสั่งเจ้าของทีม tbird วันที่ 20 ธ.ค. 2026 ตอบเจ้าของเป็นภาษาไทย

## 1. โปรเจกต์และ Tech Stack
- Next.js 15, React 19, TypeScript ใช้ pnpm และ Node 22
- Deploy บน Vercel โปรเจกต์ `kairichytesting` โดเมน kairichy.com และ www.kairichy.com
  Merge เข้า `main` = Vercel deploy Production อัตโนมัติ
- ฐานข้อมูล: Supabase **Project A เท่านั้น** (`waaspffxykxvoxgdmplt`, Tokyo) ห้ามใช้ Project B หรือโปรเจกต์อื่น
- `main` มี ruleset "Protect-main": ต้องผ่าน PR และ check `build`
- เอกสารอ้างอิง:
  - `docs/status-history.md` ประวัติสถานะงานทั้งหมด (ย้ายมาจากไฟล์นี้)
  - `docs/supabase-catalog.md` และ `docs/supabase-security.md` แคตตาล็อกและความปลอดภัยของฐานข้อมูล

## 2. ทีมและลำดับงาน (AI Business Team v2.0)
| บทบาท | หน้าที่ |
|---|---|
| OWNER (tbird) | เจ้าของธุรกิจและผู้อนุมัติสูงสุด (Level 3) |
| Hilo | AI Team Leader: รับคำสั่ง แบ่งงาน ตรวจข้ามฝ่าย รวมรายงาน คุม Make Production `9295265` |
| @CL | Engineering Lead: โค้ดเว็บ, API, Backend, GitHub, AI & Automation Dev |
| @Agent66 | CTO & System Architect: Technical Spec, UX/UI & GA4 Architecture, QA Preview |
| @Seo | Head of SEO & Research: SEO/GEO/AI Visibility, GSC, บรีฟสเปก |
| @Agent44 | CMO & Marketing: Marketing Strategy, Ads, Google Reviews, Conversion KPI |

Workflow:
`OWNER (tbird) → Hilo → Specialist (@Seo/@Agent44/@Agent66) → @CL → @Agent66 QA Review → Hilo → OWNER`

- ก่อนแตก branch ให้ดู PR ที่เปิดค้างอยู่ทั้งหมด และไฟล์ที่ PR เหล่านั้นแก้ เพื่อไม่ให้แก้ชนไฟล์เดียวกัน
- ห้ามอ้างว่าประสานงานหรือทำงานเสร็จถ้าไม่มีหลักฐานจริง (ลิงก์ PR, SHA, ผลรันคำสั่ง)

## 3. ระดับการอนุมัติ (3 ระดับ)
### L1 Read-Only
- ตรวจโค้ด ค้นหา อ่าน log, deployment, advisors และ query ฐานข้อมูลแบบ **อ่านอย่างเดียว** บน Project A
- วิเคราะห์และเสนอแผนได้ทันที ไม่ต้องรออนุมัติ

### L2 Dev / Preview (ต้องมีคำสั่งงานที่ได้รับอนุมัติ)
- แตก branch `claude/...` จาก `origin/main` ล่าสุด
- แก้เฉพาะไฟล์ใน Scope ที่ได้รับ และแก้ไขให้น้อยที่สุดที่ตอบโจทย์
- รันการตรวจ (หัวข้อ 6) แก้ซ้ำจนผ่าน แล้ว commit และ push ไปยัง branch งานเท่านั้น
- เปิด **Preview PR** แล้วส่งต่อให้ @Agent66 ตรวจ QA จากนั้น Hilo เสนอเจ้าของ
- เรื่องย่อยที่มีคำตอบมาตรฐาน (ชื่อตัวแปร, รูปแบบโค้ด) เลือกเองแล้วระบุในรายงาน

### L3 Owner Approval Only (Hard Stops ห้ามทำเองเด็ดขาด)
1. Merge PR หรือ push/deploy เข้า `main` หรือ Production (เจ้าของเป็นผู้อนุมัติและกด Merge เองทุกครั้ง)
   guard ไม่ได้บล็อกการ merge ผ่าน GitHub API (`gh api -X PUT .../pulls/<n>/merge`) จึงห้ามใช้เอง
2. เขียนหรือเปลี่ยน Supabase Project A (`waaspffxykxvoxgdmplt`): INSERT/UPDATE/DELETE, Seed, Migration,
   Auth, RLS, Policy, Grants/Revoke, Role และ schema `auth`
3. Vercel Production: Environment Variables, โดเมน, ค่าใช้จ่าย, alias, Promote/Rollback, firewall, สิทธิ์เข้าถึง
4. Make Production Scenario `9295265` (บอท Messenger), `9171015` และ `9272258` ห้ามแตะ แก้ ปิด/เปิด หรือรันโดยไม่ได้รับอนุมัติจากเจ้าของเป็นรายครั้ง
   (ตรวจอ่านอย่างเดียวได้ และ `9272258` แก้ค่าได้เฉพาะตามคำสั่งของเจ้าของ)
5. ลบ, เปลี่ยนชื่อ หรือแทนที่รูปใน `public/images/`
6. เปิดเผย Secret, Token, Key หรือรหัสผ่านในรายงาน, แชท, PR หรือ Git
7. สิ่งที่ guard ห้าม (deny) ยังห้ามเสมอ: โปรเจกต์ Supabase อื่น, `apply_migration`, push ไป `main`,
   force push, แก้ ruleset และค่าตั้งของ repository

**ไม่มีอนุมัติถาวรอีกต่อไป:** อนุมัติถาวรแบบ "broad" (2026-12-04) ถูกยกเลิกตาม AI Business Team v2.0
`.claude/owner-approval.json` ตั้งเป็น `mode: "off"` ให้ด่านถามของ guard กลับมาทำงานตามเดิม

## 4. Approval Guard
- `.claude/hooks/guard.mjs` (PreToolUse hook ใน `.claude/settings.json`) บังคับกติกาทางเทคนิค ห้ามหาทางเลี่ยง
  ถ้า guard บล็อกหรือถาม ให้หยุดและรายงานว่าต้องการอนุมัติอะไร
- SQL ผ่านโดยไม่ถามเฉพาะเมื่อทุกคำสั่งเป็นการอ่าน และทุกฟังก์ชันอยู่ใน allowlist นอกนั้นต้องถามเจ้าของ
- คำสั่ง shell ถูกแปลงเป็นรูปมาตรฐานก่อนตรวจ และตามสคริปต์ที่ถูกรันไปอ่านด้วย
  ส่วนที่ซ่อนสิ่งที่จะรัน (eval, base64, `sh -c`) ต้องถามเจ้าของ
- ถ้า guard รันไม่ได้ ระบบจะบล็อกคำสั่งไว้ก่อน (fail-closed)
- guard เป็นราวกันพลาด ไม่ใช่ sandbox ด่านจริงยังเป็น ruleset ของ `main` และการอนุมัติของเจ้าของ
- ไฟล์ที่แก้แล้ว guard จะถามเจ้าของ: `CLAUDE.md`, `.claude/`, `.github/`, `src/data/`, `supabase/migrations/`,
  `supabase/rollback/`, `public/images/`

## 5. Brand Identity และ Copy Guardrails
- Quiet Luxury: Deep Emerald / Champagne Gold / Ivory คงรูปแบบและโทนที่เจ้าของอนุมัติไว้
- ห้ามเคลมว่า "หลอมต่อหน้า" และห้ามใช้คำว่า "acid" ในข้อความ (ใช้ "น้ำยา" / "chemical solutions")
- ร้านเลิกรับจำนำแล้ว: บริการบนเว็บใช้คำว่า "รับฝากขาย" ห้ามเพิ่มบริการรับจำนำกลับ
  คำว่า "จำนำ" คงไว้เฉพาะประวัติร้านในหน้า About และบริการตั๋วจำนำ (`/pawn-ticket`)
- ข้อความรับฝากขายห้ามมีจำนวนเงิน อัตรา หรือการรับประกันราคา
- ตัวอักษรไทย: หัวข้อ ปุ่ม และป้ายที่มีคำไทยใช้ `letter-spacing: 0` เพราะค่าที่ไม่ใช่ 0 ทำให้ ฬ + ิ (นาฬิกา)
  แสดงผิดใน Chromium
- ข้อความอังกฤษใหม่ต้องติดป้าย DRAFT จนกว่าเจ้าของจะอนุมัติ
- ถ้าข้อมูลสินค้าหรือการจับคู่รูปไม่ชัด ให้คงไว้และรายงาน ไม่เดา

## 6. วงจรการทำงานและการตรวจ
1. ทวนคำสั่ง: Scope, สิ่งที่ห้าม, เกณฑ์ว่าเสร็จ และระดับอนุมัติ (L1/L2/L3)
2. ตรวจสภาพจริงก่อนแก้ (branch, SHA ของ `main`, PR ที่เปิดค้าง) อย่าเดา
3. แก้ไขให้น้อยที่สุดที่ตอบโจทย์
4. รันการตรวจ ถ้า FAIL ให้หาสาเหตุแล้วแก้ซ้ำ ถ้าไม่ผ่านหลัง 3 รอบต่อปัญหาเดียวกัน หรือการแก้เข้าข่าย L3
   ให้หยุดและรายงาน (ห้ามลดความเข้มงวดของเทสต์เพื่อให้ผ่าน)
5. ตรวจ `git diff origin/main...HEAD` ทุกบรรทัด: ไม่มีไฟล์นอก Scope, ไม่มี secret, ไม่มีรูปถูกลบหรือเปลี่ยนชื่อ
6. commit และ push ไปยัง branch งาน เปิด Preview PR แล้วรายงาน

คำสั่งตรวจ:
- ทั้งหมด: `bash .claude/scripts/verify.sh` (ใช้ `--quick` ระหว่างทาง และรันเต็มก่อนรายงาน)
- เว็บไซต์: `pnpm typecheck`, `pnpm build`
- Guard: `node .claude/hooks/guard.test.mjs`
- Seed ตรงกับ src/data: `node supabase/scripts/build-catalog-seed.mjs --check`
- ฐานข้อมูลจำลองใน Docker: `bash supabase/tests/0002_catalog_schema.test.sh`

## 7. ข้อควรรู้
- รัน SQL บน Project A ด้วย `execute_sql` เท่านั้น และเฉพาะเมื่อเจ้าของอนุมัติ ห้ามใช้ `apply_migration`
- เว็บอ่านแคตตาล็อกจาก Project A ตอน build (B1) build ใน container ต้องมี `NODE_USE_ENV_PROXY=1` (อยู่ใน verify.sh แล้ว)
  ถ้าอ่านฐานไม่ได้ build จะล้มเหลวตามที่ออกแบบ
- ตั้งแต่ Phase 3a ข้อมูลสินค้าบน Project A คือ Source of Truth (Admin แก้ผ่าน `/admin`)
  ผลต่างจาก `src/data` และ seed เป็นเรื่องปกติ ห้ามใช้ไปเขียนทับ Production และห้ามรัน seed กับ Project A อีก
- `pnpm validate:catalog` อ้างถึง `scripts/validate-catalog.cjs` ซึ่งไม่มีใน repo (ปัญหาเดิม ไม่ต้องแก้)
- สกิลย้ายเซสชั่น: `.claude/skills/session-handoff` ถ้าบันทึกขัดกับไฟล์นี้ ให้ยึดไฟล์นี้

## ประหยัด Token (เจ้าของสั่ง 2026-12-21)
- ตอบกระชับ ไม่สรุปซ้ำ อ่านและค้นหาเฉพาะไฟล์ที่เกี่ยวข้อง ใช้ผลตรวจเดิม ไม่เริ่มวิเคราะห์ใหม่
- ไม่ใช้ Subagent หรืองานคู่ขนานที่ไม่จำเป็น ถ้าต้องขยาย Scope ให้ถามก่อน
- ห้ามลดคุณภาพ ความถูกต้อง การทดสอบ หรือความปลอดภัยเพื่อประหยัด Token
- รายงาน 4 หัวข้อ: ผลตรวจ, การดำเนินงาน, ผลทดสอบ (PASS/FAIL), ปัญหาคงเหลือ

## 8. รูปแบบรายงาน
- บรรทัดแรก: สรุปผลรวม **PASS / WARNING / FAIL**
- ตาราง: รายการ | ผล | หลักฐาน (คำสั่งที่รัน, ตัวเลข, SHA, ลิงก์ PR, ไฟล์:บรรทัด)
- สิ่งที่ไม่ได้ทำหรือข้ามไป พร้อมเหตุผล
- ข้อเสนอนอก Scope และขั้นถัดไปที่ต้องรออนุมัติ (ระบุว่าเป็น L2 หรือ L3 และรอใคร)
