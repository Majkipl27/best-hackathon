import type { Metadata } from "next";

import { ConnectionsList } from "@/components/matching/connections-list";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.connection.listTitle} · ${pl.app.name}` };

/** Rozmowy: every offer and meeting, for seniors and volunteers alike. */
export default function ConversationsPage() {
  return <ConnectionsList />;
}
