import type { ComponentChildren } from "preact";
import { useMemo, useState } from "preact/hooks";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "../../components/ui/PageHeader";
import {
  counts,
  day,
  days,
  iso,
  weekday,
  summarize,
  type Row,
  type Show,
} from "./metrics";
import {
  statsUI,
  StatTiles,
  StatsTable,
  StatsSelect,
} from "../../components/ui/Stats";

const today = () =>
  day(
    new Intl.DateTimeFormat("sv-SE", { timeZone: "America/New_York" }).format(
      new Date(),
    ),
  );
function useArchive() {
  return useQuery({
    queryKey: ["public-lineups"],
    staleTime: 900000,
    queryFn: async ({ signal }) => {
      let after = 0;
      const shows: Show[] = [];
      do {
        const res = await fetch(
          `${import.meta.env.VITE_API_URL}/api/stats?after=${after}`,
          { credentials: "omit", signal },
        );
        if (!res.ok) throw Error("Could not load archive");
        const page: { shows: Show[]; next: number | null } = await res.json();
        shows.push(...page.shows);
        after = page.next ?? 0;
      } while (after);
      return shows.sort(
        (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
      );
    },
  });
}
const note =
  "Recorded lineup bookings in New York time. Schedules can change and archive dates may be missing. Stage appearances aren’t verified.";
const link = (id: string, name: string) => (
  <a className={statsUI.link} href={`/comics/${id}`} key={id}>
    {name}
  </a>
);
function Loading({ query }: { query: ReturnType<typeof useArchive> }) {
  return (
    <p className={statsUI.copy} role="status">
      {query.isError ? (
        <button className={statsUI.button} onClick={() => query.refetch()}>
          Retry loading stats
        </button>
      ) : query.data ? (
        "No recorded bookings yet."
      ) : (
        "Loading the lineup archive…"
      )}
    </p>
  );
}
function Panel({
  title,
  children,
}: {
  title: string;
  children: ComponentChildren;
}) {
  return (
    <article
      className={`${statsUI.card} grid max-h-[390px] grid-rows-[auto_minmax(0,1fr)]`}
    >
      <h3 className={statsUI.heading}>{title}</h3>
      <div className="overflow-auto [&>:first-child]:mt-0 [&>:last-child]:mb-0">
        {children}
      </div>
    </article>
  );
}
function Bars({
  title,
  data,
  total,
}: {
  title: string;
  data: [string, number][];
  total: number;
}) {
  const max = Math.max(1, ...data.map((x) => x[1]));
  return (
    <Panel title={title}>
      {data.map(([label, n]) => (
        <div
          className="my-3.5 flex flex-wrap justify-between gap-1 text-sm"
          key={label}
        >
          <span>{label}</span>
          <span>
            {n} · {Math.round((n * 100) / total)}%
          </span>
          <div className="h-[7px] w-full shrink-0 overflow-hidden rounded-pill bg-track shadow-[0_1px_var(--shadow)]">
            <div
              className="h-full bg-brand"
              style={{ width: `${(n / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </Panel>
  );
}
function ticket(r: Row, start: string, end: string) {
  downloadCard(
    r.name,
    `#${r.rank}   /   ${r.total} BOOKINGS   /   ${r.nights} NIGHTS`,
    `RECORDED LINEUPS   •   ${start} – ${end}`,
  );
}
function downloadCard(title: string, summary: string, caption: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 600;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fbf6ec";
  ctx.fillRect(0, 0, 1080, 600);
  ctx.fillStyle = "#f3c44c";
  ctx.fillRect(24, 24, 1032, 116);
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, 1032, 552);
  ctx.fillStyle = "#1a1714";
  ctx.font = "bold 38px monospace";
  ctx.fillText("THE CELLAR INDEX    ★    NYC", 65, 98);
  ctx.font = "bold 84px Georgia";
  ctx.fillText(title, 65, 270, 950);
  ctx.setLineDash([10, 8]);
  ctx.strokeRect(24, 330, 1032, 1);
  ctx.font = "bold 44px monospace";
  ctx.fillText(summary, 65, 435, 950);
  ctx.font = "28px monospace";
  ctx.fillText(caption, 65, 530, 950);
  const a = document.createElement("a");
  a.href = canvas.toDataURL();
  a.download = "cellar-index.png";
  a.click();
}
export function ComicStats({ id }: { id: string }) {
  const query = useArchive();
  const end = today(),
    start = query.data?.length ? day(query.data[0].date) : end;
  const stats = useMemo(
    () => summarize(query.data ?? [], start, end),
    [query.data, start, end],
  );
  const r = stats.rows.find((x) => x.id === id);
  if (!r)
    return (
      <section className="min-w-0 mt-8">
        {query.data ? (
          <p className={statsUI.copy}>
            No past bookings recorded for this comic.
          </p>
        ) : (
          <Loading query={query} />
        )}
      </section>
    );
  const dates = new Map(counts(r.sets.map((s) => s.date)));
  const months = counts(r.sets.map((s) => s.date.slice(0, 7))).sort(
    ([a], [b]) => a.localeCompare(b),
  );
  const byDay = new Map(counts(r.sets.map((s) => days[weekday(day(s.date))])));
  const others = counts(
    r.sets.flatMap((s) => Object.keys(s.lineup).filter((k) => k !== id)),
  );
  const venues = counts(r.sets.map((s) => s.venue)),
    times = counts(r.sets.map((s) => s.time));
  const since = end - 364;
  const recordedWeeks = Math.min(365, end - start + 1) / 7;
  const recentNights = [...dates.keys()].filter((d) => day(d) >= since).length;
  const pace = recentNights / recordedWeeks;
  const frequency =
    pace >= 2
      ? "Regular"
      : pace >= 1
        ? "Frequent"
        : pace >= 7 / 30
          ? "Occasional"
          : recentNights > 1
            ? "Rare"
            : recentNights === 1
              ? "Single night"
              : "No recent listings";
  return (
    <section className="min-w-0 mt-10">
      <h2 className="mb-2.5 font-display text-5xl leading-[1.1]">
        Booking history
      </h2>
      <p className={statsUI.copy}>
        {iso(start)} – {iso(end)} · {note}
      </p>
      <StatTiles
        items={[
          ["Bookings", r.total],
          ["Nights", r.nights],
          ["Rank", "#" + r.rank],
          ["Best streak", r.streak + " nights"],
          ["Per night", (r.total / r.nights).toFixed(1)],
          ["Per week", r.weekly.toFixed(2)],
        ]}
      />
      <p className={statsUI.copy}>
        First listed {iso(r.first)} · Most recent {r.sets[r.total - 1].date} ·
        Most common booking day{" "}
        {counts(r.sets.map((s) => days[weekday(day(s.date))]))[0][0]} · Top time{" "}
        {times[0][0]} · Top room {venues[0][0]}
      </p>
      <article className={statsUI.card}>
        <h3 className={statsUI.heading}>Past 365 days · {frequency}</h3>
        <p className={statsUI.copy}>
          {recentNights} nights since {iso(Math.max(since, start))} ·{" "}
          {pace.toFixed(2)} nights per week
        </p>
        <small className={statsUI.copy}>
          Regular means at least twice a week, frequent at least weekly,
          occasional at least once per 30 days, and rare less than monthly.
        </small>
        <div className="max-h-[70vh] overflow-auto">
          <div className="grid min-w-[610px] grid-flow-col grid-rows-7 auto-cols-fr gap-[3px]">
            {Array.from({ length: 365 }, (_, i) => {
              const date = iso(since + i),
                n = dates.get(date) ?? 0;
              return (
                <span
                  key={date}
                  style={
                    i === 0 ? { gridRowStart: weekday(since) + 1 } : undefined
                  }
                  className="aspect-square rounded-[3px] bg-track data-[count=1]:bg-brand/40 data-[count=2]:bg-brand/65 data-[count=3]:bg-brand"
                  data-count={Math.min(3, n)}
                  title={date + " · " + n + " bookings"}
                />
              );
            })}
          </div>
        </div>
        <small className={statsUI.copy}>
          Monday at top · Empty days have no recorded bookings · Gold intensity
          increases from 1 to 3+ bookings
        </small>
      </article>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,290px),1fr))] gap-4">
        <Bars title="Monthly history" data={months} total={r.total} />
        <Bars
          title="Day of week"
          data={days.map((d) => [d, byDay.get(d) ?? 0])}
          total={r.total}
        />
        <Bars title="Venues" data={venues} total={r.total} />
        <Bars title="Showtimes" data={times} total={r.total} />
        <Panel title="Shared lineups">
          {others.length
            ? others.map(([k, n]) => (
                <div
                  className="my-3.5 flex flex-wrap justify-between gap-1 text-sm"
                  key={k}
                >
                  {link(k, stats.names.get(k)!)}
                  <span>
                    {n} · {Math.round((n / r.total) * 100)}%
                  </span>
                </div>
              ))
            : "No shared lineups recorded."}
        </Panel>
      </div>
      <div className={statsUI.controls}>
        <a className={statsUI.link} href="/stats">
          Full leaderboard
        </a>
        <a className={statsUI.link} href={`/stats?compare=${id}`}>
          Compare comic
        </a>
        <button
          className={statsUI.button}
          onClick={() => ticket(r, iso(start), iso(end))}
        >
          Download stats card
        </button>
      </div>
    </section>
  );
}
const metrics = {
  total: "Bookings",
  nights: "Nights",
  weekly: "Per week",
  growth: "Growth",
  peak: "One night",
  streak: "Night streak",
  weeks: "Week streak",
  weekend: "Fri + Sat",
  late: "Late shows",
  rooms: "Rooms in one night",
  months: "One month",
  gap: "Gap (days)",
};
type Metric = keyof typeof metrics;
const keys = Object.keys(metrics) as Metric[];
function value(r: Row, k: Metric) {
  const n = r[k];
  return n === null
    ? "—"
    : k === "weekly"
      ? n.toFixed(2)
      : k === "growth"
        ? n.toFixed(1) + "%"
        : n;
}
function Compare({ rows, initial }: { rows: Row[]; initial: string }) {
  const [a, setA] = useState(initial),
    [b, setB] = useState("");
  if (rows.length < 2)
    return (
      <p className={statsUI.copy}>
        Choose a wider period or another venue to compare two comics.
      </p>
    );
  const left = rows.find((r) => r.id === a) ?? rows[0],
    right =
      rows.find((r) => r.id === b && r !== left) ??
      rows.find((r) => r !== left)!;
  const options = [...rows].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <article className={statsUI.card}>
      <div className={statsUI.controls}>
        {[left, right].map((r, i) => (
          <StatsSelect
            key={i}
            aria-label={"Comic " + (i + 1)}
            value={r.id}
            onChange={(e) => (i ? setB : setA)(e.currentTarget.value)}
          >
            {options.map((o) => (
              <option disabled={!!i && o === left} key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </StatsSelect>
        ))}
      </div>
      <h3 className={statsUI.heading}>
        {left.sets.filter((s) => right.id in s.lineup).length} shared bookings
      </h3>
      <StatsTable>
        <thead>
          <tr>
            <th>Metric</th>
            <th>{link(left.id, left.name)}</th>
            <th>{link(right.id, right.name)}</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => (
            <tr key={k}>
              <td>{metrics[k]}</td>
              <td>{value(left, k)}</td>
              <td>{value(right, k)}</td>
            </tr>
          ))}
        </tbody>
      </StatsTable>
    </article>
  );
}
function Archive({ shows }: { shows: Show[] }) {
  const [date, setDate] = useState(shows[shows.length - 1].date);
  const [anniversary, setAnniversary] = useState(false);
  const selected = shows.filter((s) =>
    anniversary
      ? s.date.slice(5) === iso(today()).slice(5) && s.date !== iso(today())
      : s.date === date,
  );
  return (
    <article className={statsUI.card}>
      <div className={statsUI.controls}>
        <input
          className={statsUI.input}
          aria-label="Archive date"
          type="date"
          min={shows[0].date}
          max={shows[shows.length - 1].date}
          value={date}
          onInput={(e) => {
            setDate(e.currentTarget.value);
            setAnniversary(false);
          }}
        />
        <button
          className={statsUI.button}
          aria-pressed={anniversary}
          onClick={() => setAnniversary(!anniversary)}
        >
          On this day in past years
        </button>
      </div>
      {!selected.length && (
        <p className={statsUI.copy}>
          No lineups recorded for this date in this venue selection.
        </p>
      )}
      {selected.map((s, i) => (
        <div key={i} className="py-3 border-t border-line">
          <h3 className={statsUI.heading}>
            {s.date} · {s.time} · {s.venue}
          </h3>
          <div className={statsUI.controls}>
            {Object.entries(s.lineup).map(([id, name]) => link(id, name))}
          </div>
        </div>
      ))}
    </article>
  );
}
type Stats = ReturnType<typeof summarize>;
function Network({ stats }: { stats: Stats }) {
  const [id, setId] = useState("");
  const center = stats.rows.find((r) => r.id === id) ?? stats.rows[0];
  const neighbors = counts(
    center.sets.flatMap((s) =>
      Object.keys(s.lineup).filter((k) => k !== center.id),
    ),
  ).slice(0, 10);
  return (
    <article className={statsUI.card}>
      <h3 className={statsUI.heading}>Shared lineups</h3>
      <StatsSelect
        aria-label="Network center"
        value={center.id}
        onChange={(e) => setId(e.currentTarget.value)}
      >
        {stats.rows.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </StatsSelect>
      <p className={statsUI.copy}>
        Pick a comic to explore their ten most frequent pairings. Larger circles
        mean more bookings. Thicker lines mean more shared shows.
      </p>
      {!neighbors.length ? (
        "No pairings recorded."
      ) : (
        <svg viewBox="0 0 640 460" className="mx-auto max-w-3xl w-full">
          {neighbors.map(([k, n], i) => {
            const angle = (i * Math.PI * 2) / neighbors.length;
            const x = 320 + Math.cos(angle) * 205,
              y = 220 + Math.sin(angle) * 170;
            const r = stats.rows.find((r) => r.id === k)!;
            return (
              <g
                key={k}
                role="button"
                tabIndex={0}
                aria-label={r.name + " " + n}
                onClick={() => setId(k)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setId(k);
                }}
                className="cursor-pointer"
              >
                <line
                  x1={320}
                  y1={220}
                  x2={x}
                  y2={y}
                  stroke="currentColor"
                  strokeWidth={1 + (8 * n) / neighbors[0][1]}
                  opacity=".35"
                />
                <circle
                  cx={x}
                  cy={y}
                  r={15 + 13 * Math.sqrt(r.total / stats.rows[0].total)}
                  className="fill-brand"
                  stroke="currentColor"
                />
                <text x={x} y={y + 5} textAnchor="middle">
                  {n}
                </text>
                <text
                  x={x}
                  y={y + 44}
                  textAnchor="middle"
                  fill="currentColor"
                  fontSize={14}
                >
                  {r.name}
                </text>
              </g>
            );
          })}
          <circle cx={320} cy={220} r={38} className="fill-brand" />
          <text x={320} y={226} textAnchor="middle">
            {center.total}
          </text>
          <text x={320} y={280} fill="currentColor" textAnchor="middle">
            {center.name}
          </text>
        </svg>
      )}
    </article>
  );
}
function Breakdown({
  shows,
  title,
  group,
}: {
  shows: Show[];
  title: string;
  group: (s: Show) => string;
}) {
  const buckets = new Map<
    string,
    {
      shows: number;
      bookings: number;
      comics: Set<string>;
      lineups: Set<string>;
    }
  >();
  for (const show of shows) {
    const key = group(show);
    const bucket = buckets.get(key) ?? {
      shows: 0,
      bookings: 0,
      comics: new Set<string>(),
      lineups: new Set<string>(),
    };
    const ids = Object.keys(show.lineup).sort();
    bucket.shows++;
    bucket.bookings += ids.length;
    ids.forEach((id) => bucket.comics.add(id));
    bucket.lineups.add(ids.join("|"));
    buckets.set(key, bucket);
  }
  return (
    <article className={statsUI.card}>
      <h3 className={statsUI.heading}>{title}</h3>
      <StatsTable>
        <thead>
          <tr>
            <th>Group</th>
            <th>Shows</th>
            <th>Comics</th>
            <th>Per show</th>
            <th>Distinct lineups</th>
          </tr>
        </thead>
        <tbody>
          {[...buckets]
            .sort(([, a], [, b]) => b.comics.size - a.comics.size)
            .map(([k, v]) => (
              <tr key={k}>
                <td>{k}</td>
                <td>{v.shows}</td>
                <td>{v.comics.size}</td>
                <td>{(v.bookings / v.shows).toFixed(1)}</td>
                <td>{v.lineups.size}</td>
              </tr>
            ))}
        </tbody>
      </StatsTable>
    </article>
  );
}
function Records({ stats }: { stats: Stats }) {
  const busy = counts(stats.shows.map((s) => s.date))[0];
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,290px),1fr))] gap-4">
        {(
          [
            "total",
            "peak",
            "months",
            "streak",
            "weeks",
            "rooms",
            "gap",
          ] as Metric[]
        ).map((k) => {
          const max = Math.max(...stats.rows.map((r) => r[k] ?? 0));
          return (
            max > 0 && (
              <Panel key={k} title={`${metrics[k]} · ${max}`}>
                <div className={statsUI.controls}>
                  {stats.rows
                    .filter((r) => r[k] === max)
                    .map((r) => link(r.id, r.name))}
                </div>
              </Panel>
            )
          );
        })}
        <Panel title="Busiest date">
          {busy[0]} · {busy[1]} shows
        </Panel>
        <Panel title="Top pairings">
          {stats.pairs.length
            ? stats.pairs.slice(0, 20).map(([key, n]) => {
                const [a, b] = key.split("|");
                return (
                  <p className={statsUI.copy} key={key}>
                    {link(a, stats.names.get(a)!)} +{" "}
                    {link(b, stats.names.get(b)!)} · {n}
                  </p>
                );
              })
            : "No shared lineups."}
        </Panel>
      </div>
      <Breakdown
        shows={stats.shows}
        title="By weekday"
        group={(s) => days[weekday(day(s.date))]}
      />
      <Breakdown shows={stats.shows} title="By venue" group={(s) => s.venue} />
      <Breakdown
        shows={stats.shows}
        title="By showtime"
        group={(s) => s.time}
      />
    </>
  );
}
function Board({
  stats,
  start,
  end,
}: {
  stats: Stats;
  start: number;
  end: number;
}) {
  const [metric, setMetric] = useState<Metric>("total"),
    [asc, setAsc] = useState(false),
    [search, setSearch] = useState(""),
    [group, setGroup] = useState("All comics");
  const ranked = stats.rows
    .filter(
      (r) =>
        (metric !== "growth" || r.growth !== null) &&
        (group === "All comics" ||
          (group === "First listed in period"
            ? r.first >= start
            : r.lifetime >= 5)),
    )
    .sort((a, b) => ((a[metric] ?? 0) - (b[metric] ?? 0)) * (asc ? 1 : -1));
  let rank = 0;
  const list = ranked
    .map((r, i) => {
      if (!i || r[metric] !== ranked[i - 1][metric]) rank = i + 1;
      return { r, rank };
    })
    .filter(({ r }) =>
      r.name.toLowerCase().includes(search.toLowerCase().trim()),
    );
  return (
    <article className={statsUI.card}>
      <div className={statsUI.controls}>
        <input
          className={statsUI.input}
          type="search"
          placeholder="Find a comic"
          aria-label="Find a comic"
          value={search}
          onInput={(e) => setSearch(e.currentTarget.value)}
        />
        <StatsSelect
          aria-label="Ranking"
          value={metric}
          onChange={(e) => {
            setMetric(e.currentTarget.value as Metric);
            setAsc(false);
          }}
        >
          {keys.map((k) => (
            <option value={k} key={k}>
              {metrics[k]}
            </option>
          ))}
        </StatsSelect>
        <StatsSelect
          aria-label="Cohort"
          value={group}
          onChange={(e) => setGroup(e.currentTarget.value)}
        >
          {[
            "All comics",
            "First listed in period",
            "5+ historical bookings",
          ].map((g) => (
            <option key={g}>{g}</option>
          ))}
        </StatsSelect>
        <button
          className={statsUI.button}
          onClick={() => {
            setGroup("5+ historical bookings");
            setMetric("total");
            setAsc(true);
          }}
        >
          Hardest to catch
        </button>
      </div>
      <p className={statsUI.copy}>
        Growth compares the preceding {end - start + 1} days, with at least five
        prior bookings and archive coverage back to the start of that period.
        Late shows start from 10 PM to before 4 AM. Hardest to catch ranks the
        fewest bookings among comics with five or more recorded bookings through
        the selected end date. Nights use calendar dates.
      </p>
      {!list.length ? (
        <p className={statsUI.copy}>
          No matching comics. Try another ranking or period.
        </p>
      ) : (
        <StatsTable>
          <thead>
            <tr>
              <th>#</th>
              <th>Comic</th>
              {keys.map((k) => (
                <th
                  key={k}
                  aria-sort={
                    metric === k
                      ? asc
                        ? "ascending"
                        : "descending"
                      : undefined
                  }
                >
                  <button
                    className="cursor-pointer rounded-field text-sm font-semibold hover:bg-brand hover:text-brand-fg"
                    onClick={() => {
                      setAsc(metric === k ? !asc : false);
                      setMetric(k);
                    }}
                  >
                    {metrics[k]}
                    <span
                      className="inline-block w-[1.1em] align-baseline"
                      aria-hidden="true"
                    >
                      {metric === k ? (asc ? "↑" : "↓") : ""}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map(({ r, rank }) => (
              <tr key={r.id}>
                <td>{rank}</td>
                <td>{link(r.id, r.name)}</td>
                {keys.map((k) => (
                  <td key={k}>{value(r, k)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </StatsTable>
      )}
    </article>
  );
}
export default function Index() {
  const query = useArchive();
  const initial = new URLSearchParams(location.search).get("compare") ?? "";
  const [tab, setTab] = useState(initial ? "Compare" : "Leaderboard"),
    [venue, setVenue] = useState(""),
    [range, setRange] = useState(initial ? "All time" : "30 days");
  const [month, setMonth] = useState(iso(today()).slice(0, 7));
  const data = query.data;
  const now = today(),
    first = data?.length ? day(data[0].date) : now;
  const start =
    range === "All time" || tab === "Archive"
      ? first
      : range === "This year"
        ? day(iso(now).slice(0, 4) + "-01-01")
        : range === "Monthly report"
          ? day(month + "-01")
          : now - parseInt(range) + 1;
  const end =
    range === "Monthly report" && tab !== "Archive"
      ? Math.min(
          now,
          Date.UTC(+month.slice(0, 4), +month.slice(5), 1) / 86400000 - 1,
        )
      : now;
  const stats = useMemo(
    () => summarize(data ?? [], start, end, venue),
    [data, start, end, venue],
  );
  const { rows, shows } = stats;
  const mover = rows
    .filter((r) => (r.growth ?? 0) > 0)
    .sort((a, b) => b.growth! - a.growth!)[0];
  return (
    <div className="min-w-0 mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Comedy Cellar · New York"
        title="The Cellar Index"
        subline={note}
      />
      <a className={`${statsUI.link} inline-block mt-3`} href="/availability">
        Availability history →
      </a>
      {!data?.length ? (
        <Loading query={query} />
      ) : (
        <>
          <div className={statsUI.controls}>
            {["Leaderboard", "Records", "Compare", "Network", "Archive"].map(
              (t) => (
                <button
                  className={statsUI.button}
                  aria-pressed={tab === t}
                  key={t}
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ),
            )}
          </div>
          <div className={statsUI.controls}>
            {tab !== "Archive" && (
              <>
                <StatsSelect
                  value={range}
                  aria-label="Period"
                  onChange={(e) => setRange(e.currentTarget.value)}
                >
                  {[
                    "7 days",
                    "30 days",
                    "90 days",
                    "This year",
                    "All time",
                    "Monthly report",
                  ].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </StatsSelect>
                {range === "Monthly report" && (
                  <input
                    className={statsUI.input}
                    type="month"
                    aria-label="Report month"
                    value={month}
                    min={iso(first).slice(0, 7)}
                    max={iso(now).slice(0, 7)}
                    onChange={(e) => {
                      if (
                        e.currentTarget.value &&
                        e.currentTarget.validity.valid
                      )
                        setMonth(e.currentTarget.value);
                    }}
                  />
                )}
              </>
            )}
            <StatsSelect
              aria-label="Venue"
              value={venue}
              onChange={(e) => setVenue(e.currentTarget.value)}
            >
              <option value="">All venues</option>
              {[...new Set(data.map((s) => s.venue))].sort().map((v) => (
                <option key={v}>{v}</option>
              ))}
            </StatsSelect>
            {tab !== "Archive" && range !== "All time" && (
              <small className={statsUI.copy}>
                Viewing {iso(start)} – {iso(end)}
              </small>
            )}
          </div>
          {!rows.length ? (
            <p className={statsUI.copy}>
              No lineups recorded for this selection.
            </p>
          ) : tab === "Archive" ? (
            <Archive key={venue} shows={shows} />
          ) : (
            <>
              <StatTiles
                items={[
                  ["Shows", shows.length],
                  ["Comics", rows.length],
                  ["Bookings", rows.reduce((s, r) => s + r.total, 0)],
                  ["First listed", rows.filter((r) => r.first >= start).length],
                ]}
              />
              {range === "Monthly report" && (
                <article className={statsUI.card}>
                  <h3 className={statsUI.heading}>{month} · Cellar report</h3>
                  <button
                    className={`${statsUI.button} mr-3`}
                    onClick={() =>
                      downloadCard(
                        month + " · " + (venue || "All venues"),
                        shows.length +
                          " SHOWS   /   " +
                          rows.length +
                          " COMICS",
                        "MOST BOOKED   •   " +
                          rows[0].name +
                          "   •   " +
                          rows[0].total +
                          " BOOKINGS",
                      )
                    }
                  >
                    Download report card
                  </button>
                  Most booked · {link(rows[0].id, rows[0].name)} (
                  {rows[0].total}){" "}
                  {mover && (
                    <>
                      {" "}
                      · Fastest growth · {link(mover.id, mover.name)} (+
                      {value(mover, "growth")})
                    </>
                  )}{" "}
                  {stats.pairs.length > 0 && (
                    <p className={statsUI.copy}>
                      Top pairing ·{" "}
                      {stats.pairs[0][0]
                        .split("|")
                        .map((id) => stats.names.get(id))
                        .join(" + ")}{" "}
                      ({stats.pairs[0][1]})
                    </p>
                  )}
                </article>
              )}
              {tab === "Leaderboard" ? (
                <Board stats={stats} start={start} end={end} />
              ) : tab === "Compare" ? (
                <Compare rows={rows} initial={initial} />
              ) : tab === "Network" ? (
                <Network stats={stats} />
              ) : (
                <Records stats={stats} />
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
