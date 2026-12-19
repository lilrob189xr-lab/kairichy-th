import { describe, expect, it, vi } from "vitest";
import { GrokClient, LlmError } from "@/server/llm/grok-client";

const ok = (content: string | null = "hi") => new Response(JSON.stringify({ model: "m", choices: [{ message: { content } }], usage: { prompt_tokens: 3, completion_tokens: 4 } }), { status: 200 });
const mk = (fetchImpl: typeof fetch, extra = {}) => new GrokClient({ apiKey: "k", model: "m", baseUrl: "https://x.test/v1", fetchImpl, sleep: async () => {}, ...extra });
const req = { system: "s", user: "u", maxTokens: 10 };

describe("GrokClient", () => {
  it("returns text and token usage, sends bearer key server-side only", async () => {
    const f = vi.fn(async () => ok("hello")) as unknown as typeof fetch;
    const r = await mk(f).chat(req);
    expect(r).toMatchObject({ text: "hello", inputTokens: 3, outputTokens: 4 });
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://x.test/v1/chat/completions");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer k");
  });
  it("retries 429 then succeeds", async () => {
    let n = 0;
    const f = (async () => (++n < 3 ? new Response("", { status: 429 }) : ok())) as unknown as typeof fetch;
    expect((await mk(f).chat(req)).text).toBe("hi");
    expect(n).toBe(3);
  });
  it("gives up after retries on 5xx", async () => {
    let n = 0;
    const f = (async () => { n++; return new Response("", { status: 503 }); }) as unknown as typeof fetch;
    await expect(mk(f).chat(req)).rejects.toMatchObject({ kind: "http", status: 503 });
    expect(n).toBe(3);
  });
  it("does not retry 401/400", async () => {
    let n = 0;
    const f = (async () => { n++; return new Response("", { status: 401 }); }) as unknown as typeof fetch;
    await expect(mk(f).chat(req)).rejects.toMatchObject({ status: 401 });
    expect(n).toBe(1);
  });
  it("times out", async () => {
    const f = ((_u: string, init: RequestInit) => new Promise((_r, rej) => init.signal!.addEventListener("abort", () => rej(Object.assign(new Error("a"), { name: "AbortError" }))))) as unknown as typeof fetch;
    await expect(mk(f, { timeoutMs: 10, maxRetries: 0 }).chat(req)).rejects.toMatchObject({ kind: "timeout" });
  });
  it("network errors are wrapped", async () => {
    const f = (async () => { throw new TypeError("fetch failed"); }) as unknown as typeof fetch;
    await expect(mk(f, { maxRetries: 0 }).chat(req)).rejects.toBeInstanceOf(LlmError);
  });
  it("rejects non-JSON, wrong shape, empty content and oversize responses", async () => {
    for (const body of ["<html>", JSON.stringify({ nope: 1 }), JSON.stringify({ choices: [{ message: { content: null } }] })]) {
      const f = (async () => new Response(body, { status: 200 })) as unknown as typeof fetch;
      await expect(mk(f).chat(req)).rejects.toMatchObject({ kind: "invalid_response" });
    }
    const big = (async () => new Response("x".repeat(500), { status: 200 })) as unknown as typeof fetch;
    await expect(mk(big, { maxResponseChars: 100 }).chat(req)).rejects.toMatchObject({ kind: "too_large" });
  });
});
