"use client";

import { useMemo, useSyncExternalStore } from "react";
import useSWR from "swr";

import { getCategories, getMe } from "@/lib/api/account";
import { SUPPORT_TOPICS } from "@/lib/contracts";
import type { HelpCategory, SupportSignal, SupportTopic } from "@/lib/types";

/** Same SWR key as useDisplaySettings(), so the profile is fetched once. */
export function useMe() {
  return useSWR("/api/me", getMe, { shouldRetryOnError: false });
}

export function useCategories() {
  return useSWR("/api/categories", getCategories, { revalidateOnFocus: false });
}

export function categoryBySlug(categories: HelpCategory[] | undefined, slug: string) {
  return categories?.find((c) => c.slug === slug) ?? categories?.find((c) => c.slug === "inne");
}

/** „Pani Halino” → f, „Panie Janie” → m, anything else → neutral wording. */
export function genderOf(addressForm: string | null | undefined): "f" | "m" | null {
  if (!addressForm) return null;
  if (/^Pani\b/.test(addressForm)) return "f";
  if (/^Pan(ie)?\b/.test(addressForm)) return "m";
  return null;
}

export const SUPPORT_PATH = "/rozmowa/wsparcie";
const SUPPORT_KEY = "pz-support";

/**
 * The topic travels to the support screen in sessionStorage, not in the URL, so it never
 * lands in the browser history of a shared phone (C2 note). Gone when the tab closes.
 */
export function rememberSupport(signal: SupportSignal) {
  try {
    sessionStorage.setItem(SUPPORT_KEY, JSON.stringify(signal));
  } catch {
    // storage blocked: the screen still shows the general numbers and 112
  }
}

function readSupportRaw(): string | null {
  try {
    return sessionStorage.getItem(SUPPORT_KEY);
  } catch {
    return null;
  }
}

/** undefined while rendering on the server / hydrating; then the signal or null. */
export function useSupportSignal(): SupportSignal | null | undefined {
  const raw = useSyncExternalStore(
    () => () => {},
    readSupportRaw,
    () => undefined,
  );
  return useMemo(() => {
    if (raw === undefined) return undefined;
    if (!raw) return null;
    try {
      const v = JSON.parse(raw) as Partial<SupportSignal>;
      if (!(SUPPORT_TOPICS as readonly string[]).includes(v.topic ?? "")) return null;
      return { topic: v.topic as SupportTopic, immediateDanger: v.immediateDanger === true };
    } catch {
      return null;
    }
  }, [raw]);
}

const FLOW_START_KEY = "pz-flow-start";

/** Start of an „ask for help” flow (interview or custom announcement), for time_to_first_announcement. */
export function markFlowStart() {
  try {
    sessionStorage.setItem(FLOW_START_KEY, String(Date.now()));
  } catch {
    // analytics only
  }
}

/** Seconds since markFlowStart(), or null when unknown. Called from event handlers only. */
export function secondsSinceFlowStart(): number | null {
  try {
    const start = Number(sessionStorage.getItem(FLOW_START_KEY));
    return start ? Math.round((Date.now() - start) / 1000) : null;
  } catch {
    return null;
  }
}
