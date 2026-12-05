/**
 * Organization panel & support queue routes (PROJECT.md §21, decision #32). Owner: Events & history.
 * Every route under /api/org/:orgId/* is for members of that organization only
 * (`requireOrgMember(user, orgId)` from @/lib/auth).
 */
import { z } from "zod";

import {
  orgEvent,
  orgEventInput,
  orgMembership,
  orgProposal,
  orgSupportContact,
  reportItem,
} from "./common";

// GET /api/org/mine → organizations the signed-in user belongs to
export const orgMineData = z.array(orgMembership);

// GET /api/org/:orgId/events → from 30 days ago, soonest first
export const orgEventsData = z.array(orgEvent);

// POST /api/org/:orgId/events (with fromProposalId: proposal → accepted, org_id, event_id)
export const orgEventCreateBody = orgEventInput;
// PATCH /api/org/:orgId/events/:id
export const orgEventPatchBody = orgEventInput.omit({ fromProposalId: true }).partial();
export const orgEventData = orgEvent;

// GET /api/org/:orgId/proposals → status `new` in the org's city + those this org handled
export const orgProposalsData = z.array(orgProposal);
// POST /api/org/:orgId/proposals/:id/decline
export const orgProposalData = orgProposal;

// GET /api/org/:orgId/support-contacts
export const orgSupportContactsData = z.array(orgSupportContact);
// POST /api/org/:orgId/support-contacts/:id/status
export const orgSupportContactStatusBody = z.object({ status: z.enum(["contacted", "closed"]) });
export const orgSupportContactData = orgSupportContact;

// GET /api/org/:orgId/reports → city org members see all; other orgs only reports about their events
export const orgReportsData = z.array(reportItem);
// POST /api/org/:orgId/reports/:id/reviewed → sets reviewed_at
export const orgReportData = reportItem;
