import type { Metadata } from "next";
import { PageHeader } from "@/components/app-chrome";
import { EventsCalendar } from "@/components/events/events-calendar";
import { EventsViewSwitch } from "@/components/events/view-switch";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.events.calendarTitle} · ${pl.app.name}` };

/** Wydarzenia → Kalendarz: month grid, tap a day to see its events. */
export default function EventsCalendarPage() {
  return (
    <>
      <PageHeader title={pl.events.title} back="/">
        <EventsViewSwitch current="calendar" />
      </PageHeader>
      <EventsCalendar />
    </>
  );
}
