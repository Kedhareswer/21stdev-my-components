# Ink Thread Footer

A light footer whose top band is a word (default "hello") built from thousands of looping ink threads, with longer hairline streamers lifting off the letters on a drifting flow field. On first view the threads start as loose noise and gather into the word over about three seconds; the pointer stirs them aside and they pull back.

Pure Canvas 2D, drawn in the component file. No assets, no dependencies beyond React. Trails are redrawn from a short per-thread history each frame, so there is no fade residue on the pale ground.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `820` | Minimum height (number = px, or any CSS length). |
| `word` | `"hello"` | The word the threads gather into. Keep it short. |
| `heading` | placeholder line | CTA headline. |
| `email` | placeholder mailto | Address for the one CTA. |
| `columns` | Work / Clients / Elsewhere | Link columns. |
| `onSubscribe` | none | Called with the email when the field validates. |

## Notes

- Palette is fixed on the component root (a pale footer on light and dark pages alike); no host colour tokens are used.
- `prefers-reduced-motion` draws the settled word once and never starts a loop. The loop also pauses while the footer is off screen.
