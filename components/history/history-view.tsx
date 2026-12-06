"use client";

import { useId } from "react";
import Link from "next/link";
import useSWR from "swr";
import { CalendarDays, Clock, Heart, Printer, Users } from "lucide-react";
import { Card } from "@/components/app-chrome";
import { CategoryChip } from "@/components/category";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { getCategories, getMe } from "@/lib/api/account";
import { getHistory } from "@/lib/api/events";
import { formatDay, formatDuration } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { HelpCategory, History, HistoryEntry } from "@/lib/types";

/**
 * Volunteer history (§5.5, §10): confirmed helps and event helping, newest first, with totals.
 * No points, no ranking: just what happened and the thank-yous.
 */
export function HistoryView() {
  const me = useSWR("/api/me", getMe);
  const userId = me.data?.id;
  const history = useSWR(userId ? `/api/history/${userId}` : null, () => getHistory(userId!));
  // Categories only decorate entries; the list still shows without them.
  const categories = useSWR("/api/categories", getCategories);

  if (me.error || history.error) {
    return (
      <ErrorState
        onRetry={() => {
          void me.mutate();
          void history.mutate();
        }}
      />
    );
  }
  if (!history.data) return <LoadingState />;

  return <HistoryBody history={history.data} categories={categories.data ?? []} />;
}

function HistoryBody({ history, categories }: { history: History; categories: HelpCategory[] }) {
  const t = pl.history;
  const byId = new Map(categories.map((c) => [c.id, c]));

  return (
    <div className="flex flex-col gap-8">
      {history.entries.length > 0 ? (
        <section aria-labelledby="history-summary" className="flex flex-col gap-3">
          <h2 id="history-summary" className="text-xl font-bold">
            {t.summaryTitle}
          </h2>
          <dl className="flex flex-wrap gap-3">
            <Total icon={Heart} label={t.helpsLabel} value={String(history.totals.helps)} />
            <Total
              icon={Clock}
              label={t.timeLabel}
              value={formatDuration(history.totals.minutes)}
            />
            <Total icon={Users} label={t.eventsLabel} value={String(history.totals.eventsHelped)} />
          </dl>
          <p className="text-muted-foreground">{t.note}</p>
          <Button asChild variant="secondary" className="self-start">
            <Link href="/zestawienie">
              <Printer aria-hidden />
              <span>{t.statementLink}</span>
            </Link>
          </Button>
        </section>
      ) : null}

      <section aria-labelledby="history-list" className="flex flex-col gap-3">
        <h2 id="history-list" className="text-xl font-bold">
          {t.listTitle}
        </h2>
        {history.entries.length === 0 ? (
          <EmptyState
            title={t.emptyTitle}
            action={
              <Button asChild variant="secondary">
                <Link href="/ogloszenia">{t.emptyAction}</Link>
              </Button>
            }
          >
            {t.empty}
          </EmptyState>
        ) : (
          <ul className="flex flex-col border-t-(length:--line) border-(--color-outline-variant)">
            {history.entries.map((e, i) => (
              <Entry
                key={`${e.kind}-${e.date}-${i}`}
                entry={e}
                category={e.categoryId ? byId.get(e.categoryId) : undefined}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Total({ icon: Icon, label, value }: { icon: typeof Heart; label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-[1_1_7rem] flex-col gap-1 border-b-(length:--line) border-(--color-outline-variant) py-3 in-data-[preset=prosty]:basis-full">
      {/* One wrapper per dt/dd group, nothing else inside it (axe definition-list / dlitem). */}
      <dt className="flex flex-col gap-1 text-sm text-muted-foreground">
        <Icon aria-hidden className="icon shrink-0 text-primary" />
        {label}
      </dt>
      <dd className="text-2xl font-bold">{value}</dd>
    </div>
  );
}

function Entry({ entry, category }: { entry: HistoryEntry; category?: HelpCategory }) {
  const t = pl.history;
  const kind = entry.kind === "help" ? t.kindHelp : t.kindEventHelper;
  const day = formatDay(entry.date);
  const titleId = useId();

  return (
    <Card as="li" aria-labelledby={titleId}>
      <p className="flex items-center gap-2 text-sm font-bold text-primary">
        {entry.kind === "event_helper" ? <Users aria-hidden className="icon" /> : null}
        {kind}
      </p>
      <h3 id={titleId} className="text-xl font-bold [overflow-wrap:anywhere]">
        {entry.title}
      </h3>
      {category ? (
        <CategoryChip categoryId={category.id} name={category.namePl} icon={category.icon} />
      ) : null}
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
        <span className="flex items-center gap-2">
          <CalendarDays aria-hidden className="icon" />
          {day}
        </span>
        <span className="flex items-center gap-2">
          <Clock aria-hidden className="icon" />
          {entry.durationMinutes ? formatDuration(entry.durationMinutes) : t.noDuration}
        </span>
      </p>
      {entry.thanks !== null ? (
        <figure className="flex flex-col gap-1 rounded-(--radius-card) border-2 border-(--color-control-border) bg-(--color-success-container) p-3">
          <figcaption className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-bold hyphens-auto">
            <Heart aria-hidden className="icon" />
            {t.thanksFrom}
          </figcaption>
          <blockquote className="text-lg [overflow-wrap:anywhere] hyphens-auto">
            {entry.thanks.trim() ? `„${entry.thanks.trim()}”` : t.thanksNoMessage}
          </blockquote>
        </figure>
      ) : null}
    </Card>
  );
}
