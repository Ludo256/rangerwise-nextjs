# Roles and permissions

**Status:** Current specification for organization-assigned roles. See
[authentication.md](./authentication.md) for authentication and authorization
context and [the documentation guide](./index.md) for topic ownership.

This document defines role permissions by object and operation. Public access
is outside this role-permission model and is not included in the matrix below.
Existing public-report settings are unchanged by this specification.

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

Anonymous reports have no owner and are never accessible through `own` access.

## Trail module

### Trail

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Trail condition tag

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Trail usage

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

Assigning usages and editing their comments requires trail update access.
Trail editors can select any usage; trail readers can see assigned usages.

### Trail condition update

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `own`, `any` |
| Update | `none`, `own`, `any` |
| Delete | `none`, `own`, `any` |
| Publish | `none`, `own`, `any` |
| Unpublish | `none`, `own`, `any` |

A trail condition update has a "published by" field. It cannot be publicly available
without that field. Publish and Unpublish here define role permissions only; they
do not add or change publication lifecycle behavior.

### Trail status

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Trail report

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `own`, `any` |
| Update | `none`, `own`, `any` |
| Delete | `none`, `own`, `any` |
| Moderate | `none`, `any` |

## Road module

### Road

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Road condition tag

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Road condition update

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `own`, `any` |
| Update | `none`, `own`, `any` |
| Delete | `none`, `own`, `any` |
| Publish | `none`, `own`, `any` |
| Unpublish | `none`, `own`, `any` |

### Road status

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

## Access point module

### Access point

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Access point condition tag

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

### Access point condition update

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `own`, `any` |
| Update | `none`, `own`, `any` |
| Delete | `none`, `own`, `any` |
| Publish | `none`, `own`, `any` |
| Unpublish | `none`, `own`, `any` |

### Access point status

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

## Displays module

### Display

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

## Organization module

### Organization

| Operation | Allowed control levels |
| --- | --- |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Manage required languages | `none`, `any` |

### Role

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |
| Assign | `none`, `any` |

Managing role definitions and assigning roles are separate permissions.
An actor may grant or assign only permissions they hold, including their
scope. An actor cannot modify an assigned role to increase their own access.
The owner role is protected. A role in use cannot be deleted until its
assignments are resolved.

### Organization member

| Operation | Allowed control levels |
| --- | --- |
| Create | `none`, `any` |
| Read | `none`, `any` |
| Update | `none`, `any` |
| Delete | `none`, `any` |

See [authentication and authorization](./authentication.md) and
[the data model](./data-model.md) for the current behavior.
