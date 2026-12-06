import { Info } from "lucide-react";
import { cn } from "cn";

import { addressStyle } from "@/lib/ai/address";
import { pl } from "@/lib/copy/pl";

/** The check-it note text for this senior (also read aloud by the screens). */
export function checkNoteText(addressForm: string | null | undefined) {
  return pl.interview.checkNoteFor(addressStyle(addressForm));
}

/**
 * „Asystent stara się dobrze zrozumieć, ale może się pomylić…”: on the interview start screen
 * and above the cards. Plain information in body text with an icon, not a warning colour.
 */
export function CheckNote({
  addressForm,
  className,
}: {
  addressForm: string | null | undefined;
  className?: string;
}) {
  return (
    <p className={cn("flex items-start gap-2 text-foreground", className)}>
      <Info aria-hidden className="icon mt-[0.2em] shrink-0" />
      <span>{checkNoteText(addressForm)}</span>
    </p>
  );
}
