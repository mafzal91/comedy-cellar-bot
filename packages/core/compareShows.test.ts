import { describe, expect, it } from "vitest";
import { alternativesFor } from "../frontend/src/pages/Home/compareShows";
import type { LineUp, Show } from "../frontend/src/types";

function show(id: number, extra: Partial<Show> = {}): Show {
  return {
    id,
    timestamp: 100 + id,
    available: 3,
    venueMin: 1,
    venueMax: 4,
    roomId: 1,
    ...extra,
  } as Show;
}
function lineup(id: number, ...names: string[]): LineUp {
  return {
    timestamp: 100 + id,
    acts: names.map((name) => ({ name })),
  } as LineUp;
}
const original = show(0, { soldout: true });
describe("sold-out alternatives", () => {
  it("excludes past shows, sold-out shows and unconfirmed party sizes", () => {
    const available = [
      original,
      show(-3),
      show(1, { soldout: true }),
      show(2, { available: 0 }),
      show(3, { available: 1 }),
      show(4, { available: -1 }),
      show(5, { venueMin: 3 }),
      show(6, { venueMax: 1 }),
      show(7, { forwardUrl: "https://tickets.example" }),
      show(8),
    ];
    expect(
      alternativesFor(original, available, [], 2, 99).map((m) => m.show.id),
    ).toEqual([8]);
  });
  it("prefers shared acts, then nearby times and same rooms, capping results at three", () => {
    const available = [
      show(1, { roomId: 2 }),
      show(-1),
      show(5),
      show(2),
      show(4),
    ];
    const matches = alternativesFor(
      original,
      available,
      [lineup(0, "Alex", "Chris"), lineup(5, " Chris ", "Chris")],
      0,
      0,
    );
    expect(matches.map((m) => m.show.id)).toEqual([5, -1, 1]);
    expect(matches[0].shared).toEqual(["Chris"]);
  });
  it("keeps unknown counts behind confirmed options without a party filter", () => {
    expect(
      alternativesFor(
        original,
        [show(1, { available: -1 }), show(2)],
        [],
        0,
        0,
      ).map((m) => m.show.id),
    ).toEqual([2, 1]);
  });
});
