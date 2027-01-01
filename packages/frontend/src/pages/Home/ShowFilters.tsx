import { defaults, type Filters } from "./filters";
import type { Show } from "../../types";
import { ChevronDownIcon } from "@heroicons/react/20/solid";
import type { ComponentChildren } from "preact";

const field =
  "min-w-0 w-full rounded-lg border-hair border-line bg-surface px-2.5 py-2 text-sm text-text";
function Choice({
  title,
  value,
  change,
  children,
}: {
  title: string;
  value: string | number;
  change: (value: string) => void;
  children: ComponentChildren;
}) {
  return (
    <label>
      {title}
      <span className="relative mt-1 block">
        <select
          className={`${field} appearance-none pr-8`}
          value={value}
          onChange={(e) => change(e.currentTarget.value)}
        >
          {children}
        </select>
        <ChevronDownIcon
          className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2"
          aria-hidden="true"
        />
      </span>
    </label>
  );
}

export function ShowFilters({
  shows,
  filters,
  onChange,
}: {
  shows: Show[];
  filters: Filters;
  onChange: (f: Filters) => void;
}) {
  const set = (fields: Partial<Filters>) => onChange({ ...filters, ...fields });
  const rooms = [
    ...new Set(
      [...shows.map((s) => s.roomName), filters.venue].filter(Boolean),
    ),
  ].sort();
  const max = Math.min(
    20,
    Math.max(4, filters.party, ...shows.map((s) => s.venueMax || 4)),
  );
  return (
    <fieldset className="mt-4 rounded-panel border-hair border-line bg-surface p-4 shadow-block-sm text-sm font-semibold">
      <legend className="sr-only">Filter shows</legend>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-d-sm leading-none">Filters</h3>
        <button
          type="button"
          className="underline underline-offset-4"
          onClick={() => onChange(defaults)}
        >
          Reset
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Choice
            title="Venue"
            value={filters.venue}
            change={(venue) => set({ venue })}
          >
            <option value="">All venues</option>
            {rooms.map((room) => (
              <option key={room}>{room}</option>
            ))}
          </Choice>
        </div>
        {(["after", "before"] as const).map((k) => (
          <label key={k} className="min-w-0">
            {k === "after" ? "From" : "Until"} (NY)
            <input
              type="time"
              className={`${field} mt-1 px-1`}
              value={filters[k]}
              onInput={(e) => set({ [k]: e.currentTarget.value })}
            />
          </label>
        ))}
        <Choice
          title="Party size"
          value={filters.party}
          change={(v) =>
            set({
              party: Number(v),
              ...(Number(v) ? { availability: "open" } : {}),
            })
          }
        >
          <option value="0">Any</option>
          {Array.from({ length: max }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </Choice>
        <Choice
          title="Availability"
          value={filters.availability}
          change={(availability) =>
            set({
              availability,
              ...(availability === "sold" ? { hideSoldOut: false } : {}),
              ...(availability && availability !== "open" ? { party: 0 } : {}),
            })
          }
        >
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="sold">Sold out</option>
          <option value="external">External</option>
          <option value="unknown">Unknown</option>
        </Choice>
      </div>
      <label className="mt-4 flex items-center gap-2">
        <input
          type="checkbox"
          className="size-4 accent-brand"
          checked={filters.hideSoldOut}
          onChange={(e) =>
            set({
              hideSoldOut: e.currentTarget.checked,
              ...(filters.availability === "sold" ? { availability: "" } : {}),
            })
          }
        />
        Hide sold-out shows
      </label>
      {filters.party > 0 && (
        <p className="mt-2 text-xs font-normal">
          Only shows with enough reported seats for your party are included.
        </p>
      )}
    </fieldset>
  );
}
