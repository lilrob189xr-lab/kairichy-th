# KAI RICHY: Supabase Security (Phase 1)

**สถานะ:** PHASE 1 PREPARATION COMPLETE — WAITING FOR OWNER REVIEW

PR นี้เตรียมไฟล์ไว้เท่านั้น **ยังไม่มีการรัน SQL บน Supabase** และไม่มีการแก้ Project A, Project B, Auth, Storage, Vercel หรือ Production

| รายการ | ค่า |
| --- | --- |
| โปรเจกต์เป้าหมาย | Project A `waaspffxykxvoxgdmplt` (ap-northeast-1, Tokyo, Free, Postgres 17.12) |
| โปรเจกต์ที่ห้ามแตะ | Project B (ซิดนีย์) |
| Migration | `supabase/migrations/0001_security_baseline.sql` |
| Rollback | `supabase/rollback/0001_security_baseline.down.sql` |
| Test | `supabase/tests/0001_security_baseline.test.sh` (Docker + Postgres 17 ในเครื่อง) |
| ตรวจ main ล่าสุด | `d1e6c4e` (3 ธ.ค. 2026) |

เครื่องหมาย: **[ยืนยันแล้ว]** = ตรวจจากระบบจริง · **[สมมติฐาน]** = ยังไม่ได้พิสูจน์บน Project A · **[ตรวจไม่ได้]** = เครื่องมือที่ใช้อ่านค่านั้นไม่ได้

## 1. ผลตรวจ Project A แบบอ่านอย่างเดียว

วันนี้ใช้เฉพาะเครื่องมืออ่านค่าของ Supabase (advisors, list tables, list migrations, list extensions, project status) **ไม่ได้รัน SQL แม้แต่ SELECT** ตามข้อห้ามของงานนี้ ข้อมูล definition, owner, grants และ dependencies มาจากการตรวจด้วย SELECT แบบอ่านอย่างเดียวในรอบวางแผน (3 ธ.ค. 2026) ซึ่งบันทึกไว้ในเอกสารแผน

| หัวข้อ | ผล | ที่มา |
| --- | --- | --- |
| สถานะโปรเจกต์ | `ACTIVE_HEALTHY`, Postgres 17.12 | [ยืนยันแล้ว] วันนี้ |
| Security advisor | เตือน 2 ข้อ: 0028 (anon) และ 0029 (authenticated) เรียก `public.rls_auto_enable()` ผ่าน `/rest/v1/rpc/rls_auto_enable` ได้ | [ยืนยันแล้ว] วันนี้ |
| ตารางใน `public` | ไม่มี | [ยืนยันแล้ว] วันนี้ |
| Storage | ไม่มี bucket หรือไฟล์ (มีแต่ตารางระบบของ `storage` ที่เปิด RLS อยู่) | [ยืนยันแล้ว] วันนี้ |
| Migration history | ว่าง | [ยืนยันแล้ว] วันนี้ |
| Extension ที่ติดตั้ง | `pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault`, `plpgsql` | [ยืนยันแล้ว] วันนี้ |
| `rls_auto_enable()` definition | `SECURITY DEFINER`, `search_path = pg_catalog`, คืนค่า `event_trigger`, plpgsql, ไม่มีอาร์กิวเมนต์, เปิด RLS ให้ตารางใหม่ใน `public` | [ยืนยันแล้ว] 3 ธ.ค. (advisor วันนี้ยืนยัน plpgsql + security definer) |
| Owner | `postgres` | [ยืนยันแล้ว] 3 ธ.ค. |
| Grants | ACL ค่าเริ่มต้น: PUBLIC, `anon`, `authenticated`, `service_role` มี EXECUTE | [ยืนยันแล้ว] 3 ธ.ค. |
| Dependencies | มีอย่างเดียวคือ event trigger `ensure_rls` (CREATE TABLE, CREATE TABLE AS, SELECT INTO) ซึ่งเปิดอยู่ | [ยืนยันแล้ว] 3 ธ.ค. |
| Event trigger อื่น | 6 ตัว เป็นของ `supabase_admin` (pgrst, graphql, pg_cron, pg_net) | [ยืนยันแล้ว] 3 ธ.ค. ห้ามแตะ |
| ค่า Auth (signup, OTP, MFA, SMTP) | — | [ตรวจไม่ได้] ต้องดูในแดชบอร์ด |

ก่อนรันจริงควรรัน SELECT ในหัวข้อ 8 อีกครั้งเพื่อยืนยันว่าค่าไม่เปลี่ยน (ต้องได้รับอนุมัติก่อน)

