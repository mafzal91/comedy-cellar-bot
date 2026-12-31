import type { ApiResponse } from "../types/api";
import { formatInTimeZone } from "date-fns-tz";

export const clubZone = "America/New_York";

// Twelve five-minute slots per hour. Prioritize the nearest dates without
// letting a missing or failing date block the other scheduled samples.
export function samplingDate(now: Date, upcoming: string[]) {
  const today = formatInTimeZone(now, clubZone, "yyyy-MM-dd");
  const future = upcoming.filter((d) => d > today);
  const slot = Math.floor(now.getUTCMinutes() / 5);
  if (slot % 3 === 0) return today;
  if (slot === 1 || slot === 7) return future[0];
  const rest = future.slice(1);
  if (!rest.length) return;
  const offset = [2, 4, 5, 8, 10, 11].indexOf(slot);
  return rest[(Math.floor(now.getTime() / 3600000) * 6 + offset) % rest.length];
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
