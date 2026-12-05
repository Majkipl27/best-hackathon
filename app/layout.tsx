import type { Metadata } from "next";

// Atkinson Hyperlegible Next (PROJECT.md §12.3): weights 400 and 700; unicode-range
// subsets include latin-ext, so Polish characters load only where needed.
import "@fontsource/atkinson-hyperlegible-next/400.css";
import "@fontsource/atkinson-hyperlegible-next/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pomożesz?",
  description: "Sąsiedzka pomoc dla seniorów",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
