import type { MetadataRoute } from "next";

import { pl } from "@/lib/copy/pl";
import { BACKGROUND_COLOR, THEME_COLORS } from "@/lib/pwa";

/**
 * Web app manifest (Next's file convention → /manifest.webmanifest, linked automatically).
 * Icons come from `pnpm icons` (tools/pwa-icons.ts); the Apple touch icon is app/apple-icon.png.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: pl.app.name,
    short_name: pl.app.name,
    description: pl.app.pitch,
    lang: "pl",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: THEME_COLORS.light,
    background_color: BACKGROUND_COLOR,
    categories: ["lifestyle", "social"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
