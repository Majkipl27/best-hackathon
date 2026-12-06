import { Suspense } from "react";
import type { Metadata } from "next";

import { LoadingState } from "@/components/states";
import { ConnectionScreen } from "@/components/matching/connection-screen";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.nav.messages} · ${pl.app.name}` };

/** One connection: offer → accept / decline, chat, phone sharing, meeting tips. */
export default function ConversationPage({ params }: PageProps<"/rozmowy/[id]">) {
  return (
    <Suspense fallback={<LoadingState variant="detail" />}>
      <Conversation params={params} />
    </Suspense>
  );
}

async function Conversation({ params }: Pick<PageProps<"/rozmowy/[id]">, "params">) {
  const { id } = await params;
  return <ConnectionScreen id={id} />;
}
