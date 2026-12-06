import { Suspense } from "react";
import { BottomNav, RouteFocus, SkipLink } from "@/components/app-chrome";

/**
 * Screens shell (UI). Root layout, auth and redirects stay with Foundation.
 * Bottom nav in Młody / Standard; Prosty has none (home tiles + „Wróć”), and
 * the bottom padding follows --bottom-nav-h so nothing hides behind the nav.
 */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-(--gap) px-4 pt-4 pb-[calc(var(--bottom-nav-h)+1.5rem)] outline-none in-data-[font=3]:px-3"
      >
        {children}
      </main>
      {/* usePathname() inside: Cache Components needs a Suspense boundary, or every dynamic route fails to build. */}
      <Suspense fallback={null}>
        <BottomNav />
        <RouteFocus />
      </Suspense>
    </>
  );
}
