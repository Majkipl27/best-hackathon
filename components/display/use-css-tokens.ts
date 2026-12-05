"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Live values of CSS custom properties on <html> for the active preset/theme/font.
 * Returns null during server render and hydration.
 */
export function useCssTokens<T extends string>(names: readonly T[]): Record<T, string> | null {
  const key = names.join(",");
  const getSnapshot = useCallback(() => readTokens(key), [key]);
  return useSyncExternalStore(subscribeHtml, getSnapshot, () => null) as Record<T, string> | null;
}

/** Re-read when the switches on <html> change (Foundation's lib/preferences writes them). */
function subscribeHtml(cb: () => void): () => void {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-preset", "data-theme", "data-font"],
  });
  return () => obs.disconnect();
}

const cache = new Map<string, { attrs: string; value: Record<string, string> }>();

function readTokens(key: string): Record<string, string> {
  const el = document.documentElement;
  const attrs = ["data-preset", "data-theme", "data-font"].map((a) => el.getAttribute(a)).join("|");
  const hit = cache.get(key);
  if (hit && hit.attrs === attrs) return hit.value;
  const style = getComputedStyle(el);
  const value = Object.fromEntries(
    key.split(",").map((n) => [n, style.getPropertyValue(n).trim()]),
  );
  cache.set(key, { attrs, value });
  return value;
}

// ---- WCAG 2.x contrast ----

function hexToRgb(hex: string): [number, number, number] | null {
  let h = hex.trim().replace("#", "");
  if (h.length === 3)
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Contrast ratio of two hex colours (1–21), or null if either is not a hex colour. */
export function contrastRatio(a: string, b: string): number | null {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  if (!ca || !cb) return null;
  const [hi, lo] = [luminance(ca), luminance(cb)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
