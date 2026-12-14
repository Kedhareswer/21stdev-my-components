# Afterimage Folio

A one-page portfolio about light and memory, set in cobalt, paper and one sharp red. Every picture on the page (rooms, doors, figures, the sea, the portrait) is painted live on canvas, so there are no image files to host.

- **Preloader:** a dark room charges its red door as the counter runs to 100, then shrinks into the hero's picture. Plays on every load, can be skipped, fades under reduced motion.
- **Hero:** a fit-to-width AFTERIMAGE headline over a room where a figure follows the pointer and leaves red ghosts.
- **Studies:** a cold mosaic that warms wherever the pointer passes.
- **Calendar:** drag the red line through the year; projects light up and their picture wipes in.
- **Statement, Profile, Screenings, Horizon:** scroll-developed lines, a portrait that smears with pointer speed, four painted films with a scrubber, a sun you drag to regrade the sea.
- **Threshold:** red doors part on scroll to reveal a hall; the pointer moves the light.
- **Footer:** a wordmark that trails red afterimages, "Expose a print" fills a film strip, copy-email, newsletter with validation, theme dots (paper, night, ember).

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Definite height; the page scrolls inside it. |
| `name` | `"Kedhareswer"` | Name in the nav, profile and footer wordmark. |
| `email` | `"hello@kedhareswer.com"` | Target of the CTA and copy button. |
| `loadFonts` | `true` | Injects the Google Fonts link (Instrument Serif, Inter Tight, Noto Serif TC subset). |
| `className` | | Extra class on the root. |

## Dependencies

`react` only. Fonts load from Google Fonts at runtime; set `loadFonts={false}` if your app already provides them.
