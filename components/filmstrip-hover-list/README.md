# Filmstrip Hover List

A list of big names with a strip of pictures running behind the one you point at.

- **Move down the list:** the strip bends towards the next name, middle first, while every frame rolls over to that name's pictures. The page takes the name's colour.
- **Click a name:** the other names leave, the strip closes up and grows into a gallery you can drag. Click again, or press Escape, to go back.
- **Left alone:** it walks through the names by itself. Pointing at it or focusing it stops that.
- **Touch:** tap a name to bring the strip to it, tap again to open. Drag the strip sideways; the page still scrolls up and down.
- **Keyboard:** Tab in, arrow keys to move between names, Enter to open, left and right to move the pictures, Escape to close.
- **Reduced motion:** the strip moves straight to each name and doesn't drift.

The strip is one 2D canvas; the names are real buttons. React only, no other packages. The sample pictures load from the demo site, and the fonts (Unbounded and Figtree) from Google Fonts.

## Props

| Prop | Default | |
|---|---|---|
| `items` | seven sample names | `{ name, line?, pictures, field, ink }[]` |
| `height` | `100svh` | Any CSS length |
| `start` | `0` | Name that is active first |
| `autoplay` | `3400` | Milliseconds per name while idle; `0` turns it off |
| `label` | `Collections by Kedhareswer` | Accessible name of the list |
| `onOpen` | | Called with the index when a name opens |
| `className` | | Added to the root |

`pictures` is a list of `{ src, at? }`. Six fill the strip without a repeat. `at` (0 to 1) says which part of a wide picture to keep. `field` and `ink` are `#rrggbb` colours for the page and its text. Short names of one word look best, and the host's own theme doesn't change the colours.
