import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/app-chrome";
import { CustomAnnouncement } from "@/components/interview/custom-announcement";
import { LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.announcement.customTitle} · ${pl.app.name}` };

/** Custom announcement in one sentence (§5.2). `?kategoria=<slug>` from the category tiles. */
export default function NewAnnouncementPage() {
  return (
    <>
      <PageHeader title={pl.announcement.customTitle} back />
      <Suspense fallback={<LoadingState variant="form" />}>
        <CustomAnnouncement />
      </Suspense>
    </>
  );
}
