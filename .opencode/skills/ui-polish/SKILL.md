---
name: ui-polish
description: The invisible details that make an interface feel crafted - press states, nested radii, shadows vs borders, image outlines, optical alignment, icon stroke and states, popover origin, tooltip timing, hover gating, scroll containment, and a fixes cheatsheet, all in Tailwind. Use when a component works but feels unfinished, when building buttons, cards, popovers, menus, icons, or when reviewing component polish.
---

# UI Polish

Polish applies once the interaction is sound; a polish finding never outranks a broken interaction. The values are exact. A consistent project convention (say, no shadows anywhere) is a preference, not a finding; the same detail done two ways in one project is a finding.

## Every pressable responds

```tsx
<button className="transition-transform duration-150 ease-out-strong active:scale-[0.97]">
```

`0.95`–`0.98`, 100–160ms, ease-out. Feedback on press, not on release. On native: `Pressable` + scale 0.97 (see `motion-native`). Pair with `-webkit-tap-highlight-color: transparent` once on `html` so the browser flash doesn't double it.

## Hover only where hover exists

Tailwind v4's `hover:` already compiles behind `@media (hover: hover)`. In v3, enable `future.hoverOnlyWhenSupported`. Hover is a quick color or surface change — never a card that scales up or lifts on hover.

## Surfaces

- **Nested radius:** outer = inner + padding (+ border). A `rounded-xl` (12) card with `p-2` holding a child → child `rounded-[4px]`. Past ~24px padding treat layers as separate surfaces. Controls 8–10, cards 12–16, panels 14–20. Not everything is a pill.
- **Shadows for elevation, borders for structure.** Where a border only exists to create depth, use a layered transparent shadow token (`shadow-raised`). Keep borders on inputs (they need 3:1), dividers, table cells, selected states. Keep `border border-transparent` under a shadow ring so forced-colors mode still draws an edge.
- **Dark themes:** depth from surface steps and hairlines, not shadows.
- **Image outlines:** content images get `outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10`. Pure black/white at 10%, never a tinted neutral or the accent. Skip logos and transparent art.
- **Overlays scroll alone:** dialogs, drawers, menus with `overflow-y-auto` also get `overscroll-contain`.

## Optical alignment

Geometric centering often looks off. A button with a leading icon gets ~2px less padding on the icon side; a play triangle shifts toward its point; asymmetric glyphs get fixed in the SVG. Judge by eye.

## Icons

- One icon set per surface (the project's, else lucide). Outline by default, filled for the active state.
- Stroke tracks the adjacent text weight: ~1.5px at 400, up to ~2.5px at 700. One size and stroke everywhere (16 or 18 with 1.5 is a safe default).
- `currentColor` only; states via text color and opacity. No `fill="#..."` in icon SVGs, no per-icon colors, no emoji as icons.
- Fixed icon box width and a fixed gap (8–10) so labels align.

## Popovers, menus, tooltips

- Popovers, dropdowns and tooltips scale from their trigger: `origin-(--radix-popover-content-transform-origin)` (Radix) or `origin-(--transform-origin)` (Base UI). **Modals are exempt** — they stay centered.
- Enter from `scale-[0.96] opacity-0`, never `scale-0`. 125–200ms ease-out.
- Tooltips delay the first open, then adjacent tooltips open instantly with no animation while one is showing.

## Feedback and states

- Every interactive element: rest, hover (pointer), pressed, `focus-visible` ring, disabled, loading where async.
- Selected/active state is a small surface step plus hairline or a weight change — not a gradient with a glow.
- Destructive actions look distinct and get undo or a confirmation (`ux-writing`).
- Buttons have no `isLoading` prop magic: a spinner in the label slot, the button `disabled`, the width stable.

## Cheatsheet

| Problem | Fix |
| --- | --- |
| Button feels dead | `active:scale-[0.97]` with a 150ms transform transition |
| Numbers jitter | `tabular-nums` |
| Big heading looks loose | tracking `-0.02em` |
| Body lines too long | `max-w-[65ch]` |
| Avatar squished | `shrink-0` |
| Timestamps say "340 days ago" | absolute date after a week |
| "1 members" | `Intl.PluralRules` |
| Gradient fade shows an edge | eased gradient with extra stops |
| Crossfade shows two objects | add `blur-[2px]` during the transition |
| Dropdown feels sluggish | ease-out, under 250ms, never ease-in |
| Popover grows from the wrong spot | origin at the trigger |
| Hover stuck after tap | hover gated behind `(hover: hover)` |
| Page scrolls behind a modal | `overscroll-contain` |

## Before you finish

| Detection | Fix |
| --- | --- |
| Parent and child with the same `rounded-*` and padding between | Outer = inner + padding |
| `ring-1` with no `border` | add `border border-transparent` |
| Hex or tinted outline on `img` | `outline-black/10 dark:outline-white/10` |
| `fill="#` / `stroke="#` in icons | `currentColor` |
| `hover:scale-*` on cards | remove; color/surface change only |
| `scale-0` entrance | `scale-[0.95]` + opacity |
| `origin-center` on a popover | trigger origin |
