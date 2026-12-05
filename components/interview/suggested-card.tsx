"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CircleCheck, Pencil, Send } from "lucide-react";

import { Card } from "@/components/app-chrome";
import { CategoryChip } from "@/components/category";
import { ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { createAnnouncement } from "@/lib/api/matching";
import { pl } from "@/lib/copy/pl";
import type { Announcement, SuggestedAnnouncement } from "@/lib/types";

import { AnnouncementEditor } from "./announcement-editor";
import { categoryBySlug, useCategories } from "./hooks";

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
  const category = categoryBySlug(categories, draft.categorySlug);
  const H = headingLevel === 2 ? "h2" : "h3";

  async function publish() {
    setState("publishing");
    try {
      setPublished(await createAnnouncement({ ...draft, source }));
      setState("idle");
      // The „Opublikuj” button is gone now: keep keyboard / screen-reader users on the card.
      requestAnimationFrame(() => statusRef.current?.focus());
    } catch {
      setState("error");
    }
  }

  if (editing) {
    return (
      <Card as="article">
        <H ref={editHeadingRef} tabIndex={-1} className="text-xl font-bold">
          {pl.announcement.edit}
        </H>
        <AnnouncementEditor
          initial={draft}
          onSave={(a) => {
            setDraft(a);
            setEditing(false);
            requestAnimationFrame(() => editRef.current?.focus());
          }}
          onCancel={() => {
            setEditing(false);
            requestAnimationFrame(() => editRef.current?.focus());
          }}
        />
      </Card>
    );
  }

  return (
    <Card as="article" className={published ? "border-(--success)" : undefined}>
      {category ? (
        <CategoryChip categoryId={category.id} name={category.namePl} icon={category.icon} />
      ) : null}
      <H className="text-2xl font-bold [overflow-wrap:anywhere]">{draft.title}</H>
      {draft.description ? <p>{draft.description}</p> : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="font-bold">{pl.announcement.fieldWhen}:</dt>
        <dd>{draft.whenText}</dd>
        <dt className="font-bold">{pl.announcement.fieldMode}:</dt>
        <dd>{draft.mode.map((m) => pl.announcement.modes[m]).join(", ")}</dd>
        {draft.urgency !== "normal" ? (
          <>
            <dt className="font-bold">{pl.announcement.fieldUrgency}:</dt>
            <dd>{pl.announcement.urgency[draft.urgency]}</dd>
          </>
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
                setEditing(true);
                requestAnimationFrame(() => editHeadingRef.current?.focus());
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
