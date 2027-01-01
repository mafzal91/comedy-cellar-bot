import {
  boolean,
  timestamp,
  date,
  integer,
  pgTable,
  primaryKey,
  text,
} from "drizzle-orm/pg-core";

// A show can be sampled before the separate discovery job imports it.
// Keep the public label and listing date even if the show later moves.
export const availability = pgTable(
  "show_availability",
  {
    listingDate: date("listingDate").notNull(),
    showId: integer("showId").notNull(),
    startsAt: integer("startsAt").notNull(),
    observedAt: integer("observedAt").notNull(),
    label: text("label").notNull(),
    capacity: integer("capacity"),
    remaining: integer("remaining"),
  },
  (t) => [primaryKey({ columns: [t.listingDate, t.showId, t.observedAt] })],
).enableRLS();

// A single shared control row for the optional poller, independent of snapshots.
export const polling = pgTable("availability_polling", {
  id: integer("id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  lastSlot: integer("last_slot").notNull().default(-1),
  failures: integer("failures").notNull().default(0),
  retryAt: timestamp("retry_at", { withTimezone: true }),
}).enableRLS();
