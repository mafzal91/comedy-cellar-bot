import { gt, sql } from "drizzle-orm";
import { samplingDate, snapshot } from "@core/availability";
import { db } from "@core/database";
import { fetchShows } from "@core/fetchShows";
import { availability } from "@core/sql/availability.sql";
import { show } from "@core/sql/show.sql";

export async function handler() {
  const now = new Date();
  const date = sql<string>`to_char(to_timestamp(${show.timestamp}) at time zone 'America/New_York','YYYY-MM-DD')`;
  const upcoming = await db
    .selectDistinct({ date })
    .from(show)
    .where(gt(show.timestamp, Math.floor(now.getTime() / 1000)))
    .orderBy(date);
  const listingDate = samplingDate(
    now,
    upcoming.map((row) => row.date),
  );
  if (!listingDate) return;
  const data = await fetchShows(listingDate);
  if (!Array.isArray(data?.shows)) throw Error("Missing availability feed");
  const rows = snapshot(listingDate, data.shows, Math.floor(Date.now() / 1000));
  if (rows.length)
    await db.insert(availability).values(rows).onConflictDoNothing();
  console.info("Availability checks", listingDate, rows.length);
}
