"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";

import { getCategories, getMe } from "@/lib/api/account";
import type { HelpCategory } from "@/lib/types";

/** Signed-in profile; same SWR key as the rest of the UI, so it's fetched once. */
export function useMe() {
  return useSWR("/api/me", getMe, { shouldRetryOnError: false });
}

/** Categories by id (for chips and filters). */
export function useCategories() {
  const { data, ...rest } = useSWR("/api/categories", getCategories, {
    revalidateOnFocus: false,
  });
  const byId = useMemo(() => new Map((data ?? []).map((c) => [c.id, c])), [data]);
  return { categories: data, byId, ...rest } as {
    categories: HelpCategory[] | undefined;
    byId: Map<number, HelpCategory>;
  } & Omit<typeof rest, "data">;
}

/**
 * The clock after mount (undefined during prerender and the first render), so dates
 * can say „dziś” / „jutro” without breaking Cache Components or hydration.
 */
export function useNow(refreshMs = 60_000): Date | undefined {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, refreshMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [refreshMs]);
  return now;
}
