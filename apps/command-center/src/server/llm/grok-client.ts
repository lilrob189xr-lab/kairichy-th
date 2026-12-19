import { z } from "zod";

export class LlmError extends Error {
  constructor(public kind: "http" | "timeout" | "network" | "invalid_response" | "too_large", message: string, public status?: number) { super(message); }
}

export interface LlmResult { text: string; inputTokens: number; outputTokens: number; model: string }
export interface Llm { chat(req: { system: string; user: string; maxTokens: number }): Promise<LlmResult> }

const responseSchema = z.object({
  model: z.string().optional(),
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1),
  usage: z.object({ prompt_tokens: z.number().default(0), completion_tokens: z.number().default(0) }).partial().optional(),
});

export interface GrokOptions {
  apiKey: string; model: string; baseUrl: string;
  fetchImpl?: typeof fetch; timeoutMs?: number; maxRetries?: number; maxResponseChars?: number;
  sleep?: (ms: number) => Promise<void>;
}

/** xAI exposes an OpenAI-compatible chat completions API. Server-only: the key never leaves the process. */
export class GrokClient implements Llm {
  constructor(private o: GrokOptions) {}

  async chat(req: { system: string; user: string; maxTokens: number }): Promise<LlmResult> {
    const f = this.o.fetchImpl ?? fetch;
    const sleep = this.o.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
    const retries = this.o.maxRetries ?? 2;
    let lastErr: LlmError | undefined;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), this.o.timeoutMs ?? 30_000);
      try {
        const res = await f(`${this.o.baseUrl.replace(/\/$/, "")}/chat/completions`, {
          method: "POST", signal: ctl.signal,
          headers: { "content-type": "application/json", authorization: `Bearer ${this.o.apiKey}` },
          body: JSON.stringify({ model: this.o.model, max_tokens: req.maxTokens, temperature: 0.2, messages: [{ role: "system", content: req.system }, { role: "user", content: req.user }] }),
        });
        if (res.status === 429 || res.status >= 500) throw new LlmError("http", `xAI HTTP ${res.status}`, res.status);
        if (!res.ok) throw Object.assign(new LlmError("http", `xAI HTTP ${res.status}`, res.status), { fatal: true });
        const raw = await res.text();
        if (raw.length > (this.o.maxResponseChars ?? 200_000)) throw Object.assign(new LlmError("too_large", "response too large"), { fatal: true });
        let json: unknown;
        try { json = JSON.parse(raw); } catch { throw Object.assign(new LlmError("invalid_response", "response is not JSON"), { fatal: true }); }
        const parsed = responseSchema.safeParse(json);
        const content = parsed.success ? parsed.data.choices[0]?.message.content : null;
        if (!parsed.success || !content) throw Object.assign(new LlmError("invalid_response", "unexpected response shape"), { fatal: true });
        return { text: content, inputTokens: parsed.data.usage?.prompt_tokens ?? 0, outputTokens: parsed.data.usage?.completion_tokens ?? 0, model: parsed.data.model ?? this.o.model };
      } catch (e) {
        if (e instanceof LlmError) {
          lastErr = e;
          if ((e as unknown as { fatal?: boolean }).fatal) throw e;
        } else if (e instanceof Error && e.name === "AbortError") lastErr = new LlmError("timeout", "xAI request timed out");
        else lastErr = new LlmError("network", e instanceof Error ? e.message : "network error");
        if (attempt < retries) await sleep(250 * 2 ** attempt + Math.floor(Math.random() * 100));
      } finally { clearTimeout(timer); }
    }
    throw lastErr ?? new LlmError("network", "unknown");
  }
}
