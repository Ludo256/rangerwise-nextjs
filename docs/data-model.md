# Data model

**Status:** Current domain reference. This document describes the concepts,
relationships, and invariants for RangerWise; it is not an API contract or a
complete implementation inventory. See [the documentation guide](./index.md)
for authoritative sources by topic.

Authorization and audit behavior are documented in
[authentication.md](./authentication.md) and [auditing.md](./auditing.md).
HTTP API contracts do not yet have a maintained, consolidated reference; use
the relevant route handlers and tests.

## Purpose and tenancy

RangerWise helps organizations manage and communicate information about assets
in a park. Trails are one kind of asset, alongside roads, access points, and
other park infrastructure. An organization is the tenant boundary for its park
assets, staff, condition options, updates, reports, and displays.
Organization-specific data belongs to one organization and must not reference
another organization's data.

## Core concepts

- **Organization:** Owns park assets and selects the languages used for its
  multilingual content.
- **Park asset:** An organization-owned, nameable and manageable feature of a
  park. Assets share common metadata, visibility, lifecycle, and condition
  history, with type-specific attributes where needed.
- **Trail:** A route asset with a multilingual name, optional parent trail,
  difficulty, and allowed-use attributes. Its parent hierarchy cannot contain
  cycles.
- **Road:** A park asset with the same common capabilities as a trail, except
  for public trail reports.
- **Access point:** A park asset with the same common capabilities as a trail,
  except for public trail reports.
- **Status:** An organization-defined option describing an asset's main state,
  such as open or closed.
- **Condition tag:** An organization-defined option describing an additional
  asset condition, such as muddy, dry, or snowbound.
- **Condition update:** An official publication of an asset's condition. It has
  exactly one status and zero or more condition tags.
- **Trail report:** An observation about a trail submitted by a member of the
  public or staff. Reports apply to trails only and are not official updates,
  even if they inform one.
- **Display:** An organization-owned presentation configuration with a name,
  an ordered selection of park assets, and choices about which asset
  information to show.

## Asset lifecycle and visibility

Each asset belongs to one organization. Trails may have an optional parent
trail in that same organization; trail hierarchies cannot contain cycles. Assets
may be private or public. Public visibility is independent of condition
updates: an update is publicly accessible only through its active public
asset.

Archiving retains an asset's data and history. Archived assets cannot be edited,
restored, or made publicly accessible. Archiving a trail also archives its
descendants; archived trails cannot be selected as parents.

## Condition history and reports

A newly created asset has no condition update. Its first update must establish
a status. Each update records a complete effective condition state: one status
and the set of condition tags in effect.

An update may set or retain the status and keep, add, remove, or replace
condition tags. Partial changes apply to the state at the update's effective
time. Updates at the same effective time are ordered by creation sequence, with
later updates taking precedence. A single update cannot both add and remove the
same tag. Published updates are historical records; corrections are represented
by later updates rather than editing or deleting history.

A report records an observation and its observation time, separately from the
time it was submitted. It may be marked unreliable, but it does not change the
official condition state and is not linked to an update.

## Multilingual content

Organizations choose the languages required for their content. English and
French are currently supported. Asset names and public display names require
nonblank translations in the organization's required languages when saved.
Adding a required language can leave existing content temporarily untranslated;
that content must be identifiable for completion.

Statuses and condition tags have organization-specific multilingual names.
Changing an option's name changes the label wherever it is displayed, including
historical updates. An option referenced by condition history cannot be
deleted.

## Displays

A display belongs to one organization and presents an ordered selection of its
park assets. An asset appears at most once in a display. The display name is
multilingual, and its configuration explicitly selects which asset attributes
to show; asset names are always shown.

A display may be public or internal. Public displays are viewable by anyone
with the link and include only active public assets. Internal displays are
restricted to authorized organization members. A display's public identifier
identifies it but is not an access credential.

## Implementation status and boundaries

Immediate asset condition updates are supported; future scheduling, applying
future updates, editing updates, and cancelling updates are deferred. Geographic
asset data management and validation are also not implemented. These statements
describe broad scope, not a complete feature inventory; verify current behavior
against the code and tests.

## Open design questions

- What storage format and validation rules should apply to geographic data for
  each asset type?
- Which type-specific metadata fields belong on each kind of park asset?
- How should missing translations for entity types beyond assets and displays
  be presented while they are being completed?
