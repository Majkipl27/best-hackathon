import type { Metadata } from "next";
import { PageHeader } from "@/components/app-chrome";
import { EventsList } from "@/components/events/events-list";
import { EventsViewSwitch } from "@/components/events/view-switch";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.events.title} · ${pl.app.name}` };

/** Wydarzenia (§5.6): „Ten tydzień” / „Później”, „Zaproponuj wydarzenie”. */
export default function EventsPage() {
  return (
    <>
      <PageHeader title={pl.events.title} back="/">
        <p className="text-muted-foreground">{pl.events.intro}</p>
        <EventsViewSwitch current="list" />
      </PageHeader>
      <EventsList />
    </>
  );
}
