import { Suspense } from "react";
import type { Metadata } from "next";
import { AfterHelp } from "@/components/events/after-help";
import { LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";

/**
 * Blocking route until UI wraps <BottomNav> (usePathname) in <Suspense> in app/(main)/layout.tsx;
 * without it, prerendering a dynamic route fails the build. Request in STATUS.md → EVT.
 */
export const instant = false;

export const metadata: Metadata = { title: `${pl.afterHelp.title} · ${pl.app.name}` };

/** /potwierdz/<connectionId>: „Czy pomoc się odbyła?” and „Dziękuję” (§5.5). */
export default function ConfirmPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingState />}>
      <AfterHelp params={params} />
    </Suspense>
  );
}
