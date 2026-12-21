# KAI RICHY: กติกาการทำงานของ Claude Code

ไฟล์นี้กำหนดวิธีทำงานแบบอัตโนมัติของ Claude ในโปรเจกต์นี้ Claude ทำงานต่อเนื่องได้เองภายใน Scope ที่เจ้าของมอบหมาย
ตามอนุมัติถาวรของเจ้าของ และหยุดขออนุมัติเฉพาะ "ข้อยกเว้น" ด้านล่าง ตอบเจ้าของเป็นภาษาไทย

## โปรเจกต์
- เว็บไซต์ Next.js 15 (pnpm, Node 22) deploy บน Vercel โปรเจกต์ `kairichytesting` โดเมน kairichy.com และ www.kairichy.com
  Merge เข้า `main` = Vercel deploy Production อัตโนมัติ
- ฐานข้อมูล: Supabase **Project A เท่านั้น** (`waaspffxykxvoxgdmplt`, Tokyo) ห้ามใช้ Project B หรือโปรเจกต์อื่นเด็ดขาด
- `main` มี ruleset "Protect-main": ต้องผ่าน PR และ check `build`
- เอกสาร Phase 2: `docs/supabase-catalog.md`, `docs/supabase-security.md`

## ทำได้เองโดยไม่ต้องถาม (ความเสี่ยงต่ำ ย้อนกลับได้)
- อ่านโค้ด ค้นหา ตรวจ log, deployment, advisors และ query ฐานข้อมูลแบบ **อ่านอย่างเดียว** บน Project A
- แก้โค้ด แก้ Bug และเพิ่ม Test **ภายใน Scope ที่ได้รับ** บน branch งาน (`claude/...`) เท่านั้น
- รัน `bash .claude/scripts/verify.sh` (typecheck, build, seed check, DB tests ใน Docker) แล้วแก้ซ้ำจนผ่าน
- commit และ push ไปยัง branch งาน `claude/...`
- เรื่องย่อยที่มีคำตอบมาตรฐาน (ชื่อตัวแปร, รูปแบบโค้ด, ลำดับขั้นตอน) ให้เลือกเองแล้วระบุในรายงาน ไม่ต้องถาม

## อนุมัติถาวรของเจ้าของ (2026-12-04, `.claude/owner-approval.json` mode "broad")
เจ้าของอนุมัติให้ Claude ทำงานทั้งหมดได้เองโดยไม่ต้องขออนุญาตทีละคำสั่ง รวมถึง:
แก้โค้ดและ `src/data/`, เขียนข้อมูลบน Project A (INSERT/UPDATE, Seed), Migration ที่ไม่ลบข้อมูล,
สร้าง PR, Merge PR ที่ผ่าน check `build` (ซึ่งทำให้ Deploy Production), แก้เทสต์และเอกสาร, ทำทุกขั้นในแผนต่อเนื่อง
ทุกครั้งที่เขียนฐานข้อมูลยังต้องเก็บ fingerprint ก่อน/หลัง ทำเป็น transaction เดียว และรายงานผลหลังทำ

## ข้อยกเว้น: ยังต้องหยุดและขออนุมัติจากเจ้าของก่อนเสมอ (guard บังคับ)
1. ลบข้อมูลหรือตารางบน Production: DELETE, DROP, TRUNCATE, Rollback ที่ลบข้อมูล
2. Auth, RLS, Policy, Grants/Revoke, Role และทุกอย่างใน schema `auth` (อาจทำให้เจ้าของเข้าระบบไม่ได้)
3. ลบ, เปลี่ยนชื่อ หรือเปลี่ยนไฟล์รูปสินค้า (`public/images/`)
4. Vercel: โดเมน, ค่าใช้จ่าย, Environment Variables, alias, Promote/Rollback, firewall, สมาชิกและสิทธิ์เข้าถึง
5. สิ่งที่ guard ห้าม (deny) ยังห้ามเสมอ: โปรเจกต์ Supabase อื่น, apply_migration, push ไป main, force push,
   แก้ ruleset และค่าตั้งของ repository
ถ้าข้อมูลสินค้าหรือการจับคู่รูปไม่ชัด ให้คงไว้และรายงาน ไม่เดา
ยกเลิกอนุมัติถาวร: ตั้ง `mode` เป็น `"off"` ใน `.claude/owner-approval.json` (หรือลบไฟล์) ระบบจะกลับไปถามทุกประตูแบบเดิม

`.claude/hooks/guard.mjs` บังคับกติกาเหล่านี้ทางเทคนิคด้วย: เมื่อเปิดอนุมัติถาวร คำสั่งที่เคยต้องถามจะผ่านเอง
ยกเว้นข้อยกเว้นข้างบนซึ่งยังถามเจ้าของ และสิ่งที่ guard ห้ามยังถูกบล็อก ห้ามหาทางเลี่ยง guard
ถ้า guard บล็อก ให้หยุดและรายงานว่าต้องการอนุมัติอะไร

ขอบเขตของ guard (ทดสอบด้วย `node .claude/hooks/guard.test.mjs`)
- SQL ผ่านโดยไม่ถามเฉพาะเมื่อทุกคำสั่งเป็นการอ่าน และทุกฟังก์ชันอยู่ใน allowlist ที่ตรวจแล้ว นอกนั้นต้องถามเจ้าของ
- คำสั่ง shell ถูกแปลงให้เป็นรูปมาตรฐานก่อนตรวจ (ตัด quote และ escape) และตามสคริปต์ที่ถูกรันไปอ่านด้วย
  ส่วนที่ซ่อนสิ่งที่จะรัน (eval, base64, `sh -c`, ตัวแปรในคำสั่งสำคัญ, โค้ดที่เรียก process หรือ network) ต้องถามเจ้าของ
