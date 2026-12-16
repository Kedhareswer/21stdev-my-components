# Cue Dither

A dark one-page portfolio for Kedhareswer, told like a live-answer assistant. Every picture on the page is a landscape printed with an ordered (Bayer) dither: chunky cells, a handful of colour levels. Two scenes (dawn hills and a meadow under clouds) are painted images loaded from kedhar-components.pages.dev; the rest are drawn in code, and so are those two until their image arrives. React only.

- **Intro:** the whole stage prints as a coarse dither, cell by cell in Bayer order, while a counter runs to 100. The print refines (18 px cells down to 3 px, 3 colour levels up to 8), then a window closes down onto it and becomes the hero's desktop. The headline rises in beats and the answer card types. Plays on every load, can be skipped, and under reduced motion the page opens straight on the finished hero.
- **Re-print, not crossfade:** whenever a question, tab or step changes, the picture behind it re-prints in Bayer order, so the new scene dissolves in as a pattern of cells instead of a double exposure.
- **Hero:** a desktop with a live menubar clock and a glass answer card. Pick a question chip and the card types its answer while the landscape re-prints. It cycles on its own until you touch it.
- **[01] During the build:** a docs browser with a highlighted answer, past answers orbiting a pulse, and a "Signal" row whose tabs re-print the scene.
- **[02] Before the build:** a briefing window whose sources highlight their rows, and a "works anywhere" pill that starts a recording with live bars.
- **[03] After the build:** a review window with three tabs, automation tiles that write to a log, and a before/after step that re-prints from dusk tide to lit tide.
- **Private by design:** a statement that fills word by word with scroll, beside four dot-matrix panels.
- **CTA, wordmark, footer.**

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Definite height of the scrolling frame. Never a percentage. |
| `intro` | `true` | Set `false` to skip the print-and-close intro. |
| `loadFonts` | `true` | Injects the Google Fonts link (Geist, Geist Mono, Instrument Serif). |
| `photos` | his two images | `{ dawn, meadow }` image URLs for the two painted scenes (the host must allow CORS), or `false` to draw both in code. |
| `className` | | Extra class on the root. |

Copy (the questions and answers, signals, briefing rows, review notes) lives in the arrays near the top of the file. Scenes are functions in `SCENES`; add one and point a tab at it.

## Dependencies

`react` only. Fonts load from Google Fonts at runtime; set `loadFonts={false}` if your app already provides them. The two painted scenes load `hills-dawn.webp` and `field-clouds.webp` from kedhar-components.pages.dev (about 130 kB together); if they can't load, those scenes are drawn in code. The palette is fixed on the piece's own root, so it looks the same on any host theme. Prints draw to `<canvas>`, repaint only when their cell, level or reveal changes, and stop while off screen.
