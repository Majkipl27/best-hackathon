"use client";

import { useState } from "react";
import {
  CalendarDays,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  Share2,
  UserRound,
  Users,
} from "lucide-react";
import { BottomNav, Card, HomeTile, PageHeader } from "@/components/app-chrome";
import { CategoryChip, CATEGORY_ICONS } from "@/components/category";
import {
  DisplaySettingsPanel,
  BiggerTextButton,
} from "@/components/display/display-settings-panel";
import { EmptyState, ErrorState, LoadingState, StatusMessage } from "@/components/states";
import { StatusBadge, STATUS_ICONS, type StatusTone } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { CheckboxChoice, RadioChoice, Switch } from "@/components/ui/choice";
import { TextAreaField, TextField } from "@/components/ui/field";
import { NotificationsList } from "@/components/notifications";
import { PresetPreview } from "@/components/preset-preview";
import { ReportActions } from "@/components/report-actions";
import { MicButton, ReadAloudButton, SpeakButton, VoiceControls } from "@/components/voice";
import { VoiceTextAreaField } from "@/components/voice-field";
import type { Notification } from "@/lib/types";
import { pl } from "@/lib/copy/pl";
import { ColourSwatches, ContrastTable, SpacingScale, TypeScale } from "./tokens-section";

const ds = pl.designSystem;
/** Same order as db/seed/defaults.ts (category ids 1–12). */
const ICON_NAMES = [
  "shopping-basket",
  "stethoscope",
  "car",
  "smartphone",
  "file-text",
  "wrench",
  "footprints",
  "phone",
  "house",
  "paw-print",
  "users",
  "circle-help",
];

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-4 border-t-2 border-(--color-outline-variant) pt-8"
    >
      <h2 id={id} className="text-2xl font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Sub({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-lg font-bold text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

const SAMPLE_NOTIFICATION_PARAMS: Record<string, string | number> = {
  firstName: "Kuba",
  title: ds.sampleSuggestionTitle,
  startsAt: "2026-12-10T09:00:00.000Z",
  orgName: "Fundacja Razem Gliwice",
};

const FIXTURE_NOTIFICATIONS: Notification[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    kind: "connection_offered",
    params: {
      connectionId: "00000000-0000-4000-8000-0000000000c1",
      firstName: "Kuba",
      title: ds.sampleSuggestionTitle,
    },
    readAt: null,
    createdAt: "2026-12-05T09:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    kind: "event_reminder",
    params: {
      eventId: "00000000-0000-4000-8000-0000000000e1",
      title: "Bingo w bibliotece",
      startsAt: "2026-12-10T09:00:00.000Z",
    },
    readAt: null,
    createdAt: "2026-12-05T09:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    kind: "thanks_received",
    params: { connectionId: "00000000-0000-4000-8000-0000000000c2", firstName: "Halina" },
    readAt: null,
    createdAt: "2026-12-05T09:00:00.000Z",
  },
];

