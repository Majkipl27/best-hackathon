import { LoadingState } from "@/components/states";

/**
 * Route loader: shown as soon as a screen under app/(main) starts loading, so a tap never
 * seems to do nothing. A headline line, then ruled list items (the common screen shape).
 */
export default function Loading() {
  return (
    <div className="flex flex-col gap-3">
      <span aria-hidden className="typeset-line h-[1.6em] w-2/3" />
      <LoadingState />
    </div>
  );
}
