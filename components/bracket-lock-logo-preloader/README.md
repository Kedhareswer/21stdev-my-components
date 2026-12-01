# Bracket Lock Logo Preloader

A logo reveal that turns an app window into a scan-frame mark.

An app window sits on a deep green field. Four corner brackets, two green and two ink, spin in from outside the frame and circle it.

The window is cropped, not squashed, from a rounded card to a disc. The disc shrinks and turns green while the brackets take a quarter turn and close round it.

The field lifts to pale grey. The mark eases left by exactly the width of the wordmark, whose letters drift in one by one from a wide, blurred tracking. A small byline settles under it.

It loops by itself, so it works as a loading screen or as a looping brand sting. Pure SVG and CSS: no images, no fonts and no dependencies beyond React.

## Usage

```tsx
import BracketLockLogoPreloader from "@/components/ui/bracket-lock-logo-preloader"

export default function Loading() {
  return <BracketLockLogoPreloader height={480} />
}
```

Played once, stopping on the finished mark:

```tsx
<BracketLockLogoPreloader loop={false} height="100svh" onComplete={() => setReady(true)} />
```

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `word` | `string` | `"kedhar"` | The wordmark. |
| `byline` | `string` | `"kedhareswer"` | Small line under the wordmark's right edge, after "by". Empty string hides it. |
| `green` | `string` | `"#2fb27a"` | Brand colour: two brackets, the dot, the byline. |
| `deep` | `string` | `"#0c2219"` | The opening field. |
| `paper` | `string` | `"#e7e7e3"` | The field it lifts to, and the window's paper. |
| `ink` | `string` | `"#1c2420"` | Wordmark and the other two brackets. |
| `fontFamily` | `string` | Avenir Next stack | Wordmark font. |
| `height` | `number \| string` | `"100svh"` | Stage height. Give it a definite length (px, svh); a percentage collapses once installed. |
| `duration` | `number` | `4.4` | Seconds for one loop. Every beat scales with it. |
| `loop` | `boolean` | `true` | Play forever. `false` plays once and stops on the finished mark. |
| `onComplete` | `() => void` | none | Called once, when the first play-through reaches the finished mark (at once under reduced motion). |
| `className` | `string` | none | Added to the root. |

## Notes

- Everything runs on one CSS keyframe clock. Sizes are in container units of a 16:10 frame fitted into the stage, so it keeps its composition from a phone to a wide screen.
- Under `prefers-reduced-motion: reduce` it shows the finished mark, still.
- The colours are its own and do not follow the host theme, so it looks the same in light and dark pages.
