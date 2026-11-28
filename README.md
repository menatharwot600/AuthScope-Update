# AuthScope Update

> A contained, full-stack security lab for learning and validating object-level authorization (BOLA/IDOR) with synthetic Alice/Bob resources.

AuthScope is an educational authorization lab, not a general-purpose vulnerability scanner. Every test runs against the application's own fixed API and synthetic data; arbitrary hosts, URLs, and external targets are not accepted.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [Authentication and Authorization](#authentication-and-authorization)
- [Database Design](#database-design)
- [Using the Lab](#using-the-lab)
- [Testing and Validation](#testing-and-validation)
- [Security Considerations](#security-considerations)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Overview

Object-level authorization answers a different question from authentication: after a user has proven who they are, may that user access this specific object? A missing ownership check can allow a valid user to read or mutate another user's record (Broken Object Level Authorization, commonly called IDOR/BOLA).

AuthScope makes that boundary visible through a repeatable workflow:

1. Sign in with Clerk.
2. Select a persisted lab policy.
3. Run a fixed authorization test suite against synthetic resources.
4. Compare expected and actual HTTP outcomes.
5. Review persisted runs, findings, and audit evidence.

The project is intended for students, application-security learners, reviewers, and engineers who need a small codebase in which authentication, ownership checks, policy changes, and evidence can be inspected end to end.

## Features

- Clerk-backed browser and API authentication with verified bearer sessions.
- Per-account persisted lab policy: **Secure** or intentionally **Vulnerable**.
- Synthetic Alice/Bob resources with server-side ownership enforcement.
- Fixed authorization test execution and policy comparison.
- Persisted test runs, individual results, findings, and audit events.
- Dashboard totals, trends, recent runs, and findings by severity.
- API Explorer for the application's fixed demo-resource endpoint.
- Findings and Test History pages, including server-generated reports.
- Audit Log for account-scoped security activity.
- Optional, explicitly isolated local demo mode for development only.
- OpenAPI JSON and Swagger UI at `/api/openapi.json` and `/api/docs`.

## Architecture

```mermaid
flowchart LR
    Browser[React + Vite frontend]
    Clerk[Clerk instance]
    API[Express API server]
    Auth[Clerk middleware + requireAuth]
    Policy[Persisted Secure/Vulnerable policy]
    DB[(PostgreSQL via Drizzle + pg)]
    Resources[Demo resources]
    Runs[Test runs and results]
    Findings[Findings]
    Audit[Audit events]

    Browser -->|Clerk session token| Auth
    Browser -->|same-origin /api proxy| API
    Clerk -->|JWT verification| Auth
    API --> Auth
    Auth --> Policy
    API --> DB
    DB --> Resources
    DB --> Runs
    Runs --> Findings
    DB --> Audit
    Policy -->|ownership decision| Resources
```

The frontend is a Vite-served React application. The API is a long-running Express process. Drizzle ORM uses the PostgreSQL driver (`pg`) and the schema in `lib/db/src/schema`. In production, the API—not the browser—accesses PostgreSQL.

## Technology Stack

| Area          | Technology                                        | Role                                                 |
| ------------- | ------------------------------------------------- | ---------------------------------------------------- |
| Workspace     | pnpm workspaces                                   | Monorepo dependency and script orchestration         |
| Frontend      | React 19, TypeScript, Vite 7, Wouter              | UI, routing, and development server                  |
| UI            | Tailwind CSS 4, Radix UI, Lucide, Recharts        | Styling, accessible controls, icons, and charts      |
| Frontend auth | `@clerk/react`                                    | ClerkProvider, sign-in/sign-up, session lifecycle    |
| API           | Express 5, TypeScript                             | HTTP routes and middleware                           |
| API auth      | `@clerk/express`                                  | Bearer-token verification and authenticated identity |
| API contracts | Zod, `@workspace/api-zod`, Orval-generated client | Validation and typed client hooks                    |
| Data          | PostgreSQL, `pg`, Drizzle ORM/Kit                 | Persistent application data and migrations           |
| Client data   | TanStack React Query                              | Fetching, caching, invalidation, and mutation state  |
| Reports       | PDFKit                                            | Server-generated run reports                         |
| Logging       | Pino / pino-http                                  | Structured API request logging                       |

Pinned and catalog ranges are defined in the workspace manifests and lockfile. The repository declares MIT in the root `package.json`, but no `LICENSE` file is present (see [License](#license)).

## Repository Structure

```text
.
├── artifacts/
│   ├── authscope/              # React/Vite frontend
│   │   ├── src/App.tsx         # Routes, Clerk bridge, pages, and UI
│   │   └── vite.config.ts      # Vite, env loading, /api proxy, ports
│   ├── api-server/             # Express API
│   │   ├── src/app.ts          # Middleware and route composition
│   │   ├── src/routes/         # Core, demo, security, docs, health routes
│   │   └── src/lib/            # Auth, lab logic, policy, limits, tests
│   └── mockup-sandbox/         # Separate UI sandbox artifact
├── lib/
│   ├── db/                     # Drizzle schema, connection, migrations
│   │   ├── src/schema/authscope.ts
│   │   └── drizzle/             # 0000 baseline and 0001 indexes
│   ├── api-client-react/       # Generated React Query client + custom fetch
│   ├── api-spec/                # OpenAPI source/code generation config
│   └── api-zod/                 # Shared generated Zod types
├── scripts/                    # Workspace utility scripts
├── docs/                       # Supporting project documentation
├── .env.example                # Secret-free environment template
├── pnpm-workspace.yaml         # Workspace packages and dependency catalog
└── package.json                # Root scripts and TypeScript settings
```

## Prerequisites

- Node.js with support for `--env-file-if-exists` and `--use-system-ca`.
- pnpm, required by the root `preinstall` guard.
- PostgreSQL compatible with the Drizzle PostgreSQL schema. Supabase PostgreSQL is the intended hosted provider.
- A Clerk instance and matching development keys for the Clerk-backed path.
- Windows users using Supabase TLS may need the system-CA Node flag already present in the API start script.

## Installation and Setup

From the repository root:

```sh
pnpm install --frozen-lockfile
```

Copy `.env.example` to `.env` and fill in environment-specific values. Never commit `.env`.

### Database

Review the target database before applying the baseline. On a new or verified matching PostgreSQL database:

```sh
pnpm --filter @workspace/db run migrate
```

The migration files are `lib/db/drizzle/0000_complete_scream.sql` and `0001_public_meltdown.sql`. Do not use `push-force` against a shared or production database. Generate a reviewed migration for future schema changes:

```sh
pnpm --filter @workspace/db run generate
pnpm --filter @workspace/db run migrate
```

### Start the API

```sh
pnpm --filter @workspace/api-server run dev
```

The script builds the API and starts it on port `5000` by default. Its start command loads the workspace `.env`, enables source maps, and uses the system CA store for PostgreSQL TLS.

### Start the frontend

In a second terminal:

```sh
pnpm --filter @workspace/authscope run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api/*` to `API_PROXY_TARGET` (default `http://127.0.0.1:5000`). Verify the API independently at [http://localhost:5000/api/healthz](http://localhost:5000/api/healthz).

### Isolated local demo (optional)

The local demo is a separate development-only path. It uses the dedicated `authscope_local_demo` database and a loopback-only API; it does not represent a Clerk user and cannot be enabled in production. Both flags must be true and `NODE_ENV=development`:

```text
LOCAL_DEMO_AUTH=true
VITE_AUTH_SCOPE_LOCAL_DEMO=true
```

The API additionally requires `LOCAL_DEMO_DATABASE_URL` to use the exact loopback host, database, and role validated by `lib/db/src/local-demo.ts`. The checked-in `.authscope-local-demo-data` directory is an isolated PostgreSQL cluster used by this checkout; stop it with `pg_ctl -m fast stop` rather than deleting its data.

## Environment Variables

Values are intentionally omitted from this documentation.

| Variable                     | Purpose                                                  | Required                            | Used by          |
| ---------------------------- | -------------------------------------------------------- | ----------------------------------- | ---------------- |
| `DATABASE_URL`               | PostgreSQL/Supabase connection URL                       | Yes outside local demo              | API, Drizzle Kit |
| `DATABASE_POOL_MAX`          | PostgreSQL pool size, integer 1–50 (default 10)          | Optional                            | API              |
| `DATABASE_SSL_CA_FILE`       | Relative CA certificate path for verified PostgreSQL TLS | Optional                            | API, Drizzle Kit |
| `CLERK_SECRET_KEY`           | Server-side Clerk verification key                       | Yes unless local demo               | API              |
| `CLERK_PUBLISHABLE_KEY`      | Backend Clerk application key                            | Yes unless local demo               | API              |
| `VITE_CLERK_PUBLISHABLE_KEY` | Browser Clerk publishable key                            | Yes unless local demo               | Frontend         |
| `LOCAL_DEMO_AUTH`            | Enables loopback-only synthetic API auth                 | Optional; false by default          | API              |
| `LOCAL_DEMO_DATABASE_URL`    | Dedicated loopback demo database URL                     | Required when local demo is enabled | API, Drizzle Kit |
| `VITE_AUTH_SCOPE_LOCAL_DEMO` | Enables synthetic frontend identity                      | Optional; false by default          | Frontend         |
| `NODE_ENV`                   | Runtime mode; local demo requires `development`          | Optional                            | API, Vite        |
| `PORT`                       | Frontend/preview port (default 5173)                     | Optional                            | Frontend         |
| `API_PORT`                   | Documented API port setting                              | Optional                            | Local tooling    |
| `BASE_PATH`                  | Frontend base path (default `/`)                         | Optional                            | Frontend         |
| `API_PROXY_TARGET`           | Vite proxy target (default `http://127.0.0.1:5000`)      | Optional                            | Frontend         |

Use `sslmode=require` or a stronger verified mode for hosted PostgreSQL. Do not put secret keys in frontend source, logs, README files, or Git history.

## Authentication and Authorization

### Authentication flow

1. The browser renders Clerk's sign-in/sign-up components through `ClerkProvider`.
2. The frontend API client obtains the active Clerk session token with `getToken()`.
3. Protected requests carry `Authorization: Bearer <token>`.
4. Express `clerkMiddleware` verifies the token.
5. Route middleware calls `getAuth(req)` and stores the verified Clerk `userId` in `res.locals`.
6. Route handlers use that server-derived identity for all account-scoped reads and writes.

The frontend waits for Clerk and the token getter to be ready before mounting protected routes. This prevents an initial unauthenticated request from becoming a permanent React Query loading state.

### Authorization model

Authentication establishes _who_ the caller is. Authorization establishes whether that caller may access a particular resource. AuthScope's secure policy requires the authenticated actor to own the synthetic resource. Vulnerable mode intentionally permits only the controlled cross-owner detail-read lesson.

- `401 Unauthorized`: no valid Clerk session was supplied or verified.
- `403 Forbidden`: the session is valid, but object-level policy denies the action.

The `Demo Identity` selector chooses synthetic Alice/Bob behavior for demo-resource requests. It does not change the Clerk account, and it cannot replace a verified session.

## Database Design

The Drizzle schema defines six PostgreSQL tables:

| Table                      | Purpose                                                  |
| -------------------------- | -------------------------------------------------------- |
| `authscope_lab_config`     | Per-account Secure/Vulnerable policy and update metadata |
| `authscope_demo_resources` | Synthetic resources and their owner identifiers          |
| `authscope_test_runs`      | One persisted execution of the fixed test suite          |
| `authscope_test_results`   | Individual expected/actual outcomes for a run            |
| `authscope_findings`       | Run-scoped security evidence and lifecycle status        |
| `authscope_audit_events`   | Account-scoped security activity                         |

```mermaid
erDiagram
    AUTH_SCOPE_TEST_RUNS ||--o{ AUTH_SCOPE_TEST_RESULTS : contains
    AUTH_SCOPE_TEST_RUNS ||--o{ AUTH_SCOPE_FINDINGS : records
    AUTH_SCOPE_LAB_CONFIG }o..|| CLERK_ACCOUNT : user_id
    AUTH_SCOPE_TEST_RUNS }o..|| CLERK_ACCOUNT : user_id
    AUTH_SCOPE_FINDINGS }o..|| CLERK_ACCOUNT : user_id
    AUTH_SCOPE_AUDIT_EVENTS }o..|| CLERK_ACCOUNT : actor_id
    AUTH_SCOPE_DEMO_RESOURCES }o..|| SYNTHETIC_ACTOR : owner_id

    AUTH_SCOPE_TEST_RUNS {
        serial id PK
        text user_id
        text mode
        integer total
        integer passed
        integer failed
        integer findings
        integer duration_ms
        timestamptz created_at
    }
    AUTH_SCOPE_TEST_RESULTS {
        serial id PK
        integer run_id FK
        text case_key
        text expected_outcome
        integer expected_status
        text actual_outcome
        integer actual_status
        boolean passed
    }
    AUTH_SCOPE_FINDINGS {
        serial id PK
        integer run_id FK
        text user_id
        text category
        text severity
        text status
        integer resource_id
    }
```

`CLERK_ACCOUNT` and `SYNTHETIC_ACTOR` are conceptual identities, not local database tables. The schema deliberately keeps Clerk IDs and synthetic owner IDs as text; there are no foreign keys to Clerk.

Migration `0000_complete_scream.sql` creates the tables and run foreign keys. Migration `0001_public_meltdown.sql` adds the owner, run, status, and audit indexes. Findings are linked to individual runs, preserving run history; repeated vulnerable executions therefore create run-scoped evidence rather than overwriting history.

## Using the Lab

After signing in:

1. **Dashboard** — review totals, trends, findings by severity, and recent runs. Use **Run security checks** to execute the fixed suite.
2. **Lab policy** — choose Secure or Vulnerable mode. The change is persisted by the API and policy controls remain disabled while saving.
3. **API Explorer** — select a listed synthetic resource and send a request only to the application's fixed endpoint.
4. **Policy comparison** — run the comparison workflow to observe the same authorization case under both policies.
5. **Findings** — filter and inspect run-linked evidence; update a finding only through the backend lifecycle rules.
6. **Test history** — inspect persisted runs/results and open generated reports.
7. **Audit log** — review account-scoped policy, resource, and test events.
8. **Demo resources** — manage synthetic resources. The actor selector switches Alice/Bob data without changing the real Clerk identity.

## Testing and Validation

Run the checks from the repository root:

```sh
pnpm run typecheck
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/authscope run typecheck
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/authscope run build
pnpm --filter @workspace/api-server run test
pnpm exec tsx --test artifacts/api-server/src/lib/authscope-policy.test.mjs artifacts/api-server/src/lib/local-demo-auth.test.mjs
pnpm --filter @workspace/api-client-react run test
```

The full API suite includes database-backed tests and requires a reachable PostgreSQL database with the schema already applied. The policy-only and API-client tests do not require a hosted database. Do not report a database-dependent test as passed when it was skipped or blocked by DNS/network access.

Expected live authentication responses:

| Request                                        | Expected                                    |
| ---------------------------------------------- | ------------------------------------------- |
| `GET /api/healthz` without a session           | `200`                                       |
| `GET /api/me` without a session                | `401`                                       |
| `GET /api/me` with a valid Clerk session       | `200` and the verified user ID              |
| Protected cross-owner read in Secure mode      | `403`                                       |
| Controlled cross-owner read in Vulnerable mode | Allowed by design and recorded as a finding |

## Security Considerations

- Keep `.env`, database passwords, Clerk secret keys, and CA files out of Git.
- Never trust `userId` values from request bodies or client-controlled identity headers.
- Verify Clerk tokens at the API boundary and derive identity with `getAuth(req)`.
- Scope runs, findings, audit events, and policy rows to the verified Clerk user.
- Keep `LOCAL_DEMO_AUTH` and `VITE_AUTH_SCOPE_LOCAL_DEMO` false outside local development.
- Local demo mode validates a dedicated loopback URL, binds the API to loopback, and cannot be included in a production frontend build.
- Vulnerable mode is intentionally limited to synthetic resources and a fixed lesson endpoint.
- Use SSL for hosted PostgreSQL and verify CA configuration before enabling strict certificate validation.
- Review migration SQL against the target database before applying it; never use `push-force` for shared data.
- Rotate any secret that has been exposed and do not paste replacement secrets into issues or documentation.

## Deployment

The frontend and API are separate artifacts:

- Build static frontend files with `pnpm --filter @workspace/authscope run build`.
- Build the long-running Express API with `pnpm --filter @workspace/api-server run build`.
- Deploy the API on a Node-compatible service with access to PostgreSQL and Clerk server credentials.
- Host the static frontend wherever appropriate and configure its API proxy/base URL for the deployed API.
- Apply reviewed Drizzle migrations to the intended PostgreSQL/Supabase database before starting the API.
- Keep both local-demo flags disabled and use matching Clerk keys from the same instance.

This repository does not contain a verified completed production deployment or a Vercel serverless adapter for the API. Do not infer deployment completion from a successful local build.

## Troubleshooting

### Clerk returns 401 or `userId` is null

Confirm that the publishable and secret keys belong to the same Clerk Development instance. Restart the API after changing `.env`; the API reads the secret only at process startup. Check that the browser has an active session and that protected requests contain a bearer token. Never solve this by accepting a client-supplied user ID.

### Dashboard remains in Loading

Use the latest frontend code, reload the page, and allow Clerk to finish restoring the session. Protected routes now mount only after Clerk and the token getter are ready. If the API is unavailable, check `/api/healthz`, port `5000`, and `API_PROXY_TARGET`.

### Missing environment variables

The backend requires `DATABASE_URL` and matching Clerk server keys unless isolated local demo mode is explicitly enabled. The frontend requires `VITE_CLERK_PUBLISHABLE_KEY` on the Clerk path. Use `.env.example` as a name-only reference and do not print `.env`.

### PostgreSQL, Supabase, or TLS errors

Verify the sanitized host, database, port, SSL mode, and network route. Supabase direct connections may require IPv6; the session pooler is appropriate when the local network only provides IPv4. On Windows, the API start script uses Node's system CA store. Do not disable certificate verification or point production at the local demo database.

### API is connected but a page is empty

Check the API log for the route status without logging tokens. Confirm that the request is authenticated, the migration/schema exists, and the signed-in account owns the requested data. Refresh the page after policy changes so React Query can invalidate its cached data.

## Roadmap

The following items are intentionally not claimed as complete:

- Confirm and document a production deployment target for the long-running API.
- Apply and verify migrations against the final Supabase project after a read-only schema review.
- Add CI coverage for the browser-level Clerk flow and database migration checks.
- Add a repository `LICENSE` file if the project owner wants the MIT declaration in `package.json` to be distributed as a file.

## Contributing

1. Create a focused branch.
2. Preserve the synthetic-only boundary and never add arbitrary target URLs.
3. Keep authentication and ownership decisions server-side.
4. Add or update tests for policy, persistence, and API behavior.
5. Run typecheck, builds, and relevant tests before opening a review.
6. Review generated migration SQL and avoid destructive operations.
7. Never commit `.env`, credentials, tokens, database dumps, or CA material.

## License

The root `package.json` declares `MIT`, but this repository currently has no `LICENSE` file. Confirm the project owner's licensing decision and add the corresponding file before publishing a formal open-source release.
