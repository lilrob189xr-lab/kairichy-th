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

**ไม่ทำ:** ลบหรือแก้ฟังก์ชัน, แตะ `ensure_rls`, แตะ event trigger ของ `supabase_admin`, revoke จาก `service_role`/`postgres` โดยตรง, สร้างตาราง/bucket/policy, เปลี่ยน Auth

**สิทธิ์ของ `service_role` หลังรัน ขึ้นกับรูปแบบ ACL เดิมบน Project A** (ขั้น 8.1 จะบอกว่าเป็นแบบไหน):

| ACL เดิม (`proacl`) | หลังรัน 0001 |
| --- | --- |
| มี grant ระบุชื่อ `service_role` (จาก default privileges ของ Supabase) | `service_role` และ `postgres` ยังมี EXECUTE |
| `NULL` (ค่าเริ่มต้นของ Postgres ทุก role ได้สิทธิ์ผ่าน PUBLIC) | เหลือแค่ owner (`postgres`) `service_role` เสียสิทธิ์ไปด้วย |

ทั้งสองแบบไม่กระทบอะไร: ไม่มีระบบใดเรียกฟังก์ชันนี้ด้วย `service_role` เว็บไม่ใช้คีย์นี้ และ event trigger ไม่ตรวจสิทธิ์ EXECUTE (ทดสอบทั้งสองแบบแล้ว)

## 4. ผลกระทบ

| ส่วน | ผลกระทบ |
| --- | --- |
| Database | เปลี่ยนเฉพาะ ACL ของฟังก์ชันเดียว ไม่สร้าง ลบ หรือแก้ object ใด (test ตรวจจำนวน object ก่อนและหลังแล้ว เท่ากัน) |
| RLS | ไม่เปลี่ยน ตารางใหม่ใน `public` ยังถูกเปิด RLS อัตโนมัติ ไม่มี policy ถูกเพิ่มหรือลบ |
| REST API | `POST /rest/v1/rpc/rls_auto_enable` ด้วย anon key หรือ session ผู้ใช้จะได้ permission denied แทน error ของ trigger |
| Supabase Auth, Storage, Realtime | ไม่กระทบ |
| เว็บไซต์ / Vercel / Production | ไม่กระทบ ไฟล์ใน PR นี้ไม่ถูก build หรือ import โดย Next.js |
| Project B | ไม่เกี่ยวข้อง (เว้นแต่ Project B เชื่อม GitHub integration ไว้ ดูหัวข้อ 11) |

## 5. การรันซ้ำ (idempotency)

ปลอดภัย: `REVOKE` สิทธิ์ที่ไม่มีอยู่แล้วไม่เปลี่ยนอะไร และ `GRANT` สิทธิ์ที่มีอยู่แล้วก็เช่นกัน test รันทั้ง migration และ rollback สองรอบติด แล้วเทียบ ACL ก่อนและหลัง ได้ค่าเดิม และรัน up → down → up ได้

## 6. Rollback

`supabase/rollback/0001_security_baseline.down.sql` คืน EXECUTE ให้ PUBLIC, `anon`, `authenticated`

- ไฟล์อยู่ใน `supabase/rollback/` **ไม่ใช่** `supabase/migrations/` เพราะ Supabase CLI ถือว่าไฟล์ `<เลข>_<ชื่อ>.sql` ทุกไฟล์ใน `migrations/` เป็น migration ขาไป ไฟล์ `0001_security_baseline.down.sql` ใน `migrations/` จะถูกรันเป็นเวอร์ชัน `0001` ซ้ำ (ต่างจากชื่อไฟล์ในแผนเดิม)
- **สิทธิ์ใช้งานจริง (effective) ได้คืนเท่าเดิมทุก role** ทดสอบแล้วทั้งกรณี ACL เดิมแบบมี grant ระบุชื่อ และแบบ `NULL`
- **ข้อความ ACL ที่เก็บไม่ได้เหมือนเดิมทุกตัวอักษร:**
    - ACL แบบระบุชื่อ: ได้ entry ครบเหมือนเดิม แต่ลำดับต่างกัน
        - ก่อน: `{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}`
        - หลัง rollback: `{postgres=X/postgres,service_role=X/postgres,=X/postgres,anon=X/postgres,authenticated=X/postgres}`
    - ACL แบบ `NULL`: ได้ `{postgres=X/postgres,=X/postgres,anon=X/postgres,authenticated=X/postgres}` แทน `NULL` (Postgres ไม่มีคำสั่งตั้ง ACL กลับเป็น `NULL` ยกเว้นสร้างฟังก์ชันใหม่) `anon`/`authenticated` มี entry เพิ่ม แต่ได้สิทธิ์เท่าเดิมเพราะ PUBLIC มีอยู่แล้ว
