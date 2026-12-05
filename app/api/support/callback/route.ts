import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { handle, ok, parseQuery } from "@/lib/http";
import { callbackAvailable } from "@/lib/support/service";

/**
 * Is a foundation call-back possible for this topic in my city? Read-only: no contact is
 * created. Same rules as POST /api/support/contacts.
 */
export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  const { topic } = parseQuery(req, events.supportCallbackQuery);
  return ok(events.supportCallbackData, { available: await callbackAvailable(user.city, topic) });
});
