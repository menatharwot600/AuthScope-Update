import assert from "node:assert/strict";
import test from "node:test";
import {
  isLocalDemoAuthEnabled,
  resolveDatabaseUrl,
  validateDatabaseTarget,
} from "./local-demo.ts";

const localEnvironment = {
  NODE_ENV: "development",
  LOCAL_DEMO_AUTH: "true",
  LOCAL_DEMO_DATABASE_URL:
    "postgresql://authscope_local:local-password@127.0.0.1:5432/authscope_local_demo",
};

test("local demo auth requires explicit development opt-in and its dedicated loopback DB", () => {
  assert.equal(isLocalDemoAuthEnabled(localEnvironment), true);
  assert.equal(resolveDatabaseUrl(localEnvironment), localEnvironment.LOCAL_DEMO_DATABASE_URL);
});

test("local demo auth fails closed outside development", () => {
  assert.throws(
    () => isLocalDemoAuthEnabled({ ...localEnvironment, NODE_ENV: "production" }),
    /NODE_ENV=development/,
  );
});

test("local demo auth rejects remote or non-demo databases", () => {
  assert.throws(
    () => isLocalDemoAuthEnabled({
      ...localEnvironment,
      LOCAL_DEMO_DATABASE_URL:
        "postgresql://authscope_local:secret@db.example.test:5432/authscope_local_demo",
    }),
    /loopback IP/,
  );
  assert.throws(
    () => isLocalDemoAuthEnabled({
      ...localEnvironment,
      LOCAL_DEMO_DATABASE_URL:
        "postgresql://authscope_local:secret@127.0.0.1:5432/application",
    }),
    /dedicated authscope_local_demo database/,
  );
  assert.throws(
    () => isLocalDemoAuthEnabled({
      ...localEnvironment,
      LOCAL_DEMO_DATABASE_URL:
        "postgresql://postgres:secret@127.0.0.1:5432/authscope_local_demo",
    }),
    /dedicated authscope_local database role/,
  );
});

test("the normal Clerk-backed path continues to use DATABASE_URL", () => {
  assert.equal(isLocalDemoAuthEnabled({ NODE_ENV: "production" }), false);
  assert.equal(
    resolveDatabaseUrl({ DATABASE_URL: "postgresql://db.example.test/application" }),
    "postgresql://db.example.test/application",
  );
  assert.throws(() => resolveDatabaseUrl({}), /DATABASE_URL must be set/);
});

test("production rejects local or non-TLS database targets", () => {
  assert.throws(
    () =>
      resolveDatabaseUrl({
        NODE_ENV: "production",
        DATABASE_URL:
          "postgresql://user:secret@127.0.0.1:5432/postgres?sslmode=require",
      }),
    /loopback or local database/,
  );
  assert.throws(
    () =>
      validateDatabaseTarget(
        "postgresql://user:secret@db.example.test:5432/postgres",
        { NODE_ENV: "production" },
      ),
    /sslmode=require/,
  );
  assert.doesNotThrow(() =>
    validateDatabaseTarget(
      "postgresql://user:secret@db.project.supabase.co:5432/postgres?sslmode=require",
      { NODE_ENV: "production" },
    ),
  );
});
