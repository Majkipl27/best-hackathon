"use client";

import Link from "next/link";
import useSWR from "swr";
import { ChevronDown, Clock, MessageCircle, Phone, ShieldAlert, Siren, Type } from "lucide-react";
import { Card, PageHeader } from "@/components/app-chrome";
import { LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { getSupportResources } from "@/lib/api/events";
import { pl } from "@/lib/copy/pl";

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

function Call112({ size }: { size?: "lg" }) {
  return (
    <Button asChild variant="danger" size={size}>
      <a href="tel:112">
        <Siren aria-hidden />
        <span>{pl.support.call112}</span>
      </a>
    </Button>
  );
}

/**
 * „Pomoc / Zgłoś problem” (§10, request C2): short answers, how to report, scam warning and
 * „Gdzie szukać wsparcia” with the checked numbers. Works signed out; no AI here.
 */
export default function HelpPage() {
  const h = pl.help;
  const resources = useSWR("/api/support/resources", () => getSupportResources());

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={h.title} back help={false}>
        <p className="text-lg">{h.intro}</p>
      </PageHeader>

      <Card as="section" aria-labelledby="help-emergency" className="bg-(--color-danger-container)">
        <h2 id="help-emergency" className="text-2xl font-bold">
          {h.emergencyTitle}
        </h2>
        <p>{h.emergencyBody}</p>
        <Call112 size="lg" />
      </Card>

      <section aria-labelledby="help-faq" className="flex flex-col gap-3">
        <h2 id="help-faq" className="text-2xl font-bold">
          {h.faqTitle}
        </h2>
        <ul className="flex flex-col border-t-(length:--line) border-(--color-outline-variant)">
          {h.faq.map((f) => (
            <li key={f.q}>
              <details className="group border-b-(length:--line) border-(--color-outline-variant)">
                {/* A row that opens: the chevron turns when open (state by shape, not colour). */}
                <summary className="flex min-h-(--tap) cursor-pointer items-center justify-between gap-3 py-3 text-lg font-bold hover:bg-(--color-surface-container-high)">
                  <span className="min-w-0">{f.q}</span>
                  <ChevronDown aria-hidden className="icon shrink-0 group-open:rotate-180" />
                </summary>
                <p className="pb-4">{f.a}</p>
              </details>
            </li>
          ))}
        </ul>
        <Button asChild variant="secondary" className="self-start">
          <Link href="/profil/wyglad">
            <Type aria-hidden />
            {h.appearanceLink}
          </Link>
        </Button>
      </section>

      <Card as="section" aria-labelledby="help-report">
        <h2 id="help-report" className="text-2xl font-bold">
          {h.reportTitle}
        </h2>
        <p>{h.reportBody}</p>
        <Button asChild variant="secondary" className="self-start">
          <Link href="/rozmowy">
            <MessageCircle aria-hidden />
            {h.reportLink}
          </Link>
        </Button>
      </Card>

      <Card as="section" aria-labelledby="help-scam" className="bg-(--color-container-accent)">
        <h2 id="help-scam" className="flex items-center gap-2 text-2xl font-bold">
          <ShieldAlert aria-hidden className="icon shrink-0" />
          {h.scamTitle}
        </h2>
        <p>{h.scamBody}</p>
      </Card>

      <section aria-labelledby="help-where" className="flex flex-col gap-3">
        <h2 id="help-where" className="text-2xl font-bold">
          {pl.support.whereTitle}
        </h2>
        {resources.isLoading ? <LoadingState /> : null}
        {resources.error ? (
          <div className="flex flex-col gap-3">
            <p role="alert">{pl.support.resourcesError}</p>
            <Button
              variant="secondary"
              className="self-start"
              onClick={() => void resources.mutate()}
            >
              {pl.common.retry}
            </Button>
          </div>
        ) : null}
        {resources.data?.length ? (
          <ul className="flex flex-col border-t-(length:--line) border-(--color-outline-variant)">
            {resources.data.map((r) => (
              <Card as="li" key={r.id}>
                <p className="text-xl font-bold">{r.name}</p>
                <p className="flex flex-wrap items-center gap-2 text-muted-foreground">
                  <Clock aria-hidden className="icon" />
                  {r.is247 && !/dob/i.test(r.hoursText) ? (
                    <span className="font-bold">{pl.support.open247}</span>
                  ) : null}
                  <span>{r.hoursText}</span>
                </p>
                <Button asChild className="self-start">
                  <a href={telHref(r.phone)}>
                    <Phone aria-hidden />
                    <span>
                      {pl.support.call} {r.phone}
                      <span className="sr-only">{pl.support.callToHidden(r.name)}</span>
                    </span>
                  </a>
                </Button>
              </Card>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
