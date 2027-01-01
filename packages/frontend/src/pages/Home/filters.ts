import type { Show } from "../../types";

export const defaults = {
  venue: "",
  after: "",
  before: "",
  party: 0,
  availability: "",
  hideSoldOut: false,
};
export type Filters = typeof defaults;

export function addDays(date: string, delta: number) {
  const stamp = Date.parse(`${date}T00:00:00Z`);
  return new Date(stamp + delta * 86400000).toISOString().slice(0, 10);
}

export function weekendDates(today: string) {
  // Monday = 0, Sunday = 6. Skip weekend dates that have passed.
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  return [4, 5, 6]
    .filter((d) => d >= weekday)
    .map((d) => addDays(today, d - weekday));
}

const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/New_York",
});

export function hasSeats(show: Show, now: number) {
  return (
    !show.soldout &&
    !show.forwardUrl &&
    show.timestamp * 1000 > now &&
    show.available > 0
  );
}
export function matches(show: Show, filters: Filters, now: number) {
  const { venue, after, before, party, availability, hideSoldOut } = filters;
  if (venue && show.roomName !== venue) return false;
  if (hideSoldOut && show.soldout) return false;
  if (after || before) {
    const time = clock.format(show.timestamp * 1000);
    const wraps = before && after > before;
    if (
      wraps
        ? time < after && time > before
        : time < after || (before && time > before)
    )
      return false;
  }
  if (
    party &&
    (!hasSeats(show, now) ||
      show.available < party ||
      party < (show.venueMin || 1) ||
      party > (show.venueMax || 4))
  )
    return false;
  switch (availability) {
    case "open":
      return hasSeats(show, now);
    case "sold":
      return show.soldout;
    case "external":
      return !!show.forwardUrl && show.timestamp * 1000 > now;
    case "unknown":
      return (
        !show.forwardUrl &&
        !show.soldout &&
        !(show.available >= 0) &&
        show.timestamp * 1000 > now
      );
    default:
      return true;
  }
}
