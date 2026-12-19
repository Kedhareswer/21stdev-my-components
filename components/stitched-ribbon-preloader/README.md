# Stitched Ribbon Preloader

A looping preloader where one strip of cream cloth writes **Kedhar** across a black field. The strip unrolls stroke by stroke from a little rolled bolt, a running stitch is sewn into its hems just behind the roll, and a 000→100 counter keeps time underneath. At 100 the word holds, then the strip rolls itself back up from the first stroke and the counter fades back to 000 (8.3 s cycle).

```tsx
import StitchedRibbonPreloader from "@/components/ui/stitched-ribbon-preloader"

<StitchedRibbonPreloader loop height="720px" />
```

- **No dependencies beyond React, no assets.** The cloth is drawn by a single WebGL2 fragment shader: woven threads that fade before they can alias, slubs and soft folds lit from the upper left, turned-under hems with dashed stitching, square hemmed ends, later strokes lying on top of earlier ones with a contact shadow, a slow domain-warp drift and film grain. No glow: the cloth sits on a plain black field.
- **Props:** `label` (accessible name), `loop` (default `true`; when `false` it stops on the finished word), `height` (default `100svh`; pass a px value in fixed frames), `time` (freeze at a given second, for stills), `onComplete`, `className`.
- **Fallbacks:** without WebGL2 it shows the name in a handwriting face and the counter. Reduced motion shows the finished word, still, at 100.
- **Cost:** each pixel only visits the segments of the letter under it; measured at about 5 ms of GPU time a frame at 2400 × 900 on integrated Intel graphics. Rendering pauses while the preloader is off screen.
