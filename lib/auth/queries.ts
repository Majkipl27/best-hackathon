import "server-only";

import { and, eq, gt } from "drizzle-orm";

import { db } from "@/db";
import { orgMembers, profiles, sessions } from "@/db/schema";

export type ProfileRow = typeof profiles.$inferSelect;

export async function findProfileByPhoneHash(phoneHash: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.phoneHash, phoneHash));
  return row ?? null;
}

/** Insert a fresh profile for a verified phone; on a race, return the existing one. */
export async function createProfile(phoneHash: string, phoneEnc: string) {
  const [row] = await db
    .insert(profiles)
    .values({ phoneHash, phoneEnc, phoneVerified: true })
    .onConflictDoNothing({ target: profiles.phoneHash })
    .returning();
  return row ?? (await findProfileByPhoneHash(phoneHash))!;
}

export async function insertSession(id: string, userId: string, expiresAt: Date) {
  await db.insert(sessions).values({ id, userId, expiresAt });
}

export async function findSessionUser(sessionId: string) {
  const [row] = await db
    .select({ profile: profiles })
    .from(sessions)
    .innerJoin(profiles, eq(profiles.id, sessions.userId))
    .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date())));
  return row?.profile ?? null;
}

export async function deleteSession(sessionId: string) {
  await db.delete(sessions).where(eq(sessions.id, sessionId));
}

export async function findOrgRole(userId: string, orgId: string) {
  const [row] = await db
    .select({ role: orgMembers.role })
    .from(orgMembers)
    .where(and(eq(orgMembers.userId, userId), eq(orgMembers.orgId, orgId)));
  return row?.role ?? null;
}
