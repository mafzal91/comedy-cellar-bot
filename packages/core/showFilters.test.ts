import { describe, it, expect } from "vitest";
import {
  defaults,
  matches,
  weekendDates,
} from "../frontend/src/pages/Home/filters";
import type { Show } from "../frontend/src/types";

const show = {
  timestamp: Date.parse("2027-01-02T02:00Z") / 1000,
  roomName: "Main",
  venueMin: 2,
  venueMax: 4,
  available: 3,
  soldout: false,
} as Show;
describe("Show finder", () => {
  it("limits the weekend to remaining Friday through Sunday dates across years", () => {
    expect(weekendDates("2026-12-31")).toEqual([
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
    expect(weekendDates("2027-01-02")).toEqual(["2027-01-02", "2027-01-03"]);
    expect(weekendDates("2027-01-03")).toEqual(["2027-01-03"]);
  });
  it("combines party limits with reported seat counts", () => {
    for (const party of [1, 4, 5])
      expect(matches(show, { ...defaults, party }, 0)).toBe(false);
    expect(matches(show, { ...defaults, party: 3 }, 0)).toBe(true);
    expect(
      matches({ ...show, available: -1 }, { ...defaults, party: 2 }, 0),
    ).toBe(false);
    expect(
      matches(
        { ...show, available: -1 },
        { ...defaults, availability: "unknown" },
        0,
      ),
    ).toBe(true);
  });
  it("uses New York time, including overnight windows, and venue selection", () => {
    expect(
      matches(
        show,
        { ...defaults, venue: "Main", after: "21:00", before: "01:00" },
        0,
      ),
    ).toBe(true);
    expect(matches(show, { ...defaults, before: "20:59" }, 0)).toBe(false);
    expect(matches(show, { ...defaults, venue: "Other" }, 0)).toBe(false);
  });
  it("keeps closed and externally ticketed shows out of confirmed availability", () => {
    expect(
      matches(
        { ...show, soldout: true },
        { ...defaults, hideSoldOut: true },
        0,
      ),
    ).toBe(false);
    expect(
      matches(
        { ...show, forwardUrl: "https://example.com" },
        { ...defaults, availability: "open" },
        0,
      ),
    ).toBe(false);
    expect(
      matches(
        show,
        { ...defaults, availability: "open" },
        show.timestamp * 1000,
      ),
    ).toBe(false);
  });
});