## 2. วิเคราะห์ความเสี่ยงก่อน revoke

**ความเสี่ยงของสภาพปัจจุบัน: ต่ำ**

- Postgres ไม่ยอมให้เรียกฟังก์ชันที่คืนค่า `event_trigger` ตรง ๆ: การเรียกด้วย `anon` ใน test ได้ error `trigger functions can only be called as triggers` ก่อนแก้ด้วยซ้ำ [ยืนยันแล้ว ใน Postgres 17 ในเครื่อง] [สมมติฐาน ว่า PostgREST บน Project A ให้ผลแบบเดียวกัน]
- ฟังก์ชันล็อก `search_path` ไว้ที่ `pg_catalog` จึงไม่เสี่ยงโดนสลับ schema
- เหตุผลที่ยังควรแก้: ปิดคำเตือน 0028/0029, ลดช่องทางที่ไม่จำเป็นใน API และไม่ต้องพึ่งพฤติกรรมของ Postgres ข้อเดียวเป็นด่านป้องกัน

**ความเสี่ยงของการ revoke: ต่ำ**

| ความเสี่ยง | ผลวิเคราะห์ |
| --- | --- |
| RLS อัตโนมัติหยุดทำงาน | ไม่เกิด: Postgres เรียกฟังก์ชันของ event trigger โดยไม่ตรวจสิทธิ์ EXECUTE ของผู้สร้างตาราง ทดสอบแล้วว่าหลัง revoke ตารางใหม่ทั้ง 3 แบบยังถูกเปิด RLS รวมถึงตารางที่สร้างโดย role ที่ไม่มี EXECUTE |
| ระบบของ Supabase พัง | ไม่เกิด: ไม่แตะ event trigger ของ `supabase_admin` และ `service_role`, `postgres` ยังมี EXECUTE |
| ระบบเดิมของเว็บพัง | ไม่เกิด: เว็บยังไม่เชื่อม Supabase เลย (ไม่มีแพ็กเกจหรือตัวแปร Supabase ในโค้ด) |
| Revoke ไม่ครบ | ป้องกันแล้ว: migration ตรวจซ้ำหลัง revoke ถ้า `anon` หรือ `authenticated` ยังเรียกได้ จะ error และ transaction ย้อนกลับ |
| ฟังก์ชันบน Project A ไม่ตรงกับที่ตรวจไว้ | ป้องกันแล้ว: ถ้าฟังก์ชันไม่คืนค่า `event_trigger` migration จะหยุดก่อนเปลี่ยนอะไร |

## 3. Migration ทำอะไร

```sql
revoke execute on function public.rls_auto_enable() from public;
revoke execute on function public.rls_auto_enable() from anon;
revoke execute on function public.rls_auto_enable() from authenticated;
```

ทั้งหมดอยู่ใน `DO` block เดียว ที่ตรวจก่อนและหลัง:

1. ถ้าไม่มีฟังก์ชัน: แจ้ง NOTICE และไม่ทำอะไร
2. ถ้าฟังก์ชันไม่คืนค่า `event_trigger`: หยุดด้วย error
3. Revoke จาก PUBLIC และจาก `anon`, `authenticated` (ถ้ามี role นั้น)
4. ตรวจด้วย `has_function_privilege` ว่า `anon`, `authenticated` เรียกไม่ได้แล้ว ถ้ายังได้: error
5. รายงานสถานะ `ensure_rls` โดยไม่แก้ไข

**ไม่ทำ:** ลบหรือแก้ฟังก์ชัน, แตะ `ensure_rls`, แตะ event trigger ของ `supabase_admin`, เปลี่ยนสิทธิ์ `service_role`/`postgres`, สร้างตาราง/bucket/policy, เปลี่ยน Auth

**`service_role` ยังมี EXECUTE ไว้** ตามแผนเดิม เพราะ role นี้ข้าม RLS ได้อยู่แล้วและเว็บไม่ใช้คีย์นี้ ถ้าต้องการถอนด้วยก็เพิ่มได้ในบรรทัดเดียว

## 4. ผลกระทบ

