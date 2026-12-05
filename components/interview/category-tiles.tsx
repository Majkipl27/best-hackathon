"use client";

import Link from "next/link";

import { CategoryIcon } from "@/components/category";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { pl } from "@/lib/copy/pl";
import type { HelpCategory } from "@/lib/types";

import { useCategories } from "./hooks";

const tileClass =
  "flex min-h-[calc(var(--tap)+1.5rem)] w-full min-w-0 items-center gap-3 rounded-(--radius) border-2 border-input bg-card p-4 active:bg-muted contrast:border-foreground text-left text-lg font-bold text-foreground hover:bg-muted [overflow-wrap:break-word] hyphens-auto";

/**
 * „W czym możemy pomóc?” — the no-AI fallback (§8 latency guard, „To nie o to chodziło”).
 * Without `onPick` every tile links to the custom announcement with that category.
 */
export function CategoryTiles({
  title,
  onPick,
}: {
  title?: string;
  onPick?: (category: HelpCategory) => void;
}) {
  const { data, error, isLoading, mutate } = useCategories();
  return (
    <section aria-labelledby="category-tiles-title" className="flex flex-col gap-3">
      <h2 id="category-tiles-title" className="text-2xl font-bold">
        {title ?? pl.support.tilesTitle}
      </h2>
      {isLoading ? <LoadingState /> : null}
      {error ? <ErrorState onRetry={() => void mutate()} /> : null}
      {data?.length === 0 ? <EmptyState /> : null}
      {data?.length ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {data.map((c) => (
            <li key={c.id} className="flex">
              {onPick ? (
                <button type="button" className={tileClass} onClick={() => onPick(c)}>
                  <CategoryIcon icon={c.icon} className="shrink-0 text-primary" />
                  <span>{c.namePl}</span>
                </button>
              ) : (
                <Link
                  href={`/ogloszenia/nowe?kategoria=${encodeURIComponent(c.slug)}`}
                  className={tileClass}
                >
                  <CategoryIcon icon={c.icon} className="shrink-0 text-primary" />
                  <span>{c.namePl}</span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
