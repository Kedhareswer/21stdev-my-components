# Spring Dock Folio

A two-state personal portfolio where everything lives in the dock. A soft paper ground, a monogram disc, a two-line headline with a live glyph set between the words, and a dock whose tiles are springs. No images, React only.

- **Intro:** the disc counts to 100 inside a ring, lifts into place, the headline rises word by word and the tiles are dealt out from the middle. Plays on every load, can be skipped, and is replaced by a plain fade under reduced motion.
- **Dock:** each tile is a spring. The row swells around the pointer and stays anchored under it, a pool of the tile's colour lights the ground, and the headline's glyph flips to the tile you are on. Pull a tile up and let go and it snaps back. Keyboard focus magnifies the same way.
- **Windows:** a tile becomes its window. The face grows into the cover and the text pane slides out of it; closing runs the same path back into the dock. `Esc`, the close button or a click outside closes it.
- **About:** the disc glides to the head of a bio column while the headline leaves and the dock sinks and shrinks. Underlined project names in the bio open the same windows.
- **Play:** a tour moves a pointer along the dock and opens each project in turn. Any click stops it.
- **Theme:** the new ground spreads from the switch as a circle while the ink crosses over.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Definite height of the stage. Everything scales to it with container units. |
| `name` | `"Kedhareswer"` | Name under the disc and in the bio. Its first letter is the monogram. |
| `role` | `"Design engineer"` | Shown in the about header and used in the headline's accessible name. |
| `email` | `"hello@kedhareswer.com"` | Target of the contact windows and the copy button. |
| `portrait` | none | Image URL for the disc. Without one the disc shows the monogram. |
| `defaultTheme` | `"light"` | `"light"` or `"dark"`. |
| `intro` | `true` | Set `false` to skip the counting intro. |
| `loadFonts` | `true` | Injects the Google Fonts link (Inter Tight, Instrument Serif). |
| `className` | | Extra class on the root. |

The tiles (label, colours, glyph and window copy) are the `TILES` array at the top of the file; `SPLIT` is where the divider sits.

## Dependencies

`react` only. Fonts load from Google Fonts at runtime; set `loadFonts={false}` if your app already provides them. The palette is fixed on the piece's own root, so it looks the same on any host theme.
