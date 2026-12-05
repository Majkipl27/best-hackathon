"use client";

import { useState, useSyncExternalStore } from "react";
import { Copy, QrCode, Share2 } from "lucide-react";
import { StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { formatWhen } from "@/lib/copy/format";
import { pl } from "@/lib/copy/pl";
import type { EventItem } from "@/lib/types";

import { EventQr } from "./event-qr";

const t = pl.events;
const noop = () => () => {};

/**
 * „Podaj dalej” (§5.6): the system share sheet (SMS, WhatsApp, e-mail) where the browser has
 * one, otherwise copy the link; plus a big QR code to show someone in person.
 */
export function SharePanel({ event }: { event: EventItem }) {
  const origin = useSyncExternalStore(
    noop,
    () => window.location.origin,
    () => null,
  );
  const canShare = useSyncExternalStore(
    noop,
    () => typeof navigator.share === "function",
    () => false,
  );
  const url = origin ? `${origin}/wydarzenia/${event.id}` : null;
  const [qrOpen, setQrOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const text = t.shareText(event.title, formatWhen(event.startsAt));

  async function share() {
    if (!url) return;
    try {
      await navigator.share({ title: event.title, text, url });
      setStatus(t.shareDone);
    } catch (err) {
      // The person closed the share sheet: nothing to say.
      if (err instanceof DOMException && err.name === "AbortError") return;
      await copy();
    }
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setStatus(t.linkCopied);
    } catch {
      setQrOpen(true); // no clipboard either: the QR code still works
    }
  }

  return (
    <section aria-labelledby="share-title" className="flex flex-col gap-3">
      <h2 id="share-title" className="text-2xl font-bold">
        {t.share}
      </h2>
      <div className="flex flex-wrap gap-3 [&>*]:flex-[1_1_12em]">
        {canShare ? (
          <Button variant="secondary" onClick={share} disabled={!url}>
            <Share2 aria-hidden />
            {t.share}
          </Button>
        ) : (
          <Button variant="secondary" onClick={copy} disabled={!url}>
            <Copy aria-hidden />
            {t.copyLink}
          </Button>
        )}
        <Button
          variant="secondary"
          aria-expanded={qrOpen}
          aria-controls="event-qr"
          onClick={() => setQrOpen((o) => !o)}
        >
          <QrCode aria-hidden />
          {qrOpen ? t.hideQr : t.showQr}
        </Button>
      </div>
      <StatusMessage>{status}</StatusMessage>
      <div id="event-qr" hidden={!qrOpen}>
        {qrOpen && url ? <EventQr url={url} title={event.title} /> : null}
      </div>
    </section>
  );
}
