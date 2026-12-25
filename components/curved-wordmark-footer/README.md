# Curved Wordmark Footer

A white closing section with one giant serif name along the bottom edge, a short headline and the copyright line. Nothing else. The capitals are tall at both sides, low in the middle, and lean in towards the centre, so the word reads as a valley. The outer letters run off the sides and the feet are cut by the bottom edge.

**How it arrives:** when the word comes into view its letters rise from below in one slow move, the outer pair first and the middle last. It plays once, then stays still.

No npm dependencies beyond React. The component reads the ink edges of each capital and spaces the letters by what is really drawn, so any short word works.

## Props

| Prop | Default | |
|---|---|---|
| `word` | `"Kedhar"` | The giant word, set in capitals. 4 to 9 letters look best. |
| `headline` | `["Make the next one", "with me"]` | Two short lines; the whole headline is a mail link. |
| `email` | Kedhareswer's address | Address the headline writes to. |
| `copyright` | `"© 2027 Kedhareswer Naidu"` | The small line. |
| `height` | `"min(100svh, 760px)"` | Minimum height (number = px, or any CSS length). It grows if the content needs more. |
| `className` | none | Extra class on the root. |

## Notes

- No layout shift: the word has its box before it is drawn, headline lines never wrap, and each letter is drawn once and then only moved by `transform`.
- Fonts come from Google Fonts through a `<link>` in the component: Libre Bodoni (variable weight, for the word), League Gothic and Barlow. The footer waits for them. If they take longer than 4.5 seconds once it is in view, it uses fallback faces and does not swap later.
- The palette is fixed (white and black), so it looks the same on light and dark pages.
- Sizes follow the width of the footer's own box. Below 620px the copyright line sits under the headline.
- `prefers-reduced-motion`: everything is shown in place.
