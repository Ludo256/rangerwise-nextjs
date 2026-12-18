# Documentation guide

This folder is organized by topic and remains flat so related project guidance
is easy to find without hiding it in nested folders. Use this index to identify
the authoritative document and whether it describes current behavior, design
guidance, or a proposal.

## Document map

| Topic | Document | Status and scope |
| --- | --- | --- |
| Domain concepts and invariants | [data-model.md](./data-model.md) | Current domain reference; implementation boundaries are called out separately. |
| Authentication integration | [authentication.md](./authentication.md) | Frontend token handling and API sign-in flow. |
| Frontend architecture | [architecture.md](./architecture.md) | UI structure, API boundary, and frontend testing. |
| Local development | [development.md](./development.md) | Prerequisites, API configuration, and common commands. |
| Visual identity and accessibility | [visual-identity.md](./visual-identity.md) | Approved design guidance. |

## How to use these documents

- Treat a document marked as current as a description of intended/current
  behavior within its stated scope. For implementation details, verify against
  the code and tests.
- Treat proposals and open questions as undecided; do not infer that they are
  implemented requirements.
- If documents appear to conflict, prefer the source listed for that topic.
  Raise a documentation update when the source itself is ambiguous or stale.
- The backend Swagger UI is the API contract source: `http://localhost:3010/docs#/`.
  Its response schemas are incomplete; verify actual response payloads with the
  backend team before relying on undocumented fields.
