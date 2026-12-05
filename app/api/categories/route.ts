import { connection } from "next/server";

import { listCategories } from "@/lib/account/service";
import { account } from "@/lib/contracts";
import { handle, ok } from "@/lib/http";

/** Public: the first screen may show categories before sign-up. */
export const GET = handle(async () => {
  await connection();
  return ok(account.categoriesData, await listCategories());
});
