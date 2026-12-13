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
