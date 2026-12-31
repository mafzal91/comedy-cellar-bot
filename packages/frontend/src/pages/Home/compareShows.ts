import type { LineUp, Show } from "../../types";

export function lineupNames(show: Show, lineups: LineUp[]) {
  return new Set(
    lineups
      .find((lineup) => lineup.timestamp === show.timestamp)
      ?.acts.map((act) => act.name?.trim())
      .filter(Boolean),
  );
}

export function alternativesFor(
  source: Show,
  shows: Show[],
  lineups: LineUp[],
  party: number,
  now: number,
) {
  const sourceNames = lineupNames(source, lineups);
  return shows
    .filter((show) => {
      if (source.id === show.id || show.soldout || show.timestamp <= now)
        return false;
      if (party && (party < show.venueMin || party > show.venueMax))
        return false;
      if (show.forwardUrl || show.available < 0) return !party;
      return show.available >= Math.max(party, 1);
    })
    .map((show) => ({
      show,
      shared: [...lineupNames(show, lineups)].filter((name) =>
        sourceNames.has(name),
      ),
      confirmed: !show.forwardUrl && show.available > 0,
    }))
    .sort(
      (a, b) =>
        Number(b.confirmed) - Number(a.confirmed) ||
        b.shared.length - a.shared.length ||
        Math.abs(a.show.timestamp - source.timestamp) -
          Math.abs(b.show.timestamp - source.timestamp) ||
        Number(b.show.roomId === source.roomId) -
          Number(a.show.roomId === source.roomId) ||
        a.show.timestamp - b.show.timestamp,
    )
    .slice(0, 3);
}