- เก็บผล `proacl` และ `aclexplode` จากขั้น 8.1 ไว้ เพื่อเทียบหลัง rollback
- Rollback จะเปิดคำเตือน 0028/0029 กลับมา
- ไม่ต้องใช้ rollback ในกรณีปกติ เพราะ migration ไม่ทำให้อะไรหยุดทำงาน

## 7. ผลทดสอบ

รัน `bash supabase/tests/0001_security_baseline.test.sh` บน Postgres 17.12 ใน Docker โดยใช้ fixture `supabase/tests/fixtures/supabase_baseline.sql` ที่จำลอง role `postgres` (ไม่ใช่ superuser), `anon`, `authenticated`, `service_role`, default privileges แบบ Supabase, ฟังก์ชัน และ `ensure_rls`

**ผล: 37 ผ่าน, 0 ล้มเหลว**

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
| 9. ACL เดิมเป็น `NULL` | ก่อนรันทุก role มีสิทธิ์ผ่าน PUBLIC, หลังรันเหลือแค่ owner, RLS อัตโนมัติยังทำงาน, rollback คืนสิทธิ์ใช้งานจริงเท่าเดิม | ผ่าน 7/7 |

Static review:

- `sqlfluff lint --dialect postgres` บน migration และ rollback: ผ่าน
- `shellcheck` บน test script: ผ่าน
- `psql` parse และรันจริงทั้งสองไฟล์ใน Postgres 17: ผ่าน
- ตรวจด้วยตา: ทุก identifier ระบุ schema, ใช้ `format('%I')` กับชื่อ role, ไม่มีคีย์หรือรหัสผ่านจริง (รหัสใน fixture ใช้เฉพาะ container ทดสอบ)

### ข้อจำกัดของ Fixture

| หัวข้อ | Fixture ในเครื่อง | Project A จริง | ผล |
| --- | --- | --- | --- |
| Image | `postgres:17` (17.12) ธรรมดา | Supabase Postgres 17.12 มี extension และ hook ของ Supabase | พฤติกรรม GRANT/REVOKE และ event trigger เป็นของ Postgres core จึงเหมือนกัน [สมมติฐาน ว่าไม่มี hook ของ Supabase ไปเปลี่ยนผล] |
| Body ของ `rls_auto_enable()` | เขียนขึ้นใหม่จากผลตรวจ 3 ธ.ค. | ยังไม่ได้อ่านซ้ำในรอบนี้ (ห้ามรัน SQL) | migration ไม่แตะ body จึงสำคัญน้อย แต่ test ข้อ 3 ขึ้นกับว่า body เปิด RLS แบบนี้ ตรวจในขั้น 8.1 |
| ACL เดิม | ทดสอบทั้งแบบ grant ระบุชื่อ และแบบ `NULL` | ยังไม่รู้ว่าเป็นแบบไหน | ครอบคลุมทั้งสองแบบแล้ว ขั้น 8.1 จะบอกแบบจริง |
| Role | `postgres` ไม่ใช่ superuser, `supabase_admin` เป็น superuser | เหมือนกัน แต่ Supabase มี role อื่นเพิ่ม (`authenticator`, `pgbouncer`, `supabase_*`) | role ที่เพิ่มไม่ได้รับผลจาก migration (revoke เฉพาะ PUBLIC, `anon`, `authenticated`) |
| Event trigger อื่น | ไม่มี (มีแค่ `ensure_rls`) | 6 ตัวของ `supabase_admin` | migration ไม่แตะ แต่ test ไม่ได้ยืนยันว่ามันทำงานร่วมกันได้ |
| Membership | `anon`, `authenticated`, `service_role` เป็นสมาชิกของ `postgres` (grant ให้ postgres) | คล้ายกัน | ถ้า `anon`/`authenticated` ได้สิทธิ์ทางอ้อมผ่าน role อื่น การตรวจหลัง revoke จะ error และย้อนกลับ |

### ข้อจำกัดของการทดสอบ PostgREST

