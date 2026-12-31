import { describe, it, expect } from "vitest";
import { calendarExport } from "../frontend/src/pages/Home/calendarExport";
import type { Show, LineUp } from "../frontend/src/types";

const show = {
  id: 812,
  showName: "Special, show; newline\nEND:VEVENT",
  timestamp: Date.parse("2027-01-03T00:00:00Z") / 1000,
  roomName: "Village Underground",
  reservationUrl: "https://example.org/?show=123&room=2",
} as Show;
const lineUp = { acts: [{ name: "Élodie".repeat(30) }] } as LineUp;
const links = calendarExport({ show, lineUp, address: "130 W 3rd St, NY" });
describe("Show calendar exports", () => {
  it("uses the same instant and 90 minute estimated duration across clients", () => {
    const google = new URL(links.google).searchParams;
    const outlook = new URL(links.outlook).searchParams;
    expect(google.get("dates")).toBe("20270103T000000Z/20270103T013000Z");
    expect(outlook.get("startdt")).toBe("2027-01-03T00:00:00.000Z");
    expect(outlook.get("enddt")).toBe("2027-01-03T01:30:00.000Z");
    expect(outlook.get("location")).toContain("130 W 3rd");
    expect(google.get("details")).toContain(show.reservationUrl);
    expect(google.get("details")).toContain("90 minutes");
  });
  it("folds UTF-8 calendar lines, escapes punctuation and prevents injected properties", () => {
    const file = decodeURIComponent(links.ics.split(",")[1]);
    expect(
      file
        .split("\r\n")
        .every((line) => new TextEncoder().encode(line).length <= 75),
    ).toBe(true);
    const flat = file.replace(/\r\n /g, "");
    expect(flat).toContain(
      "DTSTART:20270103T000000Z\r\nDTEND:20270103T013000Z",
    );
    expect(flat).toContain(lineUp.acts[0].name);
    expect(flat).toContain("Special\\, show\\; newline\\nEND:VEVENT");
    expect(flat.match(/^END:VEVENT/gm)).toHaveLength(1);
  });
});
