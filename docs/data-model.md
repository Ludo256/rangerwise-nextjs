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

RangerWise helps organizations manage trails, roads, access points, and other
park infrastructure. An organization is the tenant boundary for its assets,
staff, condition options, updates, reports, and displays.
Organization-specific data belongs to one organization and must not reference
another organization's data.

## Organization module

- **Organization:** Owns its trails, roads, access points, and displays. It
  selects the languages required for multilingual content.

Organizations support English and French. Required translations must be
nonblank when saved. Adding a required language can temporarily leave existing
content untranslated, and that content must remain identifiable.

New organizations receive editable bilingual starter data:

- Trail statuses: Open, Closed, and Warning.
- Trail condition tags: Dry, Wet, Muddy, Icy, Snow covered, Flooded, Fallen
  trees, Erosion, Overgrown, and Wildlife activity.
- Trail usages with SVG icons: Hiking, Trail running, Cycling, Horseback
  riding, Snowshoeing, and Cross-country skiing.

These are options, not conditions applied to trails. They are created only
when an organization is created; existing organizations are not changed.

## Trail module

- **Trail:** An organization-owned route with a multilingual name, optional
  parent trail, difficulty, and allowed-use attributes.
- **Trail status:** An organization-defined option describing a trail's main
  state.
- **Trail condition tag:** An organization-defined option describing an
  additional trail condition.
- **Trail usage:** An organization-defined activity with a multilingual name
  and optional SVG icon. A trail can have several usages, each with an optional
  multilingual comment. A nonempty comment must be provided in every
  organization-required language. An assigned usage cannot be deleted. Date
  periods are not currently supported. Icons are limited to 64 KiB of UTF-8 SVG containing
  basic shapes; scripts, external resources, styles, and other active content
  are rejected.
- **Trail condition update:** An official trail condition publication with
  exactly one trail status and zero or more trail condition tags.
- **Trail report:** An observation submitted about a trail by the public or
  staff. It is separate from the official trail condition and is not linked to
  a condition update.

A trail is private or public. Public visibility is independent of trail
condition updates: an update is accessible only through an active public trail.
Trails may have a parent trail in the same organization; the hierarchy cannot
contain cycles.

Archiving retains a trail and its history. Archived trails cannot be edited,
restored, or made public. Archiving a trail also archives its descendants;
archived trails cannot be selected as parents.

## Road module

- **Road:** An organization-owned road with road-specific type, metadata,
  visibility, lifecycle, and condition history.
- **Road status:** An organization-defined option describing a road's main
  state.
- **Road condition tag:** An organization-defined option describing an
  additional road condition.
- **Road condition update:** An official road condition publication with exactly
  one road status and zero or more road condition tags.

Road statuses and condition tags are specific to the road module and cannot be
used with trails or access points.

## Access point module

- **Access point:** An organization-owned location with access-point-specific
  type, metadata, visibility, lifecycle, and condition history.
- **Access point status:** An organization-defined option describing an access
  point's main state.
- **Access point condition tag:** An organization-defined option describing an
  additional access-point condition.
- **Access point condition update:** An official access-point condition
  publication with exactly one access-point status and zero or more
  access-point condition tags.

Access-point statuses and condition tags are specific to the access-point
module and cannot be used with trails or roads.

## Condition history

A newly created asset has no condition update. Its first update establishes the
status for that asset type.

Each update records a complete effective condition state. Updates may keep,
set, add, remove, or replace condition tags of the same asset type. Updates at
the same effective time are ordered by creation sequence, with later updates
taking precedence. One update cannot both add and remove the same tag.

Published updates are historical records; corrections are represented by later
updates rather than editing or deleting history. A status or condition tag
referenced by condition history cannot be deleted.

Changing a status or condition-tag name changes the label wherever it appears,
including historical updates.

## Displays module

- **Display:** An organization-owned presentation configuration with a
  multilingual name, an ordered selection of trails, roads, and access points,
  and explicitly selected asset attributes. Asset names are always shown.

A display may be public or internal. Public displays are viewable with the link
and include only active public assets. Internal displays are restricted to
authorized organization members. A display's public identifier is not an access
credential. An asset appears at most once in a display.

## Implementation status

Immediate trail condition updates are supported. Future scheduling, applying
future updates, editing updates, and cancelling updates are deferred. Road and
access-point implementations are not yet covered by this boundary.
The trail condition updates page starts with no trails selected unless a trail
is explicitly specified in the page URL. For selected trails it summarizes
current statuses and condition tags, with counts for options used by more than
one selected trail; trails without a current status are also identified.
Geographic data management and validation are not implemented.
Trail usages are managed internally and are not yet shown on public pages or
displays. They replace the previous bikes-allowed field.

## Open design questions

- What geographic data format and validation rules apply to trails, roads, and
  access points?
- Which type-specific metadata fields belong to trails, roads, and access
  points?
