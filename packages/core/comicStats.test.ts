import { describe, expect, it } from "vitest";
import {
  day,
  iso,
  summarize,
  weekday,
  type Show,
} from "../frontend/src/pages/Stats/metrics";
const start = day("2026-03-06");
function show(
  offset: number,
  venue = "Main",
  time = "20:00",
  lineup: Record<string, string> = { a: "Alex", b: "Bob" },
): Show {
  return { date: iso(start + offset), time, venue, lineup };
}
describe("public booking metrics", () => {
  it("counts nights once across rooms and handles DST and Monday week boundaries", () => {
    const data = [
      show(3),
      show(1, "Main", "03:59"),
      show(0),
      show(0, "Other", "22:00"),
      show(2),
      show(4),
    ];
    const stats = summarize(data, start, start + 3);
    expect(weekday(start)).toBe(4);
    expect(stats.rows[0]).toMatchObject({
      rank: 1,
      total: 5,
      nights: 4,
      peak: 2,
      streak: 4,
      weeks: 2,
      weekend: 3,
      late: 2,
      rooms: 2,
      weekly: 8.75,
      gap: 1,
    });
    expect(stats.rows[1].rank).toBe(1);
    expect(stats.pairs).toEqual([["a|b", 5]]);
    expect(summarize(data, start, start + 3, "Other").rows[0].total).toBe(1);
  });
  it("restricts growth to comparable windows with at least five prior bookings", () => {
    const past = [-7, -6, -5, -4, -3].map((n) => show(n));
    const data = [...past, show(0), show(6), show(7)];
    expect(summarize(data, start, start + 6).rows[0]).toMatchObject({
      previous: 5,
      growth: -60,
      gap: 6,
      streak: 1,
    });
    expect(
      summarize(data.slice(1), start, start + 6).rows[0].growth,
    ).toBeNull();
    expect(summarize(data, start, start + 7).rows[0].growth).toBeNull();
  });
  it("tracks first listing across rooms and pairs independently of lineup order", () => {
    const stats = summarize(
      [
        show(-1, "Other"),
        show(1),
        show(2, "Main", "04:00", { b: "Bob", a: "Alex", c: "Cam" }),
      ],
      start,
      start + 2,
      "Main",
    );
    expect(stats.rows.map((r) => [r.rank, r.first, r.late])).toEqual([
      [1, start - 1, 0],
      [1, start - 1, 0],
      [3, start + 2, 0],
    ]);
    expect(stats.pairs).toEqual([
      ["a|b", 2],
      ["a|c", 1],
      ["b|c", 1],
    ]);
    expect(summarize([], start, start + 1).rows).toEqual([]);
  });
});