- **ไม่ได้ทดสอบ PostgREST เลย** ทั้งก่อนและหลัง: test เรียกฟังก์ชันด้วย `SET ROLE anon` ใน psql ซึ่งเป็นสิ่งที่ PostgREST ทำเบื้องหลัง แต่ไม่ได้ผ่าน HTTP, JWT หรือ schema cache
- **คาดว่าหลังรัน** `POST /rest/v1/rpc/rls_auto_enable` จะได้ HTTP 401 (anon) หรือ 403 (authenticated) พร้อม code `42501` (permission denied) [สมมติฐาน]
- **คาดว่าก่อนรัน** endpoint ได้ error จาก Postgres (`trigger functions can only be called as triggers`) ไม่ได้รันฟังก์ชันจริง [สมมติฐาน] หรือ PostgREST อาจไม่แสดงฟังก์ชันที่คืนค่า `event_trigger` ใน schema cache เลย ซึ่งยังไม่ได้ตรวจ
- **วิธีปิดช่องว่างนี้** (ต้องได้รับอนุมัติ ทำหลังขั้น 8.2): ดู security advisor ว่า 0028/0029 หายไป และเรียก endpoint ด้วย anon key หนึ่งครั้ง ต้องได้ permission denied ทั้งสองอย่างเป็นการอ่าน/เรียกที่ล้มเหลว ไม่เปลี่ยนข้อมูล
- **อีกทางเลือก:** ทดสอบด้วย Supabase local stack (`supabase start`) ซึ่งมี PostgREST จริง ทำได้ใน Phase 2

## 8. ขั้นตอนเมื่อเจ้าของอนุมัติให้รันจริง

แต่ละขั้นต้องได้รับอนุมัติแยก

0. **ยืนยันว่า Supabase GitHub integration ไม่ deploy อัตโนมัติ** (เจ้าของตรวจในแดชบอร์ด ดูหัวข้อ 11) ต้องทำก่อน Merge PR นี้

1. **ตรวจซ้ำแบบอ่านอย่างเดียว** บน Project A ทุกคำสั่งเป็น `SELECT` ไม่เขียนข้อมูล และ**บันทึกผลทั้งหมดไว้** เพื่อเทียบหลังรันและหลัง rollback

    ```sql
    -- 8.1.1 ใครกำลังรัน (migration ต้องรันด้วย postgres ซึ่งเป็น owner)
    select current_user, session_user,
           (select rolsuper from pg_roles where rolname = current_user) as is_superuser;

    -- 8.1.2 มีฟังก์ชันชื่อนี้กี่ตัว (ต้องมีตัวเดียว ไม่มีอาร์กิวเมนต์)
    select p.oid::regprocedure, n.nspname
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where p.proname = 'rls_auto_enable';

    -- 8.1.3 Definition, owner, security definer, search_path, ACL
    select p.oid::regprocedure, pg_get_userbyid(p.proowner) as owner,
           p.prosecdef, p.proconfig, p.prorettype::regtype as returns,
           p.proacl, pg_get_functiondef(p.oid)
      from pg_proc p
     where p.oid = to_regprocedure('public.rls_auto_enable()');

    -- 8.1.4 Grants แบบแยกบรรทัด (grantee 0 = PUBLIC; ไม่มีแถวและ proacl เป็น NULL = ACL ค่าเริ่มต้น)
    select case a.grantee when 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end as grantee,
           pg_get_userbyid(a.grantor) as grantor, a.privilege_type, a.is_grantable
      from pg_proc p, aclexplode(p.proacl) a
     where p.oid = to_regprocedure('public.rls_auto_enable()');

    -- 8.1.5 สิทธิ์ใช้งานจริงของแต่ละ role
    select r as role,
           has_function_privilege(r, 'public.rls_auto_enable()', 'EXECUTE') as can_execute
      from unnest(array['public', 'anon', 'authenticated', 'service_role', 'postgres']) as r;

    -- 8.1.6 Default privileges ของ schema public (ที่มาของ grant ระบุชื่อ)
    select pg_get_userbyid(d.defaclrole) as for_role, d.defaclobjtype, d.defaclacl
      from pg_default_acl d
     where d.defaclnamespace = 'public'::regnamespace;

    -- 8.1.7 Event trigger ทั้งหมด (ensure_rls ต้องเปิดอยู่ และอีก 6 ตัวเป็นของ supabase_admin)
    select e.evtname, e.evtevent, e.evttags, e.evtenabled,
           pg_get_userbyid(e.evtowner) as owner, e.evtfoid::regprocedure as function
      from pg_event_trigger e
     order by e.evtname;

    -- 8.1.8 Dependencies ของฟังก์ชัน
    select classid::regclass as catalog, objid, objsubid, deptype
      from pg_depend
     where refclassid = 'pg_proc'::regclass
       and refobjid = to_regprocedure('public.rls_auto_enable()');

    -- 8.1.9 ตารางใน public และสถานะ RLS (ตอนนี้ต้องว่าง)
    select c.relname, c.relkind, c.relrowsecurity
      from pg_class c
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p');
    ```

    แนะนำให้ครอบทั้งชุดด้วย `begin transaction read only;` … `rollback;` เพื่อให้ Postgres ปฏิเสธการเขียนใด ๆ ทั้งหมดนี้ทดสอบแล้วว่ารันได้ใน transaction แบบ read only ด้วย role `postgres` (ไม่ใช่ superuser) บน fixture ในเครื่อง

    เพิ่มเติม (ไม่ต้องใช้ SQL): security advisor, รายการ migration และรายการ branch ของ Project A

    **เงื่อนไขหยุด:** ถ้า 8.1.1 ไม่ใช่ `postgres`, 8.1.2 มีมากกว่า 1 แถว, 8.1.3 ไม่ใช่ `event_trigger` / owner ไม่ใช่ `postgres`, หรือ 8.1.7 `ensure_rls` ไม่ได้เปิด (`evtenabled` ไม่ใช่ `O`): หยุดและรายงาน

