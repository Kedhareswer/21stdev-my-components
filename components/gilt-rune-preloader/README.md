# Gilt Rune Preloader

A looping preloader screen on a field of live WebGL ink: black, ash, oxblood and bone clouds that drift and slowly pale as the load advances. A dashed gold crosshair draws out from the centre, then a single spark inscribes KEDHAR stroke by stroke in angular, worn gold lettering, lighting the clouds where it passes. A three-digit counter under the crosshair follows the spark from 000 to 100. The lettering burns away in reverse, the crosshair retracts, the ink drains to black and the cycle loops (8 s).

```tsx
import GiltRunePreloader from "@/components/ui/gilt-rune-preloader"

<GiltRunePreloader loop height="720px" />
```

- **No dependencies beyond React.** The ink is a WebGL fragment shader inside the file (a flat 2D wash replaces it when WebGL is missing); the lettering is drawn on a 2D canvas from hand-built stroke data, then worn with a baked noise mask. No fonts, no images, no network.
- **Props:** `loop` (default `true`), `duration` (seconds per cycle, default `8`), `time` (drive the clock yourself, 0 to 8), `height` (default `100svh`; pass a px length in a fixed frame), `onComplete` (fires once when a non-looping cycle reaches its hold), `className`.
- **Reduced motion** shows one finished still frame (all six letters inscribed, counter at 100).
- **Colours** are fixed on the component, so a light or dark host page makes no difference.
- **Note:** the lettering spells a name in a fixed six-glyph set; to spell another word, add its glyphs to `GLYPHS`.
