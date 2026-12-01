---
name: layout-spacing
description: Set grouping, spacing rhythm, alignment, reading order, hierarchy, responsive structure, safe areas and room for translated text, in Tailwind, for web and native. Use when laying out a screen, fixing uneven spacing or misalignment, making a layout responsive, or when something clips, overflows or breaks at narrow widths, zoom or RTL.
---

# Layout and Spacing

Write fixes in the project's spacing scale. The numbers below are defaults for when the project has none. A finding needs a failure you can show — a clip, an overlap, a misread group — not a value you'd have picked differently.

## Rhythm

- Everything on a 4px grid (Tailwind's default scale). Margins, paddings, gaps and fixed heights are multiples of 4; 2px only for nudges inside small controls.
- Same thing, same size: every row in a list shares one height and gap; every card in a row shares one padding.
- Remove one-off values (`mt-[13px]`, `py-[11px]`).
- Density: compact panels/sidebars ~16, cards 20–24, page edges 24–32 (16 on phones).

## Grouping

- Group with space first, background shapes second, lines last. The gap between groups is at least 2× the gap within one (8 inside → 16+ between).
- A section label sits closer to its own items than to the section above (24 above, 8 below).
- Navigation is the densest part of an app: rows 32–36 tall, 2–4 apart, icons in one column.
- Controls look like controls: a fill, border, underline or a consistent toolbar zone. Borderless text/icon controls need ~24px clearance between glyphs; bordered ones ~12px.

## Alignment and order

- A few shared edges; everything sits on them. Icons in one column, labels on one line, numbers right-aligned in one column. No stray `translate` nudges.
- Most important content near the top and the leading edge. Identifying content leads a row; metadata and actions trail.
- Visual order = DOM order. No `order-*`, `flex-row-reverse` or grid placement that reorders meaning.
- Long headlines align left. Center only one or two short lines.

## Hierarchy

- One primary action per view. More than three secondary actions → a menu.
- Vary sizes: equal cards side by side with the same content read as a template. Give grids a rhythm (three compact stats above one wide chart; a wide chart next to a narrow list).
- Prefer a short view that links deeper over one long view that shows everything.
- Every off-screen or collapsed thing has a visible cue: the next item peeks 16–32px past the scroll edge, or a disclosure control.

## Responsive

- Breakpoints come from content, not device presets. Keep the expanded layout until it stops fitting.
- Container queries (`@container`, `@md:`) for components; viewport breakpoints for page structure.
- Apps keep app proportions: shell fills the viewport, sidebar 240–280, fluid content capped ~1440–1600. Never shrink an app into a narrow centered column.
- On small screens stack in reading order; dense previews get simpler (fewer rows/columns), not zoomed down; nothing below 11px.
- Test the smallest (320px) and largest supported widths first, plus 200% zoom.

## Overflow traps

| Symptom | Fix |
| --- | --- |
| Text overflows a flex child | `min-w-0` on the child |
| Grid track blown out by long content | `grid-cols-[minmax(0,1fr)_auto]` |
| Avatar/icon squished | `shrink-0` |
| Trailing action pushed off-screen | `min-w-0` on the middle, `shrink-0` on the action |
| Horizontal scroll on desktop | `w-full`, never `w-screen`/`100vw` |
| Fixed height on a box with text | `min-h-*`, or `max-h-*` + `overflow-y-auto` |
| Translated label overflows | `min-w-*` and content width, never fixed `w-*` |
| Sticky header covers anchors/focus | `scroll-pt-[header height]` on the scroller |

Translated strings grow, short ones proportionally more. Size text containers with `max-w` / `min-h`, let rows wrap, and test with a long locale (German).

## Edges and safe areas

- Content and media bleed to the edges; controls and text stay inside margins and safe areas.
- Web: `viewport-fit=cover` in the viewport meta, then `pt-[env(safe-area-inset-top)]` / `pb-[env(safe-area-inset-bottom)]` on fixed chrome. Without the meta tag the insets are 0.
- Native: `react-native-safe-area-context` (`SafeAreaView` edges or `useSafeAreaInsets`), never hardcoded notch heights.
- Full-width buttons sit inside the layout margins (~16px inline on phones), above the home indicator.
- Content scrolls under translucent chrome (see `apple-design` materials).

## RTL

Logical utilities (`ms-*`, `pe-*`, `start-0`, `text-start`, `border-s`). Physical left/right only for physical geometry. `translate-x` and background position need an `rtl:` override. Mirror only icons whose meaning follows reading direction.

## Before you finish

- [ ] All spacing on the scale; equal things equal
- [ ] Gap between groups ≥ 2× gap within
- [ ] One primary action per view
- [ ] Holds at 320px and 200% zoom; no horizontal scroll
- [ ] Safe areas handled on every fixed element
- [ ] DOM order matches visual order
