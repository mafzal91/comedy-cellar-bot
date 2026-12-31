import type { Show, LineUp } from "../../types";

export type ExportProps = { show: Show; lineUp?: LineUp; address?: string };
export const durationNote = "Estimated duration 90 minutes";
export const room = (show: Show) =>
  show.roomName && show.roomName !== "Unknown"
    ? show.roomName
    : show.description;
export const names = (lineUp?: LineUp) =>
  lineUp?.acts.map((act) => act.name.trim()).filter(Boolean) ?? [];
const stamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const text = (value: string) =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");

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

export function calendarExport(
  { show, lineUp, address }: ExportProps,
  now = new Date(),
) {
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
  const google = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${stamp(start)}/${stamp(end)}`,
    location,
    details,
  });
  const outlook = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: title,
    startdt: start.toISOString(),
    enddt: end.toISOString(),
    location,
    body: details,
  });
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Comedy Cellar Calendar//Show//EN",
    "BEGIN:VEVENT",
    `UID:show-${show.id}@comedycellar.mafz.al`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${text(title)}`,
    `LOCATION:${text(location)}`,
    `DESCRIPTION:${text(details)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
  return {
    google: `https://calendar.google.com/calendar/render?${google}`,
    outlook: `https://outlook.live.com/calendar/0/deeplink/compose?${outlook}`,
    ics: `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`,
  };
}
