import pg from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { Resource } from "sst";

const connectionString = Resource.DbUrl.value ?? "";

const client = pg(connectionString, { prepare: false });
const db = drizzle(client);

export { db };
