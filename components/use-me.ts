"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { getMe } from "@/lib/api/account";
import { ApiClientError } from "@/lib/api/client";
import type { Profile } from "@/lib/types";

/** SWR key shared by every screen that reads the signed-in profile. */
export const ME_KEY = "/api/me";

/**
 * The signed-in profile. `signedOut` is true on 401; other errors stay in `error`.
 * Mutations: `mutate(updateMe(patch))` keeps every screen in sync.
 */
export function useMe() {
  const r = useSWR<Profile>(ME_KEY, getMe, { shouldRetryOnError: false });
  const signedOut = r.error instanceof ApiClientError && r.error.status === 401;
  return {
    me: r.data,
    isLoading: r.isLoading,
    signedOut,
    error: signedOut ? undefined : r.error,
    mutate: r.mutate,
  };
}

/**
 * For screens behind sign-in: sends signed-out people to /start and people who
 * have not finished onboarding to its next step. Returns useMe() unchanged.
 */
export function useRequireProfile({ onboarded = true }: { onboarded?: boolean } = {}) {
  const state = useMe();
  const router = useRouter();
  const { me, signedOut } = state;
  useEffect(() => {
    if (signedOut) router.replace("/start");
    else if (onboarded && me && !me.onboardingDone) router.replace(nextOnboardingStep(me));
  }, [signedOut, me, onboarded, router]);
  return state;
}

/** Where an unfinished profile continues onboarding. */
export function nextOnboardingStep(me: Profile): string {
  if (!me.ageRange) return "/start/wiek";
  return "/start/o-tobie";
}
