import { google, outlookMobile, ics } from "calendar-link";
import type { Show, LineUp } from "../../types";

export type ExportProps = { show: Show; lineUp?: LineUp; address?: string };
export const durationNote = "Estimated duration 90 minutes";
export const room = (show: Show) =>
  show.roomName && show.roomName !== "Unknown"
    ? show.roomName
    : show.description;
export const names = (lineUp?: LineUp) =>
  lineUp?.acts.map((act) => act.name.trim()).filter(Boolean) ?? [];

// RFC 5545 folds at 75 octets, including continuation whitespace.
function fold(line: string) {
  const encoder = new TextEncoder();
  let out = "",
    bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      out += "\r\n ";
      bytes = 1;
    }
    bytes += size;
    out += char;
  }
  return out;
}

export function calendarExport({ show, lineUp, address }: ExportProps) {
  const start = new Date(show.timestamp * 1000);
  const end = new Date(start.getTime() + 90 * 60000);
  const location = [room(show), address || "New York, NY"].join(", ");
  const title = `Comedy Cellar · ${show.showName || show.description || room(show)}`;
  const comics = names(lineUp);
  const details = [
    comics.length
      ? `Scheduled lineup — ${comics.join(", ")}`
      : "Lineup to be announced",
    `${durationNote}. Check your reservation for details.`,
    show.forwardUrl || show.reservationUrl,
  ]
    .filter(Boolean)
    .join("\n");
  const event = {
    title,
    start,
    end,
    location,
    description: details,
    uid: `show-${show.id}@comedycellar.mafz.al`,
    productId: "-//Comedy Cellar Calendar//Show//EN",
    url: show.forwardUrl || show.reservationUrl,
  };

  // The library's Outlook deep link uses local times without an offset.
  // Preserve the show instant even if Outlook uses another time zone.
  const outlook = new URL(outlookMobile(event));
  outlook.searchParams.set("startdt", start.toISOString());
  outlook.searchParams.set("enddt", end.toISOString());

  // calendar-link escapes ICS fields but leaves long lines unfolded.
  const file = ics(event);
  const offset = file.indexOf(",") + 1;
  const folded = decodeURIComponent(file.slice(offset))
    .split("\r\n")
    .map(fold)
    .join("\r\n");
  return {
    google: google(event),
    outlook: outlook.href,
    ics: file.slice(0, offset) + encodeURIComponent(folded),
  };
}
