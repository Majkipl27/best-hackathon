import "server-only";

import { and, eq, isNull } from "drizzle-orm";

import { db } from "@/db";
import { orgMembers, profiles } from "@/db/schema";

export type ProfileRow = typeof profiles.$inferSelect;

export async function findProfile(id: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.id, id));
  return row ?? null;
}

/** Keep the AES-GCM copy of the number (for share-phone) on first sign-in. */
export async function setPhoneEncIfMissing(id: string, phoneEnc: string) {
  const [row] = await db
    .update(profiles)
    .set({ phoneEnc })
    .where(and(eq(profiles.id, id), isNull(profiles.phoneEnc)))
    .returning();
  return row ?? (await findProfile(id));
}

export async function findOrgRole(userId: string, orgId: string) {
  const [row] = await db
    .select({ role: orgMembers.role })
    .from(orgMembers)
    .where(and(eq(orgMembers.userId, userId), eq(orgMembers.orgId, orgId)));
  return row?.role ?? null;
}
