import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";
import { fixtureConnection } from "@/lib/matching/fixtures";

// STUB
export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  return ok(matching.connectionsData, [fixtureConnection(user.id)]);
});

// STUB: the caller is the helper.
export const POST = handle(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, matching.connectionCreateBody);
  return ok(
    matching.connectionData,
    fixtureConnection(user.id, {
      announcementId: body.announcementId,
      helperId: user.id,
      helperFirstName: user.firstName,
      seniorId: "00000000-0000-4000-8000-000000000001",
      intro: body.intro,
      createdAt: new Date().toISOString(),
    }),
  );
});
