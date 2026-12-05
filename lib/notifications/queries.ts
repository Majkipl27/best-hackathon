import "server-only";

import { and, desc, eq, gt, inArray, isNull } from "drizzle-orm";

import { db } from "@/db";
import { notifications } from "@/db/schema";

export async function insertNotifications(rows: (typeof notifications.$inferInsert)[]) {
  if (rows.length === 0) return;
  await db.insert(notifications).values(rows);
}

export async function listForUser(userId: string, after?: Date, limit = 50) {
  return db
    .select()
    .from(notifications)
    .where(
      and(eq(notifications.userId, userId), after ? gt(notifications.createdAt, after) : undefined),
    )
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function markRead(userId: string, ids: string[]) {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, userId),
        inArray(notifications.id, ids),
        isNull(notifications.readAt),
      ),
    );
}