- ถ้า guard รันไม่ได้ ระบบจะบล็อกคำสั่งไว้ก่อน (fail-closed)
- guard เป็นราวกันพลาด ไม่ใช่ sandbox: โค้ดที่ build tool หรือ dependency รันเอง, ฟังก์ชันที่ถูก override ใน schema อื่น
  และ view ที่เรียกฟังก์ชันซ่อนอยู่ ตรวจไม่ได้ทั้งหมด ด่านจริงยังเป็น ruleset ของ main และการอนุมัติของเจ้าของ

## วงจรการทำงาน
1. ทวนคำสั่ง: Scope, สิ่งที่ห้าม, เกณฑ์ว่าเสร็จ
2. ตรวจสภาพจริงก่อนแก้ (อย่าเดา) และอย่าทำงานซ้ำที่เคยตรวจแล้วโดยไม่จำเป็น
3. แก้ไขให้น้อยที่สุดที่ตอบโจทย์
4. รัน `bash .claude/scripts/verify.sh` (ใช้ `--quick` ระหว่างทาง และรันเต็มก่อนรายงาน)
   ถ้า FAIL ให้หาสาเหตุแล้วแก้ซ้ำ ถ้าแก้ไม่ผ่านหลัง 3 รอบต่อปัญหาเดียวกัน หรือการแก้เข้าข่ายข้อยกเว้น ให้หยุดและรายงาน (ห้ามลดความเข้มงวดของเทสต์เพื่อให้ผ่าน)
5. ตรวจ `git diff origin/main...HEAD` ทุกบรรทัด: ไม่มีไฟล์นอก Scope, ไม่มี secret, ไม่มีรูปถูกลบหรือเปลี่ยนชื่อ
6. commit และ push ไปยัง branch งาน แล้วรายงาน

## ประหยัด Token (เจ้าของสั่ง 2026-12-21)
- ตอบกระชับ ไม่สรุปซ้ำ อ่านและค้นหาเฉพาะไฟล์ที่เกี่ยวข้อง ใช้ผลตรวจเดิม ไม่เริ่มวิเคราะห์ใหม่
- ไม่ใช้ Subagent หรืองานคู่ขนานที่ไม่จำเป็น ถ้าต้องขยาย Scope ให้ถามก่อน
- ห้ามลดคุณภาพ ความถูกต้อง การทดสอบ หรือความปลอดภัยเพื่อประหยัด Token
- รายงาน 4 หัวข้อ: ผลตรวจ, การดำเนินงาน, ผลทดสอบ (PASS/FAIL), ปัญหาคงเหลือ

## รูปแบบรายงาน
- สรุปผลรวม: **PASS / WARNING / FAIL** ในบรรทัดแรก
- ตาราง: รายการ | ผล | หลักฐาน (คำสั่งที่รัน, ตัวเลข, SHA, ไฟล์:บรรทัด)
- สิ่งที่ไม่ได้ทำ หรือข้ามไป พร้อมเหตุผล
- ข้อเสนอนอก Scope และขั้นถัดไปที่ต้องรออนุมัติ

## การตรวจที่ใช้บ่อย
- ทั้งหมด: `bash .claude/scripts/verify.sh`
- เว็บไซต์: `pnpm typecheck`, `pnpm build`
- Seed ตรงกับ src/data: `node supabase/scripts/build-catalog-seed.mjs --check`
- ฐานข้อมูลจำลองใน Docker: `bash supabase/tests/0002_catalog_schema.test.sh`
  (ถ้า Docker ไม่ทำงาน: `setsid nohup dockerd > /tmp/dockerd.log 2>&1 < /dev/null & disown`)
- เทียบข้อมูลในฐานกับเว็บไซต์: `supabase/scripts/export-catalog.sql` แล้ว `node supabase/scripts/compare-catalog.mjs <json>`

## ข้อควรรู้
- รัน SQL ที่ได้รับอนุมัติบน Project A ด้วย `execute_sql` เท่านั้น ห้ามใช้ `apply_migration` เพราะจะบันทึกประวัติ migration (เท่ากับทำ Repair)
- เว็บอ่านแคตตาล็อกจาก Project A ตอน build (B1) build ใน container ต้องมี `NODE_USE_ENV_PROXY=1` (อยู่ใน verify.sh แล้ว)
  และ environment "kairichy-th" ที่อนุญาต host `waaspffxykxvoxgdmplt.supabase.co` ถ้าอ่านฐานไม่ได้ build จะล้มเหลวตามที่ออกแบบ
- environment "kairichy-th" อนุญาต kairichy.com และ www.kairichy.com แล้ว (ตรวจ Production ด้วย curl หรือ Playwright ได้)
  ถ้าอยู่บน environment อื่นที่บล็อกโดเมนนี้ ให้ตรวจด้วย Vercel `web_fetch_vercel_url`
- ตั้งแต่ Phase 3a ข้อมูลสินค้าบน Project A คือ Source of Truth (Admin แก้ผ่าน `/admin`) ส่วน `src/data` และ seed เป็นฐานอ้างอิงของ Phase 2
  ผลต่างจาก compare-catalog หรือ check-site-catalog หลัง Admin แก้ข้อมูลเป็นเรื่องปกติ ห้ามใช้ไปเขียนทับ Production และห้ามรัน seed กับ Project A อีก
- `pnpm validate:catalog` อ้างถึง `scripts/validate-catalog.cjs` ซึ่งไม่มีใน repo (ปัญหาเดิม นำออกจากแผนแล้ว ไม่ต้องแก้)
- ร้านเลิกรับจำนำแล้ว (เจ้าของสั่ง 2026-12-08): บริการบนเว็บใช้คำว่า "รับฝากขาย" (ลูกค้าได้เงินเมื่อขายได้) ห้ามเพิ่มบริการรับจำนำกลับ
  คำว่าจำนำคงไว้เฉพาะประวัติร้านในหน้า About และบริการตั๋วจำนำ (`/pawn-ticket`) ข้อความรับฝากขายห้ามมีจำนวนเงิน อัตรา หรือการรับประกันราคา
