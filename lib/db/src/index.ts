import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { readFileSync } from "node:fs";
import path from "node:path";
import * as schema from "./schema";
import { resolveDatabaseUrl } from "./local-demo";

const { Pool } = pg;

const poolMax = Number(process.env.DATABASE_POOL_MAX ?? "10");
if (!Number.isInteger(poolMax) || poolMax < 1 || poolMax > 50) {
  throw new Error("DATABASE_POOL_MAX must be an integer between 1 and 50.");
}

const sslCaFile = process.env.DATABASE_SSL_CA_FILE;
const configuredDatabaseUrl = new URL(resolveDatabaseUrl());
const sslMode = configuredDatabaseUrl.searchParams.get("sslmode")?.toLowerCase();
const isSupabasePooler = configuredDatabaseUrl.hostname.endsWith(".pooler.supabase.com");
const ssl = sslCaFile
  ? {
      ca: readFileSync(
        path.resolve(import.meta.dirname, "../../..", sslCaFile),
        "utf8",
      ),
      rejectUnauthorized: true,
    }
  : sslMode === "require" || isSupabasePooler
    ? { rejectUnauthorized: false }
    : undefined;
const databaseUrl = configuredDatabaseUrl;
if (ssl) {
  // pg-connection-string lets sslmode in the URL override the explicit CA
  // object. Remove only the URL SSL switches after validation so the CA and
  // rejectUnauthorized settings below remain authoritative.
  databaseUrl.searchParams.delete("sslmode");
  databaseUrl.searchParams.delete("uselibpqcompat");
}

export const pool = new Pool({
  connectionString: databaseUrl.toString(),
  ssl,
  max: poolMax,
  connectionTimeoutMillis: 10_000,
});
export const db = drizzle(pool, { schema });

export * from "./schema";
