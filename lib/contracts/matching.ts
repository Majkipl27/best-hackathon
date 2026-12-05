/** Matching routes (PROJECT.md §21): announcements, suggestions, connections, messages. */
import { z } from "zod";

import {
  announcement,
  announcementSource,
  connection,
  id,
  isoDate,
  message,
  ok,
  suggestedAnnouncement,
  suggestion,
} from "./common";

// POST /api/announcements
export const announcementCreateBody = suggestedAnnouncement.extend({
  source: announcementSource,
  eventId: id.optional(),
  startsAt: isoDate.optional(),
});
export const announcementData = announcement;

// GET /api/announcements/mine
export const announcementsMineData = z.array(announcement);

// GET /api/announcements/nearby?categoryId&maxKm
export const announcementsNearbyQuery = z.object({
  categoryId: z.coerce.number().int().positive().optional(),
  maxKm: z.coerce.number().positive().max(50).optional(),
});
export const announcementsNearbyData = z.array(announcement);

// POST /api/announcements/:id/cancel → announcementData

// GET /api/suggestions · POST /api/suggestions/:id/dismiss
export const suggestionsData = z.array(suggestion);
export const suggestionDismissData = ok;

// POST /api/connections
export const connectionCreateBody = z.object({
  announcementId: id,
  intro: z.string().trim().max(1000),
});
export const connectionData = connection;

// GET /api/connections · GET /api/connections/:id
export const connectionsData = z.array(connection);

// POST /api/connections/:id/{accept,decline,cancel,share-phone}
export const connectionActionBody = z.object({ scheduledFor: isoDate.optional() });

// GET /api/messages?connectionId&after · POST /api/messages
export const messagesQuery = z.object({ connectionId: id, after: isoDate.optional() });
export const messagesData = z.array(message);
export const messageCreateBody = z.object({
  connectionId: id,
  body: z.string().trim().min(1).max(2000),
});
export const messageData = message;
