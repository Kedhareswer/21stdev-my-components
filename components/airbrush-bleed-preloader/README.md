# Airbrush Bleed Preloader

A looping preloader screen made of live WebGL2 ink. Pale pink letters with a thin hot-pink rim spray in from left to right, navy-to-plum mist settles on the stroke tops, drips run off the letters and pink-ringed droplets scatter across cool speckled paper. Two serif lines wipe in, then the ink soaks back into the paper and the cycle loops (6.8 s). A "Loading 000%" counter with a stage line and a Skip button sit on top.

```tsx
import AirbrushBleedPreloader from "@/components/ui/airbrush-bleed-preloader"

<AirbrushBleedPreloader loop height="720px" />
```

- **No dependencies beyond React.** The ink is drawn in a WebGL2 fragment shader inside the file.
- **Fonts** (Sedgwick Ave, Bodoni Moda, Archivo) load from Google Fonts at runtime; without them it falls back to system faces.
- **Props:** `word`, `lineA`, `lineB`, `stages`, `loop`, `duration`, `time`, `palette`, `letterFamily`, `serifFamily`, `textFamily`, `fontHref` (pass `null` to skip the Google Fonts link), `skippable`, `height` (default `100svh`), `onComplete`, `className`.
- **Reduced motion** shows one finished still frame. Skip jumps the counter to 100%.