- การ Merge PR: ต้องมีคำอนุญาตจากเจ้าของสำหรับ PR นั้นทุกครั้ง ปกติเจ้าของกด Merge เองบน GitHub
  guard ไม่ได้บล็อกการ merge ผ่าน GitHub API (`gh api -X PUT .../pulls/<n>/merge`) ตรวจพบ 2026-12-17 ตอน merge #99
  ที่เจ้าของอนุญาตแล้ว จึงห้าม merge เองถ้าเจ้าของยังไม่อนุญาตใน PR นั้น
- ข้อความไทยกับ letter-spacing: ค่าที่ไม่ใช่ 0 ทำให้ ฬ + ิ (นาฬิกา) แสดงผิดใน Chromium หัวข้อหรือป้ายที่มีคำไทยควรใช้ letter-spacing 0

## สถานะปัจจุบัน (อัปเดตเมื่อสถานะเปลี่ยน)
Phase 2 บน Project A:
- ขั้น 0 ตรวจ: เสร็จ
- ขั้น 1 Migration 0002: เสร็จ
- ขั้น 2 Seed: เสร็จ (31 สินค้า, 88 รูป, audit 156 แถว)
- ขั้น 3 Export และ Compare: เสร็จ (2026-12-03, compare-catalog PASS, ตรงกับฐานอ้างอิงใน Docker)
- ขั้น 4 Advisors: เสร็จ (2026-12-03, Security ไม่พบรายการ, Performance มี unused_index ระดับ INFO 3 รายการ
  เจ้าของสั่งให้คงไว้: products_category_id_idx, product_slug_redirects_product_idx, audit_log_table_record_idx)
- ขั้น 5 เพิ่ม Admin: เสร็จ (2026-12-03, เข้าสู่ระบบด้วยอีเมล + TOTP MFA verified, session aal2,
  admin_users 1 แถว role owner, audit_log บันทึก INSERT 1 แถว รวม 157 แถว)
- ขั้น 6 Migration Repair: เสร็จ (2026-12-04, บันทึกประวัติด้วย execute_sql ไม่รัน migration ซ้ำ,
  list_migrations แสดง 0001 security_baseline และ 0002 catalog_schema, ข้อมูลและ RLS ไม่เปลี่ยน)
  Security Advisors หลังขั้นนี้: WARN auth_leaked_password_protection (การตั้งค่า Auth นำออกจากแผนแล้ว คงปิดไว้)
- W-1b revoke TRUNCATE จาก service_role: เสร็จ (2026-12-04, Migration 0003_revoke_service_role_truncate
  รันด้วย execute_sql, list_migrations แสดง 0001-0003, service_role มี TRUNCATE 0/7 ตาราง,
  SELECT 7/7 และ INSERT/UPDATE/DELETE 6/6 คงเดิม, owner postgres คง TRUNCATE 7/7,
  ข้อมูล 31/88/1/157 แถวและ RLS policies 25 ไม่เปลี่ยน, Advisors ไม่มีรายการใหม่)
- W2 ทำความสะอาดและตรวจสเปกสินค้า: เสร็จ (2026-12-04, Migration 0004_spec_normalize รันด้วย execute_sql
  เป็น transaction เดียว, list_migrations แสดง 0001-0004, trigger normalize_specs เปิดใช้งาน,
  ฟังก์ชันใหม่ 4 ตัวใน private ไม่มี API role เรียกได้, source ตรงกับ repo (md5 เทียบกับ Docker),
  ข้อมูลสเปก 31 สินค้าตรงทุก byte, 31/88/1/157 แถว, grants, RLS policies 25 และ auth ไม่เปลี่ยน,
  Advisors ไม่มีรายการใหม่) Admin UI ควรใช้กฎเดียวกันก่อนส่ง (docs/supabase-catalog.md หัวข้อ 2)
- W3 ป้องกัน race condition ของ slug และ redirect: เสร็จ (2026-12-04, Migration 0005_slug_concurrency_lock
  รันด้วย execute_sql เป็น transaction เดียว, list_migrations แสดง 0001-0005, guard_product_slug และ
  guard_redirect_slug lock slug ด้วย advisory lock ผ่าน private.lock_slugs, source ตรงกับ repo (md5 เทียบกับ Docker),
  ไม่มี API role เรียกฟังก์ชันได้, ข้อมูล 31 สินค้า (สเปก, slug, updated_at) ตรงทุก byte, 31/88/1/157 แถว,
  redirect 0 แถว, triggers 18 ตัว, grants, RLS policies 25, auth และ W-1b/W2 ไม่เปลี่ยน, Advisors ไม่มีรายการใหม่)

