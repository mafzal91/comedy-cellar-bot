import {
  CheckIcon,
  ChevronDownIcon,
  PlusIcon,
} from "@heroicons/react/20/solid";
import clsx from "clsx";

export const MAX_COMPARE = 3;

const action =
  "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-field px-1.5 font-sans text-[12px] font-semibold transition-colors hover:text-text disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

export type CompareProps = {
  isComparing: boolean;
  /** True when the comparison is full and this show isn't in it. */
  compareDisabled: boolean;
  onCompare: () => void;
};

type ShowActionsProps = CompareProps & {
  showName: string;
  isLineUpLoading: boolean;
  isOpen: boolean;
  onToggle: () => void;
};

/** Ticket-stub footer shared by the relaxed and compact show cards. */
export function ShowActions({
  showName,
  isComparing,
  compareDisabled,
  onCompare,
  isLineUpLoading,
  isOpen,
  onToggle,
}: ShowActionsProps) {
  const CompareIcon = isComparing ? CheckIcon : PlusIcon;
  return (
    <div className="flex items-center justify-between gap-3 border-t-[1.5px] border-dashed border-line px-2">
      <button
        type="button"
        aria-pressed={isComparing}
        disabled={compareDisabled}
        title={
          compareDisabled
            ? `You can compare up to ${MAX_COMPARE} shows`
            : undefined
        }
        onClick={onCompare}
        className={clsx(
          action,
          isComparing ? "text-gold dark:text-brand" : "text-muted",
        )}
      >
        <CompareIcon aria-hidden="true" className="size-4" />
        {isComparing ? "Comparing" : "Compare"}
        <span className="sr-only"> {showName}</span>
      </button>
      <button
        type="button"
        aria-expanded={isOpen}
        disabled={isLineUpLoading}
        onClick={onToggle}
        className={clsx(action, "text-muted")}
      >
        {isOpen ? "Hide details" : "Lineup & directions"}
        <span className="sr-only"> for {showName}</span>
        <ChevronDownIcon
          aria-hidden="true"
          className={clsx(
            "size-4 transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>
    </div>
  );
}

/** Stays in view while scrolling the list; leaves room for the theme toggle. */
export function CompareTray({
  count,
  onClear,
  onView,
}: {
  count: number;
  onClear: () => void;
  onView: () => void;
}) {
  if (!count) return null;
  return (
    <div
      role="group"
      aria-label="Show comparison"
      className="sticky bottom-5 z-40 mr-14 flex items-center justify-between gap-2 rounded-card border-hair border-line bg-brand py-2 pl-4 pr-2 font-sans text-caption font-bold text-brand-fg shadow-block min-[1340px]:mr-0"
    >
      <span className="whitespace-nowrap">
        {count} of {MAX_COMPARE} selected
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onClear}
          className="cursor-pointer rounded-pill px-2.5 py-2 hover:underline focus-visible:outline-2 focus-visible:outline-ink"
        >
          Clear
        </button>
        <button
          type="button"
          disabled={count < 2}
          onClick={onView}
          className="cursor-pointer whitespace-nowrap rounded-pill bg-ink px-3.5 py-2 text-brand disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Compare →
        </button>
      </div>
    </div>
  );
}
