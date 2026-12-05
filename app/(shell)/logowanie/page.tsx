"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { sendCode, verifyCode } from "@/lib/api/account";
import { ApiClientError } from "@/lib/api/client";
import { usePreferences } from "@/lib/preferences/client";

const field =
  "min-h-12 w-full rounded-md border-2 border-input bg-background px-3 text-xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring";
const button =
  "min-h-12 rounded-md bg-primary px-5 text-lg font-bold text-primary-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60";

function message(err: unknown) {
  if (err instanceof ApiClientError) {
    if (err.code === "invalid_phone") return "Ten numer wygląda na niepełny. Wpisz 9 cyfr.";
    if (err.code === "invalid_code") return "Kod się nie zgadza. Sprawdź i wpisz jeszcze raz.";
    if (err.code === "network") return "Brak połączenia. Spróbuj za chwilę.";
  }
  return "Coś poszło nie tak. Spróbuj jeszcze raz.";
}

export default function SignInPage() {
  const router = useRouter();
  const { applyProfile } = usePreferences();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  // After „Wyślij kod” the phone field is gone: put keyboard and screen reader focus on the code.
  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (step === "phone") {
        await sendCode(phone);
        setStep("code");
      } else {
        const { profile } = await verifyCode(phone, code);
        applyProfile(profile);
        router.push("/");
      }
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-3xl font-bold">Zaloguj się numerem telefonu</h1>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {step === "phone" ? (
          <>
            <label htmlFor="phone" className="text-lg font-bold">
              Numer telefonu
            </label>
            <input
              id="phone"
              className={field}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-describedby={error ? "error" : undefined}
              required
            />
          </>
        ) : (
          <>
            <label htmlFor="code" className="text-lg font-bold">
              Kod z SMS-a
            </label>
            <p id="code-hint" className="text-muted-foreground">
              W wersji pokazowej kod to 000000.
            </p>
            <input
              ref={codeRef}
              id="code"
              className={field}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-describedby={error ? "code-hint error" : "code-hint"}
              required
            />
          </>
        )}
        <p id="error" role="alert" className="min-h-6 font-bold text-destructive">
          {error}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={button} disabled={busy}>
            {step === "phone" ? "Wyślij kod" : "Zaloguj"}
          </button>
          {step === "code" && (
            <button
              type="button"
              className="min-h-12 px-3 text-lg underline"
              onClick={() => {
                setStep("phone");
                setCode("");
                setError(null);
              }}
            >
              Zmień numer
            </button>
          )}
        </div>
      </form>
    </>
  );
}
