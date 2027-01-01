import { LineUp, Show } from "../../types";
import { normalizeShow } from "../Home/types";
import { VenueGuide, venueAddress } from "../Home/VenueGuide";
import { ShowExports } from "../Home/ShowExports";
import { useState } from "preact/hooks";
import { Avatar } from "../../components/ui/Avatar";
import { Eyebrow } from "../../components/ui/Eyebrow";
import { LineUpModal } from "./LineUpModal";

export const ShowDetails = (props: { show: Show; lineUp: LineUp }) => {
  const show = normalizeShow(props.show);
  const { roomName, description } = show;

  const dateTime = new Date(show.timestamp * 1000);

  const showInfo = [
    {
      label: "DATE",
      value: (
        <time dateTime={dateTime.toISOString()}>
          {dateTime.toLocaleString("en-US", {
            timeZone: "America/New_York",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            timeZoneName: "short",
          })}
        </time>
      ),
    },
    {
      label: "ROOM",
      value: roomName,
    },
  ];

  if (show.totalGuests >= 0) {
    showInfo.push({ label: "SEATS", value: `${show.totalGuests} / ${show.max}` });
  }

  return (
    <div>
      <Eyebrow>Your Show</Eyebrow>
      <h2 className="mt-1.5 font-display text-d-md leading-[0.95] text-text">
        {description}
      </h2>

      <dl className="mt-5 flex flex-col gap-3">
        {showInfo.map((info) => (
          <div
            key={info.label}
            className="flex gap-2.5 font-mono text-meta text-text"
          >
            <dt className="text-gold">{info.label}</dt>
            <dd>{info.value}</dd>
          </div>
        ))}
      </dl>

      <VenueGuide show={show} />
      <ShowExports
        show={show}
        lineUp={props.lineUp}
        address={venueAddress(show)}
      />
      {props.lineUp && <LineUpDetails lineUp={props.lineUp} />}
    </div>
  );
};

function LineUpDetails(props: { lineUp: LineUp }) {
  const { lineUp } = props;
  const [isOpen, setIsOpen] = useState(false);

  if (lineUp.acts.length === 0) return null;

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="View full lineup"
        className="group flex items-center gap-3 rounded-pill outline-none focus-visible:shadow-[3px_3px_0_var(--color-brand)]"
      >
        <span className="flex">
          {lineUp.acts.map((act) => (
            <span
              key={act.name}
              title={act.name}
              className="-mr-[7px] inline-flex"
            >
              <span className="sr-only">{act.name}</span>
              <Avatar name={act.name} img={act.img} size={30} />
            </span>
          ))}
        </span>
        <span className="font-mono text-meta uppercase tracking-wider text-muted group-hover:text-text">
          View lineup
        </span>
      </button>

      {isOpen && (
        <LineUpModal lineUp={lineUp} onClose={() => setIsOpen(false)} />
      )}
    </div>
  );
}
