import type { ComponentChildren, JSX } from "preact";
import { ChevronDownIcon } from "@heroicons/react/20/solid";

const field =
  "max-w-full rounded-field border border-line bg-surface py-2 pl-3.5 text-sm font-semibold";

export const statsUI = {
  card: "my-3 min-w-0 rounded-panel border border-line bg-surface p-[clamp(0.8rem,2vw,1.5rem)] shadow-block",
  heading: "mb-2.5 font-display text-[2rem] leading-[1.1]",
  copy: "my-2.5 text-sm leading-relaxed",
  link: "font-bold underline decoration-brand underline-offset-3 hover:bg-brand hover:text-brand-fg",
  controls: "my-4 flex flex-wrap items-center gap-2.5",
  input: `${field} pr-3.5`,
  button: `${field} cursor-pointer pr-3.5 hover:bg-brand hover:text-brand-fg aria-pressed:bg-brand aria-pressed:text-brand-fg aria-pressed:shadow-block-sm`,
};

export function StatsSelect(props: JSX.IntrinsicElements["select"]) {
  return (
    <span className="relative inline-flex min-w-0 max-w-full">
      <select
        {...props}
        className={`${field} min-w-0 cursor-pointer appearance-none pr-10 forced-colors:appearance-auto`}
      />
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 forced-colors:hidden"
      />
    </span>
  );
}

export function StatTiles({ items }: { items: [string, string | number][] }) {
  return (
    <div className="my-6 grid grid-cols-[repeat(auto-fit,minmax(min(130px,45%),1fr))] rounded-panel border border-brand-fg bg-brand text-brand-fg shadow-block">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="p-4 text-center font-mono text-[0.8rem] font-bold uppercase"
        >
          <strong className="block font-display text-[2.5rem] font-normal leading-[1.1]">
            {value}
          </strong>
          {label}
        </div>
      ))}
    </div>
  );
}

// Keep the header and second column visible as the table scrolls.
export function StatsTable({ children }: { children: ComponentChildren }) {
  return (
    <div className="max-h-[70vh] overflow-auto">
      <table
        className="w-full border-separate border-spacing-0 text-right whitespace-nowrap tabular-nums
        [&_tr>*]:border-b [&_tr>*]:border-track [&_tr>*]:px-2.5 [&_tr>*]:py-3.5
        [&_th]:sticky [&_th]:top-0 [&_th]:z-1 [&_th]:bg-surface
        [&_tr>:nth-child(2)]:sticky [&_tr>:nth-child(2)]:left-0 [&_tr>:nth-child(2)]:bg-surface [&_tr>:nth-child(2)]:text-left
        [&_th:nth-child(2)]:z-2 [&_tr:hover_td]:bg-track"
      >
        {children}
      </table>
    </div>
  );
}
