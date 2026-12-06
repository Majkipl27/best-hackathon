import type { Metadata, Viewport } from "next";

// Atkinson Hyperlegible Next (PROJECT.md §12.3): weights 400 and 700; unicode-range
// subsets include latin-ext, so Polish characters load only where needed.
import "@fontsource/atkinson-hyperlegible-next/400.css";
import "@fontsource/atkinson-hyperlegible-next/700.css";
import "./globals.css";
// Design tokens (UI agent, PROJECT.md §12.3), after globals.css so they win.
import "@/styles/tokens.css";

import { pl } from "@/lib/copy/pl";
import { PREFERENCES_SCRIPT } from "@/lib/preferences";
import { THEME_COLORS } from "@/lib/pwa";

import { Providers } from "./providers";
import { Pwa } from "./pwa";

export const metadata: Metadata = {
  title: pl.app.name,
  description: pl.app.tagline,
  applicationName: pl.app.name,
  // Home-screen app on iPhone: standalone, its own name under the icon, the normal status bar
  // (content starts below it). Manifest and apple-icon.png are linked by Next's file conventions.
  appleWebApp: { capable: true, title: pl.app.name, statusBarStyle: "default" },
};

/**
 * theme-color per theme: system contrast → black, system dark → dark page, else the teal.
 * <Pwa> then follows the theme chosen in the app. `viewport-fit=cover` lets the safe-area
 * insets below (and the bottom nav's) take effect in standalone mode.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-contrast: more)", color: THEME_COLORS.contrast },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
  ],
};

/**
 * App shell (Foundation). The three display switches live on <html> (PROJECT.md §12.1);
 * the inline script applies the saved ones before the first paint, so the server renders
 * defaults and the attributes may differ on the client (hence suppressHydrationWarning).
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pl"
      data-preset="standard"
      data-theme="light"
      data-font="1"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_SCRIPT }} />
      </head>
      {/* Safe areas (standalone on phones): sides for the notch in landscape; the bottom for
          Prosty, which has no bottom nav (the nav pads itself, §12). */}
      <body className="flex min-h-full flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] in-data-[preset=prosty]:pb-[env(safe-area-inset-bottom)]">
        <Pwa />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
