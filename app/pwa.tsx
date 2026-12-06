"use client";

import { useEffect } from "react";

import { SERVICE_WORKER_URL, THEME_COLORS } from "@/lib/pwa";
import type { Theme } from "@/lib/types";

/**
 * PWA glue for the root layout (Foundation). Renders nothing.
 * - Registers public/sw.js in production builds only. In `next dev` it unregisters any worker
 *   left over from a production run on the same port, so hot reload never meets a cache.
 * - Keeps <meta name="theme-color"> on the theme chosen in the app (data-theme on <html>).
 *   The tags themselves come from the root layout's `viewport.themeColor`, which follows the
 *   system setting until this runs.
 */
export function Pwa() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register(SERVICE_WORKER_URL, { scope: "/", updateViaCache: "none" })
        .catch(() => {});
    } else {
      void navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())));
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const apply = () => {
      const color = THEME_COLORS[html.dataset.theme as Theme];
      if (!color) return;
      for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
        if (meta.getAttribute("content") !== color) meta.setAttribute("content", color);
      }
    };
    apply();
    // The theme switch changes data-theme; Next may re-render the <head> tags on navigation.
    const observer = new MutationObserver(apply);
    observer.observe(html, { attributes: true, attributeFilter: ["data-theme"] });
    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
  }, []);

  return null;
}
