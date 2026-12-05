import type { z } from "zod";

import { matching } from "@/lib/contracts";

import { apiGet, apiSend } from "./client";

/**
 * Typed client for Matching routes (PROJECT.md §21): announcements, suggestions,
 * connections, messages. SWR keys: use the path (plus query), e.g.
 * useSWR(["/api/messages", connectionId], () => getMessages(connectionId)).
 */

// ---- announcements ----
export type AnnouncementCreateInput = z.input<typeof matching.announcementCreateBody>;
export const createAnnouncement = (input: AnnouncementCreateInput) =>
  apiSend("POST", "/api/announcements", matching.announcementData, input);

export const getMyAnnouncements = () =>
  apiGet("/api/announcements/mine", matching.announcementsMineData);

export type NearbyFilter = z.output<typeof matching.announcementsNearbyQuery>;
export const getNearbyAnnouncements = (filter: NearbyFilter = {}) =>
  apiGet("/api/announcements/nearby", matching.announcementsNearbyData, filter);

export const cancelAnnouncement = (id: string) =>
  apiSend("POST", `/api/announcements/${id}/cancel`, matching.announcementData);

// ---- suggestions ----
export const getSuggestions = () => apiGet("/api/suggestions", matching.suggestionsData);

export const dismissSuggestion = (id: string) =>
  apiSend("POST", `/api/suggestions/${id}/dismiss`, matching.suggestionDismissData);

// ---- connections ----
/** „Chętnie pomogę”: the volunteer offers help with an (editable) intro message. */
export const offerHelp = (announcementId: string, intro: string) =>
  apiSend("POST", "/api/connections", matching.connectionData, { announcementId, intro });

export const getConnections = () => apiGet("/api/connections", matching.connectionsData);

export const getConnection = (id: string) =>
  apiGet(`/api/connections/${id}`, matching.connectionData);

/** Senior accepts the offer; optional agreed date/time. */
export const acceptConnection = (id: string, scheduledFor?: string) =>
  apiSend("POST", `/api/connections/${id}/accept`, matching.connectionData, { scheduledFor });

export const declineConnection = (id: string) =>
  apiSend("POST", `/api/connections/${id}/decline`, matching.connectionData);

export const cancelConnection = (id: string) =>
  apiSend("POST", `/api/connections/${id}/cancel`, matching.connectionData);

/** „Udostępnij numer telefonu”: only after acceptance; phone shows once shared. */
export const sharePhone = (id: string) =>
  apiSend("POST", `/api/connections/${id}/share-phone`, matching.connectionData);

// ---- messages (poll every 2–3 s with `after` = last createdAt) ----
export const getMessages = (connectionId: string, after?: string) =>
  apiGet("/api/messages", matching.messagesData, { connectionId, after });

export const sendMessage = (connectionId: string, body: string) =>
  apiSend("POST", "/api/messages", matching.messageData, { connectionId, body });
