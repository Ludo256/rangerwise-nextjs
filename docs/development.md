# Development

**Status:** Local setup and common development commands. See
[the documentation guide](./index.md) for related topics.

## Requirements

- Node.js 24.15 or later in the Node.js 24 release line
- pnpm 12.28.0
- PostgreSQL 14 or later for local database-backed features

## Setup

Install dependencies and create a local environment file:

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
```

Set the database URL, canonical local app URL, and a unique
`BETTER_AUTH_SECRET` of at least 32 characters in `.env.local`. See
[authentication.md](./authentication.md) for authentication configuration.

The baseline in `src/db/baseline.sql` defines database functions, triggers,
and policies; Drizzle defines the application schema. Keep them aligned when
changing database behavior.

For an existing database created before the role-assignment access fix, back up
the database and apply `scripts/upgrade-role-assignment-access.sql` as the
schema owner, with the application schema first in `search_path`, before
deploying the updated application. The script is transactional, repeatable,
and does not reset data. Newly initialized databases already include the fix.

### Resetting a disposable database

`pnpm db:reset --confirm=<database name>` drops all non-system schemas and
their contents, recreates `public`, applies the baseline in a transaction, and
runs `drizzle-kit push --force`. Set `NODE_ENV=development` and `DATABASE_URL`;
the confirmation must match the connected database's name. The push may remove
baseline objects not represented in Drizzle. If it fails, the database remains
reset to the baseline. The reset does not reset database-level objects such as
roles or large objects, and does not preserve schema ownership or permissions.
The connected role must be able to drop and create schemas. Use only a
dedicated disposable database, never a shared or production database, and stop
other application connections first.

### Resetting and bootstrapping Jasper data

`NODE_ENV=development pnpm db:bootstrap --confirm=<database name>` calls the
reset script above, then creates the owner through Better Auth and imports
`scripts/bootstrap-data/` through the organization, trail-option, trail, and
condition-update services. All reset warnings and prerequisites apply. Stop
the development server before running it.

Supply `BOOTSTRAP_OWNER_PASSWORD` through your shell environment or an ignored
local environment file; it must contain 8–128 characters. Passwords must not
be committed. The owner email is `ludovic.ldoucet.dev@gmail.com`. Configure
`BETTER_AUTH_URL` and `BETTER_AUTH_SECRET` as for the application.

The command validates fixtures and imports before resetting, verifies owner
sign-in and persisted organization/trail/condition data afterward, and closes
its database connection. A failure exits nonzero; because services commit
individually, a failed bootstrap can leave partial data. Correct the error and
rerun the reset-and-bootstrap command.

Trails are private, with dogs disabled and no usage assignments because the
fixtures do not provide verified allowed-use attributes. No parent hierarchy is inferred.
Difficulty, bilingual names, statuses, and condition tags come from the
fixtures. Matching bilingual starter options are reused, and other starter
options remain available alongside the imported options. Condition updates are
published at bootstrap time: the current
service does not accept historical effective dates or descriptions. Source
dates and full bilingual comments remain in the JSON files, not in the
published update. The standalone Node.js command resolves the project's
TypeScript imports and Next.js server-only marker without starting Next.js.

## Common commands

```sh
pnpm dev       # Start the development server
pnpm lint      # Run ESLint
pnpm build     # Create a production build
pnpm start     # Serve the production build
pnpm test      # Run all Vitest projects once
pnpm test:unit # Run unit tests only
```

Other test projects can be run with `pnpm test:database`,
`pnpm test:integration`, `pnpm test:api`, or `pnpm test:e2e`. `pnpm test:watch`
runs Vitest in watch mode. Database tests require a dedicated disposable
PostgreSQL database configured through `.env.test` or `TEST_DATABASE_URL`;
never point tests at a development, shared, or production database.
