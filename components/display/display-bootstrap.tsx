"use client";

import { useLayoutEffect, useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";
import { initAnalytics, setAnalyticsContext } from "@/lib/analytics";
import {
  DISPLAY_INLINE_SCRIPT,
  applyDisplaySettings,
  getDisplaySnapshot,
  resolveTheme,
  subscribeDisplay,
} from "./display-store";

/**
 * Puts data-preset / data-theme / data-font on <html> before the first paint
 * (inline script read from the cookie, see Next's "preventing flash" guide),
 * and re-applies them on the client: React's dev Strict Mode remount resets
 * <html> attributes, and client navigations do not run the script again.
 *
 * Also starts anonymous analytics (lib/analytics). Render once, as high as
 * possible in the tree (layout).
 */
export function DisplayBootstrap() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script id="pz-display" dangerouslySetInnerHTML={{ __html: DISPLAY_INLINE_SCRIPT }} />;
  });

  useLayoutEffect(() => {
    initAnalytics(); // no-op without NEXT_PUBLIC_POSTHOG_KEY
    const sync = () => {
      const s = getDisplaySnapshot();
      applyDisplaySettings(s);
      setAnalyticsContext({ preset: s.preset, theme: resolveTheme(s), fontScale: s.fontScale });
    };
    sync();
    return subscribeDisplay(sync);
  }, []);

  return null;
}
