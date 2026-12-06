import type { Theme } from "../types";

/**
 * PWA constants shared by the manifest, the <meta name="theme-color"> tags and the service
 * worker registration (Foundation). Colours come from the final palette
 * (styles/tokens.css on ui-refresh/final): the browser bar takes the action teal in the light
 * theme, the page colour in dark, and black in high contrast.
 */
export const THEME_COLORS: Record<Theme, string> = {
  light: "#0f6e64", // --color-action-primary
  dark: "#0c1110", // --color-surface (dark)
  contrast: "#000000", // --color-action-primary (contrast)
};

/** Splash / install background: the light page colour (--color-surface). */
export const BACKGROUND_COLOR = "#f2f2f6";

/** Where the service worker lives (public/sw.js) and the page it falls back to offline. */
export const SERVICE_WORKER_URL = "/sw.js";
export const OFFLINE_PATH = "/offline";

/**
 * Sets every <meta name="theme-color"> to the colour of the theme on <html data-theme>.
 * Inline, dependency-free; run after PREFERENCES_SCRIPT (the offline page) — the app itself
 * uses <ThemeColorSync> because the theme can change while it runs.
 */
export const THEME_META_SCRIPT = `(function(){try{
var c=${JSON.stringify(THEME_COLORS)}[document.documentElement.dataset.theme];
var m=document.querySelectorAll('meta[name="theme-color"]');
for(var i=0;i<m.length;i++)if(c)m[i].setAttribute("content",c);
}catch(e){}})();`;
