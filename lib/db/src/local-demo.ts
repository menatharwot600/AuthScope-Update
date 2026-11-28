const LOCAL_DEMO_DATABASE = "authscope_local_demo";
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "::1", "[::1]"]);
const SECURE_SSL_MODES = new Set(["require", "verify-ca", "verify-full"]);

export type Environment = Record<string, string | undefined>;

export function validateDatabaseTarget(
  connectionString: string,
  environment: Environment = process.env,
): void {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("DATABASE_URL is not a valid PostgreSQL URL.");
  }

  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("DATABASE_URL must use PostgreSQL.");
  }

  if (environment.NODE_ENV === "production") {
    if (LOOPBACK_HOSTS.has(url.hostname.toLowerCase())) {
      throw new Error(
        "Production DATABASE_URL must not point to a loopback or local database.",
      );
    }
    const databaseName = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
    if (databaseName === LOCAL_DEMO_DATABASE) {
      throw new Error(
        "Production DATABASE_URL must not use the isolated local demo database.",
      );
    }
    const sslMode = url.searchParams.get("sslmode")?.toLowerCase();
    if (!sslMode || !SECURE_SSL_MODES.has(sslMode)) {
      throw new Error(
        "Production DATABASE_URL must include sslmode=require, verify-ca, or verify-full.",
      );
    }
  }
}

export function isLocalDemoAuthEnabled(
  environment: Environment = process.env,
): boolean {
  if (environment.LOCAL_DEMO_AUTH !== "true") return false;

  if (environment.NODE_ENV !== "development") {
    throw new Error(
      "LOCAL_DEMO_AUTH can only be enabled when NODE_ENV=development.",
    );
  }

  const connectionString = environment.LOCAL_DEMO_DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "LOCAL_DEMO_DATABASE_URL must point to the dedicated local demo database.",
    );
  }

  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("LOCAL_DEMO_DATABASE_URL is not a valid PostgreSQL URL.");
  }

  if (!LOOPBACK_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error(
      "LOCAL_DEMO_DATABASE_URL must connect to localhost or a loopback IP.",
    );
  }
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("LOCAL_DEMO_DATABASE_URL must use PostgreSQL.");
  }
  if (decodeURIComponent(url.pathname.replace(/^\/+/, "")) !== LOCAL_DEMO_DATABASE) {
    throw new Error(
      `LOCAL_DEMO_DATABASE_URL must use the dedicated ${LOCAL_DEMO_DATABASE} database.`,
    );
  }
  if (decodeURIComponent(url.username) !== "authscope_local") {
    throw new Error(
      "LOCAL_DEMO_DATABASE_URL must use the dedicated authscope_local database role.",
    );
  }

  return true;
}

export function resolveDatabaseUrl(
  environment: Environment = process.env,
): string {
  if (isLocalDemoAuthEnabled(environment)) {
    return environment.LOCAL_DEMO_DATABASE_URL!;
  }

  if (!environment.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL must be set. Did you forget to provision a database?",
    );
  }
  validateDatabaseTarget(environment.DATABASE_URL, environment);
  return environment.DATABASE_URL;
}
