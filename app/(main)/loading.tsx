import { LoadingState } from "@/components/states";

/**
 * Route loader (Gazeta refresh): shown at once while a screen under app/(main) loads, so a
 * tap never seems to do nothing. A headline line and a few lines of type, plus the words.
 */
export default function Loading() {
  return (
    <div className="flex flex-col gap-3">
      <span aria-hidden className="typeset-line h-[1.6em] w-2/3" />
      <LoadingState />
    </div>
  );
}
