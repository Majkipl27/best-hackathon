import { Suspense } from "react";
import type { Metadata } from "next";

import { LoadingState } from "@/components/states";
import { AnnouncementDetails } from "@/components/matching/announcement-details";
import { pl } from "@/lib/copy/pl";

/**
 * Per-person page with no static shell: blocking is fine, and it keeps the layout's
 * usePathname() (BottomNav) from failing the prerender under Cache Components.
 */
export const instant = false;

export const metadata: Metadata = { title: `${pl.suggestion.details} · ${pl.app.name}` };

/** One announcement: status and offers for the senior, „Chętnie pomogę” for a volunteer. */
export default function AnnouncementPage({ params }: PageProps<"/ogloszenia/[id]">) {
  return (
    <Suspense fallback={<LoadingState />}>
      <Details params={params} />
    </Suspense>
  );
}

async function Details({ params }: Pick<PageProps<"/ogloszenia/[id]">, "params">) {
  const { id } = await params;
  return <AnnouncementDetails id={id} />;
}
