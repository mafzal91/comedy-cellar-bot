import { afterEach, expect, it, vi } from "vitest";
import { lineupGraphic } from "../frontend/src/pages/Home/lineupGraphic";
import type { Show } from "../frontend/src/types";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("only adds the party size to the reservation version of the lineup card", async () => {
  const labels: string[] = [];
  const context = new Proxy(
    {
      fillText: (label: string) => labels.push(label),
    },
    {
      get: (obj, key) => Reflect.get(obj, key) ?? (() => {}),
    },
  );
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => context,
      toBlob: (done: BlobCallback) => done(new Blob()),
    }),
  });
  const show = {
    id: 42,
    timestamp: 1799001000,
    roomName: "MacDougal St",
    reservationUrl: "https://example.org/private",
  } as Show;

  const poster = await lineupGraphic({ show });
  expect(poster.name).toBe("cellar-42.png");
  expect(labels.join(" ")).not.toContain("reservation");
  const original = labels.splice(0);

  const card = await lineupGraphic({ show, partySize: 4 });
  expect(card.name).toBe("cellar-reservation-42.png");
  expect(labels.filter((label) => !original.includes(label))).toEqual([
    "We’ve got a reservation for 4",
  ]);
  expect(labels).toContain("Lineup to be announced");
  expect(labels.join(" ")).not.toContain(show.reservationUrl);
});
