# Gust Signpost Hero

A hero built as one street post: a lime sign carrying the name and a cobalt arrow sign carrying the line, clamped to a steel pole on a white page, framed by small blue corner labels.

**Click or tap anywhere and a heavy gust comes through.** Each sign spins about the pole. Its angular velocity spikes while the gust pushes, then bleeds off with real inertia. The sign nearer the click moves first, and the heavier lower sign lags and runs longer. Both coast round on a critically damped glide until they face you again, with no backspin and no snap. A click mid-spin adds to the spin (it is capped). A click left of the pole spins the signs the other way, and a click far from the pole pushes harder.

What a flat hero can't do: the name is something you can knock around. Every visit ends with the signs facing front, so the headline always reads.

## Details

- Two-sided plates. The back reads the right way round, and its arrow points the same way in the world.
- Each plate has real thickness, brackets that turn with it, and a light that darkens the face as it turns away while a glint slides across it.
- The intro is a first gust that spins the signs into place, which also shows you can click.
- All motion runs on the component's own clock. A throttled tab slows the gust down instead of skipping the push. Frames use physics substeps of at most 1/960 s, so 30 Hz and 144 Hz screens land on the same angle.
- Keyboard users get a "Send a gust" button. It is the first tab stop and shows on focus.
- With `prefers-reduced-motion`, the signs don't spin: they fade in and stay put.
- 21st's preview frame (674 × 420) keeps its covered corners, top-left and bottom-right, empty.

## Props

| Prop | Default | |
|---|---|---|
| `owner` | `Kedhareswer’s` | small line above the wordmark |
| `word` | `COMPONENTS` | the wordmark, the page's one `h1` |
| `line` | `UI THAT MOVES` | big line on the arrow sign |
| `subline` | `REACT · TAILWIND · MOTION` | small line under it |
| `topic` | `Components` | top-left corner label |
| `email` | his address | the one call to action (mailto) |
| `cta` | the address | its label |
| `height` | `100svh` | a definite length; the demo uses `420px` |

## Notes

- React only. There are no images: the cellophane wrap, grain, facets, stickers and arrow are inline SVG.
- Fonts: Orbitron 700 and Exo 2 700 from Google Fonts, loaded by a `<link>` in the component. The intro waits for them, with a 1.5 s cap. Because the fonts are off-origin, `21st render` will refuse the capture.
- Sizes come from container units on the root (`container-type: size`), so the post scales with the hero, not the window.
