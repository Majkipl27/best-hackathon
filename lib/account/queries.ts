import "server-only";

import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { helpCategories, profiles, volunteerSettings } from "@/db/schema";

export async function getProfile(id: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.id, id));
  return row ?? null;
}

export async function updateProfile(id: string, values: Partial<typeof profiles.$inferInsert>) {
  const [row] = await db.update(profiles).set(values).where(eq(profiles.id, id)).returning();
  return row ?? null;
}

export async function getVolunteerSettings(userId: string) {
  const [row] = await db
    .select()
    .from(volunteerSettings)
    .where(eq(volunteerSettings.userId, userId));
  return row ?? null;
}

export async function upsertVolunteerSettings(values: typeof volunteerSettings.$inferInsert) {
  const { userId: _userId, ...rest } = values;
  const [row] = await db
    .insert(volunteerSettings)
    .values(values)
    .onConflictDoUpdate({ target: volunteerSettings.userId, set: rest })
    .returning();
  return row;
}

export async function listCategories() {
  return db.select().from(helpCategories).orderBy(asc(helpCategories.id));
}
