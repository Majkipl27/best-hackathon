"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { Plus } from "lucide-react";

import { PageHeader } from "@/components/app-chrome";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { RadioChoice } from "@/components/ui/choice";
import { getMyAnnouncements, getNearbyAnnouncements } from "@/lib/api/matching";
import { pl } from "@/lib/copy/pl";
import type { Profile } from "@/lib/types";

import { AnnouncementCard } from "./announcement-card";
import { useCategories, useNow } from "./hooks";
import { MeGate } from "./me-gate";
import { SuggestionsList } from "./suggestions-list";

type View = "moje" | "okolica";
const DISTANCES = [1, 3, 5, 10] as const;

export function AnnouncementsScreen() {
  return (
    <MeGate header={<PageHeader title={pl.nav.announcements} back="/" />}>
      {(me) => <Screen me={me} />}
    </MeGate>
  );
}

function Screen({ me }: { me: Profile }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const canMine = me.isSenior || !me.canHelp;
  const canNearby = me.canHelp;
  const asked = params.get("widok") as View | null;
  const view: View =
    asked === "okolica" && canNearby
      ? "okolica"
      : asked === "moje" && canMine
        ? "moje"
        : canMine
          ? "moje"
          : "okolica";

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value == null) next.delete(key);
    else next.set(key, value);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  return (
    <>
      <PageHeader
        title={view === "moje" ? pl.announcement.mineTitle : pl.nav.announcements}
        back="/"
      />
      {canMine && canNearby ? (
        <RadioChoice<View>
          name="widok"
          legend={pl.suggestion.tabsLabel}
          legendHidden
          layout="segmented"
          value={view}
          onChange={(v) => setParam("widok", v)}
          options={[
            { value: "moje", label: pl.suggestion.tabs.mine },
            { value: "okolica", label: pl.suggestion.tabs.nearby },
          ]}
        />
      ) : null}
      {view === "moje" ? (
        <MineList />
      ) : (
        <>
          <SuggestionsList />
          <NearbyList
            categoryId={Number(params.get("kategoria")) || undefined}
            maxKm={Number(params.get("km")) || undefined}
            onFilter={setParam}
          />
        </>
      )}
    </>
  );
}

function MineList() {
  const { data, error, isLoading, mutate } = useSWR("/api/announcements/mine", getMyAnnouncements);
  const { byId } = useCategories();
  const now = useNow();
  return (
    <section aria-label={pl.announcement.mineTitle} className="flex flex-col gap-(--gap)">
      <Button asChild size="lg">
        <Link href="/ogloszenia/nowe">
          <Plus aria-hidden />
          <span>{pl.announcement.customTitle}</span>
        </Link>
      </Button>
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState onRetry={() => void mutate()} />
      ) : !data || data.length === 0 ? (
        <EmptyState title={pl.announcement.mineEmpty} />
      ) : (
        <ul className="lista-group flex min-w-0 flex-col divide-y divide-border overflow-hidden rounded-(--radius) bg-card [border:var(--group-border)]">
          {data.map((a) => (
            <AnnouncementCard
              key={a.id}
              a={a}
              category={byId.get(a.categoryId)}
              viewer="owner"
              now={now}
              headingLevel={2}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function NearbyList({
  categoryId,
  maxKm,
  onFilter,
}: {
  categoryId?: number;
  maxKm?: number;
  onFilter: (key: string, value: string | null) => void;
}) {
  const { data, error, isLoading, mutate } = useSWR(
    ["/api/announcements/nearby", categoryId ?? null, maxKm ?? null],
    () => getNearbyAnnouncements({ categoryId, maxKm }),
  );
  const { categories, byId } = useCategories();
  const now = useNow();

  return (
    <section aria-labelledby="nearby-heading" className="flex flex-col gap-(--gap)">
      <h2 id="nearby-heading" className="text-2xl font-bold">
        {pl.suggestion.nearbyTitle}
      </h2>
      <p className="text-muted-foreground">{pl.suggestion.nearbyHint}</p>
      <details className="rounded-(--radius) bg-card p-4 [border:var(--group-border)]">
        <summary className="min-h-(--tap) cursor-pointer content-center font-bold">
          {pl.suggestion.filters.category} · {pl.suggestion.filters.distance}
        </summary>
        <div className="mt-3 flex flex-col gap-4">
          <RadioChoice<number>
            name="kategoria"
            legend={pl.suggestion.filters.category}
            value={categoryId ?? 0}
            onChange={(v) => onFilter("kategoria", v ? String(v) : null)}
            options={[
              { value: 0, label: pl.suggestion.filters.all },
              ...(categories ?? []).map((c) => ({ value: c.id, label: c.namePl })),
            ]}
          />
          <RadioChoice<number>
            name="km"
            legend={pl.suggestion.filters.distance}
            layout="segmented"
            value={maxKm ?? 0}
            onChange={(v) => onFilter("km", v ? String(v) : null)}
            options={[
              { value: 0, label: pl.suggestion.filters.all },
              ...DISTANCES.map((d) => ({ value: d, label: pl.suggestion.distanceOptions[d] })),
            ]}
          />
        </div>
      </details>
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState onRetry={() => void mutate()} />
      ) : !data || data.length === 0 ? (
        <EmptyState title={pl.suggestion.nearbyEmpty}>{pl.suggestion.nearbyEmptyHint}</EmptyState>
      ) : (
        <ul className="lista-group flex min-w-0 flex-col divide-y divide-border overflow-hidden rounded-(--radius) bg-card [border:var(--group-border)]">
          {data.map((a) => (
            <AnnouncementCard
              key={a.id}
              a={a}
              category={byId.get(a.categoryId)}
              viewer="helper"
              now={now}
            >
              <Button asChild className="self-start">
                <Link href={`/ogloszenia/${a.id}?pomoc=1`}>{pl.suggestion.helpCta}</Link>
              </Button>
            </AnnouncementCard>
          ))}
        </ul>
      )}
    </section>
  );
}
