# Starlit Meadow Card

A tall dark contact card topped by a painted dusk meadow. The painting dissolves into the card's ink body, where a serif headline, one line of copy, an amber pill and a footer row sit.

The scene moves in three depths, all driven by one eased pointer value:

- **Far:** twinkling stars and a slow chain of sky lanterns, drawn in code. They appear only over open sky, because the card reads the painting's own pixels to find it, so the lanterns rise out from behind the clouds.
- **Mid:** the painting itself.
- **Near:** fireflies drifting over the meadow. They fade out before the dark band, so no glow sits behind the copy.

The pill's amber glow follows the pointer and warms as it comes closer. On mount, the painting surfaces, the sky lights up and the copy arrives in staggered beats. With reduced motion you get one still frame and no movement.

```tsx
import StarlitMeadowCard from "@/components/ui/starlit-meadow-card"

<StarlitMeadowCard
  image="/meadow.webp"
  imageAlt="A painted hillside of poppies at dusk"
  height={560}
  ctaHref="mailto:you@example.com"
/>
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `image` | (required) | The painted scene, cropped to cover. A data: or same-origin URL lets the card find the sky. A cross-origin image without CORS still works: stars stay in the top third, fireflies in the lower part of the painting. |
| `imageAlt` | `""` | |
| `height` | `560` | Any definite CSS length. The width follows at 3:4 (capped at 100%). |
| `tagline`, `headline`, `description` | Kedhareswer copy | |
| `ctaLabel`, `ctaHref` | `"Start a project"`, `"#contact"` | |
| `wordmark`, `services` | `"Kedhareswer"`, `["design","motion","code"]` | Services are separated by four-point sparkles. |
| `lanternX` | `0.36` | Where the lantern chain rises, as a fraction of the painting's width. |

## Notes

- Depends only on `react`. Fonts (Newsreader and Figtree) load from Google Fonts, with serif and system fallbacks.
- The demo's painting is an original generated illustration, inlined as a 1000 × 1000 webp data URL (about 56 kB).
- Off screen, the frame loop stops.
