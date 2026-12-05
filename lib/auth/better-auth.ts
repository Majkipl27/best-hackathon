import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { phoneNumber } from "better-auth/plugins";

import { db } from "@/db";
import { accounts, profiles, sessions, verifications } from "@/db/schema";
import { serverEnv } from "@/lib/env";
import { hmacPhone } from "@/lib/crypto";

import { tempEmail } from "./phone";
import { phoneVerifier } from "./verifier";

/**
 * Better Auth with the phone-number plugin, OTP only (PROJECT.md §7/§11, decision #27).
 *
 * The phone number never reaches Better Auth: our routes hand it the HMAC of the number as its
 * "phoneNumber", so `profiles.phone_hash` is what the plugin stores and looks up. The real E.164
 * number travels only in `phoneContext` (AsyncLocalStorage) to `verifyOTP`, which calls our
 * PhoneVerifier (fake code 000000 in the MVP; an SMS provider later).
 *
 * Better Auth's HTTP handler is NOT mounted: its endpoints are called only server-side through
 * `auth.api`, from our own routes in app/api/auth/phone/* (contracts in PROJECT.md §21).
 */

type PhoneStore = AsyncLocalStorage<{ e164: string }>;
const globalForAuth = globalThis as unknown as { betterAuth?: Auth; phoneContext?: PhoneStore };

/**
 * E.164 number of the sign-in being verified right now. Kept on globalThis like the auth
 * instance: after a dev hot reload a fresh module-level store would no longer be the one the
 * cached auth's verifyOTP reads, and every sign-in would fail with invalid_code.
 */
globalForAuth.phoneContext ??= new AsyncLocalStorage();
export const phoneContext: PhoneStore = globalForAuth.phoneContext;

function createAuth() {
  const env = serverEnv();
  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: profiles, session: sessions, account: accounts, verification: verifications },
    }),
    advanced: { database: { generateId: "uuid" } },
    user: {
      fields: { name: "firstName", image: "avatarUrl" },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days: seniors shouldn't have to sign in again
      updateAge: 60 * 60 * 24,
    },
    emailAndPassword: { enabled: false },
    plugins: [
      phoneNumber({
        schema: {
          user: { fields: { phoneNumber: "phoneHash", phoneNumberVerified: "phoneVerified" } },
        },
        // Codes are sent by our /api/auth/phone/send route through PhoneVerifier, not by Better Auth.
        sendOTP: async () => {},
        verifyOTP: async ({ phoneNumber: phoneHash, code }) => {
          const e164 = phoneContext.getStore()?.e164;
          if (!e164 || hmacPhone(e164) !== phoneHash) return false;
          return phoneVerifier.verify(e164, code);
        },
        signUpOnVerification: {
          getTempEmail: (phoneHash) => tempEmail(phoneHash),
          getTempName: () => "",
        },
      }),
      nextCookies(), // must stay last: writes Set-Cookie through next/headers
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;

/** Lazily created, so importing this file never reads env at build time. */
export function getAuth(): Auth {
  globalForAuth.betterAuth ??= createAuth();
  return globalForAuth.betterAuth;
}
