"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

import { CategoryChip } from "@/components/category";
import { ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { TextAreaField, TextField } from "@/components/ui/field";
import { appendText, MicButton, SpeakButton, speechErrorText } from "@/components/voice";
import { parseAnnouncement } from "@/lib/api/ai";
import { pl } from "@/lib/copy/pl";
import type { HelpCategory, SuggestedAnnouncement } from "@/lib/types";
import { speak, useSpeechInput } from "@/lib/voice";

import { CategoryTiles } from "./category-tiles";
import {
  categoryBySlug,
  markFlowStart,
  rememberSupport,
  SUPPORT_PATH,
  useCategories,
  useMe,
} from "./hooks";
import { SuggestedCard } from "./suggested-card";

const SLOW_MS = 8_000;

type Phase =
  | { kind: "write" }
  | { kind: "parsing" }
  | { kind: "summary"; draft: SuggestedAnnouncement; followUp: string | null; key: number }
  | { kind: "error" };

/** A draft without AI, when the senior picks a tile instead of waiting. */
function draftFromTile(category: HelpCategory, text: string): SuggestedAnnouncement {
  const t = text.trim();
  return {
    categorySlug: category.slug,
    title: category.namePl,
    description: t,
    whenText: "w tym tygodniu",
    mode: ["in_person"],
    urgency: "normal",
    evidence: t.slice(0, 500),
  };
}

/**
 * „Napisz albo powiedz, w czym pomóc” (§5.2): one sentence → AI fills the details → plain
 * summary → „Opublikuj”. ≤ 3 taps: Mów/type → „Dalej” → „Opublikuj” (§12.6).
 * `?kategoria=<slug>` (from the category tiles) keeps the chosen category.
 */
export function CustomAnnouncement() {
  const router = useRouter();
  const params = useSearchParams();
  const chosenSlug = params.get("kategoria");
  const { data: categories } = useCategories();
  const { data: me } = useMe();
  const chosen = chosenSlug ? categoryBySlug(categories, chosenSlug) : undefined;
  const [phase, setPhase] = useState<Phase>({ kind: "write" });
  const [text, setText] = useState("");
  const [followAnswer, setFollowAnswer] = useState("");
  const [followError, setFollowError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const mic = useSpeechInput({ onFinal: (t) => setText((v) => appendText(v, t)) });
  // New key per summary so a re-parse resets the card (and its „Zmień” state).
  const summaryKey = useRef(0);
  const nextKey = () => ++summaryKey.current;

  useEffect(() => markFlowStart(), []);

  // Focus the summary heading once React has rendered it.
  const summaryKeyShown = phase.kind === "summary" ? phase.key : null;
  useEffect(() => {
    if (summaryKeyShown != null) document.getElementById("summary-title")?.focus();
  }, [summaryKeyShown]);

  const parsing = phase.kind === "parsing";
  useEffect(() => {
    if (!parsing) return;
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, [parsing]);

  async function run(sentence: string) {
    mic.stop();
    setSlow(false);
    setPhase({ kind: "parsing" });
    try {
      const res = await parseAnnouncement(sentence);
      if (res.support) {
        rememberSupport(res.support);
        router.replace(SUPPORT_PATH);
        return;
      }
      const draft = chosen ? { ...res.draft, categorySlug: chosen.slug } : res.draft;
      setFollowAnswer("");
      setPhase({ kind: "summary", draft, followUp: res.followUp, key: nextKey() });
      if (me?.voiceMode) {
        void speak(
          res.followUp ??
            `${pl.announcement.summaryTitle}. ${pl.announcement.readSummary(draft.title, draft.whenText)}`,
        );
      }
    } catch {
      setPhase({ kind: "error" });
    }
  }

  if (phase.kind === "parsing") {
    return (
      <div className="flex flex-col gap-(--gap)">
        <LoadingState label={pl.announcement.preparing} variant="message" />
        {slow ? (
          <>
            <p role="status" className="text-lg">
              {pl.announcement.slow}
            </p>
            <CategoryTiles
              title={pl.support.tilesTitle}
              onPick={(c) =>
                setPhase({
                  kind: "summary",
                  draft: draftFromTile(c, text),
                  followUp: null,
                  key: nextKey(),
                })
              }
            />
          </>
        ) : null}
      </div>
    );
  }

  if (phase.kind === "error") {
    return (
      <div className="flex flex-col gap-(--gap)">
        <ErrorState onRetry={() => void run(text)} />
        <CategoryTiles
          onPick={(c) =>
            setPhase({
              kind: "summary",
              draft: draftFromTile(c, text),
              followUp: null,
              key: nextKey(),
            })
          }
        />
      </div>
    );
  }

  if (phase.kind === "summary") {
    return (
      <div className="flex flex-col gap-(--gap)">
        <h2 id="summary-title" tabIndex={-1} className="text-2xl font-bold outline-none">
          {pl.announcement.summaryTitle}
        </h2>
        {phase.followUp ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!followAnswer.trim()) {
                setFollowError(pl.announcement.followUpRequired);
                document.getElementById("custom-follow-up")?.focus();
                return;
              }
              setFollowError(null);
              const combined = `${text.trim()} ${followAnswer.trim()}`;
              setText(combined);
              void run(combined);
            }}
          >
            <TextField
              id="custom-follow-up"
              label={phase.followUp}
              value={followAnswer}
              onChange={(e) => setFollowAnswer(e.target.value)}
              error={followError ?? undefined}
              voice={
                <MicButton
                  variant="secondary"
                  label={pl.announcement.followUpLabel}
                  onText={(t) => setFollowAnswer((a) => appendText(a, t))}
                />
              }
            />
            <Button type="submit" variant="secondary">
              <ArrowRight aria-hidden />
              <span>{pl.common.next}</span>
            </Button>
          </form>
        ) : null}
        <SuggestedCard key={phase.key} suggestion={phase.draft} source="custom" />
        <Button variant="ghost" className="self-start" onClick={() => setPhase({ kind: "write" })}>
          {pl.common.back}
        </Button>
      </div>
    );
  }

  // write
  const shown = mic.listening ? appendText(text, mic.transcript) : text;
  return (
    <form
      noValidate
      className="flex flex-col gap-(--gap)"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) {
          setError(pl.announcement.textRequired);
          return;
        }
        setError(null);
        void run(text.trim());
      }}
    >
      {chosen ? (
        <div className="flex flex-col gap-2">
          <p className="sr-only">{pl.announcement.chosenCategory(chosen.namePl)}</p>
          <CategoryChip categoryId={chosen.id} name={chosen.namePl} icon={chosen.icon} size="lg" />
        </div>
      ) : null}
      <TextAreaField
        id="custom-text"
        label={pl.announcement.customLabel}
        placeholder={pl.announcement.customPlaceholder}
        value={shown}
        readOnly={mic.listening}
        rows={4}
        maxLength={4000}
        error={error ?? speechErrorText(mic.error)}
        onChange={(e) => setText(e.target.value)}
        voice={
          mic.supported ? (
            <SpeakButton listening={mic.listening} onClick={mic.listening ? mic.stop : mic.start} />
          ) : null
        }
      />
      <Button type="submit" size="lg" disabled={mic.listening}>
        <ArrowRight aria-hidden />
        <span>{pl.common.next}</span>
      </Button>
    </form>
  );
}