export function DesignSystem() {
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [cats, setCats] = useState<string[]>([ds.sampleCategories[0], ds.sampleCategories[3]]);
  const [when, setWhen] = useState<string[]>(["afternoon"]);
  const [freq, setFreq] = useState<"daily" | "few_weekly" | "urgent_only" | null>("daily");
  const [urgent, setUrgent] = useState(false);
  const [listening, setListening] = useState(false);
  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState("");
  const [voiceText, setVoiceText] = useState<string>(ds.sampleVoiceValue);
  const [micText, setMicText] = useState("");
  const [fixtures, setFixtures] = useState(FIXTURE_NOTIFICATIONS);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-3">
        <p className="font-bold text-primary">{pl.app.name}</p>
        <h1 className="text-3xl font-bold">{ds.title}</h1>
        <p className="max-w-prose text-lg text-muted-foreground">{ds.intro}</p>
      </header>

      <section
        aria-labelledby="ds-switches"
        className="-mx-4 flex flex-col gap-3 border-b-2 border-(--color-outline-variant) bg-background px-4 py-4 sm:-mx-6 sm:px-6 lg:sticky lg:top-0 lg:z-30"
      >
        <h2 id="ds-switches" className="sr-only">
          {ds.sections.switches}
        </h2>
        <DisplaySettingsPanel where="design_system" compact idPrefix="ds" />
      </section>

      <main id="main" tabIndex={-1} className="flex flex-col gap-10 outline-none">
        <Section id="ds-colours" title={ds.sections.colours}>
          <ColourSwatches />
          <Sub title={ds.sub.categories}>
            <ul className="flex flex-wrap gap-2">
              {ds.sampleCategories.map((c, i) => (
                <li key={c}>
                  <CategoryChip categoryId={i + 1} name={c} icon={ICON_NAMES[i]} />
                </li>
              ))}
            </ul>
          </Sub>
        </Section>

        <Section id="ds-contrast" title={ds.sections.contrast}>
          <ContrastTable />
        </Section>

        <Section id="ds-type" title={ds.sections.type}>
          <TypeScale />
        </Section>

        <Section id="ds-spacing" title={ds.sections.spacing}>
          <SpacingScale />
        </Section>

        <Section id="ds-buttons" title={ds.sections.buttons}>
          <div className="flex flex-col gap-4">
            {(["primary", "secondary", "warm", "ghost", "danger", "link"] as const).map((v) => (
              <Sub key={v} title={ds.variants[v]}>
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant={v}>
                    {v === "warm" ? <Heart aria-hidden /> : null}
                    {v === "primary"
                      ? pl.announcement.publish
                      : v === "warm"
                        ? pl.afterHelp.thanksCta
                        : ds.states.default}
                  </Button>
                  {v === "secondary" ? (
                    <Button variant={v} aria-pressed>
                      {ds.states.pressed}
                    </Button>
                  ) : null}
                  <Button variant={v} disabled>
                    {ds.states.disabled}
                  </Button>
                  <Button
                    variant={v}
                    className="outline-(length:--focus-width) outline-offset-2 outline-(--focus) outline-solid"
                  >
                    {ds.states.focus}
                  </Button>
                </div>
              </Sub>
            ))}
            <Sub title={ds.sub.sizes}>
              <div className="flex max-w-md flex-col gap-3">
                <Button size="lg">{pl.suggestion.helpCta}</Button>
                <div className="flex flex-wrap gap-3">
                  <Button>{pl.common.next}</Button>
                  <Button variant="secondary" size="sm">
                    {pl.common.cancel}
                  </Button>
                  <Button variant="secondary" size="icon" aria-label={pl.events.share}>
                    <Share2 aria-hidden />
                  </Button>
                </div>
                <BiggerTextButton />
              </div>
            </Sub>
          </div>
        </Section>

        <Section id="ds-fields" title={ds.sections.fields}>
          <div className="grid gap-6 md:grid-cols-2">
            <TextField
              id="ds-name"
              label={pl.onboarding.nameLabel}
              hint={pl.onboarding.nameHint}
              value={name}
              autoComplete="given-name"
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setNameTouched(true)}
              error={nameTouched && !name.trim() ? ds.sampleNameError : undefined}
            />
            <TextField
              id="ds-phone"
              label={pl.auth.phoneLabel}
              hint={pl.auth.phoneHint}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              defaultValue="600 100 20"
              error={pl.auth.phoneInvalid}
            />
            <TextField
              id="ds-otp"
              label={pl.auth.codeLabel}
              hint={pl.auth.codeDemo}
              inputMode="numeric"
              autoComplete="one-time-code"
              inputClassName="tracking-[0.4em] text-xl"
            />
            <TextAreaField
              id="ds-custom"
              label={pl.announcement.customLabel}
              placeholder={pl.announcement.customPlaceholder}
              voice={
                <SpeakButton listening={false} onClick={() => setStatus(pl.voice.listening)} />
              }
            />
          </div>
        </Section>

        <Section id="ds-chips" title={ds.sections.chips}>
          <div className="grid gap-8 md:grid-cols-2">
            <CheckboxChoice
              name="ds-cats"
              legend={pl.onboarding.volunteerTitle}
              values={cats}
              onChange={setCats}
              options={ds.sampleCategories.slice(0, 6).map((c, i) => ({
                value: c,
                label: c,
                icon: <CategoryChipIcon i={i} />,
              }))}
            />
            <CheckboxChoice
              name="ds-when"
              legend={pl.onboarding.availabilityTitle}
              layout="segmented"
              values={when}
              onChange={setWhen}
              options={Object.entries(pl.onboarding.availability).map(([value, label]) => ({
                value,
                label,
              }))}
            />
            <RadioChoice
              name="ds-freq"
              legend={pl.onboarding.frequencyTitle}
              layout="stack"
              value={freq}
              onChange={setFreq}
              options={(["daily", "few_weekly", "urgent_only"] as const).map((f) => ({
                value: f,
                label: pl.onboarding.frequency[f],
              }))}
            />
            <div className="flex flex-col gap-4">
              <Switch
                id="ds-urgent"
                label={pl.onboarding.acceptsUrgent}
                checked={urgent}
                onChange={setUrgent}
              />
            </div>
          </div>
        </Section>

        <Section id="ds-status" title={ds.sections.status}>
          <Sub title={ds.sub.announcement}>
            <ul className="flex flex-wrap gap-2">
              {(
                [
                  ["waiting", pl.announcement.status.open, STATUS_ICONS.Search],
                  ["active", pl.announcement.statusMatchedWith("Kuba"), STATUS_ICONS.Handshake],
                  [
                    "active",
                    pl.announcement.statusScheduled("czwartek 10:00"),
                    STATUS_ICONS.CalendarCheck,
                  ],
                  ["done", pl.announcement.status.done, STATUS_ICONS.CircleCheck],
                  ["off", pl.announcement.status.cancelled, undefined],
                ] as [
                  StatusTone,
                  string,
                  (typeof STATUS_ICONS)[keyof typeof STATUS_ICONS] | undefined,
                ][]
              ).map(([tone, text, icon]) => (
                <li key={text}>
                  <StatusBadge tone={tone} icon={icon}>
                    {text}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          </Sub>
          <Sub title={ds.sub.connection}>
            <ul className="flex flex-wrap gap-2">
              {(
                [
                  ["offered", "waiting"],
                  ["accepted", "active"],
                  ["done", "done"],
                  ["problem", "problem"],
                  ["declined", "off"],
                  ["cancelled", "off"],
                ] as const
              ).map(([s, tone]) => (
                <li key={s}>
                  <StatusBadge tone={tone}>{pl.connection.status[s]}</StatusBadge>
                </li>
              ))}
            </ul>
          </Sub>
        </Section>

        <Section id="ds-cards" title={ds.sections.cards}>
          <div className="grid gap-4 md:grid-cols-2">
            <Card as="article" aria-labelledby="ds-card-suggestion">
              <p className="text-sm font-bold text-primary">{pl.home.suggestionsTitle}</p>
              <h3 id="ds-card-suggestion" className="text-xl font-bold">
                {ds.sampleSuggestionTitle}
              </h3>
              <CategoryChip categoryId={4} name={ds.sampleCategories[3]} icon="smartphone" />
              <p className="flex items-start gap-2 text-muted-foreground">
                <MapPin aria-hidden className="icon mt-0.5" />
                {ds.sampleSuggestionReason}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button className="flex-1">{pl.suggestion.helpCta}</Button>
                <Button variant="ghost">{pl.suggestion.notNow}</Button>
              </div>
            </Card>
            <Card as="article" aria-labelledby="ds-card-announcement">
              <StatusBadge tone="waiting" className="self-start">
                {pl.announcement.status.open}
              </StatusBadge>
              <h3 id="ds-card-announcement" className="text-xl font-bold">
                {ds.sampleSuggestionTitle}
              </h3>
              <p className="flex items-center gap-2">
                <Clock aria-hidden className="icon" />
                {ds.sampleAnnouncementWhen}
              </p>
              <p className="flex items-center gap-2">
                <UserRound aria-hidden className="icon" />
                {pl.announcement.modes.in_person}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button className="flex-1">{pl.announcement.publish}</Button>
                <Button variant="secondary">{pl.announcement.edit}</Button>
              </div>
            </Card>
            <Card as="article" aria-labelledby="ds-card-event">
              <div className="flex flex-wrap gap-2">
                <CategoryChip categoryId={11} name={ds.sampleEventCategory} icon="users" />
                <StatusBadge tone="done">{pl.events.free}</StatusBadge>
              </div>
              <h3 id="ds-card-event" className="text-xl font-bold">
                {ds.sampleEventTitle}
              </h3>
              <p className="flex items-center gap-2">
                <CalendarDays aria-hidden className="icon" />
                {ds.sampleEventWhen}
              </p>
              <p className="flex items-center gap-2">
                <MapPin aria-hidden className="icon" />
                {ds.sampleEventPlace}
              </p>
              <p className="flex items-center gap-2">
                <Users aria-hidden className="icon" />
                {pl.events.spotsLeft(6)}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button variant="warm" className="flex-1">
                  {pl.events.signUp}
                </Button>
                <Button variant="secondary">
                  <Share2 aria-hidden />
                  {pl.events.share}
                </Button>
              </div>
            </Card>
            <Card
              as="article"
              aria-labelledby="ds-card-thanks"
              className="bg-(--color-container-accent)"
            >
              <h3 id="ds-card-thanks" className="flex items-center gap-2 text-xl font-bold">
                <Heart aria-hidden className="icon text-(--warm)" />
                {pl.notifications.thanks_received({ firstName: "Pani Halina" })}
              </h3>
              <p className="text-muted-foreground">{ds.sampleThanks}</p>
            </Card>
          </div>
        </Section>

        <Section id="ds-voice" title={ds.sections.voice}>
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <p className="text-2xl font-bold">{ds.sampleQuestion}</p>
              <ReadAloudButton
                onClick={() => setStatus(pl.voice.readAloud)}
                className="self-start"
              />
              <VoiceControls
                listening={listening}
                muted={muted}
                onSpeak={() => setListening((l) => !l)}
                onRepeat={() => setStatus(pl.voice.repeat)}
                onMute={() => setMuted((m) => !m)}
              />
            </Card>
            <Card>
              <TextAreaField
                id="ds-transcript"
                label={pl.voice.transcriptLabel}
                hint={pl.voice.transcriptHint}
                defaultValue={ds.sampleTranscript}
              />
              <div className="flex flex-wrap gap-3">
                <Button className="flex-1">{pl.interview.send}</Button>
                <Button variant="secondary">{pl.interview.enough}</Button>
              </div>
              <StatusMessage className="text-primary">{status}</StatusMessage>
            </Card>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <Sub title={ds.sub.speakStates}>
                <div className="flex flex-wrap gap-3">
                  <SpeakButton listening={false} onClick={() => setStatus(pl.voice.speak)} />
                  <SpeakButton listening onClick={() => setStatus(pl.voice.stop)} />
                </div>
              </Sub>
              <Sub title={ds.sub.micButton}>
                <p className="text-sm text-muted-foreground">{ds.micNote}</p>
                <MicButton label={pl.voice.transcriptLabel} onText={setMicText} />
                <StatusMessage>{micText}</StatusMessage>
              </Sub>
            </Card>
            <Card>
              <Sub title={ds.sub.voiceField}>
                <VoiceTextAreaField
                  id="ds-voice-field"
                  label={pl.report.reasonLabel}
                  hint={pl.voice.transcriptHint}
                  value={voiceText}
                  onChange={setVoiceText}
                  rows={3}
                />
              </Sub>
            </Card>
          </div>
        </Section>

        <Section id="ds-feedback" title={ds.sections.feedback}>
          <div className="grid gap-4 md:grid-cols-3">
            <LoadingState />
            <EmptyState action={<Button variant="secondary">{pl.home.customCta}</Button>}>
              {pl.announcement.mineEmpty}
            </EmptyState>
            <ErrorState onRetry={() => setStatus(pl.common.retry)} />
          </div>
        </Section>

        <Section id="ds-nav" title={ds.sections.navigation}>
          <Sub title={ds.sub.header}>
            <Card>
              <PageHeader title={pl.events.title} back="/design-system" />
            </Card>
          </Sub>
          <Sub title={ds.sub.headerNoHelp}>
            <Card>
              <PageHeader title={pl.common.help} back="/design-system" help={false} />
            </Card>
          </Sub>
          <Sub title={ds.sub.prostyHome}>
            <div className="grid max-w-xl gap-4">
              <HomeTile
                href="/design-system"
                icon={MessageCircle}
                title={pl.nav.tileTalk}
                hint={pl.nav.tileTalkHint}
              />
              <HomeTile
                href="/design-system"
                icon={CalendarDays}
                title={pl.nav.tileEvents}
                hint={pl.nav.tileEventsHint}
                tone="warm"
              />
              <HomeTile
                href="/design-system"
                icon={UserRound}
                title={pl.nav.tileMine}
                hint={pl.nav.tileMineHint}
                tone="plain"
              />
            </div>
          </Sub>
          <Sub title={ds.sub.bottomNav}>
            <p className="text-sm text-muted-foreground">{ds.previewNote}</p>
            <div className="max-w-xl">
              <BottomNav preview />
            </div>
          </Sub>
          <Sub title={ds.sub.bottomNavBadge}>
            <div className="max-w-xl">
              <BottomNav preview previewBadge={3} />
            </div>
          </Sub>
        </Section>

        <Section id="ds-notifications" title={ds.sections.notifications}>
          <Sub title={ds.sub.panel}>
            {fixtures.length ? (
              <NotificationsList
                items={fixtures}
                onRead={(ids) => setFixtures((f) => f.filter((n) => !ids.includes(n.id)))}
              />
            ) : (
              <Button
                variant="secondary"
                className="self-start"
                onClick={() => setFixtures(FIXTURE_NOTIFICATIONS)}
              >
                {pl.common.retry}
              </Button>
            )}
          </Sub>
          <h3 className="text-lg font-bold text-muted-foreground">{ds.sub.kinds}</h3>
          <p className="text-sm text-muted-foreground">
            {ds.sampleParams}: <code>{JSON.stringify(SAMPLE_NOTIFICATION_PARAMS)}</code>
          </p>
          <ul className="flex flex-col gap-2">
            {Object.entries(pl.notifications).map(([kind, render]) => (
              <li
                key={kind}
                className="flex flex-col gap-1 rounded-(--radius) border-2 border-border bg-card p-3 sm:flex-row sm:items-baseline sm:gap-4"
              >
                <code className="shrink-0 text-sm break-all text-muted-foreground sm:w-56">
                  {kind}
                </code>
                <span>{render(SAMPLE_NOTIFICATION_PARAMS)}</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section id="ds-report" title={ds.sections.report}>
          <p className="text-sm text-muted-foreground">{ds.reportNote}</p>
          <Card className="max-w-xl">
            <ReportActions
              targetId="00000000-0000-4000-8000-0000000000d2"
              targetName="Kuba"
              dryRun
            />
          </Card>
        </Section>

        <Section id="ds-presets" title={ds.sections.presets}>
          <p className="text-sm text-muted-foreground">{ds.presetsNote}</p>
          <div className="grid max-w-xl grid-cols-2 gap-4">
            <PresetPreview preset="standard" />
            <PresetPreview preset="prosty" />
          </div>
        </Section>
      </main>
    </div>
  );
}

function CategoryChipIcon({ i }: { i: number }) {
  const Icon = CATEGORY_ICONS[ICON_NAMES[i]];
  return Icon ? <Icon aria-hidden className="icon" /> : null;
}
