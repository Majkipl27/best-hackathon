import type { Metadata } from "next";
import { PageHeader } from "@/components/app-chrome";
import { ProposeForm } from "@/components/events/propose-form";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.events.proposeTitle} · ${pl.app.name}` };

export default function ProposePage() {
  return (
    <>
      <PageHeader title={pl.events.proposeTitle} back="/wydarzenia">
        <p>{pl.events.proposeIntro}</p>
      </PageHeader>
      <ProposeForm />
    </>
  );
}
