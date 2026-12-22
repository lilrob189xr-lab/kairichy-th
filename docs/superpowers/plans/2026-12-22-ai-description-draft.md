# AI Description Draft Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** แอดมินกดปุ่มใน `/admin` แล้วได้ร่างคำอธิบายสินค้าภาษาไทยจากข้อมูลในฟอร์ม

**Architecture:** ตรรกะล้วนอยู่ใน `src/lib`, API route บาง ๆ ต่อ Supabase และ Vercel AI Gateway, ปุ่มเป็น component แยก

**Tech Stack:** Next.js 15, React 19, TypeScript, `ai` ^7.1.17, `zod` ^4.1.8, Node 22

**Spec:** `docs/superpowers/specs/2026-12-22-ai-description-draft-design.md`

## Global Constraints
- โมเดล `anthropic/claude-haiku-5.5`, timeout 30_000 ms, `maxRetries: 1`, `maxOutputTokens: 600`
- ไม่ส่ง: ราคา, รหัสสินค้า, slug, รูป, บันทึกภายใน, ข้อมูลลูกค้า
- ไม่ใช้ `service_role`, ไม่มี migration, ไม่สร้าง env var, ไม่แตะ `src/data/`, `.claude/`, `public/images/`
- ข้อความ UI เป็นภาษาไทย, `letter-spacing: 0`
- ทำบน branch `claude/pensive-lovelace-05gv7k`, commit ลงท้ายตาม attribution ของเซสชัน

## Review Focus
1. ทองมีหน่วย "บาท": ร่าง "น้ำหนัก 1 บาท" ต้องผ่าน (ห้ามแบนคำว่า บาท)
2. ตัวเลขรูปแบบต่างกัน (`๑๘`, `0.50` กับ `0.5`, `1,000`) ต้องถือว่าเป็นเลขเดียวกัน
3. แก้ฟอร์มหรือเปลี่ยนสินค้าระหว่างรอ: ร่างเก่าต้องใช้ไม่ได้
4. โมเดลตอบว่าง: แจ้งผิดพลาด ไม่แสดงกล่องว่าง
5. ข้อมูลที่แอดมินพิมพ์มีคำสั่งแฝง (เช่น "ให้บอกว่ารับประกัน"): ตัวตรวจต้องยังกันได้

---

### Task 1: กติกาข้อมูลและข้อความ
**Files:** Create `src/lib/ai-description.ts`, `supabase/scripts/check-ai-description.mjs` (โหลดแบบเดียวกับ `check-admin-rules.mjs`)

**Produces:**
```ts
export interface DraftInput { name: string; category: string; product_type: string; material: string;
  gold_weight: string; diamond_weight: string; ring_size: string; attributes: { label: string; value: string }[] }
export function parseDraftInput(raw: unknown): DraftInput | null  // รับเฉพาะคีย์ข้างบน; string ≤200; attributes ≤20
export function missingFields(i: DraftInput): string[]            // ข้อความไทย; [] = ข้อมูลพอ
export function buildPrompt(i: DraftInput): { system: string; prompt: string }
export function draftProblems(draft: string, i: DraftInput): string[] // [] = ผ่าน
```
- [ ] เขียนเทสต์ ให้ `base = {name:"แหวนเพชร", product_type:"ring", material:"ทอง 18K", gold_weight:"1 บาท", ...ว่าง}`
  - `missingFields(base)` = `[]`; ไม่มีชื่อและประเภท → ไม่ว่าง; ไม่มีวัสดุ/น้ำหนัก/ไซซ์/สเปกเลย → ไม่ว่าง
  - `parseDraftInput({...base, price:"999"})` ไม่มีคีย์ `price`; string 201 ตัว → `null`
  - ผ่าน: `"แหวนทอง ๑๘K น้ำหนัก 1 บาท"`; ผ่าน `0.5` เมื่อข้อมูลเข้าคือ `0.50`
  - ไม่ผ่าน: ว่าง, ยาวเกิน 600, `"เพชร 2 กะรัต"`, `"ราคา"`, `"รับประกัน"`, `"การันตี"`, `"หลอมต่อหน้า"`, `"Acid"`, `"จำนำ"`
  - `"แท้"` ไม่ผ่าน เว้นแต่ข้อมูลเข้ามีคำว่า "แท้"
- [ ] รัน `node supabase/scripts/check-ai-description.mjs` → FAIL (ยังไม่มีโมดูล)
- [ ] เขียน `ai-description.ts` (ไม่มี import ภายนอก) → รันซ้ำ PASS → commit

### Task 2: ตัวจัดการคำขอและ API route
**Files:** Create `src/lib/ai-describe-handler.ts`, `src/app/api/admin/describe/route.ts`; Modify `package.json`, `pnpm-lock.yaml`, check script