| ส่วน | ผลกระทบ |
| --- | --- |
| Database | เปลี่ยนเฉพาะ ACL ของฟังก์ชันเดียว ไม่สร้าง ลบ หรือแก้ object ใด (test ตรวจจำนวน object ก่อนและหลังแล้ว เท่ากัน) |
| RLS | ไม่เปลี่ยน ตารางใหม่ใน `public` ยังถูกเปิด RLS อัตโนมัติ ไม่มี policy ถูกเพิ่มหรือลบ |
| REST API | `POST /rest/v1/rpc/rls_auto_enable` ด้วย anon key หรือ session ผู้ใช้จะได้ permission denied แทน error ของ trigger |
| Supabase Auth, Storage, Realtime | ไม่กระทบ |
| เว็บไซต์ / Vercel / Production | ไม่กระทบ ไฟล์ใน PR นี้ไม่ถูก build หรือ import โดย Next.js |
| Project B | ไม่เกี่ยวข้อง |

## 5. การรันซ้ำ (idempotency)

ปลอดภัย: `REVOKE` สิทธิ์ที่ไม่มีอยู่แล้วไม่เปลี่ยนอะไร และ `GRANT` สิทธิ์ที่มีอยู่แล้วก็เช่นกัน test รันทั้ง migration และ rollback สองรอบติด แล้วเทียบ ACL ก่อนและหลัง ได้ค่าเดิม และรัน up → down → up ได้

## 6. Rollback

`supabase/rollback/0001_security_baseline.down.sql` คืน EXECUTE ให้ PUBLIC, `anon`, `authenticated`

- ไฟล์อยู่ใน `supabase/rollback/` **ไม่ใช่** `supabase/migrations/` เพราะ Supabase CLI ถือว่าไฟล์ `<เลข>_<ชื่อ>.sql` ทุกไฟล์ใน `migrations/` เป็น migration ขาไป ไฟล์ `0001_security_baseline.down.sql` ใน `migrations/` จะถูกรันเป็นเวอร์ชัน `0001` ซ้ำ (ต่างจากชื่อไฟล์ในแผนเดิม)
- สิทธิ์ที่ได้คืนเท่าเดิม แต่ข้อความ ACL ที่เก็บอาจเรียงต่างจากเดิม
- Rollback จะเปิดคำเตือน 0028/0029 กลับมา
- ไม่ต้องใช้ rollback ในกรณีปกติ เพราะ migration ไม่ทำให้อะไรหยุดทำงาน

## 7. ผลทดสอบ

รัน `bash supabase/tests/0001_security_baseline.test.sh` บน Postgres 17.12 ใน Docker โดยใช้ fixture `supabase/tests/fixtures/supabase_baseline.sql` ที่จำลอง role `postgres` (ไม่ใช่ superuser), `anon`, `authenticated`, `service_role`, default privileges แบบ Supabase, ฟังก์ชัน และ `ensure_rls`

**ผล: 30 ผ่าน, 0 ล้มเหลว**

| กลุ่ม | สิ่งที่ตรวจ | ผล |
| --- | --- | --- |
| 1. สภาพเริ่มต้น | ทุก role มี EXECUTE (ตรงกับ advisor), anon เรียกตรงได้ error trigger, `ensure_rls` เปิดอยู่ | ผ่าน 3/3 |
| 2. รัน 0001 ในฐานะ `postgres` | ไม่มี error, เหลือ EXECUTE แค่ `service_role` + `postgres`, anon/authenticated ถูกปฏิเสธ, ฟังก์ชันไม่เปลี่ยน, ไม่มี object เพิ่ม/หาย | ผ่าน 7/7 |
| 3. RLS อัตโนมัติ | CREATE TABLE, CREATE TABLE AS, SELECT INTO ได้ RLS ทั้งหมด, `ensure_rls` ยังเปิด, role ที่ไม่มี EXECUTE สร้างตารางแล้วยังได้ RLS | ผ่าน 4/4 |
| 4. รันซ้ำ | ไม่มี error, ACL เท่าเดิม | ผ่าน 2/2 |
| 5. Rollback | คืนสิทธิ์ครบ, RLS อัตโนมัติยังทำงาน, รันซ้ำได้ ACL เท่าเดิม | ผ่าน 5/5 |
| 6. Up อีกรอบ | ถอนสิทธิ์ได้อีก | ผ่าน 2/2 |
| 7. ไม่มีฟังก์ชัน | up และ down แจ้ง NOTICE ไม่ error | ผ่าน 4/4 |
| 8. Guard | ฟังก์ชันชื่อเดียวกันแต่คืนค่า `void`: migration หยุด, ไม่มีอะไรเปลี่ยน | ผ่าน 3/3 |

Static review:

