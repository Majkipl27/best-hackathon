"use client";

import { useEffect, useRef } from "react";
import useSWR from "swr";

import { AnalyticsBootstrap } from "@/components/analytics-bootstrap";
import { getMe, updateMe } from "@/lib/api/account";
import { PreferencesProvider, usePreferences } from "@/lib/preferences/client";
import type { Preferences } from "@/lib/preferences";

/** Save display switches on the profile too; signed-out users keep them in the cookie only. */
function saveToProfile(p: Preferences) {
  updateMe({ preset: p.preset, theme: p.theme, fontScale: p.fontScale }).catch(() => {});
}

/**
 * Once per signed-in person, the profile's preset / theme / font win over the device cookie:
 * a shared tablet or a phone used by someone else before shows *this* person's view (§12.1).
 * Changes made later in the session go the other way (saveToProfile). Same SWR key as useMe().
 */
function ProfilePreferencesSync() {
  const { applyProfile } = usePreferences();
  const { data: me } = useSWR("/api/me", getMe, { shouldRetryOnError: false });
  const applied = useRef<string | null>(null);
  useEffect(() => {
    if (!me || applied.current === me.id) return;
    applied.current = me.id;
    applyProfile(me);
  }, [me, applyProfile]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PreferencesProvider onChange={saveToProfile}>
      {/* Anonymous PostHog for every route, sign-in included (no-op without a key). */}
      <AnalyticsBootstrap />
      <ProfilePreferencesSync />
      {children}
    </PreferencesProvider>
  );
}
