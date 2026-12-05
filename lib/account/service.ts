import "server-only";

import type { z } from "zod";

import type { account } from "@/lib/contracts";
import { notFound } from "@/lib/http";
import type { Profile, VolunteerSettings } from "@/lib/types";

import { districtCenter, fuzzPoint } from "./districts";
import {
  DEFAULT_VOLUNTEER_SETTINGS,
  toHelpCategory,
  toProfile,
  toVolunteerSettings,
} from "./mappers";
import * as q from "./queries";

/**
 * Profile, volunteer settings and categories (Foundation). Other areas call these exports,
 * never lib/account/queries.ts directly (PROJECT.md §20).
 */

export async function getProfile(userId: string): Promise<Profile> {
  const row = await q.getProfile(userId);
  if (!row) throw notFound("Profile not found");
  return toProfile(row);
}

export async function updateProfile(
  userId: string,
  patch: z.output<typeof account.mePatchBody>,
): Promise<Profile> {
  const values: Parameters<typeof q.updateProfile>[1] = { ...patch };
  if (patch.district !== undefined) {
    const p = fuzzPoint(districtCenter(patch.district));
    values.geo = { x: p.lng, y: p.lat };
  }
  if (Object.keys(values).length === 0) return getProfile(userId);
  const row = await q.updateProfile(userId, values);
  if (!row) throw notFound("Profile not found");
  return toProfile(row);
}

export async function getVolunteerSettings(userId: string): Promise<VolunteerSettings> {
  const row = await q.getVolunteerSettings(userId);
  return row ? toVolunteerSettings(row) : DEFAULT_VOLUNTEER_SETTINGS;
}

export async function saveVolunteerSettings(
  userId: string,
  s: VolunteerSettings,
): Promise<VolunteerSettings> {
  const row = await q.upsertVolunteerSettings({
    userId,
    categories: s.categoryIds,
    availability: s.availability,
    maxDistanceKm: s.maxDistanceKm,
    suggestFrequency: s.suggestFrequency,
    acceptsUrgent: s.acceptsUrgent,
    acceptsPhoneHelp: s.acceptsPhoneHelp,
  });
  return toVolunteerSettings(row);
}

export async function listCategories() {
  return (await q.listCategories()).map(toHelpCategory);
}

export { toProfile } from "./mappers";
