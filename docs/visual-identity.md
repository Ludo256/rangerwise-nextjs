# RangerWise Visual Identity Guide

**Status:** Approved visual identity and accessibility guidance. See
[the documentation guide](./index.md) for the full documentation map.

This guide is the reference for people and AI agents creating or changing
RangerWise frontend visuals. Apply it alongside existing component patterns
and accessibility requirements; do not treat it as permission to change
functionality or redesign unrelated screens.

## Brand

RangerWise connects park operations, systems, and visitor information. Its
name honors the rangers whose work has long been central to managing parks.
The identity should feel trustworthy, grounded, welcoming, and practical:
professional enough for operations, approachable enough for visitors.

Design for national parks, parks and recreation areas, and other outdoor
destinations worldwide. Avoid implying that all parks are mountainous or
forested, or borrowing the insignia of a particular park authority.

Lead marketing with a love of nature and respect for the people who care for
these places. Connectivity is in service of their work and visitors' experiences,
not the centerpiece of the story. Use nature-led imagery and inclusive language
for the range of park landscapes and infrastructure. Describe future connections
as a vision rather than presenting unimplemented integrations as available.

## Logo: Forest & Sage

The approved logo combines a dark-green ranger shield, a pale landscape, and a
sage route with connected points. It represents stewardship and connected
information. The full lockup pairs the badge with the wordmark **RangerWise**,
with the capital `R` and `W` preserved in both English and French.

- Use the shared [`Brand` component](../app/components/shared/brand.tsx) for the
  full lockup. Its reusable shield asset is [`public/illustrations/brand-mark.svg`](../public/illustrations/brand-mark.svg)
  and is decorative because the adjacent wordmark supplies the name. A link
  using it must retain the accessible name “RangerWise”.
- The standalone app icon is [`app/icon.svg`](../app/icon.svg). Its shield
  geometry and colors must stay in sync with the shared component. Preserve the
  `80 × 80` viewBox, aspect ratio, and transparent surroundings.
- The default UI lockup uses a 40 × 40 CSS-pixel badge and the existing
  wordmark size. Authentication pages use the larger 56 × 56 badge and
  proportionally larger wordmark. Allow breathing room around the badge; do not crop, stretch,
  rotate, add effects to, or rearrange its elements.
- Use the approved lockup on light backgrounds with adequate contrast. The
  reversed [`brand-mark-light.svg`](../public/illustrations/brand-mark-light.svg)
  variant is approved for the dark Forest dashboard sidebar only: it uses the
  same shield geometry with a soft-paper shield, Forest landscape, and Ranger
  green route. Pair it with a white RangerWise wordmark and verify legibility
  at the rendered size. Do not invent other reversed, monochrome, or smaller
  variants.
- Do not replace the sage route or sun with yellow or substitute a different
  logo concept. Yellow may still be used when required for semantic warning
  states; distinguish warnings with text or icons, not color alone.

## Palette

These are the approved Forest & Sage identity colors.

| Color | Hex | Role |
| --- | --- | --- |
| Forest | `#174C39` | Shield and “Ranger” wordmark; strong brand color |
| Ranger green | `#397B5E` | “Wise” wordmark; secondary brand accent |
| Pale canopy | `#C3E7C4` | Shield border and landscape |
| Sage | `#83C9AD` | Connected route, nodes, and sun inside the shield |
| Soft paper | `#F8FBF3` | Light backdrop for presenting the identity |

Use restrained green accents and light neutral surfaces; maintain clear
hierarchy rather than coloring every element. The existing Tailwind `emerald`
and `stone` scales are mapped to Forest & Sage in
[`app/globals.css`](../app/globals.css), so their existing utilities apply the
shared palette across screens. White cards provide contrast against soft paper.
Reuse these scales and existing components instead of hard-coding alternative
greens. The logo and its SVG icon keep explicit approved color values to
remain identical. Preserve distinct semantic error, warning, and success
states; never communicate them by color alone.

On soft paper, forest has approximately **9.43:1** contrast and ranger green
**4.82:1**. On forest, pale canopy is approximately **7.30:1** and sage
**5.13:1**. These measurements apply only to those exact color pairs; check
the actual foreground and background used in each interface. Target WCAG 2.2
AA: at least 4.5:1 for normal text, 3:1 for large text and relevant UI
components, and do not rely on color alone to convey meaning.

## Typography and layout

- Use Geist Sans, already loaded in [`app/layout.tsx`](../app/layout.tsx) and
  applied by [`app/globals.css`](../app/globals.css), with the existing system
  fallbacks. Geist Mono is available for code or technical values, not body copy.
- Use clear, concise headings with semibold weight and tight tracking; use
  comfortable body line height and readable sentence case. Reserve small,
  tracked uppercase labels for short contextual headings.
- Follow the existing spacing scale and responsive layouts. The landing page
  is more expressive; dashboard screens should prioritize scanning, density,
  and task completion.
- Keep the dashboard header and module navigation visible while its content
  scrolls. Allow the module navigation to scroll independently when it does not
  fit, including on short or narrow screens.
- Keep the dashboard breadcrumb on the left of the utility header and search,
  notification, and about affordances on the right. Until those controls work,
  make their unavailable state clear rather than implying an action succeeded.
- The dashboard's Forest sidebar groups links under Workspace, Park, and
  Communication. Place the park selector under the brand and keep Organization
  and user controls at the bottom. The sidebar can collapse to an icon rail on
  wider screens; keep labels available to assistive technology and provide
  visible focus and a clear expanded/collapsed control.
- Favor light backgrounds, subtle stone borders, rounded cards, and restrained
  shadows. Buttons and inputs should remain visually distinct and consistent
  with neighboring components. Do not rely on decorative imagery to explain
  essential information.

## Interaction, accessibility, and language

- Reuse existing controls such as [`Select`](../app/components/shared/select.tsx),
  [`Modal`](../app/components/shared/modal.tsx), the animated
  [`Collapsible`](../app/components/shared/collapsible.tsx) shell for expandable content,
  and the shared toast system rather
  than introducing competing patterns. Preserve keyboard support, visible
  focus, accessible labels, and screen-reader status and error messages.
- Input, select, and secondary-action borders use `stone-400` on white or
  soft paper for at least 3:1 contrast; decorative card borders can be lighter.
  Check borders again if surfaces change.
- Support narrow screens and long English and French labels. Localize new
  visible text using the existing [translations](../src/lib/translations.ts).
- Keep motion subtle and respect `prefers-reduced-motion`; do not make motion
  necessary to understand a state.
- Preserve existing user choices and permissions. When changing a visual
  surface, test its relevant states, interactions, and responsive behavior.

## Maintaining this guide

When an approved identity decision changes, update this guide and the shared
assets together. Verify the app icon and UI logo still match, check contrast
for actual UI color pairs, and review the result at normal and small sizes.
