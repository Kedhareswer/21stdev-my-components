# Afterimage Folio

A one-page portfolio about light and memory, set in cobalt, paper and one sharp red. The pictures are photographic plates (rooms, doors, the sea, the hall, the portrait); what moves over them (the walking figure, ghosts, the sun, the light) is drawn live on canvas. Each scene also has a painted stand-in, used until its plate loads or if it never does.

- **Preloader:** a dark room charges its red door as the counter runs to 100, then shrinks into the hero's picture. Plays on every load, can be skipped, fades under reduced motion.
- **Hero:** a fit-to-width AFTERIMAGE headline over a room where a figure follows the pointer and leaves red ghosts.
- **Studies:** a cold mosaic that warms wherever the pointer passes.
- **Calendar:** drag the red line through the year; projects light up and their picture wipes in.
- **Statement, Profile, Screenings, Horizon:** scroll-developed lines, a portrait that smears with pointer speed, four short films with a scrubber, a sun you drag to regrade the sea.
- **Threshold:** red doors part on scroll to reveal a crowded hall; the pointer carries a red light across the floor.
- **Footer:** a wordmark that trails red afterimages, "Expose a print" fills a film strip, copy-email, newsletter with validation, theme dots (paper, night, ember).

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Definite height; the page scrolls inside it. |
| `name` | `"Kedhareswer"` | Name in the nav, profile and footer wordmark. |
| `email` | `"hello@kedhareswer.com"` | Target of the CTA and copy button. |
| `imageBase` | `"https://kedhar-components.pages.dev/afterimage-folio-template/"` | Folder the 13 `.webp` plates load from. Copy them to your own host and point this at it. |
| `loadFonts` | `true` | Injects the Google Fonts link (Instrument Serif, Inter Tight, Noto Serif TC subset). |
| `className` | | Extra class on the root. |

## Dependencies

`react` only. Fonts load from Google Fonts at runtime; set `loadFonts={false}` if your app already provides them. Plates load from `imageBase` (no `crossOrigin` needed); if a plate fails, that scene falls back to its painted version.
