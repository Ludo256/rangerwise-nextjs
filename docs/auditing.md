# Auditing

**Status:** Current audit scope, privacy considerations, and limitations. See
[the documentation guide](./index.md) for related topics.

The database maintains two audit streams:

- **Data changes** in `data_audit_events`, captured by PostgreSQL triggers in
  the same transaction as the write. Coverage includes user preferences,
  organizations and membership, roles and invitations, trails and their
  condition history, trail usages and assignments, displays, and trail reports
  and public-report settings. Usage icon SVG content is included in audit
  records.
- **Authentication activity** in `authentication_audit_events`, recorded by
  the HTTP authentication route for sign-up, sign-in, sign-out, password
  operations, and session revocation.

There is no in-app audit viewer or automatic retention policy. Restrict access
to the audit tables and their backups to authorized operators.

## Recorded data and attribution

Data events identify the actor when verified actor context is set in the
transaction. Changes made without that context have an unknown actor (`NULL`);
the database caller is not assumed to be the affected user. Events identify an
entity, operation (`create`, `update`, or `delete`), and changed database
fields. Creation records resulting values, deletion records previous values,
and updates record only fields that changed. Events are written transactionally
with the change, so they commit or roll back together.

Authentication events record the event, outcome, status code, timestamp, and
verified user ID when available. For JSON email sign-up and sign-in requests,
the attempted email may also be recorded. User agent is client-supplied. The
application does not store passwords, password hashes, cookies, session
tokens, or request bodies in these events.

IP address and country are omitted unless `AUDIT_CLIENT_IP_HEADER` and/or
`AUDIT_COUNTRY_HEADER` names are configured. Configure these only for headers
that a trusted proxy overwrites on every request; client-supplied forwarding or
location headers are not trustworthy. The application accepts one valid IP
address and a two-letter country code. Country is supplied by the proxy; the
application does not perform geolocation.

## Limitations

Audit tables reject updates, deletes, and truncation through database triggers,
but a database owner or administrator can disable those triggers. This is not a
tamper-proof or independently replicated security log. Existing records are
not backfilled, and events do not prove activity that happened before auditing
was enabled.

Authentication failures that occur before the application receives a request
or while the database is unavailable cannot be guaranteed to be recorded. If
writing an authentication audit event fails, the request fails and the error
is logged. Authentication events describe the HTTP endpoint outcome; for
example, a successful sign-out response does not prove that an active session
was revoked.

Audit records can contain personal or sensitive content, including submitted
trail-report text. Any future audit reader must enforce access control and
tenant isolation before exposing these records.
