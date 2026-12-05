import type { Metadata } from "next";

// Atkinson Hyperlegible Next (PROJECT.md §12.3): weights 400 and 700; unicode-range
// subsets include latin-ext, so Polish characters load only where needed.
import "@fontsource/atkinson-hyperlegible-next/400.css";
import "@fontsource/atkinson-hyperlegible-next/700.css";
import "./globals.css";
// Design tokens (UI agent, PROJECT.md §12.3), after globals.css so they win.
import "@/styles/tokens.css";

import { pl } from "@/lib/copy/pl";
import { PREFERENCES_SCRIPT } from "@/lib/preferences";

import { Providers } from "./providers";

export const metadata: Metadata = {
  title: pl.app.name,
  description: pl.app.tagline,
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
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
