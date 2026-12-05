"use client";

import useSWR from "swr";
import { useMe } from "@/components/use-me";
import { getNotifications } from "@/lib/api/account";

export const NOTIFICATIONS_KEY = "/api/notifications";

/** Unread notifications of the signed-in person, refreshed every 30 s (shared SWR key). */
export function useNotifications() {
  const { me } = useMe();
  const r = useSWR(me ? NOTIFICATIONS_KEY : null, () => getNotifications(), {
    refreshInterval: 30_000,
    shouldRetryOnError: false,
  });
  const unread = (r.data ?? []).filter((n) => !n.readAt);
  return { unread, isLoading: r.isLoading, error: r.error, mutate: r.mutate };
}
