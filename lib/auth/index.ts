import "server-only";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";

import { encrypt, hmacPhone } from "@/lib/crypto";
import { badRequest, forbidden, unauthorized } from "@/lib/http";

import { getAuth, phoneContext } from "./better-auth";
import * as q from "./queries";

/**
 * Phone-only auth (PROJECT.md §5.1, §11) on Better Auth (decision #27): number + one-time code,
 * no password, no e-mail. Other areas only use the helpers below; Better Auth stays inside lib/auth.
 *
 * In route handlers:   const user = await requireUser(req);
 * In server components: const user = await getCurrentUser();
 */

/** The full profiles row of the signed-in user. */
export type SessionUser = q.ProfileRow;

/**
 * Verify the code for a phone number (E.164), create the profile on first sign-in and set the
 * session cookie. Call from a route handler. Throws 400 `invalid_code` on a wrong code.
 */
export async function signInWithPhone(e164: string, code: string): Promise<SessionUser> {
  const phoneHash = hmacPhone(e164);
  let userId: string;
  try {
    const res = await phoneContext.run({ e164 }, () =>
      getAuth().api.verifyPhoneNumber({
        body: { phoneNumber: phoneHash, code },
        headers: new Headers(),
      }),
    );
    userId = res.user.id;
  } catch (err) {
    // Only a wrong code is the user's fault; anything else is ours and must show up as a 500.
    if (
      err instanceof APIError &&
      (err.body as { code?: string } | undefined)?.code === "INVALID_OTP"
    ) {
      throw badRequest("The code is not right", "invalid_code");
    }
    throw err;
  }
  const profile = await q.setPhoneEncIfMissing(userId, encrypt(e164));
  if (!profile) throw new Error("signInWithPhone: profile missing after verification");
  return profile;
}

/** Delete the current session and clear the cookie. Call from a route handler. */
export async function endSession() {
  await getAuth()
    .api.signOut({ headers: await headers() })
    .catch(() => {});
}

async function userForHeaders(h: Headers): Promise<SessionUser | null> {
  const session = await getAuth().api.getSession({ headers: h });
  if (!session) return null;
  return q.findProfile(session.user.id);
}

/** The signed-in user, or null. */
export async function getUser(req: Request): Promise<SessionUser | null> {
  return userForHeaders(req.headers);
}

/** The signed-in user; throws 401 otherwise. */
export async function requireUser(req: Request): Promise<SessionUser> {
  const user = await getUser(req);
  if (!user) throw unauthorized();
  return user;
}

/** For server components and layouts (reads the request headers via next/headers). */
export async function getCurrentUser(): Promise<SessionUser | null> {
  return userForHeaders(await headers());
}

/** Throws 403 unless the user belongs to the organization. Returns their role. */
export async function requireOrgMember(user: SessionUser, orgId: string) {
  const role = await q.findOrgRole(user.id, orgId);
  if (!role) throw forbidden("Only members of this organization can do this");
  return role;
}

export { normalizePhone } from "./phone";
export { phoneVerifier, FAKE_OTP_CODE, type PhoneVerifier } from "./verifier";
