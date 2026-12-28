# Frontend architecture

This repository contains the RangerWise web frontend. Authentication, domain
rules, authorization, persistence, and HTTP API handlers belong to the separate
backend repository.

```text
Browser → Next.js UI and server actions → RangerWise API → backend storage
```

## API integration

- `src/lib/backend-api.ts` is the server-only HTTP transport. It reads the
  `RANGERWISE_API_URL` origin, appends `/v1`, attaches the bearer token from
  the HttpOnly cookie, and disables caching for user-specific requests.
- Server actions under `app/actions/` are thin API adapters for user-triggered
  operations. They must not reproduce backend domain rules or authorization.
- Pages and components own presentation, navigation, local form state, and
  user feedback. Backend responses remain authoritative for validation and
  access control.
- The API contract is published at `http://localhost:3010/docs#/`. The
  dashboard reads memberships, organization names, and content languages
  from `GET /v1/me`. Onboarding creates a blank organization using a
  localized `name`; the API derives the languages from its keys.

## UI modules

Components are grouped by feature under `app/components/`. Shared controls,
branding, translations, and providers live under `app/components/shared/`.
Static brand assets are in `public/`.

The trail workspace lists published trails, activities, statuses, and
condition tags. It sends `nextCursor` back as `after` for pagination and
counts across published pages because the API does not return a total.
Create, rename, and delete use the resource's `POST`, `PATCH`, and `DELETE`
endpoints. These submit unpublished proposals for all four resource types;
they never modify the published list directly. Renames update the name only
and preserve other published fields. Edit and delete requests identify the
published version shown in the UI so the API can reject stale proposals.
No review, approval, draft management, or change sets are implemented.
Other modules remain visible as placeholders where integration is unavailable.

The Organization module lists active memberships and their published roles.
Administrators with the relevant grants can invite an email address and select
a published role. `POST /v1/organizations/{orgId}/members` creates a pending
invitation and returns its ID; the UI provides a link to share privately.
Only accepting the invitation creates the membership. Administrators can
still remove access by setting a membership to `INACTIVE`; this does not delete
the user's account. The Roles section reads
the permission catalog from `GET /v1/permissions` and submits create, edit,
and delete proposals through the role resource endpoints. Users who can approve
their own role changes get **Create**, **Save changes**, or **Delete**, which
publish atomically through the batch endpoint, with **Send for review** or
**Request deletion** in a dropdown to submit without publishing. Users without
approval rights only see the review option. These buttons use the shared
`ReviewActionButton` in `app/components/shared/split-button.tsx`, which other
reviewed resources should reuse. Only
published roles can be assigned. Reviewing existing drafts, ownership changes,
and administrative invitation history, resend, and revoke remain out of scope.

## Testing

Vitest covers frontend behavior and components. Backend database, HTTP API, and
domain integration tests belong in the backend repository.