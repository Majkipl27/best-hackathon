import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseBody, parseQuery } from "@/lib/http";
import { listMessages, sendMessage } from "@/lib/matching/service";

/** Chat polling: ?connectionId&after (= last createdAt the client has). */
export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  const { connectionId, after } = parseQuery(req, matching.messagesQuery);
  return ok(matching.messagesData, await listMessages(user.id, connectionId, after));
});

export const POST = handle(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, matching.messageCreateBody);
  return ok(matching.messageData, await sendMessage(user.id, body), { status: 201 });
});
