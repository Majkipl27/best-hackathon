import type { z } from "zod";

import { events } from "@/lib/contracts";
import type { SupportTopic } from "@/lib/types";

import { apiGet, apiSend } from "./client";

/**
 * Typed client for Events & history routes (PROJECT.md §21): confirmations, „Dziękuję”,
 * history, events, event proposals, support. SWR keys: the path (plus query).
 */

// ---- after the help ----
export type ConfirmInput = z.input<typeof events.confirmBody>;
/** „Spotkaliście się?” → `{ outcome: 'ok' | 'problem', note?, durationMinutes? }` (duration: helper only). */
export const confirmHelp = (connectionId: string, input: ConfirmInput) =>
  apiSend("POST", `/api/connections/${connectionId}/confirm`, events.confirmData, input);

/** „Dziękuję” from the senior (once, after both confirmed `ok`); message optional. */
export const sendThanks = (connectionId: string, message?: string) =>
  apiSend("POST", `/api/connections/${connectionId}/thanks`, events.thanksData, { message });

export const getHistory = (userId: string) => apiGet(`/api/history/${userId}`, events.historyData);

// ---- events ----
export type EventsFilter = z.input<typeof events.eventsQuery>;
export const getEvents = (filter: EventsFilter = {}) =>
  apiGet("/api/events", events.eventsData, filter);

export const getEvent = (id: string) => apiGet(`/api/events/${id}`, events.eventData);

export type SignupInput = z.input<typeof events.eventSignupBody>;
/** „Zapisz się” / „Pomogę przy wydarzeniu”; full → `mySignup.status = 'waitlist'`. */
export const signUpForEvent = (id: string, input: SignupInput) =>
  apiSend("POST", `/api/events/${id}/signup`, events.eventData, input);

export const cancelEventSignup = (id: string) =>
  apiSend("POST", `/api/events/${id}/cancel`, events.eventData);

// ---- event proposals ----
export type ProposalInput = z.input<typeof events.eventProposalBody>;
export const proposeEvent = (input: ProposalInput) =>
  apiSend("POST", "/api/event-proposals", events.eventProposalData, input);

export const getMyProposals = () =>
  apiGet("/api/event-proposals/mine", events.eventProposalsMineData);

// ---- support ----
export const getSupportResources = (topic?: SupportTopic) =>
  apiGet("/api/support/resources", events.supportResourcesData, { topic });

/** Can a foundation call back about this topic? Read-only; false → show only the helpline list. */
export const supportCallbackAvailable = (topic: SupportTopic) =>
  apiGet("/api/support/callback", events.supportCallbackData, { topic });

/** „Tak” on the fixed support screen. `{ noOrg: true }` → show only the „Nie chcesz czekać?” list. */
export const requestSupportContact = (topic: SupportTopic) =>
  apiSend("POST", "/api/support/contacts", events.supportContactData, { topic });
