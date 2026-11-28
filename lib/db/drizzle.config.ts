import { defineConfig } from "drizzle-kit";
import { existsSync } from "node:fs";
import { readFileSync } from "node:fs";
import path from "path";
import { fileURLToPath } from "node:url";
import { resolveDatabaseUrl } from "./src/local-demo.ts";

const configDirectory = path.dirname(fileURLToPath(import.meta.url));
const workspaceEnvFile = path.resolve(configDirectory, "../../.env");
if (!process.env.DATABASE_URL && existsSync(workspaceEnvFile)) {
  process.loadEnvFile(workspaceEnvFile);
}

const databaseUrl = new URL(resolveDatabaseUrl());
const sslCaFile = process.env.DATABASE_SSL_CA_FILE;
const dbCredentials = sslCaFile
  ? {
      host: databaseUrl.hostname,
      port: Number(databaseUrl.port || 5432),
      user: decodeURIComponent(databaseUrl.username),
      password: decodeURIComponent(databaseUrl.password),
      database: decodeURIComponent(databaseUrl.pathname.replace(/^\/+/, "")),
      ssl: {
        ca: readFileSync(path.resolve(configDirectory, "../../", sslCaFile), "utf8"),
        rejectUnauthorized: true,
      },
    }
  : { url: databaseUrl.toString() };

export default defineConfig({
  // Drizzle Kit globs this path; forward slashes keep it valid on Windows.
  schema: path.join(configDirectory, "./src/schema/*.ts").replace(/\\/g, "/"),
  // Keep this relative to the config file; Drizzle Kit resolves it relative
  // to the config directory and otherwise duplicates absolute Windows paths
  // in commands such as `drizzle-kit check`.
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials,
});
