import { isAxiosError } from "axios";
import { and, eq, gt, isNull, lt, lte, or, sql } from "drizzle-orm";
import { pollingSlot, samplingDate, snapshot } from "@core/availability";
import { db } from "@core/database";
import { fetchShows } from "@core/fetchShows";
import { pollingFailure } from "@core/polling";
import { availability, polling } from "@core/sql/availability.sql";
import { show } from "@core/sql/show.sql";

export async function handler() {
  const now = new Date();
  const slot = pollingSlot(now);
  // Atomically reserve one half-hour slot, including across duplicate deliveries.
  // Missing control row or unavailable database means no outbound request.
  const [claim] = await db
    .update(polling)
    .set({ lastSlot: slot })
    .where(
      and(
        eq(polling.id, 1),
        eq(polling.enabled, true),
        lt(polling.lastSlot, slot),
        or(isNull(polling.retryAt), lte(polling.retryAt, now)),
      ),
    )
    .returning({ failures: polling.failures });
  if (!claim) return;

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
  const currentClaim = and(eq(polling.id, 1), eq(polling.lastSlot, slot));
  let data;
  try {
    data = await fetchShows(listingDate, { timeout: 10_000, maxRedirects: 0 });
    if (!Array.isArray(data?.shows)) throw Error("Missing availability feed");
  } catch (error) {
    const response = isAxiosError(error) ? error.response : undefined;
    const state = pollingFailure(
      new Date(),
      claim.failures + 1,
      response?.headers["retry-after"],
    );
    // Explicit access denials require a manual restart.
    const denied = response?.status === 403 || response?.status === 401;
    await db
      .update(polling)
      .set(denied ? { ...state, enabled: false } : state)
      .where(currentClaim);
    console.warn(
      JSON.stringify({
        event: "availability_backoff",
        status: response?.status,
        denied,
        ...state,
      }),
    );
    return;
  }
  if (claim.failures) {
    await db
      .update(polling)
      .set({ failures: 0, retryAt: null })
      .where(currentClaim);
  }
  const rows = snapshot(listingDate, data.shows, Math.floor(Date.now() / 1000));
  if (rows.length)
    await db.insert(availability).values(rows).onConflictDoNothing();
  console.info("Availability checks", listingDate, rows.length);
}
