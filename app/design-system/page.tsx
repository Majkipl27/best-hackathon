import type { Metadata } from "next";
import { pl } from "@/lib/copy/pl";
import { DesignSystem } from "./design-system";

export const metadata: Metadata = {
  title: `${pl.designSystem.title} · ${pl.app.name}`,
};

export default function DesignSystemPage() {
  return <DesignSystem />;
}
