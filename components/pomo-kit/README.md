# Pomo kit

The base of the Pomo assistant design system: a calm, paper-coloured interface with one loud tomato in it.
The other Pomo pieces (`pomo-onboarding`, `pomo-assistant-app-template`, `pomo-saas-landing-template`) import
everything shared from here, so install this one first.

The default export is the design-system sheet: colours, type, icons, mascot poses and every part on one page.

## What is in it

| Export | What it is |
|---|---|
| `PomoRoot` | The `.pomo` root. Sets the tokens, the scoped styles and loads the two typefaces. Every Pomo screen sits inside one. |
| `Pomo` | The mascot, drawn in SVG. Poses: `idle`, `wave`, `think`, `crouch`, `cheer`, `held`, `wall`, `pancake`. It blinks, its pupils follow the pointer, and it can hold a `note`, `calendar` or `bell`. |
| `PomoPhone` | A 390 x 844 phone, `platform="ios"` or `"android"`. It shrinks to fit the `height` you give it and stays sharp. |
| `PomoIcon` | 27 icons on one 24 px grid with a 1.75 stroke. |
| `PomoRound`, `PomoInkButton`, `PomoChip` | The three buttons. |
| `PomoBubble`, `PomoComposer` | The chat parts. |
| `PomoCheck`, `PomoSticker` | A checkbox row and the coloured sticker tile you tap to skip. |
| `PomoUnderline`, `PomoRoll` | The hand-drawn underline and text whose changed characters roll into place. |
| `damp`, `clamp`, `fmtHours`, `fitScale` | Small pure helpers. |

## Tokens

All tokens are CSS custom properties on `.pomo`, prefixed `--pm-`. A `.dark` ancestor switches the neutrals.
`platform="android"` on the phone squares the pills, chips and cards through `--pm-r-*`.

Type is four sizes: 26 handwritten (`pm-h`), 16 (`pm-b`), 14 (`pm-s`) and 12 (`pm-x`).

## Dependencies

React only. The fonts (Patrick Hand and Hanken Grotesk) load from Google Fonts at runtime.
