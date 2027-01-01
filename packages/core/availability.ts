import type { ApiResponse } from "../types/api";
import { formatInTimeZone } from "date-fns-tz";

export const clubZone = "America/New_York";

// Five-minute slots within each hour. Each date belongs to one tier by
// New York calendar day, even when there are gaps in the published schedule.
const tiers = [
  { through: 0, slots: [0, 3, 6, 9] },
  { through: 1, slots: [1, 7] },
  { through: 4, slots: [4, 5, 10] },
  { through: 10, slots: [2, 8] },
  { through: Infinity, slots: [11] },
];

export function samplingDate(
  now: Date,
  upcoming: string[],
): string | undefined {
  const today = formatInTimeZone(now, clubZone, "yyyy-MM-dd");
  const dates = upcoming.filter((date) => date >= today);
  if (!dates.length) return;

  // ISO date-only strings parse at UTC midnight, so DST cannot shift a tier.
  const midnight = Date.parse(today);
  const groups: string[][] = tiers.map(() => []);
  for (const date of dates) {
    const days = (Date.parse(date) - midnight) / 86_400_000;
    const index = tiers.findIndex(({ through }) => days <= through);
    groups[index].push(date);
  }

  const slot = Math.floor(now.getUTCMinutes() / 5);
  const hour = Math.floor(now.getTime() / 3_600_000);
  function rotate(pool: string[], slots: number[]) {
    return pool[(hour * slots.length + slots.indexOf(slot)) % pool.length];
  }

  const index = tiers.findIndex(({ slots }) => slots.includes(slot));
  if (groups[index].length) return rotate(groups[index], tiers[index].slots);

  // Share unused slots among all remaining dates without extra requests.
  const spare = tiers.flatMap((tier, i) =>
    groups[i].length ? [] : tier.slots,
  );
  return rotate(
    dates,
    spare.sort((a, b) => a - b),
  );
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
