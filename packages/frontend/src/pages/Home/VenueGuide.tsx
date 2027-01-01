import type { Show } from "../../types";

// Entrance addresses and confirmation guidance: https://www.comedycellar.com/contact-us/
const officialGuide = "https://www.comedycellar.com/contact-us/";
const macDougalAddress = "117 MacDougal St, New York, NY 10012";
const westThirdAddress = "130 W 3rd St, New York, NY 10012";

/** Resolve known room names only; room IDs are local database identifiers. */
export function venueAddress(show: Show): string | undefined {
  const room = (show.roomName ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

  if (
    ["macdougal", "macdougalst", "macdougalstreet", "comedycellar"].includes(room)
  ) {
    return macDougalAddress;
  }

  if (
    [
      "villageunderground",
      "thevillageunderground",
      "fatblackpussycat",
      "fatblackpussycatbar",
      "fatblackpussycatlounge",
      "thefatblackpussycat",
      "thefatblackpussycatbar",
      "thefatblackpussycatlounge",
    ].includes(room)
  ) {
    return westThirdAddress;
  }

  return undefined;
}

export function VenueGuide({ show }: { show: Show }) {
  const address = venueAddress(show);

  return (
    <details
      className="rounded-field border-hair border-line bg-surface px-3 py-2 font-sans text-caption text-text"
      onClick={(event) => event.stopPropagation()}
    >
      <summary className="cursor-pointer rounded-field font-mono text-meta uppercase tracking-wider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        Venue & entrance guide
      </summary>
      <div className="mt-3 space-y-2">
        {address ? (
          <>
            <p className="font-semibold">{show.roomName}</p>
            <p>{address}</p>
            <p className="text-muted">
              {address === macDougalAddress
                ? "Use the MacDougal Street entrance shared with the Olive Tree Cafe."
                : "Use the West 3rd Street entrance shared by Village Underground and Fat Black Pussycat Bar and Lounge. Check your confirmation for the correct room."}
            </p>
          </>
        ) : (
          <p className="text-muted">
            Confirm the entrance for {show.roomName || "your venue"} in your
            reservation email or the official venue guide.
          </p>
        )}
        <p className="text-muted">
          Your reservation confirmation email contains your show entrance and QR
          code. Have it ready to present at that entrance. Check your spam folder
          if the email hasn’t arrived.
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {address && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-field underline underline-offset-2 hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Directions <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          <a
            href={officialGuide}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-field underline underline-offset-2 hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Official entrance guide
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
    </details>
  );
}
