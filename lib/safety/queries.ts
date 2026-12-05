import "server-only";

import { eq, or } from "drizzle-orm";

import { db } from "@/db";
import { blocks, reports } from "@/db/schema";

export async function insertReport(values: typeof reports.$inferInsert) {
  await db.insert(reports).values(values);
}

export async function insertBlock(blockerId: string, blockedId: string) {
  await db.insert(blocks).values({ blockerId, blockedId }).onConflictDoNothing();
}

/** All block rows where the user is on either side. */
export async function blocksInvolving(userId: string) {
  return db
    .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
    .from(blocks)
    .where(or(eq(blocks.blockerId, userId), eq(blocks.blockedId, userId)));
}
