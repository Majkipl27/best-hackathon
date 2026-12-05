import type { Metadata } from "next";

import { PageHeader } from "@/components/app-chrome";
import { InterviewScreen } from "@/components/interview/interview-screen";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.interview.title} · ${pl.app.name}` };

/** „Porozmawiajmy”: the senior AI interview in voice mode (§5.2, §12.4). */
export default function InterviewPage() {
  return (
    <>
      <PageHeader title={pl.interview.title} back="/" />
      <InterviewScreen />
    </>
  );
}
