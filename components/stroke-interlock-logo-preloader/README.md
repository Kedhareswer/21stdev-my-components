# Stroke Interlock Logo Preloader

Two outlined strokes swing in from opposite corners and lock into a monogram; the two-tone wordmark follows.

On a pale field the two halves of the mark arrive faint and tilted in depth: a rounded frame curling into a swash from the top left, a closing corner from the bottom right. They lock with a hair of overshoot and come up to full ink.

The camera keeps pulling back the whole time. The field sinks to navy, the mark eases left to make room and the first half of the wordmark fades in, letter by letter, in white. Then the mark eases left again for the second half, in the brand blue.

The lockup is laid out large and only ever scaled down, so nothing is blown up from a small bitmap.

It loops by itself, so it works as a loading screen or as a looping brand sting. Pure SVG and CSS: no images, no fonts and no dependencies beyond React.

## Usage

```tsx
import StrokeInterlockLogoPreloader from "@/components/ui/stroke-interlock-logo-preloader"

export default function Loading() {
  return <StrokeInterlockLogoPreloader height={480} />
}
```

Played once, stopping on the finished mark:

```tsx
<StrokeInterlockLogoPreloader loop={false} height="100svh" onComplete={() => setReady(true)} />
```

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `word` | `string` | `"Kedhar"` | First half of the wordmark, in white. |
| `accent` | `string` | `"eswer"` | Second half, in the brand blue. |
| `blue` | `string` | `"#2b5cff"` | Mark and accent colour. |
| `navy` | `string` | `"#0a1024"` | The field it sinks to. |
| `pale` | `string` | `"#dfe0e5"` | The opening field. |
| `fontFamily` | `string` | Avenir Next stack | Wordmark font. |
| `height` | `number \| string` | `"100svh"` | Stage height. Give it a definite length (px, svh); a percentage collapses once installed. |
| `duration` | `number` | `3.95` | Seconds for one loop. Every beat scales with it. |
| `loop` | `boolean` | `true` | Play forever. `false` plays once and stops on the finished mark. |
| `onComplete` | `() => void` | none | Called once, when the first play-through reaches the finished mark (at once under reduced motion). |
| `className` | `string` | none | Added to the root. |

## Notes

- Everything runs on one CSS keyframe clock. Sizes are in container units of a 16:10 frame fitted into the stage, so it keeps its composition from a phone to a wide screen.
- Under `prefers-reduced-motion: reduce` it shows the finished mark, still.
- The colours are its own and do not follow the host theme, so it looks the same in light and dark pages.
