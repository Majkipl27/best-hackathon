import type { Metadata } from "next";
import { HistoryStatement } from "@/components/events/history-statement";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = {
  title: `${pl.afterHelp.statement.title} · ${pl.app.name}`,
};

/** Printable history: „Zestawienie z aplikacji — nie jest zaświadczeniem” (§10). */
export default function StatementPage() {
  return <HistoryStatement />;
}
