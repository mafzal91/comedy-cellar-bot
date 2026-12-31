import { useQuery } from "@tanstack/react-query";
import { useLocation } from "preact-iso";
import { PageHeader } from "../../components/ui/PageHeader";
import { histories, type Check } from "./history";
import "../Stats/stats.css";

const timeZone = "America/New_York";
const formatter = new Intl.DateTimeFormat("en-US", {
  timeZone,
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});
const stamp = (seconds: number) => formatter.format(seconds * 1000);
const seats = (n: number | null) =>
  n === null ? "Unknown" : n === 0 ? "Sold out" : n + " left";

function Timeline({
  history,
}: {
  history: ReturnType<typeof histories>[number];
}) {
  const { latest, timeline, firstFull, initiallyFull, reopenings } = history;
  const minutes = firstFull
    ? Math.floor((latest.startsAt - firstFull.observedAt) / 60)
    : 0;
  return (
    <article>
      <h3>{latest.label}</h3>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <strong className="font-display text-d-sm">
          {seats(latest.remaining)}
        </strong>
        <span className="text-sm">Last checked {stamp(latest.observedAt)}</span>
      </div>
      {firstFull && (
        <p>
          {initiallyFull
            ? "Already sold out at the first reported count"
            : "First observed sold out"}{" "}
          · {stamp(firstFull.observedAt)} · {Math.floor(minutes / 60)}h{" "}
          {minutes % 60}m before showtime
        </p>
      )}
      {reopenings > 0 && (
        <p>
          Seats became available again{" "}
          {reopenings === 1 ? "once" : reopenings + " times"}.
        </p>
      )}
      <details>
        <summary className="cursor-pointer font-bold py-2">
          View {timeline.length} {timeline.length === 1 ? "check" : "checks"}
        </summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Checked</th>
                <th>Availability</th>
                <th>Capacity</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              {[...timeline].reverse().map((c) => (
                <tr key={c.observedAt}>
                  <td>{stamp(c.observedAt)}</td>
                  <td>{seats(c.remaining)}</td>
                  <td>{c.capacity ?? "—"}</td>
                  <td>{c.event || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </article>
  );
}

export default function Availability() {
  const { query, route } = useLocation();
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone }).format(
    new Date(),
  );
  const date = query.date || today;
  const result = useQuery({
    queryKey: ["availability", date],
    queryFn: async ({ signal }) => {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/availability?date=${encodeURIComponent(date)}`,
        { signal, credentials: "omit" },
      );
      if (!res.ok) throw Error("Could not load availability");
      const data: { checks: Check[] } = await res.json();
      return histories(data.checks);
    },
    staleTime: 120000,
    retry: 1,
  });
  const rows = result.data ?? [];
  return (
    <div className="stats mx-auto max-w-4xl">
      <PageHeader
        eyebrow="The Cellar Index"
        title="Availability history"
        subline="See when shows were first observed sold out and when seats opened up again. All times are local to New York."
      />
      <div className="controls">
        <label>
          Show date{" "}
          <input
            type="date"
            value={date}
            onChange={(e) => {
              if (e.currentTarget.value)
                route("/availability?date=" + e.currentTarget.value);
            }}
          />
        </label>
        <a href={`/?date=${encodeURIComponent(date)}`}>Show listings</a>
        <a href="/stats">Comic stats</a>
      </div>
      <p>
        Scheduled checks stop at showtime. Counts can change between checks.
        Unknown means the venue supplied no usable count. Third-party ticket
        sales are excluded.
      </p>
      {result.isLoading ? (
        <p role="status">Loading seat counts…</p>
      ) : result.isError ? (
        <button onClick={() => result.refetch()}>
          Retry loading availability
        </button>
      ) : !rows.length ? (
        <p role="status">
          No checks recorded for this date. History starts with the first
          scheduled check for each show.
        </p>
      ) : (
        <>
          <div className="tiles">
            <div>
              <strong>{rows.length}</strong>Shows tracked
            </div>
            <div>
              <strong>{rows.filter((r) => r.firstFull).length}</strong>Seen sold
              out
            </div>
            <div>
              <strong>{rows.filter((r) => r.reopenings).length}</strong>Reopened
            </div>
          </div>
          {rows.map((history) => (
            <Timeline key={history.key} history={history} />
          ))}
        </>
      )}
    </div>
  );
}
