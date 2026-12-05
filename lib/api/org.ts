import type { z } from "zod";

import { org } from "@/lib/contracts";

import { apiGet, apiSend } from "./client";

/**
 * Typed client for the organization panel and support queue (PROJECT.md §21, decision #32).
 * Every /api/org/:orgId/* route answers 403 for people outside that organization.
 */

export const getMyOrgs = () => apiGet("/api/org/mine", org.orgMineData);

// ---- events ----
export type OrgEventInput = z.input<typeof org.orgEventCreateBody>;
export type OrgEventPatch = z.input<typeof org.orgEventPatchBody>;

export const getOrgEvents = (orgId: string) =>
  apiGet(`/api/org/${orgId}/events`, org.orgEventsData);

/** With `fromProposalId` the proposal becomes this event (accepted). */
export const createOrgEvent = (orgId: string, input: OrgEventInput) =>
  apiSend("POST", `/api/org/${orgId}/events`, org.orgEventData, input);

export const updateOrgEvent = (orgId: string, id: string, patch: OrgEventPatch) =>
  apiSend("PATCH", `/api/org/${orgId}/events/${id}`, org.orgEventData, patch);

// ---- proposals ----
export const getOrgProposals = (orgId: string) =>
  apiGet(`/api/org/${orgId}/proposals`, org.orgProposalsData);

export const declineProposal = (orgId: string, id: string) =>
  apiSend("POST", `/api/org/${orgId}/proposals/${id}/decline`, org.orgProposalData);

// ---- support queue ----
export const getOrgSupportContacts = (orgId: string) =>
  apiGet(`/api/org/${orgId}/support-contacts`, org.orgSupportContactsData);

export const setSupportContactStatus = (
  orgId: string,
  id: string,
  status: "contacted" | "closed",
) =>
  apiSend("POST", `/api/org/${orgId}/support-contacts/${id}/status`, org.orgSupportContactData, {
    status,
  });

export const getOrgReports = (orgId: string) =>
  apiGet(`/api/org/${orgId}/reports`, org.orgReportsData);

export const markReportReviewed = (orgId: string, id: string) =>
  apiSend("POST", `/api/org/${orgId}/reports/${id}/reviewed`, org.orgReportData);
