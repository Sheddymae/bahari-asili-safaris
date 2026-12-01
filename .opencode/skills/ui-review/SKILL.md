---
name: ui-review
description: Strict, evidence-based review of a screen, flow, component or UI diff across accessibility, layout, writing, typography, color, polish and motion (plus Nielsen heuristics), returning one ranked findings table with file:line, Before/After/Why, and a verdict. Read-only unless asked to fix. Use when the user asks to review, audit, critique or QA a UI, a PR's frontend changes, animations, or "why does this feel off".
---

# UI Review

Evidence, not taste. Press hard on real failures; leave deliberate project choices alone. A density, radius or voice you merely disagree with is not a finding. Read-only by default — edit only when the user also asks you to fix.

## 1. Scope

Resolve what's in scope (a screen, a flow, a component, uncommitted changes, a branch: `git diff main...HEAD -- '*.tsx' '*.css'`). State it. Cover loading, empty, error and narrow-width states. If it's too big to inspect credibly, narrow to one complete flow and say what's excluded. For a diff, tag each finding `Introduced`, `Regression` or `Pre-existing`; the verdict counts only the first two.

## 2. Recon

Framework, Tailwind version, component library, tokens (`DESIGN.md`, `@theme`), supported viewports, preview/test commands. Read `DESIGN.md`, `CLAUDE.md`, contributing docs. Write every fix in the project's own idiom.

## 3. Walk the domains, in this order

Foundational failures first so polish doesn't hide them. Use each skill's rules and "before you finish" table:

1. `accessibility`
2. `layout-spacing`
3. `ux-writing`
4. `typography`
5. `color-system`
6. `ui-polish`
7. `motion-web` / `motion-native` (and `apple-design` for gestures)

Then a heuristic pass (Nielsen): visibility of system status · match with the real world · user control and freedom · consistency · error prevention · recognition over recall · flexibility and efficiency · aesthetic and minimal design · error recovery · help. And a slop pass with `unslop`'s tells.

## 4. Verify what can be verified

Run the app; inspect rendered states at 320px, a mid width and desktop, both themes, 200% zoom; tab through; run lint/typecheck/axe if available. A check you couldn't run is **Not verified**, never a finding. A visual claim needs a rendered look unless it follows directly from declared values (a fixed 384px panel at 320px).

## 5. Severity

- **HIGH** — blocks a task, misleads, hides content or controls, risks data loss, or is a systemic failure. Escalation triggers are HIGH on sight: unnamed control · no visible focus · pointer-only path · motion ignoring reduced motion · clipped at 320px/200% · failing text contrast · meaning by color alone · destructive action without confirm/undo · truncation with no way to the full value · hidden content with no cue · error with no recovery · semantic color used against its meaning · state change carried by motion alone.
- **MEDIUM** — harms comprehension, efficiency, adaptability or consistency.
- **LOW** — isolated polish.

Within a severity, rank by reach: a token or shared-component fix outranks the same symptom in one leaf. One root cause = one row listing every location. Max 15 findings (triggers exempt). Never pad.

## 6. Prefer the cheaper fix

Delete → use the platform/native element → reuse an existing token or component → correct the value → add something new.

## Output

**Scope and coverage** — what was reviewed; per domain: Clear / Findings / Not reviewed, with evidence (files, checks run).

**Findings**

| # | Sev | Where | Before | After | Why |
| --- | --- | --- | --- | --- | --- |
| 1 | HIGH | `components/ui/icon-button.tsx:12` | `<button><TrashIcon/></button>` | `<button aria-label="Delete project">` | unnamed control (4.1.2) |
| 2 | MED | `app/globals.css:40` | `transition: all 300ms ease-in` | `transition-[transform,opacity] duration-200 ease-out-strong` | `all` animates layout; ease-in feels sluggish |

Always one Before/After/Why table — never "Before:/After:" lines.

**Verification** — commands and interactions run, with results; Not verified items.

**Verdict** — `Approve` (no HIGH/MEDIUM introduced), `Approve with fixes`, or `Request changes`. Close with: "Say `fix all` or `fix 1, 3`."

When fixing: apply only the named items, re-run the relevant checks, report what changed.
