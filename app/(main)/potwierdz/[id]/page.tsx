import { Suspense } from "react";
import type { Metadata } from "next";
import { AfterHelp } from "@/components/events/after-help";
import { LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.afterHelp.title} · ${pl.app.name}` };

/** /potwierdz/<connectionId>: „Czy pomoc się odbyła?” and „Dziękuję” (§5.5). */
export default function ConfirmPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingState variant="detail" />}>
      <AfterHelp params={params} />
    </Suspense>
  );
}
