import "server-only";

import type { z } from "zod";

import type { account } from "@/lib/contracts";
import { badRequest } from "@/lib/http";

import * as q from "./queries";

/**
 * Reports and blocks (Foundation, PROJECT.md §5.7). Blocking works both ways: neither person
 * sees the other's announcements, suggestions or messages. Matching calls blockedUserIds().
 */

export async function report(reporterId: string, body: z.output<typeof account.reportBody>) {
  if (body.targetId === reporterId) throw badRequest("You can't report yourself");
  await q.insertReport({ reporterId, ...body });
}

export async function block(blockerId: string, body: z.output<typeof account.blockBody>) {
  if (body.targetId === blockerId) throw badRequest("You can't block yourself");
  await q.insertBlock(blockerId, body.targetId);
  if (body.reason) await q.insertReport({ reporterId: blockerId, ...body, reason: body.reason });
}

/** Ids of everyone this user blocked or was blocked by. */
export async function blockedUserIds(userId: string): Promise<Set<string>> {
  const rows = await q.blocksInvolving(userId);
  return new Set(rows.map((r) => (r.blockerId === userId ? r.blockedId : r.blockerId)));
}

export async function isBlockedBetween(a: string, b: string) {
  return (await blockedUserIds(a)).has(b);
}
