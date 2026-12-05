import "@/styles/tokens.css";
import { DisplayBootstrap } from "@/components/display/display-bootstrap";
import { SkipLink } from "@/components/app-chrome";

export default function DesignSystemLayout({ children }: LayoutProps<"/design-system">) {
  return (
    <>
      <DisplayBootstrap />
      <SkipLink />
      {children}
    </>
  );
}
