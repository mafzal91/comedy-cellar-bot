import { isPast } from "date-fns";

import type { Show } from "../../types";
import type { StatusPillStatus } from "../../components/ui/StatusPill";
import { WARNING_OCCUPANCY_RATE } from "../../utils/constants";

// Some listings report only seats left. Keep missing counts distinct from zero.
export function normalizeShow(show: Show): Show {
  const capacity = show.max > 0 && Number.isInteger(show.max);
  const available = show.forwardUrl
    ? -1
    : Number.isInteger(show.available) && show.available >= 0
      ? show.available
      : capacity && Number.isInteger(show.totalGuests) && show.totalGuests >= 0
        ? Math.max(0, show.max - show.totalGuests)
        : -1;
  const totalGuests =
    available >= 0 && capacity ? Math.max(0, show.max - available) : -1;
  return {
    ...show,
    roomName: show.roomName || "Unknown",
    available,
    totalGuests,
    soldout: show.forwardUrl
      ? false
      : available < 0
        ? !!show.soldout
        : available === 0,
    occupancyRate: totalGuests < 0 ? 0 : totalGuests / show.max,
  };
}

const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** View mode for the Upcoming Shows list. */
export type ViewMode = "relaxed" | "compact";

/** Availability status shared by StatusPill + ProgressBar. */
export type ShowStatus = StatusPillStatus;

/**
 * Where the reserve CTA goes. Third-party ticketed shows (e.g. Fever) carry a
 * `forwardUrl` and can't be reserved through us, so they link straight out.
 */
export function getReserveAction(
  show: Pick<Show, "forwardUrl" | "timestamp">,
): { external: boolean; reserveHref: string } {
  return {
    external: !!show.forwardUrl,
    reserveHref: show.forwardUrl || `/reservations/${show.timestamp}`,
  };
}

/**
 * Presentation view-model derived from a `Show`. All display-only fields — the
 * underlying `Show` data and the reserve/expand behavior stay untouched.
 */
export type ShowView = {
  time: string; // "1:30"
  ampm: string; // "PM"
  title: string;
  venue: string;
  reservedSeats: number;
  max: number;
  capLabel: string; // "176 / 190"
  pct: number; // 0..100 occupancy
  status: ShowStatus;
  soldOut: boolean;
  isEventOver: boolean;
  reservable: boolean; // reservations open (mirrors the existing gate)
  external: boolean; // ticketed by a third party (forwardUrl) — not reservable here
  reserveHref: string; // forwardUrl for external shows, else our reservation page
  closed: boolean; // reservations closed (past or sold out)
  dateTimeString: string; // ISO for <time dateTime>
};

/**
 * Derive the ticket-stub view-model from a `Show`. Mirrors the existing
 * availability/reserve logic in `Event` (soldout, occupancy warning, isPast)
 * so behavior is unchanged — this only maps those flags to display tokens.
 */
export function getShowView(show: Show): ShowView {
  const {
    showName,
    soldout,
    roomName,
    timestamp,
    occupancyRate,
    totalGuests,
    max,
  } = show;

  const dateTime = new Date(timestamp * 1000);
  const [time, ampm] = clock.format(dateTime).split(/\s/);
  const reservedSeats = Math.max(0, Math.min(totalGuests, max));
  const isEventOver = isPast(dateTime);
  const isNearingCapacity =
    occupancyRate > WARNING_OCCUPANCY_RATE && occupancyRate < 1;
  const pct = max > 0 ? Math.round((reservedSeats / max) * 100) : 0;

  let status: ShowStatus = "available";
  if (soldout) {
    status = "sold-out";
  } else if (isEventOver) {
    status = "ended";
  } else if (show.available < 0) {
    status = "unknown";
  } else if (isNearingCapacity) {
    status = "selling-fast";
  }

  const reservable = !isEventOver && !soldout;

  return {
    time,
    ampm,
    title: showName,
    venue: roomName,
    reservedSeats,
    max,
    capLabel: show.forwardUrl
      ? "Partner tickets"
      : show.available < 0
        ? "Check seats"
        : `${show.available} left`,
    pct,
    status,
    soldOut: soldout,
    isEventOver,
    reservable,
    ...getReserveAction(show),
    closed: !reservable,
    dateTimeString: dateTime.toISOString(),
  };
}
