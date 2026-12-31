export type Check = {
  showId: number;
  startsAt: number;
  observedAt: number;
  label: string;
  remaining: number | null;
  capacity: number | null;
};
export function histories(checks: Check[]) {
  const groups = new Map<string, Check[]>();
  for (const check of checks) {
    const key = `${check.showId}-${check.startsAt}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(check);
  }
  return Array.from(groups, ([key, items]) => {
    items.sort((a, b) => a.observedAt - b.observedAt);
    let lastKnown: number | undefined;
    let firstFull: Check | undefined;
    let initiallyFull = false;
    let reopenings = 0;
    const timeline = items.map((check) => {
      let event = "";
      if (check.remaining !== null) {
        if (check.remaining === 0 && lastKnown !== 0) {
          if (!firstFull) {
            firstFull = check;
            initiallyFull = lastKnown === undefined;
          }
          event = lastKnown === undefined ? "First count sold out" : "Sold out";
        }
        if (check.remaining > 0 && lastKnown === 0) {
          reopenings++;
          event = "Reopened";
        }
        lastKnown = check.remaining;
      }
      return { ...check, event };
    });
    return {
      key,
      latest: items[items.length - 1],
      timeline,
      firstFull,
      initiallyFull,
      reopenings,
    };
  }).sort((a, b) => a.latest.startsAt - b.latest.startsAt);
}
