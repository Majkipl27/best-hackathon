/**
 * PostHog, anonymous (PROJECT.md §11):
 * - EU host, no identify(), no person profiles, in-memory persistence
 *   (no cookies, no localStorage), session recording OFF, no autocapture
 *   (so no input values or element text ever leave the browser), no surveys.
 * - Feature flag `default-preset` for the age-adaptive UI A/B test.
 * - The app works without it: with no NEXT_PUBLIC_POSTHOG_KEY every call is a no-op.
 *
 * Client-only. Import from client components.
 */
import posthog from "posthog-js";
import { clientEnv } from "@/lib/env";
import { isPreset } from "@/lib/brand";
import type { FontScale, Preset, Theme } from "@/lib/types";

/** The only events we send (§11). Properties never contain personal data. */
export interface AnalyticsEvents {
  onboarding_completed: { role: "senior" | "volunteer"; preset: Preset };
  preset_changed: { from: Preset; to: Preset; where: "onboarding" | "settings" | "design_system" };
  theme_changed: { to: Theme };
  font_changed: { from: FontScale; to: FontScale };
  voice_used: { action: "listen" | "speak" | "repeat" | "mute"; screen: string };
  interview_completed: { outcome: "done" | "support" | "stopped"; questions: number };
  announcement_published: { source: "interview" | "custom" | "event_companion" };
  time_to_first_announcement: { seconds: number };
  event_signup: { role: "participant" | "helper"; needsCompanion: boolean };
}

export const DEFAULT_PRESET_FLAG = "default-preset";

let started = false;

export function analyticsEnabled(): boolean {
  return typeof window !== "undefined" && Boolean(clientEnv.NEXT_PUBLIC_POSTHOG_KEY);
}

export function initAnalytics(): void {
  if (started || !analyticsEnabled()) return;
  started = true;
  posthog.init(clientEnv.NEXT_PUBLIC_POSTHOG_KEY!, {
    api_host: clientEnv.NEXT_PUBLIC_POSTHOG_HOST,
    persistence: "memory",
    person_profiles: "never",
    disable_session_recording: true,
    autocapture: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_exceptions: false,
    capture_pageview: "history_change",
    capture_pageleave: false,
    disable_surveys: true,
    disable_product_tours: true,
    disable_conversations: true,
    disable_web_experiments: true,
    save_referrer: false,
  });
}

export function track<K extends keyof AnalyticsEvents>(event: K, props: AnalyticsEvents[K]): void {
  if (!started) return;
  posthog.capture(event, props);
}

/** Attach the current display settings to every event (for the preset A/B test). */
export function setAnalyticsContext(ctx: {
  preset: Preset;
  theme: Theme;
  fontScale: FontScale;
}): void {
  if (!started) return;
  posthog.register({ preset: ctx.preset, theme: ctx.theme, font_scale: ctx.fontScale });
}

/**
 * Variant of the `default-preset` flag ('mlody' | 'standard' | 'prosty'), or
 * undefined when analytics is off, flags have not loaded, or the value is unknown.
 */
export function defaultPresetFlag(): Preset | undefined {
  if (!started) return undefined;
  const v = posthog.getFeatureFlag(DEFAULT_PRESET_FLAG);
  return isPreset(v) ? v : undefined;
}

/** Calls back once flags are loaded (immediately with undefined if analytics is off). */
export function onDefaultPresetFlag(cb: (preset: Preset | undefined) => void): () => void {
  if (!started) {
    cb(undefined);
    return () => {};
  }
  return posthog.onFeatureFlags(() => cb(defaultPresetFlag()));
}
