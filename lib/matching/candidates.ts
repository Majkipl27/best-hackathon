import "server-only";

import { DEFAULT_VOLUNTEER_SETTINGS } from "@/lib/account/mappers";

import * as q from "./queries";
import type { ScoreVolunteer } from "./scoring";

/** Volunteers as the scorer sees them, plus distances. Shared by service.ts and jobs.ts. */

type Point = { x: number; y: number } | null;

/** Haversine distance in km between two points (x = lng, y = lat). */
export function distanceKm(a: Point, b: Point): number | null {
  if (!a || !b) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.y - a.y);
  const dLng = rad(b.x - a.x);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.y)) * Math.cos(rad(b.y)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** Volunteers (or one user) as the scorer sees them: settings (defaults if none) + completed helps. */
export async function loadScoreVolunteers(onlyId?: string) {
  const vols = await q.listVolunteers(onlyId);
  const history = await q.listHelpHistory(vols.map((v) => v.id));
  return vols.map((v) => {
    const s = v.settings;
    const scoreVol: ScoreVolunteer = {
      id: v.id,
      categoryIds: s?.categories ?? DEFAULT_VOLUNTEER_SETTINGS.categoryIds,
      availability: s?.availability ?? DEFAULT_VOLUNTEER_SETTINGS.availability,
      maxDistanceKm: s?.maxDistanceKm ?? DEFAULT_VOLUNTEER_SETTINGS.maxDistanceKm,
      acceptsPhoneHelp: s?.acceptsPhoneHelp ?? DEFAULT_VOLUNTEER_SETTINGS.acceptsPhoneHelp,
      history: history
        .filter((h) => h.helperId === v.id)
        .map((h) => ({ categoryId: h.categoryId, seniorId: h.seniorId, embedding: h.embedding })),
    };
    return {
      ...scoreVol,
      firstName: v.firstName,
      canHelp: v.canHelp,
      geo: v.geo,
      suggestFrequency: s?.suggestFrequency ?? DEFAULT_VOLUNTEER_SETTINGS.suggestFrequency,
      acceptsUrgent: s?.acceptsUrgent ?? DEFAULT_VOLUNTEER_SETTINGS.acceptsUrgent,
    };
  });
}
