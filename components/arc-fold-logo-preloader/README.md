# Arc Fold Logo Preloader

A camera-through-the-shapes logo reveal: whip pans across huge cream strokes until a looped monogram and its dot come into view.

A thick cream band sweeps across the dark frame, drifts, and is flung out. Cut. An arch swings in and holds while the camera creeps closer, then whips away.

Up close on the stem of the mark, a dot rolls in from the right. The camera pulls back and swings level while the rest of the stroke folds in, and the looped monogram and its dot settle small in the middle of the frame.

The camera is a transform on an SVG group, so even at eleven times its resting size the stroke is drawn as vector, never a scaled-up bitmap. Motion blur appears only during the whips.

It loops by itself, so it works as a loading screen or as a looping brand sting. Pure SVG and CSS: no images, no fonts and no dependencies beyond React.

## Usage

```tsx
import ArcFoldLogoPreloader from "@/components/ui/arc-fold-logo-preloader"

export default function Loading() {
  return <ArcFoldLogoPreloader height={480} />
}
```

Played once, stopping on the finished mark:

```tsx
<ArcFoldLogoPreloader loop={false} height="100svh" onComplete={() => setReady(true)} />
```

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | `"Kedhareswer"` | Accessible name of the mark. |
| `cream` | `string` | `"#ece3bd"` | Stroke colour. |
| `night` | `string` | `"#0c0f1f"` | Field colour. |
| `height` | `number \| string` | `"100svh"` | Stage height. Give it a definite length (px, svh); a percentage collapses once installed. |
| `duration` | `number` | `3.9` | Seconds for one loop. Every beat scales with it. |
| `loop` | `boolean` | `true` | Play forever. `false` plays once and stops on the finished mark. |
| `onComplete` | `() => void` | none | Called once, when the first play-through reaches the finished mark (at once under reduced motion). |
| `className` | `string` | none | Added to the root. |

## Notes

- Everything runs on one CSS keyframe clock. Sizes are in container units of a 16:10 frame fitted into the stage, so it keeps its composition from a phone to a wide screen.
- Under `prefers-reduced-motion: reduce` it shows the finished mark, still.
- The colours are its own and do not follow the host theme, so it looks the same in light and dark pages.
