"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { HandHeart, LifeBuoy } from "lucide-react";
import { BiggerTextButton } from "@/components/display/display-settings-panel";
import { Button } from "@/components/ui/button";
import { nextOnboardingStep, useMe } from "@/components/use-me";
import { pl } from "@/lib/copy/pl";

/**
 * First screen (§5.1): „Aa / Większe litery” before anything else, then the
 * two roles. The role travels to the phone step in the URL.
 */
export default function StartPage() {
  const router = useRouter();
  const { me } = useMe();

  // Already signed in: continue where they left off.
  useEffect(() => {
    if (me) router.replace(me.onboardingDone ? "/" : nextOnboardingStep(me));
  }, [me, router]);

  return (
    <div className="flex flex-1 flex-col gap-8 py-4">
      <BiggerTextButton className="self-start" />

      <div className="flex flex-col gap-3">
        {/* Masthead: the app's name set like a newspaper title. */}
        <p className="rule-strong font-serif text-2xl font-bold tracking-tight">{pl.app.name}</p>
        <h1 className="text-3xl font-bold">{pl.auth.welcomeTitle}</h1>
        <p className="text-lg">{pl.auth.welcomeBody}</p>
      </div>

      <div className="flex flex-col gap-4">
        <Button asChild size="lg">
          <Link href="/start/telefon?rola=senior">
            <LifeBuoy aria-hidden />
            {pl.auth.iNeedHelp}
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/start/telefon?rola=wolontariusz">
            <HandHeart aria-hidden />
            {pl.auth.iWantToHelp}
          </Link>
        </Button>
      </div>

      <p className="flex flex-wrap items-center gap-x-2">
        <span>{pl.auth.haveAccount}</span>
        <Button asChild variant="link">
          <Link href="/start/telefon">{pl.auth.signIn}</Link>
        </Button>
      </p>
    </div>
  );
}
