import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";
import { fixtureAnnouncement } from "@/lib/matching/fixtures";

// STUB: returns a fixture built from the body. Real: lib/matching/service.ts createAnnouncement.
export const POST = handle(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, matching.announcementCreateBody);
  return ok(
    matching.announcementData,
    fixtureAnnouncement({
      seniorId: user.id,
      seniorFirstName: user.firstName,
      title: body.title,
      description: body.description,
      whenText: body.whenText,
      mode: body.mode,
      urgency: body.urgency,
      source: body.source,
      eventId: body.eventId ?? null,
      startsAt: body.startsAt ?? null,
      distanceKm: null,
      createdAt: new Date().toISOString(),
    }),
  );
});
