"use client";

import { useMemo } from "react";
import { encode } from "uqr";
import { pl } from "@/lib/copy/pl";

const t = pl.events;

/**
 * Big QR code for „Podaj dalej”, drawn as one SVG path from uqr's module grid.
 * Deliberately black on white in every theme: phone cameras read dark-on-light codes far
 * more reliably than inverted ones, so this is the one place that ignores the theme tokens.
 * The link is printed next to it, for reading out or typing.
 */
export function EventQr({ url, title }: { url: string; title: string }) {
  const { path, size } = useMemo(() => {
    const qr = encode(url, { ecc: "M", border: 2 });
    let d = "";
    qr.data.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) d += `M${x} ${y}h1v1h-1z`;
      }),
    );
    return { path: d, size: qr.size };
  }, [url]);

  return (
    <figure className="flex flex-col items-center gap-4 rounded-(--radius) border-(length:--line-strong) border-input bg-card p-6 text-center">
      <figcaption className="flex flex-col gap-1">
        <span className="text-xl font-bold">{t.qrTitle}</span>
        <span className="text-muted-foreground">{t.qrHint}</span>
      </figcaption>
      <svg
        role="img"
        aria-label={t.qrAlt(title)}
        viewBox={`0 0 ${size} ${size}`}
        shapeRendering="crispEdges"
        className="aspect-square w-full max-w-[20rem] rounded-(--radius)"
      >
        <rect width={size} height={size} fill="#ffffff" />
        <path d={path} fill="#000000" />
      </svg>
      <p className="flex flex-col gap-1">
        <span className="text-muted-foreground">{t.linkForFriends}</span>
        <span className="font-bold [overflow-wrap:anywhere]">{url}</span>
      </p>
    </figure>
  );
}
