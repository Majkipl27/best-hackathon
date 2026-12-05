"use client";

import { useEffect } from "react";
import { initAnalytics, setAnalyticsContext } from "@/lib/analytics";
import { usePreferences } from "@/lib/preferences/client";

/**
 * Starts anonymous PostHog (no-op without NEXT_PUBLIC_POSTHOG_KEY) and tags
 * every event with the current preset / theme / font size for the A/B test.
 */
export function AnalyticsBootstrap() {
  const { preset, theme, fontScale } = usePreferences();
  useEffect(() => {
    initAnalytics();
  }, []);
  useEffect(() => {
    setAnalyticsContext({ preset, theme, fontScale });
  }, [preset, theme, fontScale]);
  return null;
}
