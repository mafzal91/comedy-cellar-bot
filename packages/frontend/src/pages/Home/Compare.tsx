import { ChevronDownIcon } from "@heroicons/react/20/solid";
import type { ComponentChildren } from "preact";
import { Link } from "../../components/Link";
import type { LineUp, Show } from "../../types";
import { alternativesFor, lineupNames } from "./compareShows";
import { getReserveAction } from "./types";

type Options = { shows: Show[]; lineups: LineUp[] };

const localTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function showTime(show: Show) {
  return localTime.format(show.timestamp * 1000);
}

function availability(show: Show) {
  if (show.timestamp <= Date.now() / 1000) return "Ended";
  if (show.soldout) return "Sold out";
  if (show.forwardUrl) return "Partner tickets";
  if (show.available < 0) return "Seat count unknown";
  return show.available === 1 ? "1 seat left" : `${show.available} seats left`;
}

function Booking({ show }: { show: Show }) {
  if (show.soldout || show.timestamp <= Date.now() / 1000) return null;
  const { external, reserveHref } = getReserveAction(show);
  return (
    <Link
      href={reserveHref}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer noopener" : undefined}
      variant="plain"
      className="inline-flex shrink-0 rounded-pill bg-solid px-3 py-2 text-caption font-bold text-solid-fg hover:bg-brand hover:text-brand-fg"
    >
      {external
        ? "Get tickets ↗"
        : show.available < 0
          ? "Check seats →"
          : "Reserve →"}
    </Link>
  );
}

export function ComparePanel({
  shows,
  lineups,
  onRemove,
}: Options & { onRemove: (id: number) => void }) {
  if (!shows.length) return null;
  const names = shows.map((show) => lineupNames(show, lineups));
  const shared = new Set(
    names.flatMap((acts, i) =>
      [...acts].filter((name) =>
        names.slice(i + 1).some((other) => other.has(name)),
      ),
    ),
  );
  const rows: [string, ComponentChildren[]][] = [
    ["Time (ET)", shows.map(showTime)],
    ["Venue", shows.map((show) => show.roomName)],
    [
      "Cover",
      shows.map((show) =>
        Number.isFinite(show.cover) ? `$${show.cover}` : "Unlisted",
      ),
    ],
    ["Seats", shows.map(availability)],
    [
      "Lineup",
      names.map((acts) =>
        acts.size
          ? [...acts].map((name) => (
              <div
                key={name}
                className={
                  shared.has(name)
                    ? "font-bold underline decoration-brand decoration-2 underline-offset-2"
                    : ""
                }
              >
                {name}
              </div>
            ))
          : "To be announced",
      ),
    ],
    ["Booking", shows.map((show) => <Booking key={show.id} show={show} />)],
  ];
  return (
    <section
      aria-label="Compare shows"
      className="mb-5 min-w-0 overflow-hidden rounded-card border-hair border-line bg-surface shadow-block"
    >
      <div className="flex items-center justify-between gap-3 bg-brand px-4 py-3 text-brand-fg">
        <h3 className="font-display text-d-sm leading-none">Compare shows</h3>
        <span className="font-mono text-meta" aria-live="polite">
          {shows.length} / 3
        </span>
      </div>
      {shows.length === 1 ? (
        <div className="flex items-center justify-between gap-3 p-4 text-caption">
          <p>
            <b>{shows[0].showName}</b> · {showTime(shows[0])} ET
            <br />
            Select another show to compare.
          </p>
          <button
            type="button"
            className="font-bold underline"
            onClick={() => onRemove(shows[0].id)}
          >
            Remove
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table
            className="w-full table-fixed text-left text-caption"
            style={{ minWidth: 90 + 166 * shows.length }}
          >
            <caption className="sr-only">
              Selected shows in New York time
            </caption>
            <thead>
              <tr>
                <th scope="col" className="w-[90px] p-3 font-mono text-meta">
                  SHOW
                </th>
                {shows.map((show) => (
                  <th scope="col" key={show.id} className="p-3 align-top">
                    {show.showName}
                    <button
                      type="button"
                      className="block text-xs font-medium underline"
                      aria-label={`Remove ${show.showName} ${showTime(show)}`}
                      onClick={() => onRemove(show.id)}
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, cells]) => (
                <tr key={label} className="border-t border-track">
                  <th scope="row" className="p-3 align-top">
                    {label}
                  </th>
                  {cells.map((cell, i) => (
                    <td className="p-3 align-top" key={shows[i].id}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {shared.size > 0 && (
        <p className="px-4 pb-3 text-xs">
          Underlined comics appear in multiple selected shows.
        </p>
      )}
    </section>
  );
}

export function Alternatives({
  show,
  shows,
  lineups,
  party,
}: Options & { show: Show; party: number }) {
  if (!show.soldout || show.timestamp <= Date.now() / 1000) return null;
  const matches = alternativesFor(
    show,
    shows,
    lineups,
    party,
    Date.now() / 1000,
  );
  return (
    <details className="group/alternatives border-t-[1.5px] border-dashed border-line text-caption">
      <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-3 px-3.5 font-sans text-[12px] font-semibold text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
        Other shows to try
        <ChevronDownIcon
          aria-hidden="true"
          className="size-4 transition-transform group-open/alternatives:rotate-180"
        />
      </summary>
      {!matches.length ? (
        <p className="border-t border-track bg-bg px-3.5 py-3">
          No matching alternatives in these listings. Try another date.
        </p>
      ) : (
        <ul className="divide-y divide-track border-t border-track bg-bg px-3.5">
          {matches.map(({ show: option, shared }) => (
            <li
              key={option.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3"
            >
              <div className="min-w-0 flex-1 basis-[190px]">
                <b>{showTime(option)} ET</b>
                <p>
                  {option.showName} · {availability(option)}
                </p>
                {!!shared.length && (
                  <p className="text-xs">Also featuring {shared.join(", ")}</p>
                )}
              </div>
              <Booking show={option} />
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
