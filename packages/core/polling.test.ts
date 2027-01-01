import type { AxiosAdapter } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pollingFailure } from "./polling";
import { requester } from "./requester";

const now = new Date("2027-01-01T00:00:00Z");
describe("availability backoff", () => {
  it("opens the circuit after three failures and keeps failed probes spaced out", () => {
    expect(
      [1, 2, 3, 4].map(
        (n) => pollingFailure(now, n).retryAt.getTime() - now.getTime(),
      ),
    ).toEqual([1, 2, 12, 12].map((hours) => hours * 3600000));
  });
  it("honors longer Retry-After dates and durations without shortening the pause", () => {
    expect(pollingFailure(now, 1, "7200").retryAt).toEqual(
      new Date("2027-01-01T02:00:00Z"),
    );
    const tomorrow = new Date("2027-01-02T00:00:00Z");
    expect(pollingFailure(now, 3, tomorrow.toUTCString()).retryAt).toEqual(
      tomorrow,
    );
    for (const value of ["10", "invalid", undefined]) {
      expect(pollingFailure(now, 2, value).retryAt).toEqual(
        new Date("2027-01-01T02:00:00Z"),
      );
    }
  });
});

describe("Cellar request monitoring", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("counts visitor, scheduled and polling calls without payloads or raw errors", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    vi.stubEnv("IS_CRON", "0");
    vi.stubEnv("CELLAR_SOURCE", "");
    const adapter: AxiosAdapter = async (config) => ({
      status: 200,
      statusText: "OK",
      data: {},
      headers: {},
      config,
    });
    await requester.post(
      "/reservations/api/addReservation",
      { email: "private" },
      { adapter },
    );
    vi.stubEnv("IS_CRON", "1");
    await requester.post("/lineup/api/", {}, { adapter });
    vi.stubEnv("CELLAR_SOURCE", "availability");
    await expect(
      requester.post(
        "/reservations/api/getShows",
        {},
        {
          adapter: async (config) => {
            throw { config, response: { status: 429, data: "private" } };
          },
        },
      ),
    ).rejects.toMatchObject({ response: { status: 429 } });
    expect(log.mock.calls.map(([line]) => JSON.parse(line))).toEqual([
      {
        event: "cellar_request",
        source: "visitor",
        endpoint: "reservation",
        status: 200,
      },
      {
        event: "cellar_request",
        source: "scheduled",
        endpoint: "lineup",
        status: 200,
      },
      {
        event: "cellar_request",
        source: "availability",
        endpoint: "shows",
        status: 429,
      },
    ]);
  });
});
