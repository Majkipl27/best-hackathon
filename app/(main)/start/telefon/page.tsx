"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/app-chrome";
import { StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { ME_KEY } from "@/components/use-me";
import { useSWRConfig } from "swr";
import { sendCode, updateMe, verifyCode } from "@/lib/api/account";
import { ApiClientError } from "@/lib/api/client";
import { pl } from "@/lib/copy/pl";
import { usePreferences } from "@/lib/preferences/client";
import type { Profile } from "@/lib/types";

type Role = "senior" | "wolontariusz";

/** 9 digits, optionally with +48 / 48 in front; spaces and dashes ignored. */
function phoneDigits(raw: string): string | null {
  let d = raw.replace(/[\s\-()]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (!/^\d+$/.test(d)) return null;
  if (d.length === 11 && d.startsWith("48")) d = d.slice(2);
  return d.length === 9 ? d : null;
}

function errorText(err: unknown, step: "phone" | "code"): string {
  if (err instanceof ApiClientError) {
    if (err.code === "invalid_phone") return pl.auth.phoneInvalid;
    if (err.code === "invalid_code") return pl.auth.codeInvalid;
    if (err.code === "network") return pl.auth.networkError;
    if (err.status === 429) return pl.auth.tooManyTries;
    if (err.status === 400 && step === "code") return pl.auth.codeInvalid;
  }
  return pl.auth.genericError;
}

function PhoneSignIn() {
  const router = useRouter();
  const params = useSearchParams();
  const role = params.get("rola") as Role | null;
  const { applyProfile } = usePreferences();
  const { mutate } = useSWRConfig();

  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  // Move focus to the code field so keyboard and screen-reader users continue there.
  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  async function requestCode(resend = false) {
    const digits = phoneDigits(phone);
    if (!phone.trim()) return setError(pl.auth.phoneMissing);
    if (!digits) return setError(pl.auth.phoneInvalid);
    setBusy(true);
    setError(null);
    try {
      await sendCode(`+48${digits}`);
      setStep("code");
      setStatus(resend ? pl.auth.codeResent : pl.auth.codeSent);
    } catch (err) {
      setError(errorText(err, "phone"));
    } finally {
      setBusy(false);
    }
  }

  async function confirmCode() {
    const c = code.replace(/\D/g, "");
    if (c.length !== 6) return setError(pl.auth.codeLength);
    setBusy(true);
    setError(null);
    try {
      let { profile } = await verifyCode(`+48${phoneDigits(phone)}`, c);
      // A new account takes the role picked on the first screen.
      if (!profile.onboardingDone && role) {
        profile = await updateMe(
          role === "senior"
            ? { isSenior: true, canHelp: false }
            : { isSenior: false, canHelp: true },
        );
      }
      applyProfile(profile);
      await mutate<Profile>(ME_KEY, profile, { revalidate: false });
      router.replace(profile.onboardingDone ? "/" : "/start/wiek");
    } catch (err) {
      setError(errorText(err, "code"));
      setBusy(false);
    }
  }

  const title = role ? pl.auth.phoneTitle : pl.auth.signInTitle;

  return (
    <>
      <PageHeader title={step === "phone" ? title : pl.auth.codeTitle} back="/start" />
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          void (step === "phone" ? requestCode() : confirmCode());
        }}
      >
        {step === "phone" ? (
          <TextField
            id="phone"
            label={pl.auth.phoneLabel}
            hint={pl.auth.phoneHint}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={error ?? undefined}
            inputClassName="text-xl"
          />
        ) : (
          <>
            <StatusMessage className="text-(--success)">{status}</StatusMessage>
            <TextField
              ref={codeRef}
              id="code"
              label={pl.auth.codeLabel}
              hint={`${pl.auth.codeHint(phone)} ${pl.auth.codeDemo}`}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              error={error ?? undefined}
              inputClassName="text-2xl tracking-[0.4em]"
            />
          </>
        )}

        <Button type="submit" size="lg" disabled={busy} aria-disabled={busy}>
          {busy ? pl.onboarding.saving : step === "phone" ? pl.auth.sendCode : pl.auth.confirm}
        </Button>

        {step === "code" ? (
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => void requestCode(true)} disabled={busy}>
              {pl.auth.resend}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setStep("phone");
                setCode("");
                setError(null);
                setStatus("");
              }}
            >
              {pl.auth.changeNumber}
            </Button>
          </div>
        ) : null}
      </form>
    </>
  );
}

export default function PhonePage() {
  return (
    <Suspense>
      <PhoneSignIn />
    </Suspense>
  );
}
