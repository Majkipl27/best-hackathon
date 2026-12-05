import { LoadingState } from "@/components/states";

/** While a screen's server part loads (route change), the page-shaped skeleton (UI refresh). */
export default function Loading() {
  return <LoadingState shape="page" />;
}
