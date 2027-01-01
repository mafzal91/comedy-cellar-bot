import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@core/database";
import { act } from "@core/sql/act.sql";
import { comic } from "@core/sql/comic.sql";
import { room } from "@core/sql/room.sql";
import { show } from "@core/sql/show.sql";
import { generateResponse } from "@core/common/generateResponse";

// Page by complete shows so a page boundary never splits a lineup.
export async function list(event: {
  queryStringParameters?: { after?: string };
}) {
  const after = Number(event.queryStringParameters?.after ?? 0);
  if (!Number.isInteger(after) || after < 0 || after > 2147483647)
    return generateResponse({
      statusCode: 400,
      body: { message: "Invalid cursor" },
    });
  const local = sql`to_timestamp(${show.timestamp}) at time zone 'America/New_York'`;
  const rows = await db
    .select({
      cursor: show.id,
      date: sql<string>`to_char(${local}, 'YYYY-MM-DD')`,
      time: sql<string>`to_char(${local}, 'HH24:MI')`,
      venue: room.name,
      lineup: sql<
        Record<string, string>
      >`json_object_agg(${comic.externalId}, ${comic.name} order by ${comic.name})`,
    })
    .from(show)
    .innerJoin(room, eq(room.id, show.roomId))
    .innerJoin(act, eq(act.showId, show.id))
    .innerJoin(comic, eq(comic.id, act.comicId))
    .where(
      and(
        gt(show.id, after),
        gt(show.timestamp, 0),
        lt(show.timestamp, Math.floor(Date.now() / 1000)),
        eq(act.enabled, true),
      ),
    )
    .groupBy(show.id, room.name)
    .orderBy(show.id)
    .limit(1501);
  const next = rows.length > 1500 ? rows[1499].cursor : null;
  return generateResponse({
    statusCode: 200,
    headers: { "cache-control": "public, max-age=900" },
    body: { next, shows: rows.slice(0, 1500).map(({ cursor, ...row }) => row) },
  });
}
