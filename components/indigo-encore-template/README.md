# Indigo Encore

A one-page music-artist landing for Kedhareswer, set at night in indigo, ink and one electric ultramarine.

- **Preloader:** a spinning record counts the set in (000 to 100), then opens the room. Its label widens into the hero photograph while the record shrinks and docks as the "View concert" badge, still spinning. It plays on every load, can be skipped (button or Escape) and fades under reduced motion.
- **Hero:** a fit-to-width name that sinks into the frosted top edge of the next page. The frost rises over the name as you scroll. A ghost line sits either side of the subject. One nav bar morphs into the menu button once you scroll, and one arrow invites the scroll.
- **About:** the statement fills word by word as you scroll, and a drifting ghost word passes behind it. Each fact row has its own photograph: moving between rows wipes the next one in over the last.
- **Shows:** a framed photo with parallax, and a date table that deals in row by row.
- **Merch:** a scattered wall of portraits that parallaxes.
- **Footer:** one headline and a single email pill with its "Join the list" button inside (inline validation, success state), a quiet link row with back-to-top, then the name at the very bottom under a stage glow, lifting letter by letter under the pointer.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Definite height; the page scrolls inside it. |
| `name` | `"Kedhareswer"` | The name on both wordmarks and in the copy. |
| `email` | `"kedhareswer.12110626@gmail.com"` | Where tickets, merch and booking links point. |
| `imageBase` | `"https://kedhar-components.pages.dev/indigo-encore-template/"` | Folder the 12 `.webp` photographs load from (`hero`, `show`, `row-1`..`row-6`, `merch-1`..`merch-4`). Copy them to your own host and point this at it. |
| `loadFonts` | `true` | Injects the Google Fonts link for Inter Tight. |
| `className` | | Extra class on the root. |

## Dependencies

`react` only. The font loads from Google Fonts at runtime; set `loadFonts={false}` if your app already provides Inter Tight. Photographs load from `imageBase`.
