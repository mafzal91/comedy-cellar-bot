import { describe, expect, it } from "vitest";
import { samplingDate, snapshot } from "./availability";
import { histories } from "../frontend/src/pages/Availability/history";

const date = "2027-01-02";
const show = {
  id: 123,
  description: "Evening",
  max: 100,
  timestamp: 1000,
  forwardUrl: "",
};
const check = (observedAt: number, available?: number) =>
  snapshot(date, [{ ...show, available }], observedAt)[0];

describe("availability checks", () => {
  it("uses reported counts, falls back to booked seats, never assumes absent means zero", () => {
    expect(check(1).remaining).toBeNull();
    expect(check(1, 0).remaining).toBe(0);
    expect(check(1, -1).remaining).toBeNull();
    expect(
      snapshot(
        date,
        [
          { ...show, totalGuests: 77 },
          { ...show, totalGuests: 120 },
          { ...show, totalGuests: 50, available: 2 },
        ],
        1,
      ).map((r) => r.remaining),
    ).toEqual([23, 0, 2]);
  });
  it("excludes started and externally ticketed shows", () => {
    expect(
      snapshot(
        date,
        [
          { ...show, forwardUrl: "https://example.org" },
          { ...show, timestamp: 50 },
        ],
        50,
      ),
    ).toEqual([]);
  });
  it("counts transitions across unknowns, not duplicate sold-out readings", () => {
    const [history] = histories([
      check(4, 0),
      check(2, 3),
      check(3, 0),
      check(5),
      check(6, 2),
      check(7, 4),
      check(8, 0),
      check(9, 1),
    ]);
    expect(history).toMatchObject({
      firstFull: { observedAt: 3 },
      initiallyFull: false,
      reopenings: 2,
      latest: { remaining: 1 },
    });
    expect(history.timeline.filter((c) => c.event).map((c) => c.event)).toEqual(
      ["Sold out", "Reopened", "Sold out", "Reopened"],
    );
  });
  it("separates rescheduled starts and flags first counts that are already sold out", () => {
    const rows = histories([
      check(1),
      check(2, 0),
      { ...check(3, 4), startsAt: 2000 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0].initiallyFull).toBe(true);
    expect(rows[1].reopenings).toBe(0);
  });
  it("checks New York today four times, the nearest future date twice, then rotates", () => {
    const dates = Array.from({ length: 8 }, (_, i) => "2027-01-0" + (i + 1));
    const slots = Array.from({ length: 12 }, (_, i) =>
      samplingDate(new Date(Date.UTC(2027, 0, 2, 1, i * 5)), dates),
    );
    expect(slots.filter((d) => d === dates[0])).toHaveLength(4);
    expect(slots.filter((d) => d === dates[1])).toHaveLength(2);
    expect(new Set(slots)).toEqual(new Set(dates));
    expect(samplingDate(new Date("2027-01-02T01:10:00Z"), [])).toBeUndefined();
  });
});
