import type { Metadata } from "next";

import { PageHeader } from "@/components/app-chrome";
import { SupportScreen } from "@/components/interview/support-screen";
import { pl } from "@/lib/copy/pl";

export const metadata: Metadata = { title: `${pl.support.whereTitle} · ${pl.app.name}` };

/** Fixed support screen after a serious topic (§5.2). Topic via sessionStorage, not the URL. */
export default function SupportPage() {
  return (
    <>
      <PageHeader title={pl.support.whereTitle} back="/" />
      <SupportScreen />
    </>
  );
}
