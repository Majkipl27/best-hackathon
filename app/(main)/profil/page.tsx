"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import {
  Building2,
  ChevronRight,
  HandHeart,
  History,
  LifeBuoy,
  LogOut,
  type LucideIcon,
  Palette,
} from "lucide-react";
import { Card, PageHeader } from "@/components/app-chrome";
import { DistrictField, NameField } from "@/components/profile-fields";
import { ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { TextField } from "@/components/ui/field";
import { useRequireProfile } from "@/components/use-me";
import { logout, updateMe } from "@/lib/api/account";
import { getMyOrgs } from "@/lib/api/org";
import { pl } from "@/lib/copy/pl";
import type { Profile } from "@/lib/types";

type ProfilePatch = Parameters<typeof updateMe>[0];

/** A whole-row link with icon, title and one-line hint (big target in every preset). */
function LinkRow({
  href,
  icon: Icon,
  title,
  hint,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  hint?: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-(--tap) min-w-0 items-center gap-3 py-4 text-foreground hover:bg-(--color-surface-container-high)"
    >
      <Icon aria-hidden className="icon shrink-0 text-primary max-sm:in-data-[font=3]:hidden" />
      <span className="flex min-w-0 flex-1 flex-col [overflow-wrap:break-word]">
        <span className="text-lg font-bold">{title}</span>
        {hint ? <span className="text-sm text-muted-foreground">{hint}</span> : null}
      </span>
      <ChevronRight
        aria-hidden
        className="icon shrink-0 text-muted-foreground max-sm:in-data-[font=3]:hidden"
      />
    </Link>
  );
}

/** „O mnie”: first name, district and address form; saved together with „Zapisz”. */
function AboutForm({ me, save }: { me: Profile; save: (patch: ProfilePatch) => Promise<void> }) {
  const p = pl.profile;
  const o = pl.onboarding;
  const [firstName, setFirstName] = useState(me.firstName);
  const [district, setDistrict] = useState(me.district);
  const [addressForm, setAddressForm] = useState(me.addressForm ?? "");
  const [errors, setErrors] = useState<{ name?: string; district?: string }>({});
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit() {
    const name = firstName.trim();
    const next = {
      name: name ? undefined : o.nameRequired,
      district: district ? undefined : o.districtRequired,
    };
    setErrors(next);
    if (next.name || next.district) return;
    setBusy(true);
    setStatus(null);
    try {
      await save({ firstName: name, district, addressForm: addressForm.trim() || null });
      setStatus({ ok: true, text: p.saved });
    } catch {
      setStatus({ ok: false, text: p.saveError });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card as="section" aria-labelledby="profile-about">
      <h2 id="profile-about" className="text-2xl font-bold">
        {p.aboutTitle}
      </h2>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <NameField
          value={firstName}
          onChange={(v) => {
            setFirstName(v);
            setErrors((x) => ({ ...x, name: undefined }));
            setStatus(null);
          }}
          error={errors.name}
        />
        <DistrictField
          value={district}
          onChange={(v) => {
            setDistrict(v);
            setErrors((x) => ({ ...x, district: undefined }));
            setStatus(null);
          }}
          error={errors.district}
        />
        {me.isSenior ? (
          <TextField
            id="address-form"
            label={p.addressLabel}
            hint={p.addressHint}
            maxLength={60}
            value={addressForm}
            onChange={(e) => {
              setAddressForm(e.target.value);
              setStatus(null);
            }}
          />
        ) : null}
        <p className="text-muted-foreground">{p.city(me.city)}</p>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" pending={busy}>
            {p.save}
          </Button>
          <StatusMessage className={status?.ok ? "text-(--success)" : "text-(--danger)"}>
            {status?.text ?? ""}
          </StatusMessage>
        </div>
      </form>
    </Card>
  );
}

/**
 * Profile `/profil` (UI, part 1): about me, „Chcę pomagać innym” for seniors, links to the
 * helper settings (Pitch & data's `/profil/pomagam`), history, „Wygląd i głos”, the
 * organization panel for org members only, help, sign out.
 */
export default function ProfilePage() {
  const router = useRouter();
  const { mutate: globalMutate } = useSWRConfig();
  const { me, error, mutate } = useRequireProfile();
  const orgs = useSWR(me ? "/api/org/mine" : null, getMyOrgs, { shouldRetryOnError: false });
  const [helpBusy, setHelpBusy] = useState(false);
  const [helpError, setHelpError] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const p = pl.profile;

  if (error) return <ErrorState onRetry={() => void mutate()} />;
  if (!me || !me.onboardingDone) return <LoadingState variant="form" />;

  async function save(patch: ProfilePatch) {
    await mutate(updateMe(patch), { revalidate: false });
  }

  async function toggleHelp(canHelp: boolean) {
    setHelpBusy(true);
    setHelpError(false);
    try {
      await mutate(updateMe({ canHelp }), {
        optimisticData: { ...me!, canHelp },
        rollbackOnError: true,
        revalidate: false,
      });
    } catch {
      setHelpError(true);
    } finally {
      setHelpBusy(false);
    }
  }

  async function signOut() {
    setLeaving(true);
    try {
      await logout();
    } catch {
      // Even if the call fails, leave: the cookie expires on its own.
    }
    // Drop every cached response of this person (profile, notifications, suggestions…).
    await globalMutate(() => true, undefined, { revalidate: false });
    router.replace("/start");
  }

  const orgNames = orgs.data?.map((o) => o.orgName).join(", ");

  return (
    <div className="flex flex-col gap-8">
      {/* Prosty has no bottom nav, so „Wróć” leads home. */}
      <PageHeader title={p.title} back="/" />

      <AboutForm key={me.id} me={me} save={save} />

      {/* Org-only accounts (neither asks for help nor helps) have nothing to show here. */}
      {me.isSenior || me.canHelp ? (
        <Card as="section" aria-labelledby="profile-role">
          <h2 id="profile-role" className="text-2xl font-bold">
            {p.roleTitle}
          </h2>
          {me.isSenior ? (
            <>
              <p>{p.asksForHelp}</p>
              <Switch
                id="can-help"
                label={p.canHelp}
                hint={p.canHelpHint}
                checked={me.canHelp}
                onChange={(v) => {
                  if (!helpBusy) void toggleHelp(v);
                }}
              />
              {helpError ? (
                <p role="alert" className="font-bold text-(--danger)">
                  {p.saveError}
                </p>
              ) : null}
            </>
          ) : null}
          {me.canHelp ? (
            <ul className="flex flex-col divide-y-(length:--line) divide-(--color-outline-variant) border-t-(length:--line) border-(--color-outline-variant)">
              <li>
                <LinkRow href="/profil/pomagam" icon={HandHeart} title={p.helperSettings} />
              </li>
              <li>
                <LinkRow href="/historia" icon={History} title={p.history} />
              </li>
            </ul>
          ) : null}
        </Card>
      ) : null}

      {/* Always after a row (the role or „O mnie” section), which already draws the line above. */}
      <ul className="flex flex-col divide-y-(length:--line) divide-(--color-outline-variant) border-b-(length:--line) border-(--color-outline-variant)">
        <li>
          <LinkRow
            href="/profil/wyglad"
            icon={Palette}
            title={p.appearance}
            hint={p.appearanceHint}
          />
        </li>
        {orgNames ? (
          <li>
            <LinkRow
              href="/organizacja"
              icon={Building2}
              title={p.orgPanel}
              hint={p.orgPanelHint(orgNames)}
            />
          </li>
        ) : null}
        <li>
          <LinkRow href="/pomoc" icon={LifeBuoy} title={p.help} />
        </li>
      </ul>

      <Button
        variant="secondary"
        className="self-start"
        onClick={() => void signOut()}
        disabled={leaving}
      >
        <LogOut aria-hidden />
        {leaving ? p.logoutBusy : pl.auth.logout}
      </Button>
    </div>
  );
}
