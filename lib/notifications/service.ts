import "server-only";

import type { Notification, NotificationKind } from "@/lib/types";

import * as q from "./queries";

/**
 * Notifications (Foundation). Stored as { kind, params }; the UI turns them into Polish text
 * with lib/copy/pl.ts (PROJECT.md §20). Any area creates them through notify().
 *
 *   await notify(seniorId, "connection_offered", { helperFirstName: "Kuba", connectionId });
 */
export type NotificationParams = Record<string, string | number>;

export async function notify(
  userId: string,
  kind: NotificationKind,
  params: NotificationParams = {},
) {
  await q.insertNotifications([{ userId, kind, payload: params }]);
}

export async function notifyMany(
  items: { userId: string; kind: NotificationKind; params?: NotificationParams }[],
) {
  await q.insertNotifications(
    items.map((i) => ({ userId: i.userId, kind: i.kind, payload: i.params ?? {} })),
  );
}

export async function listNotifications(userId: string, after?: string): Promise<Notification[]> {
  const rows = await q.listForUser(userId, after ? new Date(after) : undefined);
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    params: r.payload,
    readAt: r.readAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function markNotificationsRead(userId: string, ids: string[]) {
  await q.markRead(userId, ids);
}
