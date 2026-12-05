# KAI RICHY — Phase 2: โครงสร้างฐานข้อมูลสินค้า (Supabase Project A)

**สถานะ:** เตรียมไว้และทดสอบบน Docker ในเครื่องแล้ว **ยังไม่ได้รันบน Project A**
การรัน migration, seed หรือ SQL ใดๆ บน Project A ต้องได้รับอนุมัติจากเจ้าของแยกต่างหาก
เว็บไซต์ที่ใช้งานอยู่ไม่เปลี่ยน: ไฟล์ใน `src/` ที่แก้มีเพียง `src/data/products.ts` (รวม kr-v2-008 เข้ากับ kr-008 ตามที่เจ้าของยืนยัน ดูหัวข้อ 1.2)
และตรวจแล้วว่าหน้า HTML ทั้ง 43 หน้า, sitemap และ robots เหมือนเดิม (ดูหัวข้อ 4)

Project: Supabase Project A เท่านั้น (`waaspffxykxvoxgdmplt`, Tokyo) ไม่ใช้ Project B

---

## 1. ผลการตรวจสอบก่อนเริ่ม (Step 1)

| รายการ | ผล |
|---|---|
| Baseline | `main` @ `8822507` (merge PR #10, Phase 1) |
| Project A ปัจจุบัน | `public` มี 0 ตาราง (ตรวจแบบ read-only ใน Phase 1 หลังได้รับอนุมัติ) ไม่ได้เชื่อมต่อซ้ำใน Phase 2 |
| แหล่งข้อมูลจริง | `src/data/products.ts` + `categories.ts` + `catalog-manifest.json` (KAI_RICHY_DB_v4) |
| `validateCatalog()` | ผ่าน 0 ข้อผิดพลาด |
| เอกสาร “Phase A, B, C” | ไม่พบใน repo (ไม่มีโฟลเดอร์ `docs/` อื่นนอกจาก `supabase-security.md`) ไฟล์ที่ CHANGELOG อ้างถึง เช่น `docs/PRODUCT-MATCHING-2026-11-21.md`, `docs/IMAGE-INVENTORY-FINAL.csv` และโฟลเดอร์ `scripts/` ไม่อยู่ใน repo |
| Branch `New-Richy`, `Richy` | ประวัติ git แยกจาก `main` (no merge base) ไม่ได้ใช้เป็นแหล่งข้อมูล |

### จำนวนสินค้า

`products.ts` สร้างสินค้าทั้งหมด **31 รายการ ทุกรายการ published** และ import ทั้งหมด
ไม่มีการเพิ่ม เปลี่ยนชื่อ หรือแก้ไขข้อมูลสินค้าใดๆ

(เดิมมี 32 รายการ: `kr-v2-008` เป็น draft แยก เจ้าของยืนยันเมื่อ 3 ธ.ค. 2026 ว่าเป็นแหวนชิ้นเดียวกับ `kr-008` จึงรวมเป็นรายการเดียว ดูหัวข้อ 1.2)

- `draft-001` … `draft-006` (รูปถ่ายชุดแรก 1 รูป/รายการ, published)
- `kr-001`–`kr-005`, `kr-008`–`kr-014`, `kr-017` (published)
- `kr-v2-001`, `002`, `003a`, `004`, `005`, `006`, `009`–`014` (published)

**`kr-v2-003a` เป็นสินค้าชิ้นเดียว** (จี้กางเขนทอง): รูปจากกลุ่ม 003a, 003b, 003c รวมอยู่ในสินค้านี้ เรียงตามลำดับ 003a → 003b → 003c
ไม่มีแถว `kr-v2-003b` / `kr-v2-003c` ในตาราง products (ตรงกับกฎของเจ้าของวันที่ 29 พ.ย. 2026 ใน products.ts)

### 1.2 kr-008 และ KR-V2-008: สินค้าชิ้นเดียวกัน (เจ้าของยืนยัน 3 ธ.ค. 2026)

KR-008 และ KR-V2-008 คือแหวนทองเพชรสามเม็ดวงเดียวกัน ไม่ใช่นาฬิกา
(manifest ยังมีป้าย `ownerType: "Watch"` / "White ceramic watch (v2 photo set)" ของกลุ่ม KR-V2-008 ซึ่ง**คงไว้เป็นหลักฐานต้นทาง ไม่ได้แก้**)

| | ผล |
|---|---|
| สินค้าหลัก | **`kr-008`** (URL `/products/kr-008` เดิม, อยู่ใน sitemap) ข้อมูลทุกช่องเหมือนเดิม: ชื่อ คำอธิบาย ทอง 6.6 กรัม เพชร 15 ตัง ไซซ์ 60 ราคาว่าง รหัสสินค้าว่าง |
| `kr-v2-008` | ไม่มีเป็นสินค้าแยกแล้ว (เดิมเป็น draft ไม่เคยมีหน้าเว็บ จึงไม่ต้อง redirect) |
| ประวัติ | `internal.mergedGroups: ["KR-V2-008"]` ใน kr-008 (`product_notes`) และกลุ่ม KR-V2-008 ยังอยู่ใน manifest ครบ |
| รูปที่แสดง | 2 รูปเดิม: KR-008_01, KR-008_02 (ไม่เปลี่ยน) |
| รูปประวัติที่ซ่อน | 4 รูป: KR-V2-008_01, _02 (`exact-duplicate`: ไฟล์ใน repo เป็นสำเนาของ KR-008_01/02 ทุกไบต์), KR-V2-008_03, _04 (`photo-file-missing`) |
| สินค้าซ้ำ | ไม่มี |

**รูปต้นฉบับชุด v2 ทั้ง 4 รูป: สถานะ "รอเจ้าของตรวจสอบ"** ไม่ถือว่าเป็นรูปที่ไม่จำเป็น
manifest ระบุว่าต้นฉบับ v2 (`KR-008_01`–`04.jpg` ใน `KAI_RICHY_Product_Level_Catalog_v2`) เป็นไฟล์ 1500×2000 ที่ md5 ไม่ซ้ำกับรูป KR-008
จึงอาจเป็นรูปแหวนความละเอียดสูงที่ยังไม่เคยอัปโหลด ไฟล์ใน repo ตอนนี้เป็นเพียงสำเนารูป KR-008 (600×800, 601×480)
ขนาดที่บันทึกในแถวรูปที่ซ่อนมาจาก manifest (750×1000) ไม่ใช่ขนาดของไฟล์สำเนา
การนำรูปชุดนี้มาแสดงต้องทำเป็นการเปลี่ยนแปลงแยก และได้รับอนุมัติก่อน

การรวมไม่สามารถนำรูปกลับมาแสดงได้: รูปของกลุ่มใน `mergedGroups` ไม่ถูกเพิ่มใน gallery (`images` ของ kr-008 ไม่เปลี่ยน)
และ compare script ข้อ 4 จะ FAIL ถ้ารูปของกลุ่มที่ถูกรวมเป็น public หรือประวัติการรวมหาย

### 1.3 ผลตรวจไฟล์รูปภาพ (3 ธ.ค. 2026)

- ไฟล์รูปที่มีอยู่ทั้ง 234 ไฟล์ (gallery/card/thumb) ขนาดตรงกับ manifest ยกเว้น KR-V2-008_01/02 (สำเนาของ KR-008)
- รูปที่ซ่อนเพราะซ้ำ 21 รูป ตรวจด้วยตาและ perceptual hash แล้วเป็นสินค้าชิ้นเดียวกันถ่ายมุมใกล้กัน ไม่ใช่ไฟล์เดียวกัน ไม่มีรูปใดถูกใช้กับหลายสินค้า
- ไฟล์ที่ไม่มีใน repo 5 รูป (KR-001_07/08/09, KR-V2-008_03/04) ไม่เคยอยู่ใน git history ทุก branch: รายการถูกเพิ่มใน manifest เมื่อ 29 พ.ย. แต่ไม่เคยอัปโหลดไฟล์ (ไม่ได้ถูกลบหรือเปลี่ยนชื่อ)
- KR-001_08/09 ถูกระบุว่าเป็นรูปซ้ำในโค้ด แต่ยืนยันจากไฟล์ไม่ได้ (ไม่มีไฟล์) ต้องให้เจ้าของดูจากต้นฉบับ
- ระวังชื่อไฟล์ชนกันเมื่ออัปโหลด: ในชุด v2 ไฟล์ `KR-007_*` คือรูปของ KR-001 (นาฬิกา Rolex) ไม่ใช่ KR-007 (กรอบทอง) ของชุด DB_v4; ส่วน `KR-008_*` ของชุด v2 คือแหวน kr-008
- เว็บไซต์และ SEO: รูปที่ซ่อนและรูปที่ไฟล์หายไม่ปรากฏใน HTML, sitemap หรือ OG image เลย

### กลุ่มรูปที่ไม่ได้ import เป็นสินค้า (ตามการตัดสินใจเดิมของเจ้าของ)

| กลุ่ม | สถานะใน manifest | เหตุผล |
|---|---|---|
| KR-006, KR-007 | unpublished | กรอบทอง ยังไม่อนุญาตให้เผยแพร่ |
| KR-015 | unpublished | จี้พระ ยังไม่อนุญาตให้เผยแพร่ |
| KR-016 | duplicate | ซ้ำกับ KR-003_06 |
| KR-STORE | about | รูปร้านสำหรับหน้า About ไม่ใช่สินค้า |

### รูปภาพ

- `product_images` เก็บ **88 แถว**: **60 รูป public** (ตรงกับรูปที่เว็บแสดงทุกรูป ตามลำดับเดิม) + **28 รูป hidden** (`is_public = false`)
- รูป hidden เก็บไว้เพื่อไม่ให้ความสัมพันธ์รูป-สินค้าหายไป และไม่แสดงต่อสาธารณะ
  - `near-duplicate` (21 รูป): รูปใน `DUPLICATE_PHOTOS` ไฟล์มีอยู่ใน `public/` แต่เป็นมุมใกล้กัน
  - `exact-duplicate` (2 รูป): KR-V2-008_01/02 ไฟล์ใน repo เหมือนรูปที่แสดงอยู่แล้วทุกไบต์ (ต้นฉบับ v2 รอตรวจ ดู 1.2)
  - `photo-file-missing` (5 รูป): ไฟล์ไม่อยู่ใน repo ได้แก่ `KR-001_07`, `KR-001_08`, `KR-001_09`, `KR-V2-008_03`, `KR-V2-008_04` — *KR-001_08/09 ไม่ได้ระบุใน comment ของโค้ดว่าไฟล์หาย (ระบุว่าเป็นรูปซ้ำ) แต่ตรวจแล้วไม่มีไฟล์จริง*
- รูป public ทุกรูป (gallery, card, thumb) มีไฟล์อยู่จริงใน `public/` (ตรวจโดย compare script)

---

## 2. โครงสร้างฐานข้อมูล (migration `0002_catalog_schema.sql`)

| ตาราง | หน้าที่ |
|---|---|
| `categories` | 6 หมวด (เหมือน `categories.ts`) |
| `products` | 1 แถวต่อสินค้า (31 แถว), `id` เดิม (`kr-001`, `draft-001`, …), `sort_order` = ลำดับเดิมบนเว็บ, ธง `confirmed_*` ครบทุกช่อง |
| `product_notes` | บันทึกภายใน (`internal` ใน products.ts) แยกตารางเพื่อให้เฉพาะ admin เห็น |
| `product_images` | รูปของสินค้า, `asset_id` = ชื่อรูปเดิม, `source_group` = กลุ่มใน manifest, `md5`, ขนาดรูป gallery/card/thumb |
| `product_slug_redirects` | slug เก่าของสินค้า (`old_slug` → `product_id`) สำหรับ redirect 301 เมื่อเปลี่ยน URL ใน Phase 3 ว่างหลัง seed |
| `admin_users` | ผู้ใช้ Supabase Auth ที่เป็น admin |
| `audit_log` | บันทึกการเปลี่ยนแปลงทุกแถว (append-only) |

ฟังก์ชัน `private.is_admin()` อยู่ใน schema `private` ซึ่งไม่ถูกเปิดผ่าน Data API

Index: ทุก foreign key มี index (รวม `products_category_id_idx` บน `products.category_id`) และไม่มี index ซ้ำ (`product_images` ใช้ unique index ของ `product_images_order_once`)

### สเปกสินค้า (ไม่เก็บซ้ำ)

- **คอลัมน์เฉพาะเป็นข้อมูลหลัก:** `material` (วัสดุ), `gold_weight` (น้ำหนักทอง), `diamond_weight` (น้ำหนักเพชร), `ring_size` (ไซซ์)
- **`attributes` (jsonb) เก็บเฉพาะสเปกเพิ่มเติม** เช่น ขนาดตัวเรือน ระบบการทำงาน รูปแบบ `[{"label", "value"}]`
- constraint `products_attributes_no_dedicated` ห้ามใส่ 4 สเปกข้างบนใน `attributes` และ `products_attributes_shape` บังคับให้ทุกรายการมี label และ value เป็นข้อความที่ไม่ว่าง
- "ว่าง" ใช้กฎเดียวกันทั้ง 4 คอลัมน์เฉพาะและ label/value ใน `attributes`: ค่าที่มีแต่ whitespace ทุกชนิด (ช่องว่าง, tab, newline) ไม่ผ่าน (regex `^\s*$`) ส่วน null = ไม่ได้ตั้งค่า (W1)
- รายการสเปกที่เว็บแสดง = คอลัมน์เฉพาะที่มีค่า (ตามลำดับข้างบน) ต่อด้วย `attributes` ซึ่งตรงกับ `Product.attributes` ใน products.ts (compare script ตรวจ)
- ข้อมูลปัจจุบัน: 9 ค่าในคอลัมน์เฉพาะ (3 สินค้า) + 4 สเปกเพิ่มเติมใน `attributes` (`kr-001`, `kr-v2-014`) = 13 แถวเท่ากับบนเว็บ

### กฎทำความสะอาดสเปก (migration `0004_spec_normalize.sql`, W2: รันบน Project A แล้ว 2026-12-04)

trigger `normalize_specs` (BEFORE INSERT / UPDATE OF `material`, `gold_weight`, `diamond_weight`, `ring_size`, `attributes`) ทำความสะอาดก่อนบันทึก แล้วปฏิเสธถ้ายังผิดกฎ audit_log จึงบันทึกค่าที่ทำความสะอาดแล้ว

- **ทำความสะอาด (`private.spec_clean`):** Unicode NFC (ไม่ใช้ NFKC เพราะจะเปลี่ยนสระอำ), ลบ ZWSP U+200B / WORD JOINER U+2060 / BOM U+FEFF, เปลี่ยน whitespace ทุกชนิด (tab, newline, NBSP, U+2000-U+200A, U+3000 ฯลฯ) เป็นช่องว่างปกติ, ยุบช่องว่างซ้ำ และตัดหัวท้าย ตัวอักษรไทย วรรณยุกต์ และอักขระอื่นเก็บตามที่พิมพ์ ZWNJ/ZWJ เก็บไว้ (ใช้ใน emoji)
- **เทียบ label (`private.spec_key`, ไม่บันทึก):** ทำความสะอาด แล้วถือว่า "ํา" (นิคหิต+สระอา) เท่ากับ "ำ", ตัดช่องว่าง และเป็นตัวพิมพ์เล็ก
- **ปฏิเสธ (error `check_violation` พร้อมชื่อกฎ):**
  - `products_spec_blank` ว่างหลังทำความสะอาด
  - `products_spec_too_long` label เกิน 40 หรือ value เกิน 120 ตัวอักษร (นับ code point, 4 คอลัมน์เฉพาะนับเป็น value)
  - `products_attributes_too_many` เกิน 20 รายการต่อสินค้า
  - `products_attributes_item_shape` รายการที่ไม่ใช่ `{"label": ข้อความ, "value": ข้อความ}` พอดี (มี key อื่นก็ไม่ผ่าน)
  - `products_attributes_dedicated_label` label เป็น 4 สเปกเฉพาะหรือคำพ้อง: ไซส์, ขนาดแหวน, size, ring size, วัสดุทำ, material, น้ำหนักทองคำ, gold weight, น้ำหนักเพชร (กะรัต), diamond weight
  - `products_attributes_duplicate_label` label ซ้ำกันในสินค้าเดียว
- **ข้อมูลเดิมไม่ถูกแก้:** 0004 ไม่มี UPDATE ท้าย migration มี guard ตรวจทุกแถวเดิม ถ้ามีแถวใดจะถูกเปลี่ยนหรือผิดกฎ migration จะ abort ทั้งหมด (ต้องรันเป็น transaction เดียว)
- ไม่เพิ่ม grant ใด ๆ ฟังก์ชันใหม่ทั้ง 4 อยู่ใน `private` และ revoke EXECUTE จาก PUBLIC ไม่แตะ RLS, policy, auth และเว็บไซต์ (เว็บอ่าน `src/data`)
- rollback: `supabase/rollback/0004_spec_normalize.down.sql` (ไม่แก้ข้อมูล) ต้องรันก่อน rollback ของ 0002

### Slug redirects (Phase 3, SEO)

- เมื่อเปลี่ยน `products.slug` trigger `record_old_slug` บันทึก slug เก่าลง `product_slug_redirects` อัตโนมัติ
- slug ที่ใช้งานอยู่เป็น redirect ไม่ได้ (`guard_redirect_slug`) และสินค้าอื่นจะใช้ slug เก่าของสินค้าหนึ่งไม่ได้ (`guard_product_slug`)
- ถ้าสินค้ากลับไปใช้ slug เก่าของตัวเอง redirect ของ slug นั้นถูกลบ (URL กลับมาใช้งาน)
- ลบสินค้า → redirect ของสินค้านั้นถูกลบตาม (cascade)
- ฟังก์ชัน trigger ทั้ง 3 เป็น SECURITY DEFINER ใน schema `private`, `search_path = ''`, ไม่มี role ใดได้ EXECUTE
- **แก้พร้อมกันหลาย admin (migration `0005_slug_concurrency_lock.sql`, W3: รันบน Project A แล้ว 2026-12-04):** `guard_product_slug` และ `guard_redirect_slug` lock slug ที่เกี่ยวข้อง (slug ใหม่ และ slug เดิมเมื่อ UPDATE) ด้วย `pg_advisory_xact_lock` ผ่าน `private.lock_slugs` ก่อนตรวจ transaction ที่สองที่ใช้ slug เดียวกันจะรอจนอันแรกจบ แล้วตรวจกับข้อมูลที่ commit แล้ว จึงไม่มีทางเกิด slug ที่ใช้งานอยู่และเป็น redirect พร้อมกัน lock เรียงตาม hash เสมอ (ไม่ deadlock ภายในคำสั่งเดียว) และปลดเองเมื่อ commit/rollback
  - ก่อน 0005 ทดสอบใน Docker แล้วเกิดจริง 5 กรณี (เปลี่ยน slug + อีกคนใช้ slug ที่เพิ่งว่าง, เพิ่ม redirect + ตั้ง slug เดียวกัน, ตั้ง slug + เพิ่ม redirect เดียวกัน, สินค้าใหม่ + redirect เดียวกัน) ส่วน slug ซ้ำและ redirect ซ้ำถูก UNIQUE/PK กันอยู่แล้ว
  - redirect ชี้ไปที่ `product_id` ไม่ใช่ slug จึงวนลูปหรือต่อกันหลายทอดไม่ได้
  - rollback: `supabase/rollback/0005_slug_concurrency_lock.down.sql` คืนฟังก์ชันแบบ 0002 ทุก byte (ลำดับ rollback: 0005, 0004, 0002)

### สิทธิ์การเข้าถึง

| ผู้ใช้ | อ่าน | เขียน |
|---|---|---|
| สาธารณะ (anon) | categories, สินค้า **published** เท่านั้น, รูป public ของสินค้า published, redirect ของสินค้า published | ไม่ได้ |
| ผู้ใช้ที่ login แต่ไม่ใช่ admin | เหมือน anon | ไม่ได้ |
| admin ที่ **ยังไม่ผ่าน MFA (aal1)** | เหมือน anon | ไม่ได้ |
| admin ที่ผ่าน MFA (aal2) | ทุกอย่าง รวม draft, รูป hidden, notes, redirect ทั้งหมด, audit_log, admin_users | categories, products, product_notes, product_images, product_slug_redirects |
| service_role / SQL ของเจ้าของ | ทุกอย่าง | จัดการ admin_users (API แก้ admin_users ไม่ได้ เพื่อกันการยกระดับสิทธิ์ตัวเอง) |

- แต่ละตารางมี SELECT policy **ตัวเดียวต่อ role**: anon ใช้กฎสาธารณะ, authenticated ใช้ "กฎสาธารณะ OR admin" ใน policy เดียว (ผลเท่ากับ 2 policy เดิม ไม่มีคำเตือน `multiple_permissive_policies`)
- ตัด TRUNCATE / REFERENCES / TRIGGER ออกจาก anon และ authenticated (Project A ให้สิทธิ์เหล่านี้โดย default และ TRUNCATE ข้าม RLS ได้)
- `audit_log`: ไม่มีใครแก้หรือลบได้ แม้แต่เจ้าของตาราง (trigger บล็อก UPDATE/DELETE/TRUNCATE) service_role อ่านได้อย่างเดียว

### กฎความถูกต้องของข้อมูล (CHECK constraints ตาม `validate.ts`)

- มีค่าในช่องใดได้ก็ต่อเมื่อธง `confirmed_*` ของช่องนั้นเป็น true (ชื่อ, หมวด, ประเภท, คำอธิบาย, รหัส, ราคา, คุณสมบัติ, วัสดุ/น้ำหนัก/ไซซ์)
- สินค้า published ต้องมีชื่อและหมวดที่ยืนยันแล้ว
- สินค้าที่ `photo-needs-owner-confirmation` ใส่รหัสสินค้าไม่ได้
- รูป public ต้องมี alt text, รูปเดียวกันซ้ำในสินค้าเดียวกันไม่ได้, ลำดับรูปซ้ำไม่ได้
- หมวดที่มีสินค้าใช้อยู่ลบไม่ได้, หมวดที่ไม่มีอยู่ใช้ไม่ได้

---

## 3. ไฟล์ใน PR นี้

| ไฟล์ | หน้าที่ |
|---|---|
| `supabase/migrations/0002_catalog_schema.sql` | สร้างตาราง ฟังก์ชัน RLS สิทธิ์ audit (ไม่มีข้อมูล) |
| `supabase/rollback/0002_catalog_schema.down.sql` | ย้อนกลับ (**ลบตารางและข้อมูลทั้งหมด**) |
| `supabase/seed/catalog_seed.sql` | ข้อมูลสินค้า 31 รายการ **สร้างอัตโนมัติจาก src/data ห้ามแก้ด้วยมือ** |
| `supabase/scripts/build-catalog-seed.mjs` | สร้าง seed จาก `src/data` (`--check` ตรวจว่า seed ไม่ล้าสมัย) |
| `supabase/scripts/export-catalog.sql` | export ข้อมูลจาก DB เป็น JSON แบบ read-only |
| `supabase/scripts/compare-catalog.mjs` | เปรียบเทียบ DB กับ `src/data` ทุกช่อง ทุกรูป ทุกลำดับ |
| `supabase/scripts/lib/catalog-source.mjs` | compile `src/data` ด้วย TypeScript ของ repo แล้วแปลงเป็นแถวที่คาดหวัง |
| `supabase/tests/0002_catalog_schema.test.sh` | ทดสอบทั้งหมดบน Docker |
| `supabase/tests/fixtures/supabase_auth.sql` | จำลอง schema `auth` ของ Supabase สำหรับทดสอบ |
| `supabase/tests/fixtures/supabase_baseline.sql` | เพิ่ม 1 บรรทัด: `postgres` สร้าง schema ได้ (เหมือน Supabase) |

### compare script ตรวจอะไร

1. **แถว**: ทุกแถวในทุกตารางตรงกับค่าที่คาดจาก `src/data` ทุกช่อง ไม่ขาด ไม่เกิน
2. **สร้างกลับ**: สร้าง Product object จาก DB อย่างเดียว แล้วเทียบกับ object ที่เว็บใช้จริง (หลังกฎของเจ้าของทุกข้อใน products.ts ทำงานแล้ว) รวมรูปและลำดับรูป ส่วนนี้ไม่ได้ใช้โค้ดสร้าง seed
3. **รูป**: รูปทุกรูปของกลุ่มที่ import อยู่ในสินค้าที่ถูกต้องเพียงครั้งเดียว ไม่มีรูปของกลุ่มที่ไม่ใช่สินค้า และไฟล์รูป public มีอยู่จริง
4. **การรวมสินค้า**: ทุกกลุ่มใน `mergedGroups` มีประวัติใน `product_notes`, ไม่มีแถวสินค้าแยกของตัวเอง, รูปทุกรูปอยู่ใต้สินค้าหลัก และ**ไม่มีรูปใดเป็น public**

การทดสอบยืนยันว่า script **จับความผิดพลาดได้จริง**: แก้ชื่อสินค้า, ย้ายรูปไปสินค้าอื่น, สลับลำดับรูป, แก้ notes, เปิดรูปของกลุ่มที่ถูกรวมให้แสดง, ลบประวัติการรวม → script FAIL ทุกกรณี

---

## 4. ผลการทดสอบ (รันจริงบน Docker postgres:17.12)

`bash supabase/tests/0002_catalog_schema.test.sh` → **77 passed, 0 failed** (ก่อนแก้ตาม review)

หลังแก้ตาม review (policy, index, สเปก, redirect, index ซ้ำ) ที่ HEAD `98b346c`: **104 passed, 0 failed** = 77 ข้อเดิม (2 ข้อปรับจาก 6 เป็น 7 ตาราง และเพิ่ม `product_slug_redirects` ในสิทธิ์ anon) + 27 ข้อใหม่ในกลุ่ม 7b ตรวจซ้ำใน Final Review (3 ธ.ค. 2026) บน Docker `postgres:17` = **PostgreSQL 17.12** (Debian 17.12-1.pgdg13+1)

หลังแก้ W1 (whitespace ทุกชนิดในสเปก, เจ้าของอนุมัติ 3 ธ.ค. 2026): **110 passed, 0 failed** บน **PostgreSQL 17.12** = 104 ข้อเดิม + 6 ข้อใหม่ (tab, newline, ค่าว่าง ในคอลัมน์สเปกเฉพาะและใน label/value ของ `attributes` ถูกปฏิเสธ และสเปกปัจจุบันทั้ง 13 ค่าผ่านกฎ)
`bash supabase/tests/0001_security_baseline.test.sh` → **37 passed, 0 failed** (หลังแก้ fixture)

| กลุ่ม | ตรวจ |
|---|---|
| 0 | seed ตรงกับ build ใหม่จาก src/data |
| 1 | รัน 0001 + 0002 ในฐานะ `postgres`, RLS เปิดทั้ง 7 ตาราง, สิทธิ์ anon, รันซ้ำแล้วหยุดโดยไม่เปลี่ยนอะไร |
| 2 | seed: 31 สินค้า published, 003a = 1 สินค้า 3 รูป, ไม่มี kr-v2-008, kr-008 มีรูปแสดง 2 + ซ่อน 4 ตามลำดับต้นฉบับ, ประวัติการรวมครบ, audit ทุกแถว, compare PASS, seed ซ้ำถูกปฏิเสธ |
| 3 | compare จับความต่าง 6 แบบ (รวมการเปิดรูปที่ถูกรวม และการลบประวัติการรวม) แล้ว PASS อีกครั้งหลังแก้กลับ |
| 4 | anon: เห็น 31 สินค้า / 60 รูป / 6 หมวด, ไม่เห็น draft ทดสอบ, อ่าน notes/admin/audit ไม่ได้, เขียน/truncate/เรียก is_admin ไม่ได้ |
| 5 | ผู้ใช้ login ที่ไม่ใช่ admin: เห็นเฉพาะ published, เขียนไม่ได้, ตั้งตัวเองเป็น admin ไม่ได้ |
| 6 | admin aal1 ไม่ได้สิทธิ์ admin, admin aal2 อ่าน/แก้ได้, audit บันทึก user id + ค่าเก่า/ใหม่, audit แก้/ลบ/truncate ไม่ได้ |
| 7 | CHECK constraints ทั้งหมด และข้อมูลยังตรง src/data หลังการเขียนที่ถูกปฏิเสธ |
| 7b | ไม่มี permissive policy ซ้อน, ทุก FK มี index, สิทธิ์อ่านของแต่ละ role เท่าเดิม, สเปกไม่ซ้ำ (9 + 4), constraint สเปก 3 ข้อ, whitespace ทุกชนิด (tab, newline) ถูกปฏิเสธ (W1), redirect: บันทึกอัตโนมัติ, anon อ่านได้เฉพาะของ published, audit, กันใช้ slug เก่าซ้ำ, กัน redirect ทับ slug จริง, anon/ผู้ใช้ทั่วไปเพิ่มไม่ได้, cascade, ย้อน slug, compare PASS |
| 8 | rollback, rollback ซ้ำ, ไม่กระทบ 0001 และ auth.users, apply ใหม่ + seed + compare PASS |

`pnpm typecheck` / `pnpm build`: ผ่าน
เทียบ build ก่อน/หลังรวม kr-008: หน้า HTML 43 หน้า ข้อความ รูป alt ลิงก์ meta **ต่างกัน 0 หน้า**, `sitemap.xml` และ `robots.txt` เหมือนกันทุกไบต์
production บน Vercel ไม่ได้ตั้ง `NEXT_PUBLIC_CATALOG_PREVIEW` (ตรวจแบบอ่านอย่างเดียว) จึงไม่เคยแสดง draft
Lint: `shellcheck` ผ่าน, `sqlfluff` ไม่มี parse error (มีแต่คำเตือนรูปแบบ เช่น การจัดคอลัมน์และความยาวบรรทัด)

### ข้อจำกัดของการทดสอบ

- fixture เป็นการจำลอง Supabase ไม่ใช่ Supabase จริง (`auth.uid()`/`auth.jwt()` อ่าน `request.jwt.claims` แบบเดียวกับของจริง) ไม่ได้ทดสอบผ่าน PostgREST/HTTP
- fixture ให้สิทธิ์ default ทุกอย่างแก่ anon/authenticated (กรณีแย่ที่สุด) migration ถอนสิทธิ์ทั้งหมดก่อนแล้วให้ใหม่ จึงได้ผลเดียวกับ default จริงของ Project A (`anon=Dxtm`)

---

## 5. ขั้นตอนเมื่อเจ้าของอนุมัติให้รันบน Project A (ทำครบแล้ว 2026-12-04, สถานะและหลักฐานอยู่ใน CLAUDE.md)

แต่ละขั้นต้องได้รับอนุมัติ:

0. ตรวจ read-only ว่า `public` ยังไม่มีตาราง `categories/products/product_notes/product_images/product_slug_redirects/admin_users/audit_log` และไม่มี schema `private`
1. รัน `0002_catalog_schema.sql` (ทั้งไฟล์ในธุรกรรมเดียว)
2. รัน `catalog_seed.sql` (`psql -f` ไม่ใช้ `--single-transaction`)
3. export แบบ read-only ด้วย `export-catalog.sql` แล้วรัน `compare-catalog.mjs` → ต้อง PASS
4. ตรวจ advisors (security และ performance) ต้องไม่มี lint ใหม่
5. เพิ่ม admin: เจ้าของบอก user id ของบัญชี Auth (ที่เปิด MFA แล้ว) แล้วรัน
   `insert into public.admin_users (user_id, role) values ('<uuid>', 'owner');` ด้วย SQL ของเจ้าของ
6. (แนะนำ) บันทึกประวัติ migration: `supabase migration repair --status applied 0001` และ `0002` เพราะการรันผ่าน SQL ไม่ได้บันทึกประวัติให้ CLI
   ทำจริงโดยใช้ `execute_sql` สร้าง `supabase_migrations.schema_migrations` แล้วบันทึก 0001 และ 0002 (ไม่ได้รัน migration ซ้ำ)

ถ้าขั้น 3 ไม่ PASS: หยุด รายงาน และพิจารณา rollback (ข้อมูลยังไม่ได้ถูกใช้โดยเว็บ จึงไม่กระทบเว็บไซต์)

---

## 6. เรื่องที่ต้องให้เจ้าของยืนยัน (ไม่ได้แก้ไข คงไว้ตามเดิม)

1. **รูปต้นฉบับชุด v2 ของแหวน kr-008 (4 รูป)**: รอเจ้าของตรวจว่ายังมีไฟล์หรือไม่ (ดู 1.2)
2. ~~การจับคู่รูปที่ยังรอยืนยัน `kr-017`, `kr-v2-003a`, `kr-v2-005`, `kr-v2-012`~~ **เจ้าของยืนยันแล้ว (4 ธ.ค. 2026):** รูปทุกรูปในหน้าของทั้ง 4 สินค้าเป็นสินค้าชิ้นนั้น `src/data` และ seed เปลี่ยน `verification` เป็น `owner-confirmed` (ผลบนเว็บ: รูปตอนแชร์ลิงก์ของ 4 หน้าใช้รูปสินค้าแทนรูปกลาง) ฐานข้อมูลบน Project A แก้แล้ว 2026-12-04 (ขั้น P2): UPDATE เฉพาะคอลัมน์ `verification` ของ 4 แถวด้วย `execute_sql` เป็น transaction เดียว, `audit_log` เพิ่ม 4 แถว (id 158-161, รวม 161), ข้อมูลอื่นทั้งหมดไม่เปลี่ยน และ `compare-catalog` PASS
3. **รูปที่ไฟล์หาย** KR-001_07/08/09 เก็บเป็น hidden; KR-001_08/09 ซ้ำจริงหรือไม่ต้องดูจากต้นฉบับ
4. **`product_notes` ของ `kr-v2-003a`**: `sourceAssetIds` ยังระบุเฉพาะรูป 003a (ตามข้อมูลเดิมใน products.ts) แม้รูปจะรวม 3 กลุ่มแล้ว ไม่ได้แก้
5. **ต้องการ MFA สำหรับ admin**: `is_admin()` ให้สิทธิ์เฉพาะ session aal2 ถ้าเจ้าของไม่ต้องการเงื่อนไขนี้ ต้องแจ้งก่อน apply
6. **สคริปต์ `pnpm validate:catalog` ใช้งานไม่ได้** (ใช้ flag `--ignoreConfig` ที่ TypeScript 5.9 ไม่มี และไม่มีไฟล์ `scripts/validate-catalog.cjs`) ไม่ได้แก้เพราะอยู่นอกขอบเขต; Phase 2 เรียก `validateCatalog()` โดยตรงแทน
7. ~~index ซ้ำบน `product_images (product_id, sort_order)`~~ **แก้แล้ว (เจ้าของอนุมัติ 3 ธ.ค. 2026):** ลบ `product_images_product_idx` ออก เพราะ unique constraint `product_images_order_once` สร้าง index บนคอลัมน์เดียวกันอยู่แล้ว และครอบคลุม foreign key `product_id` ด้วย

## 7. ข้อกำหนดก่อนเปิดใช้งาน Admin UI (Phase 3) จาก Final Review

เจ้าของสั่งให้บันทึกเป็นข้อกำหนด 3 ธ.ค. 2026 (W2 ทำแล้วด้วย migration 0004, W3 ทำแล้วด้วย migration 0005):

1. **W2: normalize และ validate สเปกก่อนบันทึก** constraint `products_attributes_no_dedicated` เทียบ label แบบตรงตัวอักษร label ที่ต่างเล็กน้อย เช่น `"ไซซ์ "` (มีช่องว่างท้าย), `"ไซส์"` (สะกดต่าง) หรือมีอักขระที่มองไม่เห็นจะหลุดผ่านได้
   - **ทำแล้ว:** migration `0004_spec_normalize.sql` + rollback `supabase/rollback/0004_spec_normalize.down.sql` ทดสอบใน Docker (section 7d) และรันบน Project A แล้ว 2026-12-04 (ข้อมูลเดิมไม่เปลี่ยน หลักฐานอยู่ใน CLAUDE.md) รายละเอียดดู "กฎทำความสะอาดสเปก (0004)" ในหัวข้อ 2
   - Admin UI ใน Phase 3 ควรทำความสะอาดแบบเดียวกันก่อนส่ง เพื่อแสดงข้อผิดพลาดให้ผู้ใช้เห็นก่อนถึงฐานข้อมูล
   - ใช้รายชื่อ label เดียวกับ `dedicatedSpecs` (`supabase/scripts/lib/catalog-source.mjs`), constraint `products_attributes_no_dedicated` (0002) และรายการ `blocked` ใน 0004 ถ้าเว็บเปลี่ยนข้อความ label ต้องแก้ทุกจุดพร้อมกัน (เทสต์ 7d อ่าน `dedicatedSpecs` มาตรวจ)
2. **W3: ป้องกัน race condition ของ slug และ redirect ก่อนเปิดให้ admin หลายคนแก้พร้อมกัน** trigger `guard_product_slug` / `guard_redirect_slug` ตรวจแบบ READ COMMITTED โดยไม่ lock ถ้า 2 ธุรกรรมทำพร้อมกัน (คนหนึ่งเพิ่ม redirect `x` อีกคนตั้ง slug `x`) อาจผ่านทั้งคู่ ตอนนี้มี admin คนเดียวจึงยอมรับได้ ก่อนเพิ่ม admin คนที่สองต้องเพิ่มการป้องกัน เช่น `pg_advisory_xact_lock(hashtext(slug))` ในทั้งสอง trigger (migration ใหม่ ต้องขออนุมัติ) พร้อมเทสต์ที่รัน 2 ธุรกรรมพร้อมกัน
   - **ทำแล้ว:** migration `0005_slug_concurrency_lock.sql` + rollback ทดสอบใน Docker (section 7e: S1-S7 แบบ 2 session จริง, ลำดับ lock, deadlock, stress 20 รอบ, rollback และ apply ใหม่) รายละเอียดดู "Slug redirects" ในหัวข้อ 2
   - **ติดตั้งบน Project A แล้ว 2026-12-04 (W3 ขั้น 2):** รันด้วย `execute_sql` เป็น transaction เดียวพร้อมบันทึกประวัติ `list_migrations` แสดง 0001 security_baseline, 0002 catalog_schema, 0003 revoke_service_role_truncate, 0004 spec_normalize, 0005 slug_concurrency_lock ผลตรวจก่อน/หลัง: ข้อมูลสินค้า, จำนวนแถว 31/88/1/157 และ redirect 0, grants, RLS policies 25, auth, ฟังก์ชันอื่น และ triggers 18 ตัวไม่เปลี่ยน, slug ที่ชนกับ redirect 0, md5 source ของ `lock_slugs` และ guard ทั้งสองตรงกับที่ได้จาก repo ใน Docker, Advisors ไม่มีรายการใหม่

## 7b. เว็บไซต์อ่านแคตตาล็อกจากฐานข้อมูล (B1, เจ้าของอนุมัติ 2026-12-04)

- หน้าแรก, `/products`, `/products/[slug]`, `/categories` และ `sitemap.xml` อ่านสินค้าและหมวดหมู่จาก Project A ผ่าน REST ด้วย publishable key (role anon, RLS ใช้งาน) ไม่ใช่จาก `src/data` แล้ว
  - `src/lib/catalog-rows.ts` แปลงแถวเป็น Product/Category (ไม่มี network ทดสอบได้)
  - `src/lib/catalog-db.ts` เรียก REST, cache 300 วินาที tag `catalog`, ไม่ยอมรับรายการไม่ครบ
  - `src/lib/catalog.ts` จุดเดียวที่หน้าเว็บเรียก
- **รีเฟรช 5 นาที (ISR, `revalidate = 300`):** แก้ข้อมูลในฐานแล้วหน้าเว็บอัปเดตภายในประมาณ 5 นาทีโดยไม่ต้อง deploy สินค้าที่เผยแพร่ใหม่สร้างหน้าเมื่อมีคนเข้าครั้งแรก (`dynamicParams = true`)
- **อ่านฐานไม่ได้ = build ล้มเหลว:** ฐานล่ม, ตอบ error หรือได้สินค้า/หมวดหมู่ 0 รายการ จะ throw ตอน build ทำให้ Vercel ไม่ deploy (Production เดิมยังทำงาน) ระหว่างใช้งานจริง ISR เสิร์ฟหน้าเดิมที่ดีล่าสุดต่อ
- **slug เก่า:** URL ของ slug ใน `product_slug_redirects` redirect แบบถาวร (308) ไปยัง slug ปัจจุบัน slug ที่ไม่รู้จักได้ 404
- **โหมดตรวจฉบับร่าง** (`NEXT_PUBLIC_CATALOG_PREVIEW=1`) ยังอ่านจาก `src/data` เพราะฉบับร่างและ `internal` ไม่เปิดเผยในฐาน
- ตั้งแต่ Phase 3a ฐานข้อมูลเป็นแหล่งข้อมูลหลัก (ดูหัวข้อ 7c) `src/data` เป็นเพียงฐานอ้างอิงของ seed, เทสต์ และโหมดตรวจฉบับร่าง
- ตรวจ: `node supabase/scripts/check-site-catalog.mjs --sql` สร้าง query จากคอลัมน์ที่เว็บอ่าน รันเป็น anon แล้ว `check-site-catalog.mjs <json>` เทียบกับ `src/data` (Docker section 7f และบน Production แบบอ่านอย่างเดียว)
- build ใน container ของ Claude ต้องมี `NODE_USE_ENV_PROXY=1` (ตั้งไว้ใน `verify.sh` แล้ว) และ environment ที่อนุญาต host `waaspffxykxvoxgdmplt.supabase.co`

## 7c. Admin UI (Phase 3a, เจ้าของอนุมัติ 2026-12-04)

**แหล่งข้อมูลหลัก (Source of Truth):** ข้อมูลสินค้าบน Project A คือข้อมูลจริง Admin แก้ผ่านหน้า `/admin`
- `src/data` และ `supabase/seed/catalog_seed.sql` เป็นเพียงฐานอ้างอิงของ Phase 2 (seed ครั้งแรก, fixture ของเทสต์ Docker, โหมดตรวจฉบับร่าง)
- `compare-catalog.mjs` และ `check-site-catalog.mjs` เทียบฐานกับ `src/data` หลัง Admin แก้ข้อมูล ผลต่าง **เป็นเรื่องปกติ** และหมายถึง "ฐานเปลี่ยนจากฐานอ้างอิงแล้ว" **ห้ามใช้ผลนี้ไปแก้ Production ให้กลับเป็นค่าใน src/data** (ข้อความนี้อยู่ในหัวไฟล์ของทั้งสองสคริปต์ด้วย)
- ไม่มีช่องทางใดเขียน `src/data` ทับฐานอัตโนมัติ:
  - `build-catalog-seed.mjs` เขียนไฟล์ในเครื่องเท่านั้น
  - `catalog_seed.sql` ปฏิเสธการรันถ้าตารางแคตตาล็อกมีข้อมูล (ทดสอบใน Docker) และหัวไฟล์ระบุว่าห้ามรันกับ Project A อีก
  - compare และ check-site อ่านอย่างเดียว
  - การ build เว็บอ่านฐานแบบ anon

**สิ่งที่ Admin ทำได้ (สิทธิ์ตรวจในฐานข้อมูลด้วย RLS + `private.is_admin()` ซึ่งต้องมีแถวใน `admin_users` และ session MFA aal2):**
- ค้นหาและกรองสินค้า (สถานะ, หมวดหมู่) รวมฉบับร่าง
- เพิ่มสินค้าใหม่เป็นฉบับร่างเสมอ (`id = slug`, `sort_order` ต่อท้าย)
- แก้ไขข้อมูลสินค้า พร้อมช่องติ๊กยืนยันตามกฎ `confirmed_*`
- จัดการรูปที่มีอยู่แล้ว: เรียงลำดับ, แสดง/ซ่อน (ซ่อนต้องเลือกเหตุผลตาม constraint), แก้ alt
- เผยแพร่และยกเลิกการเผยแพร่ (มีกล่องยืนยันทั้งสองทาง)
- ดูประวัติจาก `audit_log` แบบอ่านอย่างเดียว

**สิ่งที่ไม่มีในรอบนี้:** ลบสินค้า, อัปโหลดรูป, Storage, migration ใหม่, เปลี่ยน RLS/grants/policies/`is_admin()`, service_role ใน browser

**ป้องกันการเขียนทับกัน:** ทุก UPDATE ส่ง `updated_at` ที่โหลดมาเป็นเงื่อนไข (`.eq("updated_at", ...)`)
- ถ้ามีคนบันทึกก่อน จะไม่มีแถวถูกแก้ หน้าจอแจ้งและให้โหลดข้อมูลล่าสุด
- ถ้าแถวยังเหมือนเดิมแต่แก้ไม่ได้ แปลว่าฐานปฏิเสธสิทธิ์
- การสลับลำดับรูปทำ 3 ขั้นผ่านตำแหน่งว่าง เพราะ `(product_id, sort_order)` ไม่ซ้ำและตรวจทีละแถว
- มีคำเตือนเมื่อปิดแท็บหรือเปลี่ยนสินค้าขณะมีการแก้ไขที่ยังไม่บันทึก

**ตรวจก่อนส่ง:** `src/lib/spec-rules.ts` คือกฎ 0004 ในรูป TypeScript และ `src/lib/admin-rules.ts` คือกฎ CHECK ของ 0002 ทั้งสองใช้แสดงข้อผิดพลาดก่อนส่งเท่านั้น ฐานยังเป็นด่านจริง

**Security headers ของ `/admin`** (`next.config.mjs`):
- CSP: `connect-src` เฉพาะเว็บนี้และ Supabase, `frame-ancestors 'none'`
- `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`
- `Permissions-Policy`, `X-Robots-Tag: noindex`
- หน้า admin เป็น `force-dynamic` (ไม่ cache)

**เทสต์:**
- Docker section 7g:
  - `check-spec-rules.mjs` เทียบ 38 กรณีกับ `private.normalized_specs`
  - `check-admin-rules.mjs`
  - คำสั่งเขียนแบบเดียวกับที่ UI ส่ง โดยรันเป็น admin aal2, admin aal1, ผู้ใช้ทั่วไป aal2 และ anon ทุก transaction rollback
  - ตรวจว่า audit_log และข้อมูลไม่เปลี่ยน
- ยังไม่มีการทดสอบที่เขียนข้อมูลจริงบน Production (ต้องขออนุมัติแยก)

## 8. ความเสี่ยงที่เหลือ

- รูปยังเสิร์ฟจาก `public/` บน Vercel ตาราง `product_images` เก็บ path เดิม การย้ายไป Supabase Storage เป็น Phase ถัดไป
- `src/data` กับฐานจะต่างกันมากขึ้นเรื่อย ๆ หลัง Admin แก้ข้อมูล (ตั้งใจ ดูหัวข้อ 7c) โหมดตรวจฉบับร่าง (`NEXT_PUBLIC_CATALOG_PREVIEW=1`) ยังแสดงตาม `src/data` จึงอาจไม่ตรงกับเว็บจริง
- Admin UI ไม่มีการลบสินค้าและไม่มีการเพิ่มรูป: สินค้าใหม่จึงเผยแพร่ไม่ได้จนกว่าจะมี Phase 3b (อัปโหลดรูปต้องมี Storage bucket และ policies ซึ่งต้องขออนุมัติ)
- Supabase GitHub App ยังติดตั้งบน repo (Project A ไม่ได้เชื่อม repository) แนะนำให้ถอดสิทธิ์ เพื่อไม่ให้ migration ถูก deploy อัตโนมัติในอนาคต
