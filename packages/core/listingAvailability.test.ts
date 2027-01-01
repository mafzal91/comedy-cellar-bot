import { expect, it } from "vitest";
import { normalizeShow, getShowView } from "../frontend/src/pages/Home/types";
import type { Show } from "../frontend/src/types";

const base = { timestamp: 2147483647, max: 100, soldout: false } as Show;

it("uses the reported inventory even when the source sold-out flag disagrees", () => {
  const full = normalizeShow({ ...base, available: 0 });
  expect(getShowView(full)).toMatchObject({
    soldOut: true,
    reservable: false,
    pct: 100,
  });
  expect(normalizeShow({ ...base, totalGuests: 98 }).available).toBe(2);
});

it("keeps unknown inventory distinct from zero and preserves external tickets", () => {
  expect(getShowView(normalizeShow(base)).status).toBe("unknown");
  const partner = normalizeShow({
    ...base,
    available: 0,
    forwardUrl: "https://example.org",
  });
  expect(getShowView(partner)).toMatchObject({
    external: true,
    soldOut: false,
  });
});
