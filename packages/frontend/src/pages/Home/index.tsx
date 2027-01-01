import { LineUp, Show } from "../../types";
import { fetchLineUp, fetchShows } from "../../utils/api";

import { ComparePanel, Alternatives } from "./Compare";
import { VenueGuide } from "./VenueGuide";
import { Calendar } from "../../components/Calendar";
import { Event } from "../../components/Event";
import { EventLoader } from "../../components/EventLoader";
import { PageHeader } from "../../components/ui/PageHeader";
import { SegmentedToggle } from "../../components/ui/SegmentedToggle";
import { CompactLoader } from "./CompactLoader";
import { CompactRow, GRID } from "./CompactRow";
import { normalizeShow, type ViewMode } from "./types";
import { getToday } from "../../utils/date";
import { format } from "date-fns";
import { useEffect, useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { addDays, defaults, hasSeats, matches, weekendDates } from "./filters";
import { ShowFilters } from "./ShowFilters";
import { useQueries } from "@tanstack/react-query";

const VIEW_OPTIONS: { label: string; value: ViewMode }[] = [
  { label: "Relaxed", value: "relaxed" },
  { label: "Compact", value: "compact" },
];

const VIEW_MODE_STORAGE_KEY = "cc-view-mode";

function getInitialViewMode(): ViewMode {
  if (typeof window === "undefined") {
    return "relaxed";
  }

  const stored = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
  if (stored === "relaxed" || stored === "compact") {
    return stored;
  }

  return "relaxed";
}

function formatEyebrowDate(date: string): string {
  const [year, month, day] = date.split("-").map((part) => parseInt(part, 10));
  if (!year || !month || !day) return "";
  return format(new Date(year, month - 1, day), "EEEE · MMMM d, yyyy");
}

export default function Home() {
  const { query, route } = useLocation();
  const [mode, setMode] = useState<ViewMode>(() => getInitialViewMode());
  const [openShows, setOpenShows] = useState<Record<string, boolean>>({});

  const toggleShow = (timestamp: string) => {
    setOpenShows((prev) => ({ ...prev, [timestamp]: !prev[timestamp] }));
  };

  const handleModeChange = (next: ViewMode) => {
    setMode(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, next);
    }
  };

  useEffect(() => {
    // I shouldn't have to check pathname here bc the home component should unmount when the path changes but its not and IDK why
    if (window.location.pathname === "/" && !query.date) {
      const today = getToday();
      route(`?date=${today}`, true);
    }
  }, [query.date, route]);

  const [selected, setSelected] = useState<number[]>([]);
  useEffect(() => setSelected([]), [query.date, query.range]);
  const remove = (id: number) =>
    setSelected((ids) => ids.filter((other) => other !== id));
  const [filters, setFilters] = useState(defaults);
  const today = getToday();
  const tomorrow = addDays(today, 1);
  const weekend = weekendDates(today);
  const isWeekend = query.range === "weekend";
  const dates = isWeekend ? weekend : query.date ? [query.date] : [];
  const results = useQueries({
    queries: dates.map((date) => ({
      queryKey: ["shows", date],
      queryFn: async (): Promise<Show[]> => (await fetchShows({ date })).shows,
      refetchOnWindowFocus: false,
      retry: false,
    })),
  });
  const lineupResults = useQueries({
    queries: dates.map((date) => ({
      queryKey: ["lineUps", date],
      queryFn: async (): Promise<LineUp[]> =>
        (await fetchLineUp({ date })).lineUps,
      refetchOnWindowFocus: false,
      retry: false,
    })),
  });
  if (!query.date) return null;
  const handleDateChange = (date: string) => route(`?date=${date}`);
  const loading = results.some((r) => r.isLoading);
  const lineUps: LineUp[] = lineupResults.flatMap((r) => r.data ?? []);
  const findLineUp = (timestamp: number) =>
    lineUps.find((l) => l.timestamp === timestamp);
  const groups = results.map((r, i) => ({
    date: dates[i],
    shows: (r.data ?? []).map<Show>(normalizeShow),
    error: r.isError,
    loading: lineupResults[i].isLoading,
  }));
  const allShows: Show[] = groups.flatMap((g) => g.shows);
  const now = Date.now();
  const visible = groups.map((g) => ({
    ...g,
    shows: g.shows.filter((show) => matches(show, filters, now)),
  }));
  const shows = visible.flatMap((g) => g.shows);
  const showCount = shows.length;
  const roomCount = new Set(shows.map((s) => s.roomId)).size;
  const availableCount = shows.filter((s) => hasSeats(s, now)).length;
  const Card = mode === "relaxed" ? Event : CompactRow;

  const subline = loading ? (
    "Loading shows…"
  ) : (
    <>
      {showCount} {showCount === 1 ? "show" : "shows"} across {roomCount}{" "}
      {roomCount === 1 ? "room" : "rooms"} —{" "}
      <span className="font-bold text-success">
        {availableCount} with confirmed availability
      </span>
    </>
  );

  return (
    <div className="mx-auto w-full max-w-[1180px] bg-bg text-text">
      <PageHeader
        eyebrow={
          isWeekend
            ? "Friday – Sunday · New York"
            : formatEyebrowDate(query.date)
        }
        title={
          isWeekend
            ? "This Weekend at the Cellar"
            : query.date === today
              ? "Tonight at the Cellar"
              : "Shows at the Cellar"
        }
        subline={subline}
      />

      <div className="mt-4 flex flex-wrap gap-2">
        {[
          ["Tonight", today],
          ["Tomorrow", tomorrow],
          ["This Weekend", weekend[0]],
        ].map(([label, date]) => {
          const range = label === "This Weekend";
          return (
            <button
              type="button"
              key={label}
              className="rounded-pill border-hair border-line bg-surface px-3 py-2 text-sm font-semibold hover:bg-track aria-pressed:bg-brand aria-pressed:text-brand-fg"
              aria-pressed={
                range ? isWeekend : !isWeekend && date === query.date
              }
              onClick={() =>
                range
                  ? route(`?date=${date}&range=weekend`)
                  : handleDateChange(date)
              }
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className="mt-7 grid grid-cols-1 items-start gap-8 md:grid-cols-[288px_1fr]">
        {/* Calendar */}
        <aside>
          <Calendar
            key={dates[0]}
            value={dates[0]}
            onChange={handleDateChange}
          />
          <ShowFilters
            filters={filters}
            onChange={setFilters}
            shows={allShows}
          />
          <a
            className="mt-3 inline-block font-bold underline decoration-brand underline-offset-4"
            href={`/availability?date=${encodeURIComponent(query.date || getToday())}`}
          >
            Availability history →
          </a>
        </aside>

        {/* Shows list */}
        <section className="min-w-0">
          <div id="compare" className="scroll-mt-4">
            <ComparePanel
              shows={allShows.filter((s) => selected.includes(s.id))}
              lineups={lineUps}
              onRemove={remove}
            />
          </div>
          <div className="mb-[18px] flex items-end justify-between gap-4">
            <h2 className="font-display text-d-sm tracking-cap text-text">
              Upcoming Shows
            </h2>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-meta uppercase tracking-wide text-faint">
                View
              </span>
              <SegmentedToggle<ViewMode>
                options={VIEW_OPTIONS}
                value={mode}
                onChange={handleModeChange}
              />
            </div>
          </div>

          {loading ? (
            mode === "relaxed" ? (
              <Loader />
            ) : (
              <CompactLoader />
            )
          ) : (
            visible.map((group) => (
              <div key={group.date} className="mb-6">
                {isWeekend && (
                  <h3 className="mb-3 font-bold">
                    {formatEyebrowDate(group.date)}
                  </h3>
                )}
                {group.error ? (
                  <p role="alert">
                    Could not load shows.{" "}
                    <button
                      className="underline"
                      onClick={() =>
                        results[dates.indexOf(group.date)].refetch()
                      }
                    >
                      Try again
                    </button>
                  </p>
                ) : group.shows.length ? (
                  <>
                    {mode === "compact" && (
                      <div
                        className={`grid ${GRID} items-center px-[8px] pb-2 pr-3.5`}
                      >
                        <span />
                        <span className="font-mono text-meta uppercase tracking-wide text-faint">
                          Show
                        </span>
                        <span className="hidden font-mono text-meta uppercase tracking-wide text-faint sm:block">
                          Seats
                        </span>
                        <span className="hidden justify-self-center font-mono text-meta uppercase tracking-wide text-faint sm:block">
                          Status
                        </span>
                        <span />
                        <span />
                      </div>
                    )}
                    <ol
                      className={
                        mode === "relaxed"
                          ? "flex flex-col gap-[15px]"
                          : "flex flex-col gap-[9px]"
                      }
                    >
                      {group.shows.map((show) => (
                        <li key={show.id} data-timestamp={show.timestamp}>
                          <Card
                            show={show}
                            lineUp={
                              findLineUp(show.timestamp) ?? {
                                reservationUrl: "",
                                timestamp: 0,
                                acts: [],
                              }
                            }
                            isLineUpLoading={group.loading}
                            isOpen={!!openShows[String(show.timestamp)]}
                            onToggle={() => toggleShow(String(show.timestamp))}
                          />
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2 pt-2 text-sm">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selected.includes(show.id)}
                                disabled={
                                  selected.length >= 3 &&
                                  !selected.includes(show.id)
                                }
                                onChange={(e) =>
                                  e.currentTarget.checked
                                    ? setSelected((ids) => [...ids, show.id])
                                    : remove(show.id)
                                }
                              />
                              Compare
                              <span className="sr-only"> {show.showName}</span>
                            </label>
                            {selected.includes(show.id) &&
                              selected.length >= 2 && (
                                <button
                                  type="button"
                                  className="underline font-bold"
                                  onClick={() =>
                                    document
                                      .getElementById("compare")
                                      ?.scrollIntoView()
                                  }
                                >
                                  View comparison
                                </button>
                              )}
                            <button
                              type="button"
                              className="font-semibold underline decoration-brand underline-offset-4"
                              aria-expanded={
                                !!openShows[String(show.timestamp)]
                              }
                              onClick={() => toggleShow(String(show.timestamp))}
                            >
                              {openShows[String(show.timestamp)]
                                ? "Hide details"
                                : "Lineup, calendar & directions"}
                            </button>
                          </div>
                          {openShows[String(show.timestamp)] && (
                            <div className="p-2">
                              <VenueGuide show={show} />
                            </div>
                          )}
                          <Alternatives
                            show={show}
                            shows={allShows}
                            lineups={lineUps}
                            party={filters.party}
                          />
                        </li>
                      ))}
                    </ol>
                  </>
                ) : (
                  <div className="rounded-card border-hair border-line bg-surface p-6 text-center shadow-block">
                    {groups.find((g) => g.date === group.date)?.shows.length ? (
                      <>
                        <p>No shows match these filters.</p>
                        <button
                          type="button"
                          className="mt-2 font-bold underline"
                          onClick={() => setFilters(defaults)}
                        >
                          Clear filters
                        </button>
                      </>
                    ) : (
                      <p>No shows listed for this date.</p>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}

function Loader() {
  return (
    <ol className="flex flex-col gap-[15px]">
      {new Array(8).fill(0).map((_, index) => (
        <li key={index}>
          <EventLoader />
        </li>
      ))}
    </ol>
  );
}
