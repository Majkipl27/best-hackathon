"use client";

import * as React from "react";
import { cn } from "cn";
import { CircleExclamationPoint } from "lucide-react";

/**
 * Text field with a visible <label>, optional hint, error text next to the
 * field (WCAG 3.3.1 / 3.3.3) and an optional slot for the „Mów” button
 * (§12.2: voice next to every text box in Prosty).
 */
interface FieldShellProps {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  /** Rendered next to the input, e.g. <SpeakButton />. */
  voice?: React.ReactNode;
  className?: string;
  children: (aria: {
    id: string;
    "aria-describedby"?: string;
    "aria-invalid"?: true;
  }) => React.ReactNode;
}

function FieldShell({ id, label, hint, error, voice, className, children }: FieldShellProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-base font-bold">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      <div className="flex flex-wrap items-stretch gap-2">
        <div className="min-w-0 flex-1 basis-48">
          {children({
            id,
            "aria-describedby": describedBy,
            "aria-invalid": error ? true : undefined,
          })}
        </div>
        {voice}
      </div>
      {error ? (
        <p id={errorId} className="flex items-start gap-2 font-bold text-(--danger)">
          <CircleExclamationPoint aria-hidden className="icon mt-0.5" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

const inputClass = [
  "block w-full min-h-(--tap) rounded-(--radius) border-(length:--line-strong) border-input bg-background px-4 py-2",
  "text-base text-foreground placeholder:text-muted-foreground",
  "aria-invalid:border-(--danger)",
].join(" ");

type InputProps = Omit<React.ComponentProps<"input">, "id"> &
  Omit<FieldShellProps, "children" | "className"> & { className?: string; inputClassName?: string };

export function TextField({
  id,
  label,
  hint,
  error,
  voice,
  className,
  inputClassName,
  ...props
}: InputProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} voice={voice} className={className}>
      {(aria) => <input {...aria} {...props} className={cn(inputClass, inputClassName)} />}
    </FieldShell>
  );
}

type TextAreaProps = Omit<React.ComponentProps<"textarea">, "id"> &
  Omit<FieldShellProps, "children" | "className"> & { className?: string; inputClassName?: string };

export function TextAreaField({
  id,
  label,
  hint,
  error,
  voice,
  className,
  inputClassName,
  rows = 3,
  ...props
}: TextAreaProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} voice={voice} className={className}>
      {(aria) => (
        <textarea
          {...aria}
          rows={rows}
          {...props}
          className={cn(inputClass, "resize-y", inputClassName)}
        />
      )}
    </FieldShell>
  );
}

type SelectProps = Omit<React.ComponentProps<"select">, "id"> &
  Omit<FieldShellProps, "children" | "className" | "voice"> & {
    className?: string;
    options: readonly { value: string; label: string }[];
    /** First, empty option (e.g. „Wybierz dzielnicę”). */
    placeholder?: string;
  };

/** Native <select> (best with screen readers and on phones), big and on tokens. */
export function SelectField({
  id,
  label,
  hint,
  error,
  className,
  options,
  placeholder,
  ...props
}: SelectProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      {(aria) => (
        <select {...aria} {...props} className={cn(inputClass, "cursor-pointer")}>
          {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}
