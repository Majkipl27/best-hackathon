import { Suspense } from "react";
import type { Metadata } from "next";

import { LoadingState } from "@/components/states";
import { ConnectionScreen } from "@/components/matching/connection-screen";
import { pl } from "@/lib/copy/pl";

/**
 * Per-person page with no static shell: blocking is fine, and it keeps the layout's
 * usePathname() (BottomNav) from failing the prerender under Cache Components.
 */
export const instant = false;

export const metadata: Metadata = { title: `${pl.nav.messages} · ${pl.app.name}` };

/** One connection: offer → accept / decline, chat, phone sharing, meeting tips. */
export default function ConversationPage({ params }: PageProps<"/rozmowy/[id]">) {
  return (
    <Suspense fallback={<LoadingState />}>
      <Conversation params={params} />
    </Suspense>
  );
}

async function Conversation({ params }: Pick<PageProps<"/rozmowy/[id]">, "params">) {
  const { id } = await params;
  return <ConnectionScreen id={id} />;
}
