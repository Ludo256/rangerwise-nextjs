# Frontend architecture

This repository contains the RangerWise web frontend. Authentication, domain
rules, authorization, persistence, and HTTP API handlers belong to the separate
backend repository.

```text
Browser → Next.js UI and server actions → RangerWise API → backend storage
```

## API integration

- `src/lib/backend-api.ts` is the server-only HTTP transport. It reads
  `RANGERWISE_API_URL`, attaches the bearer token from the HttpOnly cookie, and
  disables caching for user-specific requests.
- Server actions under `app/actions/` are thin API adapters for user-triggered
  operations. They must not reproduce backend domain rules or authorization.
- Pages and components own presentation, navigation, local form state, and
  user feedback. Backend responses remain authoritative for validation and
  access control.
- The API contract is published at `http://localhost:3010/docs#/`. Response
  schemas are incomplete in the current Swagger document; avoid depending on
  undocumented response properties without confirming them with the backend.

## UI modules

Components are grouped by feature under `app/components/`. Shared controls,
branding, translations, and providers live under `app/components/shared/`.
Static brand assets are in `public/`.

The dashboard currently reads organizations and trails from the API. Other
modules remain visible as placeholders where the API contract or frontend
integration is not yet available. Do not remove those navigation entries just
because a screen is not connected yet.

## Testing

Vitest covers frontend behavior and components. Backend database, HTTP API, and
domain integration tests belong in the backend repository.