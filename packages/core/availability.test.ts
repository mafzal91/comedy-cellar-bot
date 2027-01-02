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
});

describe("baseline availability polling", () => {
  const dates = Array.from({ length: 37 }, (_, i) =>
    new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10),
  );

  it("covers every future date once in 18 hours with 36 dates", () => {
    const picks = Array.from({ length: 48 }, (_, tick) =>
      samplingDate(new Date(Date.UTC(2027, 0, 1, 5, 10 + tick * 30)), dates),
    );
    expect(picks.slice(0, 36).sort()).toEqual(dates.slice(1));
    expect(picks.slice(36)).toEqual(picks.slice(0, -36));
  });

  it("leaves today to the hourly sync at New York midnight", () => {
    const listings = dates.slice(0, 2);
    expect(samplingDate(new Date("2027-01-02T04:45Z"), listings)).toBe(
      dates[1],
    );
    expect(
      samplingDate(new Date("2027-01-02T05:00Z"), listings),
    ).toBeUndefined();
    expect(samplingDate(new Date("2027-01-02T05:00Z"), [])).toBeUndefined();
  });

  it("rotates sparse listings across daylight saving changes", () => {
    const sparse = ["2027-03-16", "2027-04-01", "2027-05-22"];
    const picks = [0, 30, 60].map((minutes) =>
      samplingDate(new Date(Date.UTC(2027, 2, 14, 6, 45 + minutes)), sparse),
    );
    expect(picks.sort()).toEqual(sparse);
  });
});
