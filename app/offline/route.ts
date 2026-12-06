import { pl } from "@/lib/copy/pl";
import { PREFERENCES_SCRIPT } from "@/lib/preferences";
import { BACKGROUND_COLOR, THEME_COLORS, THEME_META_SCRIPT } from "@/lib/pwa";

/**
 * Offline fallback (Foundation, PWA). The service worker caches this one document at install
 * and shows it when a page can't load without the network. It is plain, self-contained HTML on
 * purpose: no React, no JS chunks, no fonts to fetch, nothing personal — it works under any
 * URL the senior was opening and never needs anything else from the cache.
 *
 * It honours the display switches (same cookie script as the app) and reloads by itself when
 * the connection comes back. Colours: the final palette (styles/tokens.css, ui-refresh/final).
 * No request data is read, so the response is prerendered at build time.
 */
const t = pl.offline;

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const CSS = `
:root{--tap:44px;--bg:${BACKGROUND_COLOR};--fg:#111114;--action:${THEME_COLORS.light};--on-action:#fff;--focus:#1d4ed8;--focus-outer:transparent;--line:2px;
  --size:1.125rem;color-scheme:light}
:root[data-preset="prosty"]{--tap:56px;--action:#0a524b;--focus:#1e3a8a;--size:1.375rem}
:root[data-preset="mlody"]{--size:1rem}
:root[data-font="2"]{font-size:125%}
:root[data-font="3"]{font-size:150%}
:root[data-theme="dark"]{--bg:#0c1110;--fg:#e2eae8;--action:#4fd1be;--on-action:#04302a;--focus:#93c5fd;color-scheme:dark}
:root[data-theme="contrast"]{--bg:#fff;--fg:#000;--action:#000;--on-action:#fff;--focus:#ffdd00;--focus-outer:#000;--line:3px}
*{box-sizing:border-box}
html{background:var(--bg);color:var(--fg);font-family:"Atkinson Hyperlegible Next",system-ui,-apple-system,"Segoe UI",sans-serif;
  font-size:var(--size);line-height:1.5;-webkit-text-size-adjust:100%}
body{margin:0;min-height:100vh;min-height:100dvh;display:flex;
  padding:max(1.5rem,env(safe-area-inset-top)) max(1.25rem,env(safe-area-inset-right)) max(1.5rem,env(safe-area-inset-bottom)) max(1.25rem,env(safe-area-inset-left))}
main{margin:auto 0;max-width:34rem;width:100%;display:flex;flex-direction:column;gap:1rem}
h1{margin:0;font-size:min(2rem,10vw);line-height:1.15;text-wrap:pretty}
p{margin:0;font-size:1.125em}
button{align-self:flex-start;min-height:max(var(--tap),3rem);min-width:var(--tap);padding:.625rem 1.25rem;border:var(--line) solid var(--action);border-radius:.5rem;
  background:var(--action);color:var(--on-action);font:inherit;font-weight:700;cursor:pointer}
button:focus-visible{outline:3px solid var(--focus);outline-offset:2px;box-shadow:0 0 0 7px var(--focus-outer)}
`;

// Reload when the connection returns (and on the button). Nothing else runs here.
const RELOAD_SCRIPT = `(function(){
function go(){location.reload();}
addEventListener("online",go);
document.getElementById("retry").addEventListener("click",go);
})();`;

const HTML = `<!doctype html>
<html lang="pl" data-preset="standard" data-theme="light" data-font="1">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="${THEME_COLORS.light}">
<meta name="robots" content="noindex">
<title>${escape(`${t.title} · ${pl.app.name}`)}</title>
<script>${PREFERENCES_SCRIPT}${THEME_META_SCRIPT}</script>
<style>${CSS}</style>
</head>
<body>
<main>
<h1>${escape(t.title)}</h1>
<p>${escape(t.body)}</p>
<button type="button" id="retry">${escape(t.retry)}</button>
</main>
<script>${RELOAD_SCRIPT}</script>
</body>
</html>
`;

export function GET() {
  return new Response(HTML, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // The service worker keeps its own copy; browsers and proxies may revalidate.
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
