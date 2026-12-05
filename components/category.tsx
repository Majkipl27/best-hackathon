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
import { categoryColourSlot } from "@/lib/brand";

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
 * Category chip: icon + name on the category tint (never colour alone, §12.3).
 * Pass `categoryId` for the stable colour slot.
 */
export function CategoryChip({
  categoryId,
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
  const slot = categoryColourSlot(categoryId);
  // Lista: the colour lives only in a small icon square (as in a settings list); the name
  // is quiet secondary text. Contrast theme: black outline square, black text.
  return (
    <span
      className={cn(
        "inline-flex w-fit min-w-0 items-center gap-2 font-bold text-muted-foreground",
        size === "md" ? "text-sm" : "text-base",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.5)] border-2",
          size === "md"
            ? "size-[1.75rem] [&_svg]:size-[1.05rem]"
            : "size-[2.25rem] [&_svg]:size-[1.3rem]",
        )}
        style={
          {
            color: `var(--cat-${slot}-fg)`,
            backgroundColor: `var(--cat-${slot}-bg)`,
            borderColor: `var(--cat-border, transparent)`,
          } as React.CSSProperties
        }
      >
        <CategoryIcon icon={icon} />
      </span>
      <span className="min-w-0">{name}</span>
    </span>
  );
}
