import { eq } from "drizzle-orm";
import { db } from "@core/database";
import { availability } from "@core/sql/availability.sql";
import { generateResponse } from "@core/common/generateResponse";

export async function list(event: {
  queryStringParameters?: { date?: string };
}) {
  const date = event.queryStringParameters?.date;
  if (
    !date ||
    !/^20\d\d-\d\d-\d\d$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    return generateResponse({
      statusCode: 400,
      body: { message: "Expected a valid listing date (YYYY-MM-DD)" },
    });
  const checks = await db
    .select()
    .from(availability)
    .where(eq(availability.listingDate, date))
    .orderBy(availability.startsAt, availability.observedAt);
  return generateResponse({
    statusCode: 200,
    headers: { "cache-control": "public, max-age=120" },
    body: { checks },
  });
}
