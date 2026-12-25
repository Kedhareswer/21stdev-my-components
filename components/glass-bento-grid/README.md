# Glass Bento Grid

A full-bleed desktop bento of nine dark glass cards on near-black, each lit from inside by one colour (burnt orange, violet, green, rose, smoke). The cards hold small data drawings: a jar of tokens, a checklist, a 16-week habit grid, week dots, a quote, a voice note and an insight pill, with a frosted dock underneath.

- **Build-in:** cards rise in a stagger and light up one after another, the numbers count up, the jar fills and the habit grid pops in column by column.
- **Pointer:** the card under the pointer gets a soft wash of its own colour, and nearby rims catch a highlight. Both are eased.
- **Tasks:** ticking a task updates the "Done today" card.
- **Dock:** each button keeps one group of cards lit and dims the rest.
- **Portrait:** under a 4:5 aspect ratio the surface becomes a phone screen: cards restack in two columns and scroll under the floating dock.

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
- `prefers-reduced-motion` removes the build-in, the count-up and the waveform.
