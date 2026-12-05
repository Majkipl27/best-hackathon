"use client";

import * as React from "react";
import { cn } from "cn";
import { Check } from "lucide-react";

/**
 * Big selectable chips built on native radio / checkbox inputs inside a
 * <fieldset> with a <legend> (WCAG 1.3.1, 4.1.2). Selection is shown by a
 * check icon and a thicker border, not by colour alone (1.4.1).
 */
export interface ChoiceOption<V extends string | number> {
  value: V;
  label: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
}

interface BaseProps<V extends string | number> {
  name: string;
  legend: React.ReactNode;
  /** Hide the legend visually (still read by screen readers). */
  legendHidden?: boolean;
  options: readonly ChoiceOption<V>[];
  /** "chips" wrap in rows; "segmented" is one row of equal parts; "stack" is a column of big rows. */
  layout?: "chips" | "segmented" | "stack";
  className?: string;
}

/*
 * Lista look per layout:
 * - segmented: one grey track with a white thumb on the chosen part (Lista / Kalendarz,
 *   filters); contrast theme: black outline, chosen part solid black with white text;
 * - stack: rows of a grouped list, hairlines between, check mark on the right;
 * - chips: quiet pills on the grey fill, chosen = soft tint + tint border + check.
 * Selection never relies on colour alone: the check icon and the thumb / border change too.
 */
const optionClass = (layout: BaseProps<string>["layout"] = "chips") =>
  cn(
    "group relative flex min-h-(--tap) min-w-0 cursor-pointer items-center gap-2 text-base font-bold",
    "has-[:focus-visible]:outline-(length:--focus-width) has-[:focus-visible]:outline-(--focus) has-[:focus-visible]:outline-solid",
    layout === "segmented" &&
      cn(
        "min-w-[3em] flex-[1_1_auto] justify-center rounded-(--radius-control) px-3 py-1.5 text-center",
        "has-[:focus-visible]:outline-offset-2",
        /* WCAG 1.4.11: the chosen part has a 2 px tint ring (≥ 3:1 on the track), plus the check. */
        "has-[:checked]:bg-card has-[:checked]:[box-shadow:0_0_0_2px_var(--primary)]",
        "contrast:has-[:checked]:bg-foreground contrast:has-[:checked]:text-background",
      ),
    layout === "stack" &&
      cn(
        "w-full px-(--row-pad-x) py-(--row-pad-y) hover:bg-muted active:bg-muted",
        "has-[:focus-visible]:-outline-offset-4",
        "has-[:checked]:bg-(--primary-soft) contrast:has-[:checked]:[box-shadow:inset_6px_0_0_#000]",
      ),
    layout === "chips" &&
      cn(
        "rounded-full border-2 border-input bg-card px-4 py-1.5 hover:bg-muted active:bg-muted",
        "has-[:focus-visible]:outline-offset-2",
        "has-[:checked]:border-primary has-[:checked]:bg-(--primary-soft)",
        "contrast:border-foreground contrast:has-[:checked]:bg-foreground contrast:has-[:checked]:text-background",
      ),
  );

function OptionBody<V extends string | number>({
  option,
  layout,
  kind,
}: {
  option: ChoiceOption<V>;
  layout?: BaseProps<string>["layout"];
  kind: "radio" | "checkbox";
}) {
  return (
    <>
      {option.icon}
      <span className="flex min-w-0 flex-col">
        {/* Long Polish words („Towarzystwo”) wrap with a hyphen instead of mid-word in Prosty A++. */}
        <span className="break-words hyphens-auto">{option.label}</span>
        {option.hint ? (
          <span className="text-sm font-normal text-muted-foreground">{option.hint}</span>
        ) : null}
      </span>
      {/* List rows: an empty circle / square that turns into the check (WCAG 1.4.11 affordance). */}
      {layout === "stack" ? (
        <span
          aria-hidden
          className={cn(
            "ml-auto size-[1.35em] shrink-0 border-2 border-input group-has-[:checked]:hidden",
            kind === "radio" ? "rounded-full" : "rounded-[0.3em]",
          )}
        />
      ) : null}
      <Check
        aria-hidden
        className="icon ml-auto hidden shrink-0 text-primary group-has-[:checked]:block group-[.justify-center]:ml-0 contrast:group-has-[:checked]:text-background"
      />
    </>
  );
}

