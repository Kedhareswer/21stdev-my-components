# Glass Bento Grid

A full-bleed desktop bento of nine dark glass cards on near-black, each lit from inside by one colour (burnt orange, violet, green, rose, smoke). The cards hold small data drawings: a jar of tokens, a checklist, a 16-week habit grid, week dots, a quote, a voice note and an insight pill, with a frosted dock underneath.

- **Glass:** three fields of colour circle the inside of every card behind a dark, soft-edged core, so light keeps running round the rims.
- **Build-in:** cards rise in a stagger and light up one after another, the numbers count up, tokens pour into the jar and the habit grid pops in column by column.
- **Jar:** real circle physics. Press it and the tokens fly; left alone, it gives a small hop every few seconds.
- **Tasks:** ticking a task drops a token in the jar, raises the shipped count and fills "Done today". Unticking takes it back.
- **On their own:** the countdown ticks, the voice note writes itself out (with a pause button), the quote and the insight change, late nights glow and a wave crosses the habit grid.
- **Dock:** each button keeps one group of cards lit and dims the rest.
- **Small frames:** under 1100 px wide the board becomes a twelve-column grid that scrolls under a floating dock; under a 4:5 aspect ratio it becomes a phone screen.

Everything is drawn in CSS and inline SVG. No images, no dependencies beyond React.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | A definite CSS length. The board scales to fit it. |
| `name` | `"Kedhar"` | Name in the greeting. |
| `className` | `""` | Extra classes on the root. |

## Notes

- The palette is fixed on the component's own root, so it looks the same on light and dark hosts.
- Sizes come from one unit derived from the root's width and height (container query units), so the layout fits any frame without overflow.
- Only `transform` and `opacity` are animated, and every loop rests while the board is off screen.
- `prefers-reduced-motion` stops every animation and shows the settled board; ticking tasks still works.
