import { z } from "zod";

/**
 * Single source of environment variables (PROJECT.md §20: env only through lib/env.ts).
 * Imported by the Next.js server and by the worker (tsx), so no "server-only" here.
 * Set SKIP_ENV_VALIDATION=1 for builds that run without secrets (Docker image build, CI lint).
 */

const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  // Optional: the demo must survive without AI keys (fallbacks, milestones M8).
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  VOYAGE_API_KEY: z.string().min(1).optional(),
  HMAC_SECRET: z.string().min(32),
  // 32 bytes, base64-encoded (AES-256-GCM key for shared phone numbers).
  CONTACT_ENC_KEY: z
    .string()
    .refine((v) => Buffer.from(v, "base64").length === 32, "must be 32 bytes in base64"),
});

const clientSchema = z.object({
  // Optional: the app works without analytics.
  NEXT_PUBLIC_POSTHOG_KEY: z.string().min(1).optional(),
  NEXT_PUBLIC_POSTHOG_HOST: z.string().url().default("https://eu.i.posthog.com"),
});

const emptyToUndefined = (v: string | undefined) => (v === "" ? undefined : v);

function parse<T extends z.ZodType>(schema: T, values: Record<string, string | undefined>) {
  const cleaned = Object.fromEntries(
    Object.entries(values).map(([k, v]) => [k, emptyToUndefined(v)]),
  );
  if (process.env.SKIP_ENV_VALIDATION === "1") return cleaned as z.infer<T>;
  const result = schema.safeParse(cleaned);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment variables (see .env.example):\n${issues.join("\n")}`);
  }
  return result.data;
}

/** Client vars must be referenced literally so Next.js can inline them into the bundle. */
export const clientEnv = parse(clientSchema, {
  NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
  NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
});

let cachedServerEnv: z.infer<typeof serverSchema> | undefined;

/** Server vars are parsed lazily, on first use, so importing this file never breaks a build. */
export function serverEnv() {
  if (typeof window !== "undefined") throw new Error("serverEnv() called in the browser");
  cachedServerEnv ??= parse(serverSchema, process.env);
  return cachedServerEnv;
}
