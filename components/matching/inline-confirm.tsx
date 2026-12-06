"use client";

import { useEffect, useId, useRef, useState } from "react";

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
  onConfirm,
  onCancel,
}: {
  question: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  /** Return the promise to show „in progress” on the confirm button until it settles. */
  onConfirm: () => void | Promise<unknown>;
  onCancel: () => void;
}) {
  const id = useId();
  const safe = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState(false);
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
          onClick={() => {
            const r = onConfirm();
            if (r instanceof Promise) {
              setPending(true);
              void r.finally(() => setPending(false));
            }
          }}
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
