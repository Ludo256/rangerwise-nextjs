# Authentication and authorization

**Status:** Current identity and access behavior, including known limitations.
See [the documentation guide](./index.md) for related topics.

## Authentication

The app uses Better Auth for email/password authentication and PostgreSQL
sessions. Its HTTP endpoints are under `/api/auth/**`; the client is exported
from `src/lib/auth-client.ts`.

Configure `DATABASE_URL`, `BETTER_AUTH_URL`, and a unique
`BETTER_AUTH_SECRET` of at least 32 characters. Production must use HTTPS.
See [development.md](./development.md) for local environment and database
setup.

Email verification, password-reset delivery, and OAuth providers are not
configured. New passwords must be 8–128 characters.

Use `getSession` from `src/lib/auth-guard.ts` to read the current session in a
Server Component, Server Action, or Route Handler. Use `requireSession` when
authentication is mandatory; it throws `AuthenticationRequiredError` for an
unauthenticated request. These helpers establish identity only. Each operation
must separately authorize organization and resource access.

## Organization access

After sign-up, users go to onboarding to create an organization or accept an
invitation. A user without organization membership is directed to onboarding
when accessing the dashboard. Members may belong to multiple organizations;
access is evaluated against the selected organization on each request.

Owners have full organization access. Other members have the permissions of
their assigned custom role; a member without a role has no write permissions.
Permission checks are required at each operation. Database row-level security
also enforces tenant isolation when the application connects with a role
subject to those policies. Create, update, and delete permissions imply read
access to that resource. Role management and role assignment are separate
permissions; actors cannot grant permissions they do not hold. The last owner
cannot be removed or downgraded.
Members can read the basic organization identity, required languages, and owner
role identity needed to navigate the dashboard without general organization
read access.
Role assignment checks can inspect a specific target and whether a role is
grantable without granting general role or member read access.

New organizations have editable Administrator and Staff custom roles with
identical starter permissions. Both have broad access to trail and display
operations and can read organization, role, and member information. They cannot
manage the organization, required languages, roles, members, or public
permissions by default. The creator is assigned the separate owner role.

## Public trail reports

Organizations configure public report creation and reading separately.
Anonymous visitors and signed-in non-members use the public permissions;
members use their role permissions, in addition to public access. Public
submissions are unauthenticated when enabled. No application-level rate
limiting or abuse prevention is implemented; use trusted edge controls before
enabling public submissions.

Members with `trail_reports_moderate` can mark or restore a report's
reliability. `public_permissions_manage` controls changes to public report
access. New organizations enable public submission and disable public reading
by default. New Staff roles receive report create, read, and reliability
permissions, but not public-permission management. Existing custom roles do
not receive newly introduced permissions automatically.

## Invitations

Member managers can create invitations and privately share generated links;
the app does not send invitation email. Links are single-use and expire after
seven days. Acceptance requires signing in or registering with the invited
email and explicitly accepting. Email verification is not configured, so the
link must be shared only with its intended recipient. Invitation tokens are
not stored in plaintext. Authorized member managers can copy links again while
the application secret remains unchanged; rotating it prevents recovering
existing links, although already-shared links remain valid until expiry or
revocation.

See [auditing.md](./auditing.md) for authentication and user-change audit
coverage and privacy limitations.
