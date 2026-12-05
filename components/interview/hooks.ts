"use client";

import useSWR from "swr";

import { getCategories, getMe } from "@/lib/api/account";
import type { HelpCategory } from "@/lib/types";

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

/** The fixed support screen for a topic (§5.2); `pilne=1` puts „Zadzwoń 112” on top. */
export function supportHref(topic: string, immediateDanger: boolean) {
  return `/rozmowa/wsparcie?temat=${encodeURIComponent(topic)}${immediateDanger ? "&pilne=1" : ""}`;
}