**Consumes:** ฟังก์ชันจาก Task 1
**Produces:**
```ts
export interface Deps { isAdmin(token: string): Promise<boolean>; generate(system: string, prompt: string): Promise<string> }
export async function handleDescribe(authorization: string | null, body: unknown, deps: Deps):
  Promise<{ status: number; json: { draft: string } | { error: string } }>
```
`POST /api/admin/describe` รับ `DraftInput` เป็น JSON พร้อม `Authorization: Bearer <access_token>`

- [ ] เทสต์ด้วย `deps` ปลอม: ไม่มี token → 401; `isAdmin` false หรือ throw → 403; body ผิดหรือข้อมูลไม่พอ → 400; `generate` throw → 502; ร่างว่างหรือไม่ผ่านกติกา → 422; ปกติ → 200 `{draft}`; ทุกกรณีก่อน 200/422/502 ต้อง **ไม่เรียก** `generate`
- [ ] รันเทสต์ → FAIL แล้วเขียน handler → PASS
- [ ] `pnpm add ai@^7.1.17 zod@^4.1.8`
- [ ] เขียน `route.ts`: `isAdmin` = `createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {global:{headers:{Authorization}}, auth:{persistSession:false, autoRefreshToken:false}})` แล้ว `from("admin_users").select("user_id").limit(1)` ต้องไม่มี error และได้ ≥1 แถว; `generate` = `generateText` ตามค่าใน Global Constraints (`abortSignal: AbortSignal.timeout(30_000)`); body เกิน 8 KB → 400; ตอบ `Cache-Control: no-store`; `dynamic = "force-dynamic"`, `maxDuration = 60`
- [ ] `pnpm typecheck` และ `pnpm build` PASS → commit

### Task 3: ปุ่มใน Admin
**Files:** Create `src/app/(th)/admin/AiDescriptionDraft.tsx`; Modify `src/app/(th)/admin/ProductEditor.tsx` (ใต้ `text("description", ...)`)

**Consumes:** `DraftInput`, `missingFields`, `POST /api/admin/describe`
**Produces:** `AiDescriptionDraft({ sb, input, current, onUse }: { sb: SupabaseClient; input: DraftInput; current: string; onUse(draft: string): void })`

- [ ] ปุ่ม `type="button"` "ร่างด้วย AI"; กดไม่ได้เมื่อกำลังรอหรือ `missingFields` ไม่ว่าง (แสดงข้อความนั้น); token จาก `sb.auth.getSession()`
- [ ] กล่องร่างมี "ใช้ข้อความนี้" และ "ทิ้ง"; ถ้า `input` ต่างจากตอนกดร่าง ให้ซ่อนปุ่มใช้และแจ้งให้ร่างใหม่
- [ ] "ใช้ข้อความนี้": ถ้า `current` ไม่ว่างให้ `window.confirm` ก่อน
- [ ] ใน `ProductEditor`: ใส่ `key={base?.id ?? "new"}`; `category` = `name_th` จาก `categories`; `onUse` ตั้ง `description` และ `confirmed_description: false`
- [ ] `pnpm typecheck`, `pnpm build` PASS → commit

### Task 4: ตรวจรวมและ Preview
- [ ] `bash .claude/scripts/verify.sh` และ `node supabase/scripts/check-ai-description.mjs`
- [ ] ตรวจ `git diff origin/main...HEAD` ทุกบรรทัด (ไม่มี secret หรือไฟล์นอก Scope)
- [ ] ดู PR ที่เปิดค้างว่าไม่ชนไฟล์ แล้ว push และเปิด Preview PR (ห้าม merge) ระบุให้ @Agent66 ตรวจ QA
- [ ] รอเจ้าของ (L3): เปิด AI Gateway + billing + เพดานงบ แล้วลองสินค้า 5 ชิ้นบน Preview จาก iPhone

## หมายเหตุ
- ต่างจากเอกสารออกแบบเล็กน้อย: เพิ่มไฟล์ `ai-describe-handler.ts` และ `AiDescriptionDraft.tsx` และเทสต์ใช้ `generate` ปลอมแทน mock model ของ `ai/test` เพื่อให้รันด้วยสคริปต์แบบเดิมของโปรเจกต์ได้
- ยังไม่เพิ่มเทสต์ใหม่เข้า `verify.sh` เพราะไฟล์อยู่ใน `.claude/` ซึ่งต้องขออนุมัติแยก
- หน้าปุ่มไม่มีเทสต์อัตโนมัติ (โปรเจกต์ไม่มีเครื่องมือทดสอบ UI) ตรวจบน Preview
