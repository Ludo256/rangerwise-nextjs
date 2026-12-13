# Documentation guide

This folder is organized by topic and remains flat so related project guidance
is easy to find without hiding it in nested folders. Use this index to identify
the authoritative document and whether it describes current behavior, design
guidance, or a proposal.

## Document map

| Topic | Document | Status and scope |
| --- | --- | --- |
| Domain concepts and invariants | [data-model.md](./data-model.md) | Current domain reference; implementation boundaries are called out separately. |
| Authentication and authorization | [authentication.md](./authentication.md) | Current application behavior, including known limitations. |
| Roles and permission levels | [roles.md](./roles.md) | Working proposal; candidate levels are not a specification of current behavior. |
| Audit records and limitations | [auditing.md](./auditing.md) | Current audit behavior and operational/privacy limitations. |
| Application and test architecture | [architecture.md](./architecture.md) | Layer boundaries, module organization, and testing strategy. |
| Local development | [development.md](./development.md) | Prerequisites, local setup, and common commands. |
| Visual identity and accessibility | [visual-identity.md](./visual-identity.md) | Approved design guidance. |

## How to use these documents

- Treat a document marked as current as a description of intended/current
  behavior within its stated scope. For implementation details, verify against
  the code and tests.
- Treat proposals and open questions as undecided; do not infer that they are
  implemented requirements.
- If documents appear to conflict, prefer the source listed for that topic.
  Raise a documentation update when the source itself is ambiguous or stale.
- HTTP API contracts do not yet have a maintained, consolidated reference.
  Check the relevant route handlers and tests.
- Record durable, accepted design decisions in [decisions/](./decisions/);
  keep unresolved questions in the relevant topic document.
