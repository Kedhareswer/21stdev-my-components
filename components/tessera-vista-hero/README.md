# Tessera Vista Hero

A clean landing hero built around one full-width band: a classical Mediterranean painting
set live in mosaic tiles. Kedhareswer's portfolio copy sits below it in a display serif.

- **Live tiles, not a texture.** A WebGL2 shader cuts the painting into rounded, glazed tiles.
  Each tile reads a prefiltered average of its patch (a mip level), so the mosaic never
  flickers. Tile edges sit on whole device pixels, so the mosaic is crisp at 1×, 1.5× and 2×.
  Grout is transparent, so the page colour shows between the tiles in light and dark.
- **Resolve.** On load the tiles arrive coarse (16× size) and split four times, 16 → 8 → 4 → 2 → 1, in a
  staggered left-to-right sweep. New grout lines fade in, so every split is eased.
- **Loupe.** Under the pointer, a soft lens turns the tiles finer, and its centre shows the
  true painting. Its position and size are eased. On touch it follows the finger while
  pressed. Once the tiles settle, one loupe drifts across by itself as a hint.
- **Sea shimmer.** A greyscale water mask drives a very slow, tile-by-tile ripple and a few
  glints on the bay.
- **Layout.** A slim nav, the band, then a two-line headline that breaks the grid: the first
  line sits flush left and the second is pushed to the right edge, with the copy and one CTA
  beside it. A marquee of placeholder client wordmarks runs along the foot. Below 768 px wide
  the nav folds into a menu sheet (Escape closes it) and the hero row stacks. On short frames
  the paragraph, then the client row, step aside so the band keeps its room.

**No dependencies** beyond React. It loads Instrument Serif and Inter from Google Fonts, and
the painting from `kedhar-components.pages.dev`, which sends CORS headers. Without WebGL2,
the plain painting shows instead. Reduced motion skips the resolve, the shimmer and the
marquee, and the loupe follows without easing.

```tsx
import TesseraVistaHero from "@/components/ui/tessera-vista-hero"

<TesseraVistaHero height="min(100svh, 900px)" />
<TesseraVistaHero painting="/my-painting.jpg" seaMask="/my-water-mask.png" focus={[0.4, 0.6]} tile={8} />
```

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Any definite CSS length. |
| `painting` | classical bay | Image URL. Off-origin images need CORS. |
| `seaMask` | matching mask | Greyscale, white = water. Use a black image for no shimmer. |
| `focus` | `[0.4, 0.5]` | Which part of the painting stays in view when the band crops it. |
| `tile` | `1.5` | Finest tile size in CSS px, snapped to whole device pixels (3 px on a 2× screen). |
| `title` | `["I build the web,", "tile by tile."]` | Two headline lines. |
| `body`, `primary`, `secondary`, `navCta`, `links`, `brand`, `clients` | Kedhareswer's copy | Text and links. |

The painting was generated with ChatGPT for this component and is an original scene. The
client names are placeholders.
