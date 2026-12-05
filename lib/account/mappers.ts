import type { helpCategories, volunteerSettings } from "@/db/schema";
import type { ProfileRow } from "@/lib/auth/queries";
import type { FontScale, HelpCategory, Profile, VolunteerSettings } from "@/lib/types";

/** DB row → API Profile (§21). Never exposes phone hash or encrypted phone. */
export function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    firstName: row.firstName,
    district: row.district,
    city: row.city,
    isSenior: row.isSenior,
    canHelp: row.canHelp,
    ageRange: row.ageRange,
    preset: row.preset,
    theme: row.theme,
    fontScale: ([1, 2, 3].includes(row.fontScale) ? row.fontScale : 1) as FontScale,
    voiceMode: row.voiceMode,
    addressForm: row.addressForm,
    onboardingDone: row.onboardingDone,
  };
}

export function toVolunteerSettings(row: typeof volunteerSettings.$inferSelect): VolunteerSettings {
  return {
    categoryIds: row.categories,
    availability: row.availability,
    maxDistanceKm: row.maxDistanceKm,
    suggestFrequency: row.suggestFrequency,
    acceptsUrgent: row.acceptsUrgent,
    acceptsPhoneHelp: row.acceptsPhoneHelp,
  };
}

export function toHelpCategory(row: typeof helpCategories.$inferSelect): HelpCategory {
  return { id: row.id, slug: row.slug, namePl: row.namePl, icon: row.icon };
}

export const DEFAULT_VOLUNTEER_SETTINGS: VolunteerSettings = {
  categoryIds: [],
  availability: { morning: true, afternoon: true, evening: false, weekend: false },
  maxDistanceKm: 3,
  suggestFrequency: "daily",
  acceptsUrgent: false,
  acceptsPhoneHelp: true,
};