function Group<V extends string | number>({
  legend,
  legendHidden,
  layout = "chips",
  className,
  children,
}: Pick<BaseProps<V>, "legend" | "legendHidden" | "layout" | "className"> & {
  children: React.ReactNode;
}) {
  return (
    <fieldset className={cn("flex min-w-0 flex-col gap-2", className)}>
      <legend className={cn("mb-2 text-base font-bold", legendHidden && "sr-only")}>
        {legend}
      </legend>
      <div
        className={cn(
          "flex",
          layout === "chips" && "flex-wrap gap-2",
          layout === "segmented" &&
            "flex-wrap gap-[3px] rounded-[calc(var(--radius-control)+3px)] bg-muted p-[3px] contrast:[border:2px_solid_#000]",
          layout === "stack" &&
            "flex-col divide-y divide-border overflow-hidden rounded-(--radius) bg-card [border:var(--group-border)]",
        )}
      >
        {children}
      </div>
    </fieldset>
  );
}

export function RadioChoice<V extends string | number>({
  value,
  onChange,
  ...props
}: BaseProps<V> & { value: V | null; onChange: (v: V) => void }) {
  return (
    <Group {...props}>
      {props.options.map((o) => (
        <label key={String(o.value)} className={optionClass(props.layout)}>
          <input
            type="radio"
            name={props.name}
            value={String(o.value)}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="sr-only"
          />
          <OptionBody option={o} layout={props.layout} kind="radio" />
        </label>
      ))}
    </Group>
  );
}

export function CheckboxChoice<V extends string | number>({
  values,
  onChange,
  ...props
}: BaseProps<V> & { values: readonly V[]; onChange: (v: V[]) => void }) {
  return (
    <Group {...props}>
      {props.options.map((o) => {
        const checked = values.includes(o.value);
        return (
          <label key={String(o.value)} className={optionClass(props.layout)}>
            <input
              type="checkbox"
              name={props.name}
              value={String(o.value)}
              checked={checked}
              onChange={() =>
                onChange(checked ? values.filter((v) => v !== o.value) : [...values, o.value])
              }
              className="sr-only"
            />
            <OptionBody option={o} layout={props.layout} kind="checkbox" />
          </label>
        );
      })}
    </Group>
  );
}

/** On/off switch: a native checkbox with role="switch", label on the left. */
export function Switch({
  id,
  label,
  hint,
  checked,
  onChange,
  className,
}: {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", className)}>
      <span className="flex min-w-0 flex-[1_1_10em] flex-col">
        <label htmlFor={id} className="text-base font-bold">
          {label}
        </label>
        {hint ? (
          <span id={hintId} className="text-sm text-muted-foreground">
            {hint}
          </span>
        ) : null}
      </span>
      <span className="group/sw relative inline-flex min-h-(--tap) min-w-(--tap) shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          role="switch"
          aria-describedby={hintId}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="absolute inset-0 z-10 m-0 cursor-pointer opacity-0"
        />
        <span
          aria-hidden
          className={cn(
            "flex h-[1.75em] w-[3.25em] items-center rounded-full border-2 border-input bg-muted p-0.5",
            "group-has-[:checked]/sw:border-primary group-has-[:checked]/sw:bg-primary",
            "group-has-[:focus-visible]/sw:outline-(length:--focus-width) group-has-[:focus-visible]/sw:outline-offset-2 group-has-[:focus-visible]/sw:outline-(--focus) group-has-[:focus-visible]/sw:outline-solid",
          )}
        >
          <span className="size-[1.25em] rounded-full bg-(--border-input) transition-transform group-has-[:checked]/sw:translate-x-[1.5em] group-has-[:checked]/sw:bg-primary-foreground" />
        </span>
      </span>
    </div>
  );
}