- `sqlfluff lint --dialect postgres` บน migration และ rollback: ผ่าน
- `shellcheck` บน test script: ผ่าน
- `psql` parse และรันจริงทั้งสองไฟล์ใน Postgres 17: ผ่าน
- ตรวจด้วยตา: ทุก identifier ระบุ schema, ใช้ `format('%I')` กับชื่อ role, ไม่มีคีย์หรือรหัสผ่านจริง (รหัสใน fixture ใช้เฉพาะ container ทดสอบ)

**ข้อจำกัดของการทดสอบ:** ใช้ image `postgres:17` ไม่ใช่ Supabase local stack (`supabase start`) และ body ของฟังก์ชันใน fixture สร้างจากผลตรวจ ไม่ได้คัดลอกจาก Project A (ห้ามรัน SQL) จึงยังไม่ได้ทดสอบ PostgREST และ hook ของ Supabase จริง

## 8. ขั้นตอนเมื่อเจ้าของอนุมัติให้รันจริง

แต่ละขั้นต้องได้รับอนุมัติแยก

1. **ตรวจซ้ำแบบอ่านอย่างเดียว** บน Project A:

    ```sql
    select p.oid::regprocedure, pg_get_userbyid(p.proowner) as owner,
           p.prosecdef, p.proconfig, p.proacl, pg_get_functiondef(p.oid)
      from pg_proc p
     where p.oid = to_regprocedure('public.rls_auto_enable()');

    select evtname, evtevent, evttags, evtenabled, pg_get_userbyid(evtowner)
      from pg_event_trigger
     where evtfoid = to_regprocedure('public.rls_auto_enable()');

    select classid::regclass, objid, deptype
      from pg_depend
     where refobjid = to_regprocedure('public.rls_auto_enable()');
    ```

    ถ้าผลต่างจากหัวข้อ 1: หยุดและรายงาน
2. **รัน migration** `0001_security_baseline.sql` บน Project A
3. **ตรวจหลังรัน:** security advisor ต้องไม่มี 0028/0029; `has_function_privilege('anon', 'public.rls_auto_enable()', 'EXECUTE')` ต้องเป็น false
4. **ตรวจ RLS อัตโนมัติ:** สร้างตาราง `public._phase1_rls_check` ตรวจว่า `relrowsecurity = true` แล้วลบทิ้งทันที (เป็นการเขียนชั่วคราว ต้องอนุมัติ)
5. ถ้ามีปัญหา: รัน `supabase/rollback/0001_security_baseline.down.sql`

## 9. งานใน Phase 1 ที่ยังไม่ทำ (ต้องทำในแดชบอร์ดโดยเจ้าของ)

ตามแผนเดิม Phase 1 รวมสองข้อนี้ แต่การเปลี่ยน Auth ถูกห้ามในงานนี้ จึงยังไม่ได้ทำ

- **ปิดการสมัครสมาชิกสาธารณะ:** Authentication → Sign In / Providers → ปิด "Allow new users to sign up" (ระบบแอดมินใช้ `shouldCreateUser: false` และ allowlist อยู่แล้ว แต่ปิดที่ต้นทางด้วยปลอดภัยกว่า)
- **เปิด MFA ให้บัญชี Supabase ของเจ้าของ:** Account → Security

## 10. ความเสี่ยงที่เหลือ

| ความเสี่ยง | ระดับ | วิธีจัดการ |
| --- | --- | --- |
| Body ของฟังก์ชันบน Project A ต่างจาก fixture | ต่ำ | ตรวจซ้ำในขั้น 8.1 ก่อนรัน และ guard ใน migration |
| PostgREST หรือ Supabase มีพฤติกรรมที่ test ในเครื่องไม่ครอบคลุม | ต่ำ | ตรวจ advisor และลองเรียก RPC หลังรัน |
| Supabase อัปเดตแล้ว grant สิทธิ์คืนให้ฟังก์ชันนี้ภายหลัง | ต่ำ | รัน advisor ทุกครั้งหลัง migration ใน Phase ถัดไป |
| ยังเปิดรับสมัครสมาชิกสาธารณะอยู่ | กลาง (ยังไม่มีตาราง จึงยังไม่มีข้อมูลรั่ว) | เจ้าของปิดในแดชบอร์ดก่อน Phase 2 |
| ยังไม่มี MFA บนบัญชี Supabase | กลาง | เจ้าของเปิดก่อน Phase 2 |
| ยังไม่ได้ทดสอบกับ Supabase local stack เต็มรูปแบบ | ต่ำ | ทำได้ใน Phase 2 เมื่อมี `supabase start` |
