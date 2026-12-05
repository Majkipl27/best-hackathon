import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/app-chrome";
import { LoadingState } from "@/components/states";
import { SupportScreen } from "@/components/interview/support-screen";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.support.whereTitle} · ${pl.app.name}` };

/** Fixed support screen after a serious topic (§5.2). `?temat=<SupportTopic>&pilne=1`. */
export default function SupportPage() {
  return (
    <>
      <PageHeader title={pl.support.whereTitle} back="/" />
      <Suspense fallback={<LoadingState />}>
        <SupportScreen />
      </Suspense>
    </>
  );
}
