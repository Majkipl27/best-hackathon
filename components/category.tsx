import * as React from "react";
import { cn } from "cn";
import {
  Armchair,
  Car,
  CircleQuestionMark,
  Footprints,
  FileText,
  HandHeart,
  House,
  type LucideIcon,
  MessageCircle,
  PawPrint,
  PersonWalkingCane,
  Phone,
  ShoppingBasket,
  Smartphone,
  Stethoscope,
  Users,
  Wrench,
} from "lucide-react";

/**
 * Help categories come from the DB (HelpCategory.icon = Lucide icon name in
 * kebab-case). Only the names below are bundled; anything else falls back to
 * a heart. Matches db/seed/defaults.ts; Pitch & data: use these names.
 */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "shopping-basket": ShoppingBasket, // zakupy i apteka
  stethoscope: Stethoscope, // lekarz (towarzyszenie)
  car: Car, // transport
  smartphone: Smartphone, // telefon i komputer
  "file-text": FileText, // urzędy i papiery
  wrench: Wrench, // drobne naprawy
  footprints: Footprints, // spacer i rozmowa
  "person-walking-cane": PersonWalkingCane,
  phone: Phone, // rozmowa telefoniczna
  house: House, // pomoc w domu
  "paw-print": PawPrint, // zwierzęta
  users: Users, // towarzystwo na wydarzeniu
  "circle-help": CircleQuestionMark, // inne (Lucide ≤0.x name)
  "circle-question-mark": CircleQuestionMark,
  "hand-heart": HandHeart,
  armchair: Armchair,
  "message-circle": MessageCircle,
};

export function CategoryIcon({
  icon,
  className,
}: {
  icon: string | null | undefined;
  className?: string;
}) {
  const Icon = (icon && CATEGORY_ICONS[icon]) || HandHeart;
  return <Icon aria-hidden className={cn("icon", className)} />;
}

/**
 * Category as a newspaper kicker: small icon + small-caps name in the accent ink, above the
 * headline (never colour alone: the name is always there, §12.3). `categoryId` is kept for
 * callers; Gazeta uses one accent for every category.
 */
export function CategoryChip({
  categoryId: _categoryId,
  name,
  icon,
  size = "md",
  className,
}: {
  categoryId: number;
  name: string;
  icon: string | null | undefined;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "kicker inline-flex w-fit items-center gap-1.5",
        size === "lg" && "text-base",
        className,
      )}
    >
      <CategoryIcon icon={icon} className="size-[1.25em]" />
      <span>{name}</span>
    </span>
  );
}
