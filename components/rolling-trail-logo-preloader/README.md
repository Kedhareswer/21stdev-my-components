# Rolling Trail Logo Preloader

A ball rolls out of a sentence and the trail it leaves becomes the logo.

A short line rises in on a pale lilac field and a shaded ball drops into the gap between its two halves.

The words blur away and the ball lifts off, rolling up and round in a loop. The soft lilac trail behind it is drawn to exactly the ball's progress: both come from the same path, sampled by length. The trail stops a little short; the ball rolls on alone, takes the trail's colour and comes to rest as the mark's dot.

The trail firms up and settles to size, the field sinks to violet, the wordmark rises under the mark, and then the word swings across and up beside it into one line.

It loops by itself, so it works as a loading screen or as a looping brand sting. Pure SVG and CSS: no images, no fonts and no dependencies beyond React.

## Usage

```tsx
import RollingTrailLogoPreloader from "@/components/ui/rolling-trail-logo-preloader"

export default function Loading() {
  return <RollingTrailLogoPreloader height={480} />
}
```

Played once, stopping on the finished mark:

```tsx
<RollingTrailLogoPreloader loop={false} height="100svh" onComplete={() => setReady(true)} />
```

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `word` | `string` | `"Kedhar"` | The wordmark. |
| `lead` | `string` | `"It all starts"` | The line before the ball. |
| `tail` | `string` | `"with one move"` | The line after it. |
| `lilac` | `string` | `"#b8b1f0"` | Trail and mark. |
| `violet` | `string` | `"#2b2870"` | The field it sinks to. |
| `pale` | `string` | `"#dcd9e1"` | The opening field. |
| `fontFamily` | `string` | Avenir Next stack | Line and wordmark font. |
| `height` | `number \| string` | `"100svh"` | Stage height. Give it a definite length (px, svh); a percentage collapses once installed. |
| `duration` | `number` | `5.1` | Seconds for one loop. Every beat scales with it. |
| `loop` | `boolean` | `true` | Play forever. `false` plays once and stops on the finished mark. |
| `onComplete` | `() => void` | none | Called once, when the first play-through reaches the finished mark (at once under reduced motion). |
| `className` | `string` | none | Added to the root. |

## Notes

- Everything runs on one CSS keyframe clock. Sizes are in container units of a 16:10 frame fitted into the stage, so it keeps its composition from a phone to a wide screen.
- Under `prefers-reduced-motion: reduce` it shows the finished mark, still.
- The colours are its own and do not follow the host theme, so it looks the same in light and dark pages.
