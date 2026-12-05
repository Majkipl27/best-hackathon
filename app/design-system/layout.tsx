import { SkipLink } from "@/components/app-chrome";

export default function DesignSystemLayout({ children }: LayoutProps<"/design-system">) {
  return (
    <>
      <SkipLink />
      {children}
    </>
  );
}
