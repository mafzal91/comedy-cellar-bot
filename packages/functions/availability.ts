import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@core/database";
import { availability } from "@core/sql/availability.sql";
import { generateResponse } from "@core/common/generateResponse";

const listingDate = z.iso.date().startsWith("20");

export async function list(event: {
  queryStringParameters?: { date?: string };
}) {
  const date = listingDate.safeParse(event.queryStringParameters?.date);
  if (!date.success)
    return generateResponse({
      statusCode: 400,
      body: { message: "Expected a valid listing date (YYYY-MM-DD)" },
    });
  const checks = await db
    .select()
    .from(availability)
    .where(eq(availability.listingDate, date.data))
    .orderBy(availability.startsAt, availability.observedAt);
  return generateResponse({
    statusCode: 200,
    headers: { "cache-control": "public, max-age=120" },
    body: { checks },
  });
}
