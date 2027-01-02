import { expect, it, vi } from "vitest";
import { list } from "./availability";

vi.mock("@core/database", () => ({ db: { select: vi.fn() } }));

it.each([
  undefined,
  "2027-1-01",
  "2027-02-29",
  "2027-02-30",
  "1999-12-31",
  "2100-01-01",
])(
  "rejects invalid listing date %s before querying the database",
  async (date) => {
    const response = await list({ queryStringParameters: { date } });
    expect(response.statusCode).toBe(400);
  },
);
