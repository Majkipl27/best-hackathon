import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok } from "@/lib/http";
import { listSuggestions } from "@/lib/matching/service";

export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  return ok(matching.suggestionsData, await listSuggestions(user.id));
});
