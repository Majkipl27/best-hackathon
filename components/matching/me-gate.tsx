"use client";

import Link from "next/link";

import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api/client";
import { pl } from "@/lib/copy/pl";
import type { Profile } from "@/lib/types";

import { useMe } from "./hooks";

/**
 * Renders children only with a signed-in profile: loading while it comes, „Zaloguj się”
 * when signed out (401), the error state with retry otherwise. Never an endless spinner.
 */
export function MeGate({
  header,
  children,
}: {
  /** Shown above the loading / signed-out / error state, so the screen keeps its h1 and „Wróć”. */
  header?: React.ReactNode;
  children: (me: Profile) => React.ReactNode;
}) {
  const { data: me, error, isLoading, mutate } = useMe();
  if (me) return <>{children(me)}</>;
  return (
    <>
      {header}
      {isLoading ? (
        <LoadingState />
      ) : error instanceof ApiClientError && error.status === 401 ? (
        <SignedOut />
      ) : (
        <ErrorState onRetry={() => void mutate()} />
      )}
    </>
  );
}

export function SignedOut() {
  return (
    <EmptyState title={pl.connection.signInFirst}>
      <Button asChild>
        <Link href="/start">{pl.connection.signIn}</Link>
      </Button>
    </EmptyState>
  );
}
