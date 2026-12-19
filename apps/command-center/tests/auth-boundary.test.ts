import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ value: null as null | { userId: string; orgId: string; aal: "aal2" } }));
vi.mock("@/server/auth/owner", () => ({ getOwnerSession: async () => session.value }));

import { ownerOrError, sameOriginJson } from "@/server/http/guard";

const req = (h: Record<string, string>) => new Request("https://cc.test/api/x", { method: "POST", headers: h });
const good = { origin: "https://cc.test", host: "cc.test", "content-type": "application/json" };

describe("API guard (authentication + CSRF)", () => {
  beforeEach(() => { session.value = null; });
  it("rejects missing, foreign and non-JSON origins", () => {
    expect(sameOriginJson(req(good))).toBe(true);
    expect(sameOriginJson(req({ host: "cc.test", "content-type": "application/json" }))).toBe(false);
    expect(sameOriginJson(req({ ...good, origin: "https://evil.test" }))).toBe(false);
    expect(sameOriginJson(req({ ...good, "content-type": "text/plain" }))).toBe(false);
    expect(sameOriginJson(req({ ...good, origin: "not a url" }))).toBe(false);
  });
  it("unauthenticated callers get 401, never data", async () => {
    const r = await ownerOrError(req(good));
    expect("error" in r && r.error.status).toBe(401);
  });
  it("cross-site callers get 403 even with a valid session", async () => {
    session.value = { userId: "u", orgId: "o", aal: "aal2" };
    const r = await ownerOrError(req({ ...good, origin: "https://evil.test" }));
    expect("error" in r && r.error.status).toBe(403);
  });
  it("a verified owner passes", async () => {
    session.value = { userId: "u", orgId: "o", aal: "aal2" };
    const r = await ownerOrError(req(good));
    expect("owner" in r && r.owner.userId).toBe("u");
  });
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
}

describe("auth coverage (static): no route or page can skip authentication", () => {
  const files = walk(join(process.cwd(), "src/app"));
  it("every mutating API route uses ownerOrError", () => {
    const routes = files.filter((f) => /api\/.*route\.ts$/.test(f) && !f.endsWith("health/route.ts"));
    expect(routes.length).toBeGreaterThanOrEqual(5);
    for (const f of routes) expect(readFileSync(f, "utf8"), f).toContain("ownerOrError(req)");
  });
  it("every dashboard page calls requireOwnerPage (login excluded)", () => {
    const pages = files.filter((f) => /page\.tsx$/.test(f) && !f.includes("/login/"));
    expect(pages.length).toBeGreaterThanOrEqual(6);
    for (const f of pages) expect(readFileSync(f, "utf8"), f).toContain("requireOwnerPage()");
  });
  it("browser code never imports server modules or secrets", () => {
    for (const f of [...walk(join(process.cwd(), "src/client")), ...files.filter((x) => x.endsWith(".tsx"))]) {
      const src = readFileSync(f, "utf8");
      if (!/^\s*"use client"/.test(src) && !f.includes("/client/")) continue;
      expect(src, f).not.toMatch(/@\/server\/|SERVICE_ROLE|XAI_API_KEY|APPROVAL_SECRET|ENCRYPTION_KEY/);
    }
  });
  it("server-only modules are marked server-only", () => {
    for (const f of ["server/runtime.ts", "server/store/supabase-store.ts", "server/auth/owner.ts", "server/http/guard.ts"]) expect(readFileSync(join(process.cwd(), "src", f), "utf8"), f).toContain('import "server-only"');
  });
});
