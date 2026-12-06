"use client";

import { cn } from "cn";
import { Check, X } from "lucide-react";
import { contrastRatio, useCssTokens } from "@/components/display/use-css-tokens";
import { usePreferences } from "@/lib/preferences/client";
import { pl } from "@/lib/copy/pl";

const ds = pl.designSystem;

const COLOUR_TOKENS = [
  "--bg",
  "--surface",
  "--surface-2",
  "--text",
  "--text-muted",
  "--primary-base",
  "--on-primary",
  "--primary-soft",
  "--warm",
  "--on-warm",
  "--warm-soft",
  "--color-link",
  "--danger",
  "--success",
  "--border-input",
  "--border-card",
  "--focus",
  "--color-focus-ground",
] as const;

type Kind = "text" | "ui";
const PAIRS: {
  fg: (typeof COLOUR_TOKENS)[number];
  bg: (typeof COLOUR_TOKENS)[number];
  kind: Kind;
}[] = [
  { fg: "--text", bg: "--bg", kind: "text" },
  { fg: "--text-muted", bg: "--bg", kind: "text" },
  { fg: "--text", bg: "--surface-2", kind: "text" },
  { fg: "--text", bg: "--primary-soft", kind: "text" },
  { fg: "--primary-base", bg: "--bg", kind: "text" },
  { fg: "--on-primary", bg: "--primary-base", kind: "text" },
  { fg: "--warm", bg: "--bg", kind: "text" },
  { fg: "--on-warm", bg: "--warm", kind: "text" },
  { fg: "--color-link", bg: "--bg", kind: "text" },
  { fg: "--danger", bg: "--surface", kind: "text" },
  { fg: "--success", bg: "--surface", kind: "text" },
  { fg: "--border-input", bg: "--surface", kind: "ui" },
  { fg: "--focus", bg: "--color-focus-ground", kind: "ui" },
];

export function ColourSwatches() {
  const tokens = useCssTokens(COLOUR_TOKENS);
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(11rem,100%),1fr))] gap-3">
      {COLOUR_TOKENS.map((t) => (
        <li
          key={t}
          className="flex items-center gap-3 rounded-(--radius) border-2 border-border bg-card p-3"
        >
          <span
            aria-hidden
            className="size-12 shrink-0 rounded-(--radius) border-2 border-input"
            style={{ background: `var(${t})` }}
          />
          <span className="flex min-w-0 flex-col">
            <code className="text-sm font-bold break-all">{t}</code>
            <code className="text-sm text-muted-foreground">{tokens?.[t] ?? "…"}</code>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ContrastTable() {
  const tokens = useCssTokens(COLOUR_TOKENS);
  const { preset, theme } = usePreferences();
  const aaa = preset === "prosty" || theme === "contrast";
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground">{ds.contrastNote}</p>
      {/* Scrolls sideways on narrow screens: focusable so keyboard users can scroll it too
          (axe scrollable-region-focusable). */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="overflow-x-auto" role="region" aria-label={ds.sections.contrast} tabIndex={0}>
        <table className="w-full min-w-[32rem] border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-input">
              <th scope="col" className="py-2 pr-3">
                {ds.pairCol}
              </th>
              <th scope="col" className="py-2 pr-3">
                {ds.ratioCol}
              </th>
              <th scope="col" className="py-2 pr-3">
                {ds.needCol}
              </th>
              <th scope="col" className="py-2">
                {ds.resultCol}
              </th>
            </tr>
          </thead>
          <tbody>
            {PAIRS.map(({ fg, bg, kind }) => {
              const ratio = tokens ? contrastRatio(tokens[fg], tokens[bg]) : null;
              const need = kind === "ui" ? 3 : aaa ? 7 : 4.5;
              const ok = ratio !== null && ratio >= need;
              return (
                <tr key={`${fg}-${bg}`} className="border-b border-(--color-outline-variant)">
                  <th scope="row" className="py-2 pr-3 font-normal">
                    <span
                      className="mr-2 inline-flex min-w-10 justify-center rounded-md border border-border px-2 font-bold"
                      style={{ color: `var(${fg})`, background: `var(${bg})` }}
                      aria-hidden
                    >
                      Aa
                    </span>
                    <code className="text-sm">
                      {fg} / {bg}
                    </code>
                  </th>
                  <td className="py-2 pr-3 font-bold tabular-nums">
                    {ratio === null ? "…" : `${ratio.toFixed(1).replace(".", ",")}:1`}
                  </td>
                  <td className="py-2 pr-3 tabular-nums">
                    {String(need).replace(".", ",")}:1 ({kind === "ui" ? ds.needUi : ds.needText})
                  </td>
                  <td className="py-2">
                    {ratio === null ? null : (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 font-bold",
                          ok ? "text-(--success)" : "text-(--danger)",
                        )}
                      >
                        {ok ? (
                          <Check aria-hidden className="icon" />
                        ) : (
                          <X aria-hidden className="icon" />
                        )}
                        {ok ? ds.pass : ds.fail}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const TYPE_STEPS = [
  { cls: "text-3xl", rem: 2 },
  { cls: "text-2xl", rem: 1.5 },
  { cls: "text-xl", rem: 1.25 },
  { cls: "text-base", rem: 1 },
  { cls: "text-sm", rem: 0.875 },
] as const;

export function TypeScale() {
  const tokens = useCssTokens(["--font-scale", "--leading"] as const);
  const rootPx =
    typeof document === "undefined" || !tokens
      ? null
      : parseFloat(getComputedStyle(document.documentElement).fontSize);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        {ds.font}. {ds.typeScale}. {ds.weights}.
      </p>
      <ul className="flex flex-col gap-3">
        {TYPE_STEPS.map(({ cls, rem }) => (
          <li
            key={cls}
            className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-(--color-outline-variant) pb-3"
          >
            <code className="text-sm text-muted-foreground sm:w-40 sm:shrink-0">
              {cls} · {rem} rem{rootPx ? ` = ${Math.round(rem * rootPx)} px` : ""}
            </code>
            <span className={cn(cls, "font-bold")}>{ds.pangram}</span>
          </li>
        ))}
        <li className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <code className="text-sm text-muted-foreground sm:w-40 sm:shrink-0">
            font-normal · 400
          </code>
          <span>{ds.sample}</span>
        </li>
      </ul>
    </div>
  );
}

export function SpacingScale() {
  return (
    <ul className="flex flex-wrap items-end gap-4">
      {[1, 2, 3, 4, 6, 8].map((n) => (
        <li key={n} className="flex flex-col items-center gap-1">
          <span
            aria-hidden
            className="block bg-primary"
            style={{ width: `${n * 0.25}rem`, height: `${n * 0.25}rem` }}
          />
          <code className="text-sm">{n * 4}</code>
        </li>
      ))}
    </ul>
  );
}
