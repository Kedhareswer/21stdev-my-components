# Light Trails Footer

A black footer where a short bright name pours light. Every letter sends its own trail down and across the page, and each trail lands on one link.

**The light has a job.** Hover, focus or touch a link, its trail or its letter, and a surge runs down while the other trails dim. Clicking a trail or a letter opens its link. The mail line above the name sets off all of them. Left alone, one trail at a time brightens by itself.

**How it arrives:** when the footer comes into view the letters light up from left to right, the light runs down to the ledge, and each link appears as its trail lands.

No npm dependencies beyond React. The trails are one WebGL shader, shaped by the real letters: the light leaves only where ink touches the baseline, so any short word works.

## Props

| Prop | Default | |
|---|---|---|
| `word` | `"kedhar"` | The bright name. Short lowercase words look best; one letter per link is ideal, but any mix works. |
| `links` | six links | `{ label, note?, href }[]`, two to eight. Each one gets its own trail. |
| `invite` | `"Let’s build the next one"` | The line above the name. It is a mail link. |
| `email` | Kedhareswer's address | Address the invite writes to, also shown in the last line. |
| `copyright` | `"© 2027 Kedhareswer Naidu"` | The small line. |
| `height` | `"min(100svh, 820px)"` | Minimum height (number = px, or any CSS length). It grows if the content needs more. |
| `className` | none | Extra class on the root. |

## Notes

- The font is Figtree, from Google Fonts through a `<link>` in the component. The light waits for it, then for at most 4.5 seconds.
- The palette is fixed, so it looks the same on light and dark pages. `#ff5d8f` marks underlines and keyboard focus.
- Sizes follow the width of the footer's own box. Below 640px the links sit in two rows; below 360px the notes are hidden.
- `prefers-reduced-motion`: the finished picture is drawn once and stands still. Choosing a link still changes the light, without movement.
- Without WebGL the same light is painted once on a 2D canvas.
- Drawing stops while the footer is off screen or the tab is hidden.