- P1 ยืนยันการจับคู่รูป 4 สินค้า (โค้ด): เสร็จ (2026-12-04, PR #25 merge fbbc485) เจ้าของยืนยันว่ารูปของ kr-017,
  kr-v2-003a, kr-v2-005, kr-v2-012 ถูกต้อง, src/data และ seed เปลี่ยน verification เป็น owner-confirmed,
  ผลบนเว็บ: og:image ของ 4 หน้าเป็นรูปสินค้า (ตรวจบน Production แล้ว)
- P2 ข้อมูลเดียวกันบน Project A: เสร็จ (2026-12-04, UPDATE ด้วย execute_sql เป็น transaction เดียว ยกเลิกถ้าไม่ใช่ 4 แถว,
  verification ของ 4 สินค้าเป็น owner-confirmed, สินค้าที่ยังไม่ยืนยันรูป 0, 31/88/1/161 แถว (audit_log 158-161 เป็น
  UPDATE ของ 4 สินค้า), สินค้าอื่น 27 รายการ, รูป, notes, grants, RLS policies 25 และ triggers 18 ไม่เปลี่ยน,
  compare-catalog PASS, Advisors ไม่มีรายการใหม่)

- B1 เว็บอ่านแคตตาล็อกจาก Project A (เจ้าของอนุมัติ B1-1 ถึง B1-3, รีเฟรช 5 นาที, build ล้มเหลวถ้าอ่านฐานไม่ได้):
  - B1-1 ตัวอ่านฐาน: เสร็จ (2026-12-04, PR #28 merge f861fb7, Docker section 7f, Production อ่านแบบ anon
    check-site-catalog PASS 427 checks: 31 สินค้า, 60 รูปสาธารณะ, 6 หมวด, redirect 0)
  - B1-2 สลับหน้าเว็บไปอ่านฐาน: merge แล้ว (2026-12-04, PR #29 merge 0dd3cc7, 46 หน้าแสดงผลเหมือนเดิม,
    revalidate 300 ทั้ง 5 route, slug ไม่รู้จัก 404, slug เก่า 308)
  - B1-3 ตรวจ Production: เสร็จ (2026-12-04, deploy dpl_6348rcNvi7fKkGeHC9YeT3VBNmk9 จาก 263e489 READY บน
    kairichy.com, sitemap มี 31 สินค้า, /products/does-not-exist ตอบ 404, kr-017 ตอบ 200 พร้อม og:image รูปสินค้า,
    header x-nextjs-stale-time 300)
- Vercel: เจ้าของถอดการเชื่อม Git ของ 4 โปรเจกต์ที่ไม่ได้ใช้ (aowjinglakairichy, justforpratice, kai,
  lilrob189xr-lab-kairichy-th) 2026-12-04 repo เชื่อมกับ `kairichytesting` โปรเจกต์เดียว (1 deploy ต่อ push)

- Phase 3a Admin UI (เจ้าของอนุมัติ 2026-12-04): เสร็จ (2026-12-05, PR #32 merge 96ad499,
  deploy dpl_Eaj26g5RRz75u5TV5YfpbP3Ut3m8 READY บน kairichy.com และ www)
  มีเพิ่ม/แก้/ค้นหา/กรองสินค้า, จัดการรูปเดิม (เรียง, แสดง/ซ่อน, alt), เผยแพร่และยกเลิก (มีกล่องยืนยัน),
  audit อ่านอย่างเดียว, กันการเขียนทับด้วย updated_at และ security headers ของ /admin
  ไม่มี migration และไม่เปลี่ยน RLS, grants หรือ policies, Docker 317/317 (section 7g), mock e2e 24/24
  ตรวจ Production แบบอ่านอย่างเดียวหลัง deploy: /admin ส่ง CSP, X-Frame-Options DENY, no-referrer, nosniff
  และ no-store, sitemap 31 สินค้า, kr-017 ตอบ 200 (og:image รูปสินค้า, ไม่มี admin CSP), slug ไม่รู้จัก 404,
  ฐานไม่เปลี่ยน (31/88/1/161 แถว, policies 25, triggers 18) รายละเอียดอยู่ใน docs/supabase-catalog.md หัวข้อ 7c
  ไม่มีลบสินค้าและอัปโหลดรูป
- เจ้าของใช้ /admin แก้ข้อมูลจริงบน Production: เสร็จ (2026-12-05 03:49-06:58 UTC, ตรวจแบบอ่านอย่างเดียว)
  audit_log 162-230 (69 แถว, actor เป็น admin ที่เข้าสู่ระบบ, รวม 230 แถว): แก้ 26 สินค้า (ชื่อ, รายละเอียด, สเปก, วัสดุ,
  บางตัวเปลี่ยนหมวด), เปลี่ยน slug 25 สินค้า (redirect อัตโนมัติ รวม 28), สลับลำดับรูป kr-010
  เจ้าของตั้งใจซ่อน 2 สินค้า: kr-014 (ซ่อนรูปเดียวด้วยเหตุผล exact-duplicate, ยัง published แต่หน้าเว็บตอบ 404)
  และ kr-v2-003a (เปลี่ยนเป็น draft, ซ่อน 3 รูปด้วยเหตุผล photo-file-missing แม้ไฟล์มีอยู่จริง ถ้าจะแสดงอีก
  ปุ่ม "แสดงบนเว็บ" กดไม่ได้ ต้องแก้ hidden_reason ในฐานก่อน) เว็บแสดง 29/31 สินค้า
  ไม่เปลี่ยน: รูป 88, admin 1, policies 25, triggers 18 ผลต่างจาก src/data และ seed หลังจากนี้เป็นเรื่องปกติ

งานหน้าเว็บ 2026-12-08 (ไม่มี migration และไม่แตะฐานข้อมูล):
- PR #57 merge 92d6dee (deploy dpl_DduFTJgk14x2csehbQVZqU56Nehn READY): วิดีโอเจ้าของร้าน v2 (7.2 MB, ลบไฟล์ v1),
  บริการของสาขาในหน้าสาขาและ RICHY GOLD, หน้า `/services/consignment` (รับฝากขายทองคำ เพชร และ Rolex ที่มีกล่องและเอกสาร,
  ทั้งสองสาขา, ไม่รับกระเป๋า) แทนบริการรับจำนำ, หลอมทองมีเฉพาะ RICHY GOLD
- PR #58 merge be9e92c (deploy dpl_FHUbemJAVBAzdk95jNt3yvLKFZLU READY): การ์ดรับฝากขายแบบ Editorial
  (เจ้าของเลือกเพิ่ม "ตรวจด้วยเครื่อง X-Ray" สำหรับทองคำ และ "พิจารณาจากรุ่นและสภาพนาฬิกา" สำหรับ Rolex),
  หมายเหตุท้ายหน้าตามที่เจ้าของอนุมัติ ตรวจ Production แล้ว
- PR #62 merge ffa4649 (deploy dpl_2NiyNyg8QcmbVTg7qKb6HegHJ3qY READY): H1 ภาษาไทยของ `/we-buy`
  ("รับซื้อ เทิร์น ทอง เพชร และนาฬิกาหรู ในภูเก็ต") พร้อม title และ FAQ รับเทิร์น (เจ้าของยืนยันรับเทิร์นทองคำ เพชร
  และนาฬิกาทั้งสองสาขา ไม่ระบุอัตราหรือเงื่อนไข), FAQPage 15 ข้อ ตรวจ Production แล้ว
- PR #63 merge bb44ba4 (รวม #59, #60, #61 ที่ปิดไป, deploy dpl_8BbwzPF9QG82M4j37kEwUmPCGfTN READY):
  หน้า `/en/about` (คำแปลที่เจ้าของอนุมัติ), letter-spacing 0 ของหัวข้อ ปุ่ม และป้ายหมวดภาษาไทย (นาฬิกา แสดงถูก 55 หน้า),
  และการอัปเดต CLAUDE.md ตรวจ Production แล้ว (/en/about ตอบ 200 พร้อม hreflang, sitemap มี /en/about)

งานหน้าเว็บ 2026-12-08 ถึง 2026-12-17 (PR #64-#104, ไม่มี migration และไม่เขียนฐานข้อมูล):
- SEO และ Sitemap (#64-#69, #80, #87-#94): FAQ รับเทิร์นภาษาอังกฤษ, meta /we-buy, ลำดับแท็ก sitemap, favicon 48/192/512,
  uploadDate ของวิดีโอ, แยก Search Intent (หน้าแรก, /services ภาพรวม, /we-buy สำหรับ "รับซื้อทอง ภูเก็ต",
  /richy-gold เน้นหลอมทอง), title และ description หน้าสินค้าที่เจ้าของอนุมัติ (WP-1B), Product JSON-LD เฉพาะข้อมูลที่ยืนยันแล้ว,
  ชื่อสาขาฟลอเรสต้าใน schema, ลิงก์ Google Business Profile แบบ cid และ sameAs ของแต่ละสาขา
- ข้อมูลสาขา (#72): ชื่อ ที่อยู่ และรหัสไปรษณีย์ของ RICHY GOLD นาคาตรงกับ Google Business Profile (#71 ปิดโดยไม่ merge)
- Quiet Luxury layout ที่เจ้าของอนุมัติ (#73-#79, #81-#85): Contact, Locations, หน้าแรก, About, หน้าสินค้า, Articles,
  RICHY GOLD, ตั๋วจำนำ, 404, หน้าคอลเลกชัน และการแก้ letter-spacing ของป้ายไทย
  (#75 "[DRAFT] Full Website Preview (do not merge)" ถูก merge แล้วเมื่อ 2026-12-12 ตามประวัติ GitHub)
- เนื้อหา /we-buy และ /services (#86): ข้อความประเมินนาฬิกาภาษาไทยเพิ่ม "ราคาสุดท้ายขึ้นอยู่กับการตรวจสอบนาฬิกาจริง" ให้ตรงกับอังกฤษ
- Favicon และไอคอนแอปเป็นโลโก้เพชรใหม่ (#95, c4bcc3c)
- Language Routing (#96 226d845, #98 cc3ed8c): เพิ่ม `/en/contact`, `/en/products`, `/en/services` คู่กับหน้าไทย
  ผ่าน `LOCALE_PAIRS` (canonical, hreflang, sitemap และลิงก์ในส่วนหัวตามคู่) หน้าไทยเพิ่มเฉพาะ hreflang และปุ่มสลับภาษาเป็นลิงก์
  เจ้าของอนุมัติข้อความอังกฤษของ `/en/products` และ `/en/services` แล้ว (2026-12-17, #100 4e2793f เอาป้าย DRAFT ออก
  แก้เฉพาะ comment) ส่วน `/en`, `/en/we-buy`, `/en/locations`, `/en/services/x-ray`, `/en/contact` อนุมัติตามมาใน
  วันเดียวกัน (ดูรายการเปลี่ยนป้าย DRAFT ด้านล่าง) `/en/about` อนุมัติแล้วตั้งแต่ 2026-12-08
  ตรวจ Production 2026-12-17 (deploy dpl_65eaUDgZakTjqBSyAsEYrkhcPqMH READY): 4 หน้าตอบ 200, slug ไม่รู้จัก 404,
  ข้อความบนหน้าไทยเหมือนเดิม, Desktop และ Mobile ไม่ล้นจอ, ลิงก์ภายในไม่เสีย
- Accessibility หน้าอังกฤษ (#101 cb36d17, เจ้าของอนุมัติทาง ก 2026-12-17): ปุ่มสลับภาษาคง aria-label
  "เปลี่ยนเป็นภาษาไทย" และเพิ่ม `lang="th"`, ปุ่มติดต่อแบบลอยใช้ "Contact options", "Open contact menu",
  "Close contact menu" หน้าไทยใช้ป้ายเดิม (HTML 14 หน้าไม่เปลี่ยน) ตรวจ Production แล้ว (deploy
  dpl_CiyXxDM6dBGu73EcXQV7DofuWH64): หน้าอังกฤษ 8 หน้าไม่มีป้ายภาษาไทยเหลือ (ยกเว้นปุ่มสลับภาษา), Desktop และ Mobile ผ่าน
  หมายเหตุ: บนมือถือปุ่มติดต่อแบบลอยจะซ่อนตัวตอนจะบังปุ่มหรือลิงก์ (ตั้งใจไว้) สคริปต์ทดสอบที่คลิกแบบ force
  จะคลิกโดนสิ่งที่อยู่ข้างใต้ ให้เรียก `.click()` ของปุ่มโดยตรงแทน
- ตรวจข้อความ DRAFT ของ 5 หน้าอังกฤษ (#103 89fdcd0, deploy dpl_Fa7DSMTMKU1zde39mXJdN82NgEqD READY): เจ้าของตรวจตาราง
  137 รายการ (artifact "ตรวจข้อความ DRAFT หน้าอังกฤษ 5 หน้า") และอนุมัติถ้อยคำเฉพาะจุดที่แก้: ป้ายเหนือหัวข้อใน /en
  ("Thai Gold Market", "Buying Service"), "4 questions" (หน้าไทยคง "04 คำถาม"), ชื่อแบรนด์ "Kai Richy Diamond" ตามตัวอักษรบนโลโก้
  (ทุกหน้าอังกฤษ ส่วนรูปแชร์ภาษาไทยใน `src/lib/seo.ts` คง "KAI RICHY Diamond" ตามคำสั่ง), FAQ X-Ray ใช้ "chemical solutions"
  แทน "acid" ให้ตรงกับคำว่า "น้ำยา", alt รูปที่มีชื่อคุณไก่ คุณบี คุณกานต์คงไว้ ตรวจ Production แล้ว (หน้าไทย 0 บรรทัดเปลี่ยน)
  ต่อมาเจ้าของอนุมัติข้อความทั้ง 137 รายการ (ดูรายการถัดไป)
- เปลี่ยนป้าย DRAFT เป็น Approved ของ `/en`, `/en/we-buy`, `/en/locations`, `/en/services/x-ray`, `/en/contact`
  (#106, เจ้าของอนุมัติข้อความทั้ง 137 รายการ 2026-12-17): แก้เฉพาะ comment ใน route file, component และ `en-pages.ts`
  ไม่แก้เนื้อหาข้อความ
- หน้าอังกฤษบริการหลอมทองและรับฝากขาย (#104 b48afa1, deploy dpl_4UBDD1ZK2S5G8eGJeQmNU69mZYnr READY): `/en/services/gold-melting`,
  `/en/services/consignment` คู่กับหน้าไทยใน `LOCALE_PAIRS` เนื้อหาหน้าอยู่ใน `GoldMeltingPage` และ `ConsignmentPage` (รับ `lang`)
  ข้อความ `meltingEn`, `consignmentEn` เจ้าของอนุมัติทั้ง 48 รายการ 2026-12-17 (artifact "ตรวจข้อความ DRAFT หลอมทองและรับฝากขาย")
  หน้ารับฝากขายภาษาอังกฤษใช้ "luxury watches" (เจ้าของยืนยันว่ารับนาฬิกาหรูแบรนด์อื่นด้วย เงื่อนไขกล่องและเอกสารครบใช้กับทุกแบรนด์)
  และ "original national ID card or passport" (ลูกค้าต่างชาติใช้หนังสือเดินทางได้) หน้าไทย, `consignment.ts` และการ์ดใน
  /en/services ยังเขียน Rolex ตามที่เจ้าของสั่งให้คงไว้ก่อน หน้าไทยสองหน้านี้เปลี่ยนเฉพาะ hreflang และปุ่มสลับภาษาเป็นลิงก์
  ลิงก์ในเมนูส่วนหัวและการ์ดใน /en/services ชี้หน้าอังกฤษใหม่ ตรวจ Production แล้ว: 24 หน้าตอบ 200 และตรงกับ build ของ PR,
  Desktop และ Mobile ไม่ล้นจอ, ลิงก์ภายในไม่เสีย, sitemap มีหน้าอังกฤษ 10 หน้า
- CLAUDE.md อัปเดตสถานะ (#99 8cc0093, #102 21ac4a8, #105 fc52271)
- สกิลย้ายเซสชั่น (#97 776558b): `.claude/skills/session-handoff` ใช้คำว่า "ย้ายเซสชั่น" ในเซสชั่นเก่า
  และ "รับต่องาน KAI RICHY" ในเซสชั่นใหม่
- หน้าสินค้ารายชิ้นภาษาอังกฤษ (#107 d7cf172, deploy dpl_5pEyqs6miKN3CQZTh3huXu2scqFM READY, ไม่แตะฐานข้อมูล ไม่มี migration,
  เจ้าของเลือกทาง ก 2026-12-17): `/en/products/[slug]` 29 หน้า สำหรับสินค้า published ที่มีชื่ออังกฤษที่เจ้าของยืนยัน
  และมี title/description อังกฤษที่อนุมัติใน `src/lib/product-seo.ts` (รายการ slug อยู่ใน `src/lib/en-products.ts`,
  เงื่อนไขตรวจซ้ำฝั่งเซิร์ฟเวอร์ใน `src/lib/en-product-page.ts`) เนื้อหาหน้าอยู่ใน `ProductDetailPage` (รับ `lang`)
  H1 เป็นชื่ออังกฤษ ย่อหน้าแนะนำเป็น description ของ `productSeo.en` แสดงราคาเมื่อยืนยันแล้ว และสเปก 2 แถวที่แปลแล้ว
  (Authenticity, After-sales service) ที่ข้อความไทยในฐานตรงทุกตัวอักษรเท่านั้น สเปกไทยอื่นไม่แสดงบนหน้าอังกฤษ
  `i18n-routes` จับคู่ `/products/<slug>` กับ `/en/products/<slug>` ตามรูปแบบ (เฉพาะ slug ในรายการ) ปุ่มสลับภาษา, LocalLink,
  การ์ดสินค้าและปุ่มก่อนหน้า/ถัดไปจึงไปหน้าอังกฤษเอง sitemap เพิ่ม 29 URL (รวม 87) พร้อม hreflang สองฝั่ง
  สินค้าที่ไม่มีหน้าอังกฤษ (kr-014, ฉบับร่าง, slug ที่ไม่มี) ตอบ 404 (มี `src/app/en/not-found.tsx`) slug เก่าตอบ 308
  หน้าสินค้าไทย 29 หน้าเปลี่ยนเฉพาะ hreflang และปุ่มสลับภาษาเป็นลิงก์ ข้อความ E-01 ถึง E-16 และ R-01 ถึง R-06
  เจ้าของอนุมัติแล้ว (artifact "ตรวจข้อความ DRAFT หน้าสินค้าภาษาอังกฤษ") ตรวจ Production แล้ว: 82 หน้าตอบ 200 และ 2 หน้าตอบ 404
  (kr-014 ทั้งสองภาษา), HTML เหมือน build ของ PR 0 บรรทัด, หน้าอังกฤษ 29 หน้า Desktop และ Mobile ผ่าน (ไม่มีตัวอักษรไทย
  ไม่ล้นจอ, canonical, hreflang และ JSON-LD ถูก), ลิงก์ภายใน 77 ไม่เสีย, ราคาตรงหน้าไทย 7/7
  ข้อสังเกตที่คงไว้ตามที่เจ้าของสั่ง: `<html lang>` ของหน้า 404 อังกฤษกลับเป็น "th" หลังโหลดเสร็จ (LangProvider)
- หน้าอังกฤษที่มี: `/en`, `/en/we-buy`, `/en/locations`, `/en/services/x-ray`, `/en/about`, `/en/contact`,
  `/en/products`, `/en/services`, `/en/services/gold-melting`, `/en/services/consignment`, `/en/richy-gold`, `/en/pawn-ticket`
  `/en/articles` และ `/en/articles/<slug>` 5 บทความ, `/en/categories` และ `/en/products/<slug>` 29 หน้า
  หน้าที่เป็นไทยอย่างเดียว: `/admin` (หลังบ้าน) และสินค้าที่ไม่แสดง (kr-014, ฉบับร่าง)
  สถานะอนุมัติ: หน้าอังกฤษทั้งหมดเจ้าของอนุมัติแล้ว (`/en/about` 2026-12-08, หน้าอื่นและหน้าสินค้า 2026-12-17,
  `/en/richy-gold`, `/en/pawn-ticket`, บทความ และ `/en/categories` 2026-12-18)
  ข้อความอังกฤษใหม่ต่อจากนี้ยังต้องติดป้าย DRAFT จนกว่าเจ้าของจะอนุมัติ
- ทางเลือก ข (คอลัมน์ภาษาอังกฤษของแคตตาล็อกพร้อม Admin UI) เจ้าของอนุมัติให้เริ่ม 2026-12-17/18 โดยแบ่งเป็น 3 ขั้น:
  - ขั้น 1 Migration 0007 `english_catalog_text`: เสร็จ (PR #109 merge 99113bc, รันบน Project A ด้วย `execute_sql` เป็น transaction เดียว
    และบันทึกประวัติ migration แบบ Repair เว้น 0006) เพิ่ม `products.description_en`, `attributes_en`, `confirmed_description_en`,
    `confirmed_attributes_en` และ `product_images.alt_en` (ว่างทั้งหมด, constraints ใหม่ 6, flag ยืนยันแยกจากฝั่งไทย,
    `attributes_en` ไม่ห้าม label ของสเปกหลักและไม่มี trigger ทำความสะอาด) fingerprint ก่อน/หลังตรงกัน
    (สินค้า 32, รูป 85, admin 1, audit_log 381, policies 25, triggers 18, md5 ข้อมูล, ACL/RLS, auth) Docker 351/351 (section 7h),
    Advisors ไม่มีรายการใหม่ rollback: `supabase/rollback/0007_english_catalog_text.down.sql` (ยังไม่เคยรันบนฐานจริง)
  - ขั้น 2 Admin UI (ช่องกรอกอังกฤษและ checkbox ยืนยันใน `/admin`, ขยาย `admin-catalog.ts` และ `admin-rules.ts`, ใช้บนมือถือได้): ยังไม่เริ่ม
  - ขั้น 3 หน้า `/en/products/[slug]` แสดงข้อความอังกฤษเต็ม: ยังไม่เริ่ม ต้องมีข้อความที่เจ้าของยืนยันในฐานก่อน และติดป้าย DRAFT จนกว่าจะอนุมัติ
  - Migration 0006 (`luxury_priority`) ยังไม่ได้ใช้บนฐาน (list_migrations แสดง 0001-0005 และ 0007) เว็บใช้ตัวสำรองอยู่
- `/en/richy-gold` และ `/en/pawn-ticket` (#110 404a6ac, deploy dpl_AGpFHY3quvwAQRzsdSULN8zjLfen READY, ไม่แตะฐานข้อมูล ไม่มี migration):
  British English ตามตารางที่เจ้าของอนุมัติ (RG-01 ถึง RG-46, PT-01 ถึง PT-69, ข้อตัดสินใจ D1 ถึง D5) ข้อความอยู่ใน `richyGoldEn` และ
  `pawnTicketEn` (`src/data/en-pages.ts`) หน้าอยู่ใน `RichyGoldEnPage` และ `PawnTicketEnPage` ที่สะท้อนโครงสร้างหน้าไทย
  (ไม่แก้ไฟล์หน้าไทยนอกจาก metadata `withLanguages` ไฟล์ละ 1 บรรทัด) การ์ดรับฝากขายใช้ "luxury watches", "แปรรูปทอง" เป็น "processing",
  เอกสารตั๋วจำนำ "national ID card or passport", ศัพท์กฎหมาย government pawnshops, pawnbroker, power of attorney
  `LOCALE_PAIRS` เพิ่ม 2 คู่ (canonical, hreflang, sitemap, ปุ่มสลับภาษา และลิงก์ในเมนูตามคู่) ตรวจ Production แล้ว: 4 หน้า (ไทย/อังกฤษ) ตอบ 200,
  หน้าอังกฤษไม่มีตัวอักษรไทยในข้อความ Desktop และ Mobile ไม่ล้นจอ, canonical และ hreflang ถูก, ราคาทองแสดงปกติ, sitemap 89 URL,
  JSON-LD ของ `/en/richy-gold` ใช้ที่อยู่ไทยของสาขาตามเดิม (เอนทิตีเดียวกับหน้าอื่น)
- บทความอังกฤษ (#112 b2c953e, deploy dpl_GhDeQx8SUkHQZFdxGjAdMsAo434a, ไม่แตะฐานข้อมูล ไม่มี migration): `/en/articles` และ
  `/en/articles/<slug>` ครบ 5 บทความ ข้อความใน `src/data/en-articles.ts` (เจ้าของอนุมัติ 130 รายการ ข้อตัดสินใจ D1 ถึง D7: ไม่ใช้คำว่า acid
  ใช้ "strong chemical solutions or chlorine", "national ID card or passport", "re-securing and adjusting settings") หน้าสะท้อนโครงสร้างหน้าไทย
  จับคู่ด้วย `LOCALE_PAIRS` (`/articles`) และรูปแบบ slug (`src/lib/en-article-slugs.ts`) หน้าไทย 2 หน้าเปลี่ยนเฉพาะ hreflang
  sitemap เป็น 95 URL (บทความไทยและอังกฤษมี hreflang สองฝั่ง) ตรวจ Production แล้ว: 6 หน้าอังกฤษตอบ 200, ไม่มีตัวอักษรไทย,
  Desktop และ Mobile ไม่ล้นจอ, canonical และ hreflang ถูก, ลิงก์ภายใน 12 ไม่เสีย, slug ไม่รู้จักตอบ 404, ลิงก์เมนูหน้าไทยชี้หน้าอังกฤษคู่กัน
- `/en/categories` (#114 8efad24, ไม่แตะฐานข้อมูล ไม่มี migration): เจ้าของอนุมัติ 18 รายการ ข้อตัดสินใจ D1 ถึง D6 ("Nak Jewellery",
  "1 item", alt รูปปกใช้ชื่อสินค้าอังกฤษที่ยืนยันแล้ว ไม่มีก็ใช้ "{ชื่อหมวด}, product photograph from KAI RICHY", การ์ดลิงก์ `/en/products?category=<slug>`)
  `CategoriesPage` ใช้ร่วมกับหน้าไทย `CategoryCard` รับ `lang="en"` หน้าไทยเปลี่ยนเฉพาะ hreflang และปุ่มสลับภาษา (เนื้อหาเหมือนเดิม
  เทียบกับ Production แล้ว) `LOCALE_PAIRS` เพิ่ม `/categories` sitemap 96 URL ตรวจ Production แล้ว: Desktop และ Mobile 200,
  ไม่มีตัวอักษรไทยในข้อความและ alt, ไม่ล้นจอ, canonical และ hreflang ถูก, ลิงก์ 6 ไม่เสีย, ลิงก์ส่วนท้ายและหน้าแรกอังกฤษชี้หน้าอังกฤษ
- Phase 10 AI Visibility & Local SEO (PR #116 c40fd01, merge 2026-12-18, ไม่แตะฐานข้อมูล ไม่มี migration): แก้ JSON-LD (ชื่อสาขาภาษาอังกฤษตรงกันทุกหน้า,
  `areaServed` ภูเก็ต, Service schema ของ X-Ray หลอมทอง (เฉพาะ RICHY GOLD นาคา) รับฝากขาย ตั๋วจำนำ และรับซื้อ) และ title/description ของ 20 หน้า
  ที่เจ้าของอนุมัติ (title ไม่เกิน 65 ตัวอักษร, description ไม่เกิน 165, ใช้ "Jewelry" แบบอเมริกันในข้อความอังกฤษ) ตรวจ Production แล้ว 20/20
  ยังค้าง: FAQ หน้าแรก (แถว 2) พักไว้, "รับซื้อเครื่องประดับแบรนด์เนม" ยังไม่อนุมัติ (ต้องให้เจ้าของยืนยันข้อเท็จจริงของร้านก่อน)
  Search Console: เจ้าของใช้ `sc-domain:kairichy.com` เป็น property หลัก (Make 9272258 ใช้ค่านี้แล้ว) ตรวจ index 2026-12-18: 96 URL
  index แล้ว 60 (ไทย 43, อังกฤษ 17) ที่เหลือรอ Google crawl (หน้า `/en/products/<slug>` ส่วนใหญ่ยังไม่ index) ผลตรวจ Product snippet
  ของสินค้าที่ไม่มีราคายืนยันจะขึ้น ERROR เรื่อง offers ตามที่ออกแบบ ห้ามแต่งราคาหรือรีวิว `uploadDate` ของวิดีโอมี `+07:00` แล้ว
- ข้อมูลในฐาน (อ่านอย่างเดียว 2026-12-16): สินค้า 32 รายการ (published 30, draft 2) เจ้าของเพิ่มผ่าน /admin
- PR ที่ยังเปิดค้าง: #46 Google Reviews (รอ API key และ Place ID)
  ปิดโดยไม่ merge แล้ว: #1, #2 (branch เก่า), #37 GA4 (2026-12-10)

นำออกจากแผนถาวร (เจ้าของสั่ง 2026-12-05) ห้ามเริ่ม เสนอ หรือนับเป็นงานค้าง จนกว่าเจ้าของจะสั่งใหม่:
- Phase 3b อัปโหลดรูป (Storage bucket และ policies)
- รูปต้นฉบับ v2 4 รูปของ kr-008 (รูปยังซ่อนอยู่ตามเดิม)
- KR-001_08/09 ซ้ำกันหรือไม่ (รูปยังซ่อนอยู่ตามเดิม)
- WARN auth_leaked_password_protection (การตั้งค่า Auth คงปิดไว้, Advisors จะยังแสดงรายการนี้)
- `pnpm validate:catalog` ใช้งานไม่ได้ (ไม่แก้และไม่ลบ)
- `product_notes.sourceAssetIds` ของ kr-v2-003a ระบุรูปต้นทางไม่ครบ (ข้อมูลภายใน คงไว้)
