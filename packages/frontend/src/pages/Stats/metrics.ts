export type Show = {
  date: string;
  time: string;
  venue: string;
  lineup: Record<string, string>;
};
export const day = (date: string) => Date.parse(date + "T00:00:00Z") / 86400000;
export const iso = (n: number) =>
  new Date(n * 86400000).toISOString().slice(0, 10);
export const weekday = (n: number) => (n + 3) % 7;
export const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function counts(keys: string[]) {
  const result = new Map<string, number>();
  for (const k of keys) result.set(k, (result.get(k) ?? 0) + 1);
  return [...result].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
function streak(numbers: number[]) {
  let best = 0,
    current = 0,
    last = -Infinity;
  for (const n of new Set(numbers)) {
    current = n === last + 1 ? current + 1 : 1;
    best = Math.max(best, current);
    last = n;
  }
  return best;
}
export function summarize(
  input: Show[],
  start: number,
  end: number,
  venue = "",
) {
  const history = input
    .filter((s) => day(s.date) <= end)
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
    );
  const first = new Map<string, number>(),
    names = new Map<string, string>();
  const lifetime = new Map<string, number>();
  const bookings = new Map<string, Show[]>(),
    prior = new Map<string, number>();
  const shows: Show[] = [],
    pairs: string[] = [];
  const span = end - start + 1;
  const coverage = history.length ? day(history[0].date) : Infinity;
  for (const s of history) {
    const n = day(s.date),
      ids = Object.keys(s.lineup).sort();
    for (const id of ids) {
      names.set(id, s.lineup[id]);
      if (!first.has(id)) first.set(id, n);
    }
    if (venue && s.venue !== venue) continue;
    for (const id of ids) lifetime.set(id, (lifetime.get(id) ?? 0) + 1);
    if (n < start) {
      if (n >= start - span)
        for (const id of ids) prior.set(id, (prior.get(id) ?? 0) + 1);
      continue;
    }
    shows.push(s);
    ids.forEach((id, i) => {
      if (!bookings.has(id)) bookings.set(id, []);
      bookings.get(id)!.push(s);
      for (const other of ids.slice(i + 1)) pairs.push(id + "|" + other);
    });
  }
  const rows = [...bookings]
    .map(([id, sets]) => {
      const roomsByDay = new Map<number, Set<string>>();
      for (const s of sets) {
        const n = day(s.date);
        if (!roomsByDay.has(n)) roomsByDay.set(n, new Set());
        roomsByDay.get(n)!.add(s.venue);
      }
      const dates = [...roomsByDay.keys()];
      const total = sets.length,
        previous = prior.get(id) ?? 0;
      const weekly =
        (total * 7) / Math.max(1, end - Math.max(coverage, start) + 1);
      return {
        id,
        name: names.get(id)!,
        sets,
        total,
        nights: dates.length,
        weekly,
        previous,
        growth:
          coverage <= start - span && previous >= 5
            ? (total / previous - 1) * 100
            : null,
        peak: counts(sets.map((s) => s.date))[0][1],
        months: counts(sets.map((s) => s.date.slice(0, 7)))[0][1],
        streak: streak(dates),
        weeks: streak(dates.map((n) => Math.floor((n + 3) / 7))),
        gap: dates.reduce(
          (v, n, i) => (i ? Math.max(v, n - dates[i - 1]) : 0),
          0,
        ),
        rooms: Math.max(
          ...Array.from(roomsByDay.values(), (rooms) => rooms.size),
        ),
        weekend: sets.filter((s) => [4, 5].includes(weekday(day(s.date))))
          .length,
        late: sets.filter((s) => s.time >= "22:00" || s.time < "04:00").length,
        first: first.get(id)!,
        lifetime: lifetime.get(id)!,
        rank: 0,
      };
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  rows.forEach(
    (r, i) =>
      (r.rank = i && rows[i - 1].total === r.total ? rows[i - 1].rank : i + 1),
  );
  return { rows, shows, names, pairs: counts(pairs), coverage };
}
export type Row = ReturnType<typeof summarize>["rows"][number];
