"use client";

import { pl } from "@/lib/copy/pl";

const t = pl.events;

/**
 * Big QR code for „Podaj dalej”. Waiting on the `uqr` dependency (Request to Foundation):
 * until it lands, the panel shows the link in large type, which works for reading out too.
 */
export function EventQr({ url, title }: { url: string; title: string }) {
  return (
    <figure className="flex flex-col items-center gap-3 rounded-(--radius) border-2 border-input bg-card p-6 text-center">
      <figcaption className="flex flex-col gap-1">
        <span className="text-xl font-bold">{t.qrTitle}</span>
        <span className="text-muted-foreground">{t.linkForFriends}</span>
      </figcaption>
      <p className="text-xl font-bold [overflow-wrap:anywhere]" aria-label={t.qrAlt(title)}>
        {url}
      </p>
    </figure>
  );
}
