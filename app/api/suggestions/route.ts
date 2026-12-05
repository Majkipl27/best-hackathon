import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok } from "@/lib/http";
import { fixtureSuggestions } from "@/lib/matching/fixtures";

// STUB
export const GET = handle(async (req) => {
  await connection();
  await requireUser(req);
  return ok(matching.suggestionsData, fixtureSuggestions());
});
