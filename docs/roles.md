# Roles and permissions

**Status:** Working proposal. Candidate control levels below are not a
specification of current implementation. See [authentication.md](./authentication.md)
for current behavior and [the documentation guide](./index.md) for topic
ownership.

This is a working design for defining permissions by object and operation.
The tables list candidate control levels, not final decisions about which levels
apply to each operation. It is a reference for future changes, not a description
of current implementation.

Public is a kind of role with its own set of permissions. Public trail report
access uses the same trail report permissions as other roles, rather than a
separate report object or permission table. Public permission guardrails will
be designed and implemented later.

## Control levels

| Level | Meaning |
| --- | --- |
| `none` | The operation is not allowed. |
| `own` | The operation is allowed for reports or condition updates first created by the actor. |
| `any` | The operation is allowed for any applicable object in the organization. |

### Implied read access

- Create grants read access to the actor's own items when `own` is available
  for that object's read permission; otherwise, it grants `any` read access.
- Update or Delete at `own` grants read access to the actor's own items.
- Update or Delete at `any` grants read access to any applicable item.
- Explicit read access and implied access combine; the broader scope applies.

How anonymous creators are identified for `own` access remains to be decided.

## Trail module

### Trail

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Trail condition tag

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Trail condition update

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `own`, `any` |
| Update | `none`, `own`, `any` |
| Delete | `none`, `own`, `any` |
| Publish | `none`, `own`, `any` |
| Unpublish | `none`, `own`, `any` |

A trail condition update has a "published by" field. It cannot be publicly available
without that field. The remaining publication and unpublication lifecycle is
to be defined.

### Trail status

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Trail report

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `own`, `any` |
| Update | `none`, `own`, `any` |
| Delete | `none`, `own`, `any` |
| Moderate | `none`, `any` |

## Road module

### Road

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Road condition tag

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Road condition update

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `own`, `any` |
| Update | `none`, `own`, `any` |
| Delete | `none`, `own`, `any` |
| Publish | `none`, `own`, `any` |
| Unpublish | `none`, `own`, `any` |

### Road status

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

## Access point module

### Access point

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Access point condition tag

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Access point condition update

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `own`, `any` |
| Update | `none`, `own`, `any` |
| Delete | `none`, `own`, `any` |
| Publish | `none`, `own`, `any` |
| Unpublish | `none`, `own`, `any` |

### Access point status

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

## Displays module

### Display

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

## Organization module

### Organization

| Operation | Candidate control levels |
| --- | --- |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Manage required languages | `none`, `any` |

### Role

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |
| Assign | `none`, `any` |

Managing role definitions and assigning roles are separate permissions.
An actor may grant or assign only permissions they hold, including their
scope. An actor cannot modify an assigned role to increase their own access.
The owner role and public-role guardrails are protected separately. A role in
use cannot be deleted until its assignments are resolved.

### Organization member

| Operation | Candidate control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

See [authentication and authorization](./authentication.md) and
[the data model](./data-model.md) for the current behavior.
