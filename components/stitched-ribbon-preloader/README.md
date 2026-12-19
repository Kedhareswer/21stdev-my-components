# Stitched Ribbon Preloader

A looping preloader where strips of cream cloth write **Kedhar** across a true black field. Each strip unrolls stroke by stroke from a little rolled bolt, folds over at sharp corners and twists through the bowls of the d and a so the back of the cloth turns up. A fine running stitch is sewn into the hems just behind the roll, a needle draws a loose white thread along under the word, and a 000→100 counter keeps time underneath. At 100 the word holds, then the strip rolls itself back up from the first stroke and the counter fades back to 000 (8.3 s cycle).

```tsx
import StitchedRibbonPreloader from "@/components/ui/stitched-ribbon-preloader"

<StitchedRibbonPreloader loop height="720px" />
```

- **No dependencies beyond React, no assets.** The cloth is drawn by a single WebGL2 fragment shader: woven threads that fade before they can alias, slubs and broad soft folds lit from the upper left, a faint pearly sheen in the highlights, turned-under hems with a fine running stitch, square hemmed ends, folded pieces lying on top of the piece before with a contact shadow, twists that pinch the strip to its edge, a swaying thread with a steel needle, a slow drift and fine grain on the cloth. No glow: the cloth sits on plain black.
- **Props:** `label` (accessible name), `loop` (default `true`; when `false` it stops on the finished word), `height` (default `100svh`; pass a px value in fixed frames), `time` (freeze at a given second, for stills), `onComplete`, `className`.
- **Fallbacks:** without WebGL2 it shows the name in a handwriting face and the counter. Reduced motion shows the finished word, still, at 100.
- **Cost:** each pixel only visits the segments of the letter under it; measured at about 9 ms of GPU time a frame (12 ms at the 95th percentile) at 1518 × 900 on integrated Intel graphics, with the canvas capped at 2 megapixels. Rendering pauses while the preloader is off screen.
