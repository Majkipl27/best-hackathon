"use client";

import { useState } from "react";
import useSWR from "swr";
import { Printer } from "lucide-react";
import { BackButton } from "@/components/app-chrome";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { getCategories, getMe } from "@/lib/api/account";
import { getHistory } from "@/lib/api/events";
import { formatDuration } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";

import { isSignedOut } from "./errors";
import { SignInLink } from "./events-list";
import { useNow } from "./use-now";

const t = pl.afterHelp.statement;
const dateFmt = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Warsaw",
});

/**
 * Print rules for this page only: plain black on white whatever the theme (a dark page wastes
 * toner and greys out on paper), no app chrome, rows never split across pages.
 */
const PRINT_CSS = `
@media print {
  html:root { --bg: #fff; --surface: #fff; --surface-2: #fff; --text: #000; --text-muted: #000;
    --border-card: #000; --border-input: #000; --shadow-card: none; }
  html, body { background: #fff !important; color: #000 !important; }
  body nav, .skip-link { display: none !important; }
  main { padding: 0 !important; max-width: none !important; }
  tr, .statement-keep { break-inside: avoid; }
  @page { margin: 18mm 16mm; }
}`;

/**
 * „Zestawienie z aplikacji — nie jest zaświadczeniem” (§10, M7): the volunteer's confirmed
 * helps and event helping as a one-page document, printable or saved as PDF from the browser.
 */
export function HistoryStatement() {
  const now = useNow();
  const [withThanks, setWithThanks] = useState(false);
  const me = useSWR("/api/me", getMe);
  const userId = me.data?.id;
  const history = useSWR(userId ? ["/api/history", userId] : null, () => getHistory(userId!));
  const cats = useSWR("/api/categories", getCategories);

  const error = me.error ?? history.error;
  if (error) {
    return isSignedOut(error) ? (
      <EmptyState title={pl.events.signInFirst} action={<SignInLink />} />
    ) : (
      <ErrorState
        onRetry={() => {
          void me.mutate();
          void history.mutate();
        }}
      />
    );
  }
  if (!me.data || !history.data) return <LoadingState />;

  const { totals, entries } = history.data;
  const catName = (id: number | null) =>
    id == null ? null : (cats.data?.find((c) => c.id === id)?.namePl ?? null);

  return (
    <>
      <style>{PRINT_CSS}</style>
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <BackButton href="/historia" />
      </div>

      <article className="flex flex-col gap-6" aria-labelledby="statement-title">
        <header className="flex flex-col gap-3 border-b-2 border-foreground pb-4">
          <p className="text-sm font-bold tracking-wide uppercase">{pl.app.name}</p>
          <h1 id="statement-title" className="text-3xl font-bold">
            {t.title}
          </h1>
          <p className="rounded-(--radius) border-2 border-foreground px-4 py-3 text-lg font-bold">
            {t.disclaimer}
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="font-bold">{t.person}</dt>
            <dd>{me.data.firstName}</dd>
            <dt className="font-bold">{t.generated}</dt>
            <dd>{now ? dateFmt.format(now) : ""}</dd>
          </dl>
        </header>

        <section aria-labelledby="totals-title" className="statement-keep flex flex-col gap-2">
          <h2 id="totals-title" className="text-xl font-bold">
            {t.totalsTitle}
          </h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt>{t.helps}</dt>
            <dd className="font-bold">{totals.helps}</dd>
            <dt>{t.time}</dt>
            <dd className="font-bold">{formatDuration(totals.minutes)}</dd>
            <dt>{t.events}</dt>
            <dd className="font-bold">{totals.eventsHelped}</dd>
          </dl>
        </section>

        <section aria-labelledby="list-title" className="flex flex-col gap-3">
          <h2 id="list-title" className="text-xl font-bold">
            {t.listTitle}
          </h2>
          {entries.length === 0 ? (
            <p>{t.empty}</p>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-foreground">
                  <th scope="col" className="py-2 pr-3 align-bottom">
                    {t.colDate}
                  </th>
                  <th scope="col" className="py-2 pr-3 align-bottom">
                    {t.colWhat}
                  </th>
                  <th scope="col" className="py-2 text-right align-bottom">
                    {t.colTime}
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e, i) => {
                  const cat = catName(e.categoryId);
                  return (
                    <tr key={i} className="border-b border-border align-top">
                      <td className="py-2 pr-3 whitespace-nowrap">
                        {dateFmt.format(new Date(e.date))}
                      </td>
                      <td className="py-2 pr-3 break-words">
                        <span className="font-bold">{e.title}</span>
                        <br />
                        <span className="text-sm">
                          {e.kind === "help" ? t.kindHelp : t.kindEvent}
                          {cat ? ` · ${cat}` : ""}
                        </span>
                        {withThanks && e.thanks ? (
                          <span className="mt-1 block text-sm italic">
                            {t.thanks} „{e.thanks}”
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2 text-right whitespace-nowrap">
                        {e.durationMinutes ? formatDuration(e.durationMinutes) : t.noTime}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <p className="statement-keep text-sm">{t.disclaimerLong}</p>
      </article>

      <div className="flex flex-col gap-4 rounded-(--radius) border-2 border-border p-5 print:hidden">
        <Switch
          id="with-thanks"
          label={t.showThanks}
          checked={withThanks}
          onChange={setWithThanks}
        />
        <Button size="lg" onClick={() => window.print()}>
          <Printer aria-hidden />
          {t.print}
        </Button>
        <p className="text-muted-foreground">{t.printHint}</p>
      </div>
    </>
  );
}
