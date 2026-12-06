import { LoadingState } from "@/components/states";

/** Shown while a route under (main) waits for its data: a list-shaped skeleton after 300 ms. */
export default function Loading() {
  return <LoadingState />;
}
