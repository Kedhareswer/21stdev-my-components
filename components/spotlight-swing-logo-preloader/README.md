# Spotlight Swing Logo Preloader

A pendant lamp swings across a dark room; whatever its beam lands on burns gold.

A lamp shade swings in from the right and throws a warm cone onto a two-word line, one word light and one heavy. Only the letters inside its pool glow; the rest stay dim.

The line streaks away to the left with two fading ghosts trailing it, and the logo slides in from the right in its place while the lamp swings across to light it from the other side.

The lamp drifts off to the left, the light goes, and the logo is left standing in plain white. The lamp's pose and the gold pool are sampled from the same list of poses, so the light always sits exactly where the beam lands.

It loops by itself, so it works as a loading screen or as a looping brand sting. Pure SVG and CSS: no images, no fonts and no dependencies beyond React.

## Usage

```tsx
import SpotlightSwingLogoPreloader from "@/components/ui/spotlight-swing-logo-preloader"

export default function Loading() {
  return <SpotlightSwingLogoPreloader height={480} />
}
```

Played once, stopping on the finished mark:

```tsx
<SpotlightSwingLogoPreloader loop={false} height="100svh" onComplete={() => setReady(true)} />
```

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `lead` | `string` | `"Quietly"` | The light word of the first line. |
| `strong` | `string` | `"Unmissable"` | The heavy word. |
| `logo` | `string` | `"KDR"` | The logo. |
| `tag` | `string` | `"studio"` | Small tag beside the logo. |
| `gold` | `string` | `"#f3c25b"` | Light colour. |
| `night` | `string` | `"#0f0e0b"` | Room colour. |
| `fontFamily` | `string` | Avenir Next stack | Type. |
| `height` | `number \| string` | `"100svh"` | Stage height. Give it a definite length (px, svh); a percentage collapses once installed. |
| `duration` | `number` | `4.3` | Seconds for one loop. Every beat scales with it. |
| `loop` | `boolean` | `true` | Play forever. `false` plays once and stops on the finished mark. |
| `onComplete` | `() => void` | none | Called once, when the first play-through reaches the finished mark (at once under reduced motion). |
| `className` | `string` | none | Added to the root. |

## Notes

- Everything runs on one CSS keyframe clock. Sizes are in container units of a 16:10 frame fitted into the stage, so it keeps its composition from a phone to a wide screen.
- Under `prefers-reduced-motion: reduce` it shows the finished mark, still.
- The colours are its own and do not follow the host theme, so it looks the same in light and dark pages.
