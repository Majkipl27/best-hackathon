/**
 * zod contracts for every API route (PROJECT.md §21). Foundation only, frozen after M1.
 *
 *   import { account, matching } from "@/lib/contracts";
 *   const body = await parseBody(req, matching.messageCreateBody);
 *
 * Entity schemas (profile, announcement, …) live in `common`.
 */
export * as common from "./common";
export * as account from "./account";
export * as ai from "./ai";
export * as matching from "./matching";
export * as events from "./events";
export * as org from "./org";
export * from "./enums";
