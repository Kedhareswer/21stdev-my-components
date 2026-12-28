# Metal Lettering Hero

A hero where the headline is hand-drawn lettering cast in crinkled metal: violet at the top, bare silver at the bottom. Drag across it and you strike the metal. Violet scrapes back to silver, silver burns to violet, the edge glows and cools, and sparks fly off. Some of them stay in the sky as stars. After a few seconds the old colour creeps back.

- **Intro:** an empty mould fills with hot metal, cools to silver, then takes its colour.
- **Input:** move or drag to strike, press or tap for a single blow, or focus the lettering and use the arrow keys. Left alone, it strikes itself now and then.
- **Tall screens:** the lettering breaks into two rows.
- **Reduced motion:** opens finished, with no intro, no twinkle and no self-strikes. Your own strikes still work.
- **No WebGL2:** the same lettering, colours and paint as plain SVG.

No dependencies, images or fonts.

## Props

| Prop | Default | |
|---|---|---|
| `wordmark` | KEDHAR | `{ label, letters, box, stack? }`: SVG path data for your own lettering, one string per letter |
| `line` | intro line | The supporting line |
| `ctaLabel`, `ctaHref` | `See my work`, `#work` | An empty label hides the button |
| `tint` | `#4410dc` | Colour of the metal and the paint (hex) |
| `spark` | `#ff86e6` | Colour of the sparks and stars (hex) |
| `height` | `100svh` | Any CSS length |
| `className` | | Added to the root |

`box` is the ink box of the lettering (`x, y, width, height`). `stack` is the optional two-row version: one `[dx, dy]` per letter, the new ink box, and the y where row two starts. Without it, the wordmark stays on one row. Keep the `wordmark` object outside your component so it is not rebuilt on every render.
