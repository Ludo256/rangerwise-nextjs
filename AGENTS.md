## Pre-launch development

The app is not live. Do not design or request data migrations, backward
compatibility, or legacy API support for existing app behavior unless the user
explicitly asks for them. Change the current implementation and database
baseline directly when needed. This does not authorize resetting or deleting
any existing database; follow the repository's database safety procedures.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project documentation

Before changing application behavior or the database schema, read the relevant
documentation in `docs/`. In particular, consult `docs/data-model.md` for the
agreed domain model and implementation status, and `docs/authentication.md` for
authentication, organization access, and authorization requirements. Keep
relevant documentation in `docs/` aligned with implementation changes. Do not
edit `README.md` unless the user explicitly asks you to.

## Frontend visual identity

Before creating or changing frontend visuals, read and follow the
[RangerWise Visual Identity Guide](docs/visual-identity.md). Reuse the shared
brand assets and existing UI patterns, and update the guide when the visual
identity intentionally changes.
