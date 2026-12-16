# Architecture

**Status:** Describes the current application structure and the intended
integration point for a future MCP surface. See [the documentation guide](./index.md)
for related topics.

## Application layers

```text
UI → Server Actions ─┐
HTTP clients → API ──┼→ Services → PostgreSQL
MCP clients → MCP ───┘
```

- **Server Actions**, **HTTP Route Handlers**, and the planned **MCP adapter**
  are separate entry points. Each handles interface-specific input and
  responses, resolves caller identity (including anonymous access where
  allowed), and passes explicit actor context to services. Actions are not
  HTTP endpoints.
- **Services** contain shared domain operations used by these entry points.
  They validate domain input, authorize operations, and perform transactional
  reads and writes without depending on adapter-specific request/response APIs.
  Adapters must call services rather than each other, and must not duplicate
  domain rules.
- **PostgreSQL** is accessed by services through the database layer
  (`getDb`/Drizzle and SQL). Database constraints, policies, and triggers
  enforce persistence invariants and provide defense in depth. The schema
  definitions are in `src/db/schema/`; database-specific behavior is also
  maintained in the SQL baseline.

MCP is planned, not implemented. Its authentication and protocol-specific
details remain to be decided; MCP tools should call the same services and
authorization rules as the other adapters.

## Module organization

Organize domain code by module across the repository rather than collecting
everything into files grouped only by technical layer. For example, trail
services, schema, actions, and tests live in their respective trail module
folders (`src/services/trails/`, `src/db/schema/trails/`,
`app/actions/trails/`, and `tests/trails/`). Displays follow the same pattern.
Use corresponding module folders for access points, roads, and other asset
types as those domains are implemented. Keep genuinely shared infrastructure
and cross-domain code in shared locations.

### UI components

Components follow the same module boundaries under `app/components/`:

- `trails/`: trail selection and editing, usages, condition updates, and options.
- `displays/`: display editing.
- `organizations/`: members, roles, languages, and organization switching.
- `onboarding/`: organization setup and invitation acceptance.
- `auth/`: sign-in, sign-up, account status, sign-out, and user preferences.
- `dashboard/`: dashboard-specific navigation.
- `shared/`: reusable UI controls, locale and toast providers, timestamps, and
  branding components. Reusable SVG assets live in `public/`, grouped under
  `icons/`, `icons/usages/`, and `illustrations/`.

Keep module-specific composition in its module folder, even when it uses shared
controls. Shared components must not depend on module-specific components.
Colocate CSS modules with their component. Import components directly from their
owning folder rather than adding re-export barrels or compatibility wrappers.

## Testing architecture

Test at the boundary that owns the behavior:

- **Unit:** isolated functions, validation, authorization decisions, or UI.
- **Database:** PostgreSQL queries, transactions, constraints, triggers, and
  row-level security against a disposable database.
- **Integration:** interactions across application components or services.
- **API:** HTTP contracts through Route Handlers; mocked Route Handler tests
  are unit tests.
- **E2E:** complete user workflows through the running application.

Database and API tests are integration tests with distinct setup needs.
Exercise authorization and validation at every enforcing boundary. Place tests
under the matching domain folder in `tests/` when practical; keep shared
fixtures and cross-domain tests in shared locations. Vitest test suffixes are
`.unit`, `.database`, `.integration`, `.api`, or `.e2e` before `.test` or
`.spec`. Database tests must use a dedicated disposable PostgreSQL database.
See [development.md](./development.md) for test commands and setup.
