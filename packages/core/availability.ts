import type { ApiResponse } from "../types/api";
import { formatInTimeZone } from "date-fns-tz";

export const clubZone = "America/New_York";

export const pollingSlot = (now: Date) =>
  Math.floor(now.getTime() / (30 * 60_000));

// The hourly sync covers today. Rotate through distinct future dates in
// chronological order, regardless of seat counts or previous fetch failures.
export function samplingDate(
  now: Date,
  upcoming: string[],
): string | undefined {
  const today = formatInTimeZone(now, clubZone, "yyyy-MM-dd");
  const future = upcoming.filter((date) => date > today);
  if (!future.length) return;
  return future[pollingSlot(now) % future.length];
}

type Source = Pick<
  ApiResponse.Show,
  "id" | "description" | "timestamp" | "forwardUrl" | "max"
> &
  Partial<Pick<ApiResponse.Show, "totalGuests" | "available">>;
export function snapshot(
  listingDate: string,
  shows: Source[],
  observedAt: number,
) {
  return shows.flatMap((s) => {
    if (
      s.forwardUrl ||
      !Number.isInteger(s.id) ||
      !Number.isInteger(s.timestamp) ||
      s.timestamp <= observedAt
    )
      return [];
    const capacity = Number.isInteger(s.max) && s.max > 0 ? s.max : null;
    // A missing field isn't a zero. The provider's soldout flag is unreliable.
    const remaining =
      Number.isInteger(s.available) && s.available! >= 0
        ? s.available!
        : capacity !== null &&
            Number.isInteger(s.totalGuests) &&
            s.totalGuests! >= 0
          ? Math.max(0, capacity - s.totalGuests!)
          : null;
    return [
      {
        listingDate,
        showId: s.id,
        startsAt: s.timestamp,
        observedAt,
        label: s.description,
        capacity,
        remaining,
      },
    ];
  });
}
