"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CircleCheck, Pencil, Send } from "lucide-react";

import { Card } from "@/components/app-chrome";
import { CategoryChip } from "@/components/category";
import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { createAnnouncement, getMyAnnouncements } from "@/lib/api/matching";
import { pl } from "@/lib/copy/pl";
import type { Announcement, SuggestedAnnouncement } from "@/lib/types";

import { AnnouncementEditor } from "./announcement-editor";
import { categoryBySlug, secondsSinceFlowStart, useCategories } from "./hooks";

/**
 * One announcement ready to publish: „Opublikuj” (one tap, §12.6) or „Zmień”.
 * Nothing is published without the tap (§5.2).
 */
export function SuggestedCard({
  suggestion,
  source,
  headingLevel = 3,
}: {
  suggestion: SuggestedAnnouncement;
  source: "interview" | "custom";
  headingLevel?: 2 | 3;
}) {
  const { data: categories } = useCategories();
  const [draft, setDraft] = useState(suggestion);
  const [editing, setEditing] = useState(false);
  const [state, setState] = useState<"idle" | "publishing" | "error">("idle");
  const [published, setPublished] = useState<Announcement | null>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const editHeadingRef = useRef<HTMLHeadingElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  // Where focus goes after the next render (set in handlers, applied once React has rendered).
  const focusNext = useRef<"status" | "heading" | "edit" | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === "status") statusRef.current?.focus();
    else if (target === "heading") editHeadingRef.current?.focus();
    else if (target === "edit") editRef.current?.focus();
  }, [editing, published]);
  const category = categoryBySlug(categories, draft.categorySlug);
  const H = headingLevel === 2 ? "h2" : "h3";

  /** time_to_first_announcement: only for the senior's very first announcement. */
  async function trackFirstAnnouncement() {
    const seconds = secondsSinceFlowStart();
    if (seconds == null) return;
    try {
      if ((await getMyAnnouncements()).length === 1) {
        track("time_to_first_announcement", { seconds });
      }
    } catch {
      // analytics only
    }
  }

  async function publish() {
    setState("publishing");
    try {
      const created = await createAnnouncement({ ...draft, source });
      focusNext.current = "status";
      setPublished(created);
      setState("idle");
      // The „Opublikuj” button is gone now: focus moves to the status message (effect above).
      track("announcement_published", { source });
      void trackFirstAnnouncement();
    } catch {
      setState("error");
    }
  }

  if (editing) {
    return (
      <Card as="article" className="p-3 sm:p-5">
        <H ref={editHeadingRef} tabIndex={-1} className="text-xl font-bold">
          {pl.announcement.edit}
        </H>
        <AnnouncementEditor
          initial={draft}
          onSave={(a) => {
            setDraft(a);
            setEditing(false);
            focusNext.current = "edit";
          }}
          onCancel={() => {
            setEditing(false);
            focusNext.current = "edit";
          }}
        />
      </Card>
    );
  }

  return (
    <Card as="article" className={published ? "bg-(--color-success-container)" : undefined}>
      {category ? (
        <CategoryChip categoryId={category.id} name={category.namePl} icon={category.icon} />
      ) : null}
      <H className="text-xl font-bold [overflow-wrap:break-word] hyphens-auto in-data-[font=3]:text-xl sm:text-2xl">
        {draft.title}
      </H>
      {draft.description ? <p>{draft.description}</p> : null}
      {/* Label and value wrap as one line of text: no grid column to overflow at A++ / 320 px. */}
      <dl className="flex min-w-0 flex-col gap-1 [overflow-wrap:break-word] hyphens-auto">
        <div className="flex flex-wrap gap-x-2">
          <dt className="font-bold">{pl.announcement.fieldWhen}:</dt>
          <dd>{draft.whenText}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="font-bold">{pl.announcement.fieldMode}:</dt>
          <dd>{draft.mode.map((m) => pl.announcement.modes[m]).join(", ")}</dd>
        </div>
        {draft.urgency !== "normal" ? (
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-bold">{pl.announcement.fieldUrgency}:</dt>
            <dd>{pl.announcement.urgency[draft.urgency]}</dd>
          </div>
        ) : null}
      </dl>
      {source === "interview" && draft.evidence ? (
        <p className="text-sm text-muted-foreground">{pl.interview.evidence(draft.evidence)}</p>
      ) : null}

      {/* Live region exists before publishing, so the message is announced when it appears. */}
      <p
        ref={statusRef}
        role="status"
        tabIndex={-1}
        className={
          published ? "flex items-center gap-2 text-lg font-bold text-(--success)" : "sr-only"
        }
      >
        {published ? (
          <>
            <CircleCheck aria-hidden className="icon" />
            {pl.announcement.published}
          </>
        ) : null}
      </p>
      {published ? (
        <Button asChild variant="secondary">
          <Link href="/ogloszenia">{pl.announcement.seeMine}</Link>
        </Button>
      ) : (
        <>
          {state === "error" ? (
            <ErrorState title={pl.announcement.publishError} onRetry={() => void publish()}>
              {pl.states.errorBody}
            </ErrorState>
          ) : null}
          <div className="flex flex-wrap gap-3 [&>*]:flex-[1_1_10rem]">
            <Button
              size="lg"
              className="w-auto"
              onClick={() => void publish()}
              disabled={state === "publishing"}
              aria-busy={state === "publishing"}
            >
              <Send aria-hidden />
              <span>
                {state === "publishing" ? pl.announcement.publishing : pl.announcement.publish}
              </span>
            </Button>
            <Button
              ref={editRef}
              variant="secondary"
              size="lg"
              className="w-auto"
              onClick={() => {
                focusNext.current = "heading";
                setEditing(true);
              }}
              disabled={state === "publishing"}
            >
              <Pencil aria-hidden />
              <span>{pl.announcement.edit}</span>
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
