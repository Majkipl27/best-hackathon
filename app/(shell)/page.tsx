"use client";

import Link from "next/link";
import { useEffect } from "react";
import useSWR from "swr";

import { getMe, logout } from "@/lib/api/account";
import { ApiClientError } from "@/lib/api/client";
import { usePreferences } from "@/lib/preferences/client";
import type { FontScale, Preset, Theme } from "@/lib/types";

const PRESETS: { value: Preset; label: string }[] = [
  { value: "mlody", label: "Młody" },
  { value: "standard", label: "Standard" },
  { value: "prosty", label: "Prosty" },
];
const THEMES: { value: Theme; label: string }[] = [
  { value: "light", label: "Jasny" },
  { value: "dark", label: "Ciemny" },
  { value: "contrast", label: "Kontrast" },
];
const FONTS: { value: FontScale; label: string }[] = [
  { value: 1, label: "A" },
  { value: 2, label: "A+" },
  { value: 3, label: "A++" },
];

/** Placeholder navigation per preset (PROJECT.md §12.2); routes arrive with the UI agent's screens. */
const NAV = [
  { href: "/", label: "Start" },
  { href: "/ogloszenia", label: "Ogłoszenia" },
  { href: "/wydarzenia", label: "Wydarzenia" },
  { href: "/wiadomosci", label: "Wiadomości" },
  { href: "/profil", label: "Profil" },
];
const PROSTY_TILES = [
  { href: "/porozmawiajmy", label: "Porozmawiajmy" },
  { href: "/wydarzenia", label: "Wydarzenia" },
  { href: "/moje-sprawy", label: "Moje sprawy" },
];

const focus = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring";

function Switch<T extends string | number>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-lg font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`min-h-11 min-w-16 rounded-md border-2 border-input px-4 text-lg aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground ${focus}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function ShellHome() {
  const prefs = usePreferences();
  const {
    data: me,
    error,
    isLoading,
    mutate,
  } = useSWR("/api/me", getMe, {
    shouldRetryOnError: false,
  });
  const signedOut = error instanceof ApiClientError && error.status === 401;
  const { applyProfile } = prefs;

  useEffect(() => {
    if (me) applyProfile(me);
  }, [me, applyProfile]);

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Pomożesz?</h1>
        {isLoading && <p aria-live="polite">Wczytuję…</p>}
        {me && (
          <p className="text-xl">
            Dzień dobry{me.firstName ? `, ${me.addressForm ?? me.firstName}` : ""}!
          </p>
        )}
        {signedOut && (
          <p className="text-xl">
            <Link href="/logowanie" className={`font-bold underline ${focus}`}>
              Zaloguj się numerem telefonu
            </Link>
          </p>
        )}
        {error && !signedOut && (
          <p role="alert" className="font-bold text-destructive">
            Nie udało się wczytać profilu. Odśwież stronę.
          </p>
        )}
      </header>

      <section aria-labelledby="ustawienia" className="flex flex-col gap-6">
        <h2 id="ustawienia" className="text-2xl font-bold">
          Wygląd aplikacji
        </h2>
        <Switch legend="Widok" options={PRESETS} value={prefs.preset} onChange={prefs.setPreset} />
        <Switch legend="Kolory" options={THEMES} value={prefs.theme} onChange={prefs.setTheme} />
        <Switch
          legend="Wielkość liter"
          options={FONTS}
          value={prefs.fontScale}
          onChange={prefs.setFontScale}
        />
      </section>

      {prefs.preset === "prosty" ? (
        <nav aria-label="Główne" className="grid gap-4">
          {PROSTY_TILES.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={`flex min-h-24 items-center rounded-lg border-2 border-foreground px-6 text-2xl font-bold ${focus}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      ) : (
        <nav
          aria-label="Główne"
          className="fixed inset-x-0 bottom-0 border-t-2 border-border bg-background"
        >
          <ul className="mx-auto flex max-w-xl justify-between">
            {NAV.map((n) => (
              <li key={n.href} className="flex-1">
                <Link
                  href={n.href}
                  aria-current={n.href === "/" ? "page" : undefined}
                  className={`flex min-h-14 items-center justify-center text-sm aria-[current=page]:font-bold ${focus}`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {me && (
        <button
          type="button"
          className={`mb-20 min-h-11 self-start px-1 text-lg underline ${focus}`}
          onClick={async () => {
            await logout().catch(() => {});
            await mutate(undefined, { revalidate: true });
          }}
        >
          Wyloguj
        </button>
      )}
    </>
  );
}
