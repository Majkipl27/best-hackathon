"use client";

import { useEffect, useId, useRef } from "react";

import { Button } from "@/components/ui/button";

/**
 * Plain-language confirmation in place of the button that opened it (§12.2: no popups,
 * nothing auto-dismissing). Focus moves to the safe answer, so it isn't lost; both buttons
 * are described by the question, so a screen reader reads it with the focused button.
 */
export function InlineConfirm({
  question,
  confirmLabel,
  cancelLabel,
  danger = false,
  pending = false,
  onConfirm,
  onCancel,
}: {
  question: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  /** The confirmed action is being sent: both answers are locked, the „yes” shows a spinner. */
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  const safe = useRef<HTMLButtonElement>(null);
  useEffect(() => safe.current?.focus(), []);
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-3">
      <p id={id} className="font-bold">
        {question}
      </p>
      <div className="flex flex-wrap gap-3 [&>*]:flex-1">
        <Button
          variant={danger ? "danger" : "primary"}
          aria-describedby={id}
          pending={pending}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
        <Button
          ref={safe}
          variant="secondary"
          aria-describedby={id}
          disabled={pending}
          onClick={onCancel}
        >
          {cancelLabel}
        </Button>
      </div>
    </div>
  );
}
