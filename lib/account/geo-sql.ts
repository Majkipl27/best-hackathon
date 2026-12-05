import { sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

/**
 * Distance in km between two `point` columns (x = longitude, y = latitude), haversine in SQL.
 * Null when either point is null.
 *
 *   db.select({ km: distanceKmSql(profiles.geo, events.geo) }) ...
 */
export function distanceKmSql(a: AnyPgColumn | SQL, b: AnyPgColumn | SQL): SQL<number | null> {
  return sql<number | null>`(6371 * 2 * asin(sqrt(
    power(sin(radians((${b})[1] - (${a})[1]) / 2), 2) +
    cos(radians((${a})[1])) * cos(radians((${b})[1])) *
    power(sin(radians((${b})[0] - (${a})[0]) / 2), 2)
  )))`.mapWith(Number);
}
