"use client";

import { useEffect, useId, useRef } from "react";

import { Button } from "@/components/ui/button";

/**
 * Plain-language confirmation in place of the button that opened it (§12.2: no popups,
 * nothing auto-dismissing). Focus moves to the safe answer, so it isn't lost.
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
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  const safe = useRef<HTMLButtonElement>(null);
  useEffect(() => safe.current?.focus(), []);
  return (
    <div role="alertdialog" aria-labelledby={id} className="flex flex-col gap-3">
      <p id={id} className="font-bold">
        {question}
      </p>
      <div className="flex flex-wrap gap-3 [&>*]:flex-1">
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button ref={safe} variant="secondary" onClick={onCancel}>
          {cancelLabel}
        </Button>
      </div>
    </div>
  );
}
