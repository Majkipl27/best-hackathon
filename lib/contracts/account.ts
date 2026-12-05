/**
 * Foundation routes (PROJECT.md §21): auth, profile, volunteer settings, categories,
 * notifications, reports, blocks. Naming: `<route>Body` (JSON input), `<route>Query`
 * (search params), `<route>Data` (the `data` of a successful response).
 */
import { z } from "zod";

import { helpCategory, id, isoDate, notification, ok, profile, volunteerSettings } from "./common";

// POST /api/auth/phone/send
export const phoneSendBody = z.object({ phone: z.string().trim().min(9).max(20) });
export const phoneSendData = ok;

// POST /api/auth/phone/verify (sets the session cookie)
export const phoneVerifyBody = z.object({
  phone: z.string().trim().min(9).max(20),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/),
});
export const phoneVerifyData = z.object({ profile });

// POST /api/auth/logout (clears the session cookie)
export const logoutData = ok;

// GET /api/me · PATCH /api/me
export const meData = profile;
/** Partial<Profile> without id; onboardingDone may be set (end of onboarding). */
export const mePatchBody = profile
  .omit({ id: true })
  .partial()
  .extend({
    firstName: z.string().trim().min(1).max(40).optional(),
    district: z.string().trim().max(60).optional(),
    addressForm: z.string().trim().max(60).nullable().optional(),
  });

// GET /api/me/volunteer-settings · PUT /api/me/volunteer-settings
export const volunteerSettingsBody = volunteerSettings;
export const volunteerSettingsData = volunteerSettings;

// GET /api/categories
export const categoriesData = z.array(helpCategory);

// GET /api/notifications?after · POST /api/notifications/read
export const notificationsQuery = z.object({ after: isoDate.optional() });
export const notificationsData = z.array(notification);
export const notificationsReadBody = z.object({ ids: z.array(id).min(1).max(200) });
export const notificationsReadData = ok;

// POST /api/reports · POST /api/blocks
export const reportBody = z.object({
  targetId: id,
  reason: z.string().trim().min(1).max(1000),
  connectionId: id.optional(),
  eventId: id.optional(),
});
export const reportData = ok;
export const blockBody = z.object({
  targetId: id,
  reason: z.string().trim().max(1000).optional(),
  connectionId: id.optional(),
  eventId: id.optional(),
});
export const blockData = ok;
