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

const optionClass = (layout: BaseProps<string>["layout"]) =>
  cn(
    "group relative flex min-h-(--tap) min-w-0 cursor-pointer items-center gap-2 rounded-(--radius) border-(length:--line-strong) border-input bg-background px-4 py-2 text-base font-bold",
    "hover:bg-muted",
    "has-[:checked]:border-primary has-[:checked]:bg-(--primary-soft) has-[:checked]:[border-width:calc(var(--line-strong)+2px)]",
    "has-[:focus-visible]:outline-(length:--focus-width) has-[:focus-visible]:outline-offset-0 has-[:focus-visible]:outline-(--focus) has-[:focus-visible]:outline-solid has-[:focus-visible]:shadow-[0_0_0_calc(var(--focus-width)*2)_var(--color-focus-outer)]",
    layout === "segmented" && "flex-[1_1_7em] justify-center text-center",
    layout === "stack" && "w-full",
  );

function OptionBody<V extends string | number>({ option }: { option: ChoiceOption<V> }) {
  return (
    <>
      {option.icon}
      <span className="flex min-w-0 flex-col">
        {/* Long Polish words („Towarzystwo”) wrap with a hyphen instead of mid-word in Prosty A++. */}
        <span className="break-words">{option.label}</span>
        {option.hint ? (
          <span className="text-sm font-normal text-muted-foreground">{option.hint}</span>
        ) : null}
      </span>
      <Check aria-hidden className="icon ml-auto hidden text-primary group-has-[:checked]:block" />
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
          "flex gap-2",
          layout === "chips" && "flex-wrap",
          layout === "segmented" && "flex-wrap",
          layout === "stack" && "flex-col",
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
          <OptionBody option={o} />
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
            <OptionBody option={o} />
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
            "flex h-[1.75em] w-[3.25em] items-center rounded-(--radius) border-(length:--line-strong) border-input bg-background p-0.5",
            "group-has-[:checked]/sw:border-primary group-has-[:checked]/sw:bg-primary",
            "group-has-[:focus-visible]/sw:shadow-[0_0_0_calc(var(--focus-width)*2)_var(--color-focus-outer)] group-has-[:focus-visible]/sw:outline-(length:--focus-width) group-has-[:focus-visible]/sw:outline-offset-0 group-has-[:focus-visible]/sw:outline-(--focus) group-has-[:focus-visible]/sw:outline-solid",
          )}
        >
          <span className="size-[1.25em] rounded-[2px] bg-(--border-input) transition-transform group-has-[:checked]/sw:translate-x-[1.5em] group-has-[:checked]/sw:bg-primary-foreground" />
        </span>
      </span>
    </div>
  );
}
