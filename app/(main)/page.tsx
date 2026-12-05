"use client";

import Link from "next/link";
import {
  CalendarDays,
  FolderOpen,
  Megaphone,
  MessageCircle,
  PencilLine,
  UserRound,
} from "lucide-react";
import { SuggestionsList } from "@/components/matching/suggestions-list";
import { EventsTeaser } from "@/components/events/events-teaser";
import { Card, HeaderActions, HomeTile } from "@/components/app-chrome";
import { ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useRequireProfile } from "@/components/use-me";
import { pl } from "@/lib/copy/pl";
import { usePreset } from "@/lib/preferences/client";
import type { Profile } from "@/lib/types";

/**
 * Home `/` (§5, §12.2). Signed-out → /start, unfinished onboarding → its next step.
 * Prosty: three big tiles + events, one thing at a time. Standard / Młody: „Porozmawiajmy”
 * for seniors, suggestions for people who help (both for a senior who also helps), events.
 * New notifications sit on top in every preset (request C3).
 */
export default function HomePage() {
  const { me, error, mutate } = useRequireProfile();
  const preset = usePreset();
  if (error) return <ErrorState onRetry={() => void mutate()} />;
  if (!me || !me.onboardingDone) return <LoadingState shape="page" />;

  const name = me.addressForm ?? me.firstName;
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <div className="flex justify-end">
          <HeaderActions />
        </div>
        <h1 className="lista-title">{name ? pl.home.greeting(name) : pl.home.greetingPlain}</h1>
      </header>
      {/* Main actions first, then what's new (UI refresh „Lista”). */}
      {/* New notifications open from the bell at the top right (UI refresh), not a box here. */}
      {preset === "prosty" ? (
        <ProstyHome me={me} notifications={null} />
      ) : (
        <ListHome me={me} notifications={null} />
      )}
    </div>
  );
}

function ProstyHome({ me, notifications }: { me: Profile; notifications: React.ReactNode }) {
  const n = pl.nav;
  return (
    <>
      <nav aria-label={pl.nav.label}>
        <ul className="flex flex-col gap-4">
          <li>
            <HomeTile
              href="/rozmowa"
              icon={MessageCircle}
              title={n.tileTalk}
              hint={n.tileTalkHint}
            />
          </li>
          <li>
            <HomeTile
              href="/wydarzenia"
              icon={CalendarDays}
              title={n.tileEvents}
              hint={n.tileEventsHint}
              tone="warm"
            />
          </li>
          <li>
            <HomeTile
              href="/ogloszenia"
              icon={FolderOpen}
              title={n.tileMine}
              hint={n.tileMineHint}
              tone="plain"
            />
          </li>
        </ul>
      </nav>
      {notifications}
      {me.canHelp ? <SuggestionsList limit={1} /> : null}
      <EventsTeaser limit={3} />
      {/* Prosty has no bottom nav: the profile (and „Wygląd”) stays one tap away. */}
      <Button asChild variant="secondary" size="lg">
        <Link href="/profil">
          <UserRound aria-hidden />
          {pl.home.profileLink}
        </Link>
      </Button>
    </>
  );
}

function ListHome({ me, notifications }: { me: Profile; notifications: React.ReactNode }) {
  const h = pl.home;
  const asksForHelp = me.isSenior || !me.canHelp;
  return (
    <>
      {asksForHelp ? (
        <Card as="section" aria-labelledby="home-talk">
          <h2 id="home-talk" className="text-2xl font-bold">
            {h.seniorTitle}
          </h2>
          <p className="text-lg">{h.talkCtaHint}</p>
          <Button asChild size="lg">
            <Link href="/rozmowa">
              <MessageCircle aria-hidden />
              {h.talkCta}
            </Link>
          </Button>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="secondary">
              <Link href="/ogloszenia/nowe">
                <PencilLine aria-hidden />
                {h.customCta}
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/ogloszenia">
                <FolderOpen aria-hidden />
                {h.mineLink}
              </Link>
            </Button>
          </div>
        </Card>
      ) : null}
      {asksForHelp ? notifications : null}

      {me.canHelp ? (
        <div className="flex flex-col gap-3">
          <SuggestionsList limit={3} />
          <Button asChild variant="secondary" className="self-start">
            <Link href="/ogloszenia?widok=okolica">
              <Megaphone aria-hidden />
              {h.nearbyLink}
            </Link>
          </Button>
        </div>
      ) : null}
      {asksForHelp ? null : notifications}

      <EventsTeaser limit={3} />
    </>
  );
}
