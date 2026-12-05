"use client";

import { AnalyticsBootstrap } from "@/components/analytics-bootstrap";
import { updateMe } from "@/lib/api/account";
import { PreferencesProvider } from "@/lib/preferences/client";
import type { Preferences } from "@/lib/preferences";

/** Save display switches on the profile too; signed-out users keep them in the cookie only. */
function saveToProfile(p: Preferences) {
  updateMe({ preset: p.preset, theme: p.theme, fontScale: p.fontScale }).catch(() => {});
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PreferencesProvider onChange={saveToProfile}>
      {/* Anonymous PostHog for every route, sign-in included (no-op without a key). */}
      <AnalyticsBootstrap />
      {children}
    </PreferencesProvider>
  );
}
