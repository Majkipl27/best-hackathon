import type { z } from "zod";

import { account } from "@/lib/contracts";
import type { VolunteerSettings } from "@/lib/types";

import { apiGet, apiSend } from "./client";

/**
 * Typed client for Foundation routes (auth, profile, volunteer settings, categories,
 * notifications, reports, blocks). SWR keys: use the path, e.g. useSWR("/api/me", getMe).
 */

export const sendCode = (phone: string) =>
  apiSend("POST", "/api/auth/phone/send", account.phoneSendData, { phone });

export const verifyCode = (phone: string, code: string) =>
  apiSend("POST", "/api/auth/phone/verify", account.phoneVerifyData, { phone, code });

export const logout = () => apiSend("POST", "/api/auth/logout", account.logoutData);

export const getMe = () => apiGet("/api/me", account.meData);

export type ProfilePatch = z.input<typeof account.mePatchBody>;
export const updateMe = (patch: ProfilePatch) => apiSend("PATCH", "/api/me", account.meData, patch);

export const getVolunteerSettings = () =>
  apiGet("/api/me/volunteer-settings", account.volunteerSettingsData);

export const saveVolunteerSettings = (s: VolunteerSettings) =>
  apiSend("PUT", "/api/me/volunteer-settings", account.volunteerSettingsData, s);

export const getCategories = () => apiGet("/api/categories", account.categoriesData);

export const getNotifications = (after?: string) =>
  apiGet("/api/notifications", account.notificationsData, { after });

export const markNotificationsRead = (ids: string[]) =>
  apiSend("POST", "/api/notifications/read", account.notificationsReadData, { ids });

export type ReportInput = z.input<typeof account.reportBody>;
export const report = (input: ReportInput) =>
  apiSend("POST", "/api/reports", account.reportData, input);

export const block = (input: z.input<typeof account.blockBody>) =>
  apiSend("POST", "/api/blocks", account.blockData, input);
