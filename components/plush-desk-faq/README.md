# Plush Desk FAQ

A white FAQ card laid on a field of shaggy blue fur, with a plush mascot working
at its desk beside the questions. The mascot watches you: point at the list and
it turns to look, open an answer and it waves.

The job it does: an FAQ is the part of a page people skim with the least
patience. A character that reacts to every question you open turns the skim
into a small conversation, so people open more answers and leave with fewer
doubts.

## Interaction

- **Accordion**: one question opens at a time. The row grows on a 0.72 s
  in-out height transition and the plus turns into a minus. The answer rises
  in 0.26 s after the row starts opening; when you switch questions, the old
  answer fades out before its row closes. On wide layouts the closed card is
  centred with equal padding above and below, like the reference; opening an
  answer grows only its bottom edge into the fur, so the clicked row, the rows
  above it, the headline and the mascot never move. On phones and short frames
  the list keeps room for its tallest answer, so the card never changes size.
- **Mascot poses**: at rest it looks out at you. While the pointer is on the
  list, or focus is in it, it turns to the questions. Opening an answer makes
  it wave for about 1.3 s. Poses cut like sprite frames under a small squash
  (no crossfade), so there is never a double exposure.
- **Fur**: the fur drifts a few px against the pointer and catches a soft light
  where you point. Both are damped in time, not per frame.
- **Arrival**: when a quarter of it is on screen, the card fades up, the two
  headline lines rise, the rows slide in one after another, and then the
  mascot waves hello.
- **Hover**: a row tints, its text shifts 3 px and the plus turns a quarter.
- **Keyboard**: every question is a button (`aria-expanded`, `aria-controls`).
  Enter or Space toggles it; Up, Down, Home and End move between questions.
  Closed answers are `inert`, so the email link in one is only tabbable while
  it shows.
- Under `prefers-reduced-motion` nothing moves; poses still change instantly.

## Layouts

- **Wide** (container 760 px and up): headline and mascot on the left, the
  list on the right, as in the reference.
- **Phone** (under 760 px wide): the headline with a small mascot beside it,
  and the list below.
- **Short frames** (520 px tall or less, 560 px wide or more, for example 21st's
  674 × 420 preview): the card sits 12 px from the top and ends at least
  52 px above the bottom, with the mascot above the headline, so no text sits
  under 21st's corner controls. `demo-compact.tsx` shows it at 420 px.

## Props

| Prop | Default | |
|---|---|---|
| `title` | `["Good questions,", "honest answers"]` | two lines; the second is set in blue |
| `items` | seven questions about working with Kedhareswer | `{ q, a }[]`; keep questions short enough for one line on a phone |
| `email` | Kedhareswer's address | linked wherever it appears in an answer |
| `defaultOpen` | `null` | index open on load |
| `height` | `"100svh"` | a definite length; the demo uses `720px` |
| `className`, `style` | | on the root |

## Notes

- One file, React only. The fur tile (560 px, seamless) and the mascot (one
  497 × 580 frame plus two 497 × 332 pose strips) are inline WebP, about 78 kB
  in all, so nothing loads from another host and nothing needs deploying.
- The art was generated for this piece (an original plush character) and the
  fur colour was matched to the reference's blue.
- Fonts: Newsreader (headline) and Figtree (text) from Google Fonts, added
  once to `<head>`. Until they load (or without them) it uses Georgia and Arial
  faces resized to the web fonts' metrics, so the swap moves nothing (measured:
  0 layout shift on a cold Slow 4G load at 390 and 1440 px).
- The card's size is measured before first paint, so on a slow load it never
  slides in from the wrong place.
- The palette is fixed on the root (white card, ink `#14172a`, accent
  `#1f4fd6`), so a dark host page doesn't change it.
- The mascot draws at 240 css px at most, so even at 2× pixel density it is
  shown at about its source resolution (497 px). The fur tile is 560 px drawn
  at 560 css px, so it is soft at 2×; the fur's own texture hides that.
