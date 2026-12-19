import { z } from "zod";

const schema = z.object({
  XAI_API_KEY: z.string().min(1),
  XAI_MODEL: z.string().min(1),
  XAI_BASE_URL: z.string().url().default("https://api.x.ai/v1"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  APPROVAL_SECRET: z.string().min(32, "APPROVAL_SECRET must be at least 32 characters"),
  ENCRYPTION_KEY: z.string().min(32),
  GLOBAL_STOP: z.string().optional(),
  DAILY_TOKEN_CAP: z.coerce.number().int().positive().default(200_000),
});

export type Env = z.infer<typeof schema>;

/** Validated lazily so `next build` works without secrets; any real use fails closed if something is missing. */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid or missing environment variables: ${names}`);
  }
  return parsed.data;
}
