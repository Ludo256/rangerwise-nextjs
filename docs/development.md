# Frontend development

## Requirements

- Node.js 24.15 or later in the Node.js 24 release line
- pnpm 12.28.0
- The RangerWise API running locally at `http://localhost:3010` for
  authenticated and data-backed screens

## Setup

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
```

Set `RANGERWISE_API_URL` in `.env.local` if the API is running at another
origin. The default is `http://localhost:3010`.

## Common commands

```sh
pnpm dev       # Start the Next.js development server
pnpm lint      # Run ESLint
pnpm build     # Create a production build
pnpm start     # Serve the production build
pnpm test      # Run frontend unit tests
```

Database, backend API, and domain integration tests are maintained in the
backend repository.