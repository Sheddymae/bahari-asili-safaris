---
name: ux-writing
description: Write and review interface copy - headlines, buttons, labels, errors, empty states, confirmations, toasts, onboarding, success messages - in the product's voice, plain, specific and translatable. Use whenever a screen needs words (including placeholder content for a new design) or when reviewing copy, error messages, empty states and destructive confirmations.
---

# UX Writing

Words are design content, not decoration. Each element does one job. Copy can make a design feel as templated as the layout does.

## Before writing

Inventory what exists: the translation call (`t(`, `<FormattedMessage`) and locale files, the noun for each object ("project" vs "workspace"), the verb for each action ("Delete" vs "Remove"), the case per element type. New copy uses that vocabulary. A new product: decide it once and put it in `DESIGN.md`.

## Voice

- One voice, one vocabulary across a flow: "Get started" → "Continue" → "Done". If it's "Archive" in the menu, the toast says "Archived".
- Tone flexes with stakes:

| Context | Tone |
| --- | --- |
| Success, onboarding, empty states | warm, can be light |
| Routine actions, settings | neutral, minimal |
| Errors, destructive confirmations | calm, plain, zero playfulness |
| Data loss, security | serious, explicit |

- Write from the user's side: "notifications", not "webhook config". "You" in instructions; avoid "we" in errors.
- Plain words a tired reader gets on the first pass. No idioms, no jokes that won't translate.
- Match the input: "tap" on touch, "click" with a pointer, "select" for both.

## Headlines and marketing copy

- Say what the product does for whom, specifically enough that it couldn't fit a competitor. Use real facts from the brief; don't invent numbers, testimonials or claims.
- No hype: supercharge, seamless, unlock, magic, revolutionize, game-changing, "AI-powered" on everything.
- Claims that can't be checked ("Loved by 10,000+ teams", "10x faster") get confirmed with the user or removed.
- No greeting headlines ("Welcome back, Sam! 👋"); the title names the context ("Today", "October 2026").
- Sentence case. Short labels and headings end without a period. No exclamation marks in interface text.

## Buttons and links

- Verb first, naming exactly what happens: "Save changes", "Start focus session", "Send invite". Never "Submit", "OK!", "Let's go!".
- Icon-only buttons get the same verb-first accessible name ("Delete project", not "Trash icon").
- Links make sense out of context: "Read the billing docs", never "Click here". Two "Learn more" on a page → suffix them.

## Errors

An error is an instruction, next to where it broke:

| Bad | Good |
| --- | --- |
| Invalid date | Enter a date as DD/MM/YYYY |
| That password is too short | Use at least 8 characters |
| Oops! Something went wrong. | Couldn't save. Check your connection and try again. |

No blame, no "oops", no "!". Phrase positively. Show known requirements as helper text before input. When the same error keeps firing, redesign so it can't happen.

## Destructive actions

- Reversible and frequent (archive, move, delete to trash): act now, offer undo — "Project archived · Undo".
- Irreversible, affects others, or many items: confirm. Title names action and object ("Delete 'Q3 report'?", never "Are you sure?"); body says what is lost, with counts; buttons are verb + object ("Delete project" / "Cancel"), never Yes/No. For accounts, workspaces, repos: type the name to confirm.

## Empty, loading, success

- Empty state: what this place is, why it's empty, one action. "No sessions yet — Your finished focus sessions show up here. [Start a session]". Filtered empty state names the query and offers "Clear filters".
- Loading: say what's happening when it takes more than a moment ("Loading your projects…").
- Success: confirm with the same verb ("Saved", "Invite sent"); drop "successfully". Celebration moments can be warm and specific to the achievement ("25 minutes of focus. Biscuit is off to the park.").

## Forms and settings

- Placeholders show an example in the accepted format (`name@example.com`), never an instruction, never instead of a label.
- Toggles describe the ON state ("Send read receipts", not "Don't send…").
- Link straight to a setting rather than describing the path.

## Strings in code

- Build sentences whole with placeholders; never concatenate fragments around variables.
- Plurals via `Intl.PluralRules` / ICU, never `n === 1 ? '' : 's'`. Numbers, dates, lists via `Intl`.
- Mock data is realistic: real-looking names of varied lengths, plausible numbers in one format, real timestamps.

## Before you finish

| Detection | Fix |
| --- | --- |
| `Click here`, bare `Learn more` | name the destination |
| `Oops`, `Something went wrong`, `!` in errors | what failed + next step |
| `Are you sure` | name the action and object |
| `OK` / `Yes` / `No` buttons | verb + object |
| `successfully`, `Please` in routine copy | cut |
| toggle label starting `Don't`/`Disable` | describe ON |
| `"You have " + n + " items"` | one message with a plural argument |
| `Save Changes` beside `Discard changes` | one case policy |
| hype words, unverified claims | plain fact or remove |
