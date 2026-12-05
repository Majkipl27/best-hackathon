"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useRequireProfile } from "@/components/use-me";
import { pl } from "@/lib/copy/pl";

/** Home `/` (UI). Signed-out → /start, unfinished onboarding → its next step. */
export default function HomePage() {
  const { me, error, mutate } = useRequireProfile();
  if (error) return <ErrorState onRetry={() => void mutate()} />;
  if (!me || !me.onboardingDone) return <LoadingState />;
  return (
    <>
      <h1 className="text-3xl font-bold">{pl.home.greeting(me.addressForm ?? me.firstName)}</h1>
      <Button asChild size="lg">
        <Link href="/rozmowa">
          <MessageCircle aria-hidden />
          {pl.home.talkCta}
        </Link>
      </Button>
    </>
  );
}
