/**
 * Client-side store for the three display switches (+ voice mode).
 *
 * Source of truth in the browser: the `pz_display` cookie (user choices) and
 * the attributes on <html> (what is applied). The inline script in
 * display-script.tsx applies the cookie before the first paint; this module
 * keeps both in sync afterwards. The profile (PATCH /api/me) is updated through
 * a handler registered by the signed-in shell, see setDisplayPersistHandler().
 *
 * Cookie value: "<preset>.<theme|auto>.<font 1-3>.<voice 0|1>", e.g. "prosty.auto.2.1".
 */
import {
  DEFAULT_DISPLAY,
  DISPLAY_COOKIE,
  DISPLAY_COOKIE_MAX_AGE,
  isFontScale,
  isPreset,
  isTheme,
  type DisplaySettings,
  type Theme,
} from "@/lib/brand";

export function encodeDisplayCookie(s: DisplaySettings): string {
  return [s.preset, s.theme ?? "auto", String(s.fontScale), s.voiceMode ? "1" : "0"].join(".");
}

export function decodeDisplayCookie(raw: string | null | undefined): DisplaySettings {
  if (!raw) return DEFAULT_DISPLAY;
  const [p, t, f, v] = decodeURIComponent(raw).split(".");
  const font = Number(f);
  return {
    preset: isPreset(p) ? p : DEFAULT_DISPLAY.preset,
    theme: isTheme(t) ? t : null,
    fontScale: isFontScale(font) ? font : DEFAULT_DISPLAY.fontScale,
    voiceMode: v === "1",
  };
}

/**
 * The same logic as a self-contained ES5 string, run inline in <head> before
 * paint. Kept next to decodeDisplayCookie so the two never drift apart.
 */
export const DISPLAY_INLINE_SCRIPT = `(function(){try{var d=document.documentElement,p="${DEFAULT_DISPLAY.preset}",t="auto",f="1",v="0",m=document.cookie.match(/(?:^|; )${DISPLAY_COOKIE}=([^;]*)/);if(m){var a=decodeURIComponent(m[1]).split(".");if(/^(mlody|standard|prosty)$/.test(a[0]))p=a[0];if(/^(light|dark|contrast)$/.test(a[1]))t=a[1];if(/^[123]$/.test(a[2]))f=a[2];if(a[3]==="1")v="1"}if(t==="auto"){t=window.matchMedia("(prefers-contrast: more)").matches?"contrast":window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}d.setAttribute("data-preset",p);d.setAttribute("data-theme",t);d.setAttribute("data-font",f);d.setAttribute("data-voice",v==="1"?"on":"off");if(t==="dark")d.classList.add("dark");else d.classList.remove("dark")}catch(e){}})();`;

function readCookie(): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp(`(?:^|; )${DISPLAY_COOKIE}=([^;]*)`));
  return m ? m[1] : null;
}

export function systemTheme(): Theme {
  if (typeof window === "undefined") return "light";
  if (window.matchMedia("(prefers-contrast: more)").matches) return "contrast";
  if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
  return "light";
}

export function resolveTheme(s: DisplaySettings): Theme {
  return s.theme ?? systemTheme();
}

/** Put the settings on <html>. Idempotent. */
export function applyDisplaySettings(s: DisplaySettings): void {
  const d = document.documentElement;
  const theme = resolveTheme(s);
  d.setAttribute("data-preset", s.preset);
  d.setAttribute("data-theme", theme);
  d.setAttribute("data-font", String(s.fontScale));
  d.setAttribute("data-voice", s.voiceMode ? "on" : "off");
  // shadcn components use the `dark:` variant, which keys off the .dark class.
  d.classList.toggle("dark", theme === "dark");
}

// ---- external store for useSyncExternalStore ----

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedSettings: DisplaySettings = DEFAULT_DISPLAY;

export function getDisplaySnapshot(): DisplaySettings {
  const raw = readCookie();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSettings = decodeDisplayCookie(raw);
  }
  return cachedSettings;
}

export function getServerDisplaySnapshot(): DisplaySettings {
  return DEFAULT_DISPLAY;
}

export function subscribeDisplay(listener: () => void): () => void {
  listeners.add(listener);
  const media = [
    window.matchMedia("(prefers-color-scheme: dark)"),
    window.matchMedia("(prefers-contrast: more)"),
  ];
  // Follow the system while the user has not picked a theme.
  const onSystemChange = () => {
    const s = getDisplaySnapshot();
    if (s.theme === null) {
      applyDisplaySettings(s);
      listener();
    }
  };
  media.forEach((m) => m.addEventListener("change", onSystemChange));
  return () => {
    listeners.delete(listener);
    media.forEach((m) => m.removeEventListener("change", onSystemChange));
  };
}

type PersistHandler = (s: DisplaySettings) => void | Promise<void>;
let persistHandler: PersistHandler | null = null;

/** The signed-in shell registers a handler that saves the settings on the profile. */
export function setDisplayPersistHandler(handler: PersistHandler | null): void {
  persistHandler = handler;
}

/** Save to cookie, apply to <html>, notify subscribers, persist to the profile. */
export function saveDisplaySettings(next: DisplaySettings, opts: { persist?: boolean } = {}): void {
  document.cookie = `${DISPLAY_COOKIE}=${encodeURIComponent(encodeDisplayCookie(next))}; path=/; max-age=${DISPLAY_COOKIE_MAX_AGE}; SameSite=Lax`;
  applyDisplaySettings(next);
  listeners.forEach((l) => l());
  if (opts.persist !== false && persistHandler) {
    void Promise.resolve(persistHandler(next)).catch(() => {
      // The cookie already holds the choice; the profile catches up on the next change.
    });
  }
}
