import "server-only";

import { cookies } from "next/headers";

import { encrypt, hmacPhone, randomToken, sha256 } from "@/lib/crypto";
import { forbidden, unauthorized } from "@/lib/http";

import * as q from "./queries";

/**
 * Phone-only auth (PROJECT.md §5.1, §11): number + one-time code, no password, no e-mail.
 * Sessions are random tokens in an httpOnly cookie; the DB keeps only their SHA-256.
 *
 * In route handlers:   const user = await requireUser(req);
 * In server components: const user = await getCurrentUser();
 */

export type SessionUser = q.ProfileRow;

export const SESSION_COOKIE = "pz_session";
const SESSION_DAYS = 30;

/** Find or create the profile for a verified phone number (E.164). */
export async function upsertProfileForPhone(e164: string) {
  const hash = hmacPhone(e164);
  return (await q.findProfileByPhoneHash(hash)) ?? (await q.createProfile(hash, encrypt(e164)));
}

/** Create a session and set the cookie. Call from a route handler. */
export async function startSession(userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await q.insertSession(sha256(token), userId, expiresAt);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** Delete the current session and clear the cookie. Call from a route handler. */
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await q.deleteSession(sha256(token));
  jar.delete(SESSION_COOKIE);
}

function tokenFromRequest(req: Request): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return decodeURIComponent(rest.join("="));
  }
  return null;
}

async function userForToken(token: string | null | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  return q.findSessionUser(sha256(token));
}

/** The signed-in user, or null. */
export async function getUser(req: Request): Promise<SessionUser | null> {
  return userForToken(tokenFromRequest(req));
}

/** The signed-in user; throws 401 otherwise. */
export async function requireUser(req: Request): Promise<SessionUser> {
  const user = await getUser(req);
  if (!user) throw unauthorized();
  return user;
}

/** For server components and layouts (reads cookies via next/headers). */
export async function getCurrentUser(): Promise<SessionUser | null> {
  return userForToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Throws 403 unless the user belongs to the organization. Returns their role. */
export async function requireOrgMember(user: SessionUser, orgId: string) {
  const role = await q.findOrgRole(user.id, orgId);
  if (!role) throw forbidden("Only members of this organization can do this");
  return role;
}

export { normalizePhone } from "./phone";
export { phoneVerifier, FAKE_OTP_CODE, type PhoneVerifier } from "./verifier";
