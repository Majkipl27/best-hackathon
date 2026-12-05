import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseBody, parseQuery } from "@/lib/http";
import { fixtureMessages } from "@/lib/matching/fixtures";

// STUB
export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  const { connectionId, after } = parseQuery(req, matching.messagesQuery);
  const list = fixtureMessages(connectionId, user.id).filter((m) => !after || m.createdAt > after);
  return ok(matching.messagesData, list);
});

// STUB
export const POST = handle(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, matching.messageCreateBody);
  return ok(matching.messageData, {
    id: crypto.randomUUID(),
    connectionId: body.connectionId,
    senderId: user.id,
    body: body.body,
    createdAt: new Date().toISOString(),
  });
});
