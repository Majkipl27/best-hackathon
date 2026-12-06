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
import { Card, HeaderBar, HomeTile } from "@/components/app-chrome";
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
 * New notifications open on demand from the bell in the header (every screen, same place).
 */
export default function HomePage() {
  const { me, error, mutate } = useRequireProfile();
  const preset = usePreset();
  if (error) return <ErrorState onRetry={() => void mutate()} />;
  if (!me || !me.onboardingDone) return <LoadingState />;

  const name = me.addressForm ?? me.firstName;
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <HeaderBar />
        <h1 className="text-3xl font-bold">
          {name ? <KeepNameTogether text={pl.home.greeting(name)} /> : pl.home.greetingPlain}
        </h1>
      </header>
      {preset === "prosty" ? <ProstyHome me={me} /> : <ListHome me={me} />}
    </div>
  );
}

function ProstyHome({ me }: { me: Profile }) {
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
      {me.canHelp ? <SuggestionsList limit={1} /> : null}
      <EventsTeaser limit={3} />
      {/* Prosty has no bottom nav: the profile (and „Wygląd”) stays one tap away. */}
      <Button asChild variant="secondary" size="lg" className="justify-start px-4 text-left">
        <Link href="/profil">
          <UserRound aria-hidden />
          {/* Its own flex item, so wrapped lines start at the left like the tiles above. */}
          <span className="min-w-0 flex-1 text-left">{pl.home.profileLink}</span>
        </Link>
      </Button>
    </>
  );
}

function ListHome({ me }: { me: Profile }) {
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
            <Button asChild variant="link">
              <Link href="/ogloszenia">
                <FolderOpen aria-hidden />
                {h.mineLink}
              </Link>
            </Button>
          </div>
        </Card>
      ) : null}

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

      <EventsTeaser limit={3} />
    </>
  );
}

/**
 * „Dzień dobry, Panie Zbigniewie!”: the part after the comma is an inline-block, so on a narrow
 * screen it moves to the next line as a whole instead of leaving „Panie” alone (it still wraps
 * inside if it can't fit on a line of its own). The text itself is unchanged.
 */
function KeepNameTogether({ text }: { text: string }) {
  const at = text.indexOf(", ");
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at + 1)} <span className="inline-block">{text.slice(at + 2)}</span>
    </>
  );
}
