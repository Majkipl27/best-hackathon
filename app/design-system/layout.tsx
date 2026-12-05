import "@/styles/tokens.css";
import { AnalyticsBootstrap } from "@/components/analytics-bootstrap";
import { SkipLink } from "@/components/app-chrome";

export default function DesignSystemLayout({ children }: LayoutProps<"/design-system">) {
  return (
    <>
      <AnalyticsBootstrap />
      <SkipLink />
      {children}
    </>
  );
}