2. **รัน migration** `0001_security_baseline.sql` บน Project A
3. **ตรวจหลังรัน (SELECT อย่างเดียว):** รัน 8.1.4 และ 8.1.5 ซ้ำ `anon`, `authenticated`, PUBLIC ต้องเป็น false และ `postgres` ต้องเป็น true; รัน 8.1.7 ซ้ำ `ensure_rls` ต้องยังเป็น `O`; security advisor ต้องไม่มี 0028/0029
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

## 11. การ deploy อัตโนมัติ (ตรวจในรอบ PR review)

| ระบบ | ผลตรวจ | สถานะ |
| --- | --- | --- |
| GitHub Actions | มีแค่ `.github/workflows/ci.yml`: `pnpm install`, สคริปต์ตรวจ Google Fonts, `pnpm build`, `pnpm typecheck` ไม่มี Supabase CLI, `psql`, secret หรือ `db push` | [ยืนยันแล้ว] ไม่รัน migration |
| `package.json` | ไม่มี `postinstall` / `prebuild` / script ที่เกี่ยวกับ Supabase | [ยืนยันแล้ว] |
| Vercel | ไม่มี `vercel.json` ใน repo; build log ของ PR นี้ (โปรเจกต์ `kairichytesting` ที่ถือโดเมน Production) รันแค่ `pnpm install` + `next build`; ทีมไม่มี Vercel integration ติดตั้ง (ไม่มี Supabase–Vercel integration) | [ยืนยันแล้ว] ไม่รัน migration |
| Supabase branching | Project A ไม่มี branch | [ยืนยันแล้ว] |
| **Supabase GitHub App** | **ติดตั้งอยู่บน repo นี้** ทุก commit รวมถึงบน `main` มี check suite `supabase` สถานะ queued แต่ไม่มี check run | **[ตรวจไม่ได้] ว่าเชื่อมกับโปรเจกต์ไหน และเปิด "Deploy to production" หรือไม่** |

**ทำไมสำคัญ:** ตามเอกสาร Supabase ถ้าโปรเจกต์ใดเชื่อม GitHub integration กับ repo นี้และเปิด **Deploy to production** การ push หรือ merge เข้า `main` จะรัน migration ใหม่ใน `supabase/migrations` บนโปรเจกต์นั้นอัตโนมัติ ใช้ได้ทุกแพ็กเกจรวมถึง Free ([เอกสาร](https://supabase.com/docs/guides/deployment/branching/github-integration)) ถ้าเป็นอย่างนั้น การ Merge PR นี้จะรัน 0001 บน Project A (หรือ Project B) ทันทีโดยไม่ผ่านขั้นตอนอนุมัติในหัวข้อ 8

การที่ไม่มี check run เลยในทุก commit บอกเป็นนัยว่ายังไม่มีโปรเจกต์ใดใช้งาน integration นี้ แต่ยังไม่ใช่หลักฐานยืนยัน

**ก่อน Merge เจ้าของต้องตรวจ:**

1. Supabase Dashboard → Project A → Project Settings → Integrations → GitHub Integration: ไม่ได้เชื่อม repo นี้ หรือถ้าเชื่อมอยู่ "Deploy to production" ต้องปิด
2. ตรวจแบบเดียวกันใน Project B (ดูอย่างเดียว ห้ามแก้)
3. ถ้าไม่ได้ใช้: GitHub → Settings → Integrations → Applications → Supabase ถอดสิทธิ์ repo นี้ได้ (ไม่บังคับ)

**ทางเลือกถ้ายังไม่แน่ใจ:** ย้ายไฟล์ออกจาก `supabase/migrations/` ไปไว้ที่โฟลเดอร์ที่ integration ไม่อ่าน (เช่น `supabase/pending/`) ก่อน Merge แล้วค่อยย้ายกลับตอนได้รับอนุมัติให้รันจริง
