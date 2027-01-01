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

describe("tiered availability polling", () => {
  const dates = Array.from({ length: 45 }, (_, i) =>
    new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10),
  );
  const day = (upcoming: string[]) =>
    Array.from({ length: 288 }, (_, tick) =>
      samplingDate(new Date(Date.UTC(2027, 0, 1, 5, tick * 5)), upcoming),
    );

  it("spends 288 checks across 30 dates at the intended intervals", () => {
    const schedule = day(dates.slice(0, 30));
    for (const [start, end, minutes] of [
      [0, 1, 15],
      [1, 2, 30],
      [2, 5, 60],
      [5, 11, 180],
      [11, 30, 1140],
    ]) {
      const tier = dates.slice(start, end);
      expect(schedule.filter((d) => d && tier.includes(d))).toHaveLength(
        (1440 * tier.length) / minutes,
      );
      for (const date of tier) {
        const ticks = schedule.flatMap((d, i) => (d === date ? [i] : []));
        expect(ticks[0]).toBeLessThan(minutes / 5);
        for (let i = 1; i < ticks.length; i++) {
          expect(ticks[i] - ticks[i - 1]).toBe(minutes / 5);
        }
      }
    }
  });

  it("redistributes empty tiers without treating a distant date as tomorrow", () => {
    const sparse = [dates[2], dates[5], dates[40]];
    const schedule = day(sparse);
    expect(new Set(schedule)).toEqual(new Set(sparse));
    const counts = sparse.map(
      (date) => schedule.filter((d) => d === date).length,
    );
    expect(counts).toEqual([120, 96, 72]);
    expect(
      samplingDate(new Date("2027-01-02T05:00Z"), [dates[0]]),
    ).toBeUndefined();
    expect(samplingDate(new Date("2027-01-02T05:00Z"), [])).toBeUndefined();
  });

  it("rotates through all distant dates even beyond a month", () => {
    const schedule = day(dates.slice(0, 35));
    expect(schedule.filter((d) => d && d >= dates[11]).sort()).toEqual(
      dates.slice(11, 35),
    );
  });

  it("moves dates into the next tier at New York midnight", () => {
    expect(samplingDate(new Date("2027-01-02T04:45Z"), dates)).toBe(dates[0]);
    expect(samplingDate(new Date("2027-01-02T05:00Z"), dates)).toBe(dates[1]);
    expect(samplingDate(new Date("2027-01-02T05:05Z"), dates)).toBe(dates[2]);
  });
});
