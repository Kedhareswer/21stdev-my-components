# Event Horizon Hero

A lensed black hole on dark water. The name is bent into an arc over the ring by
the hole's pull and holds still while everything else moves: ring filaments and
a hot spot turn around the dome, orbiting dust is pushed out of its path by the
pointer, and the water mirrors the scene and rings outward from the cursor.

No dependencies beyond React. One WebGL2 fragment shader draws sky, ring, dome,
text and water; one point pass draws the dust and its reflection. No textures
beyond the name, which is drawn once with canvas 2D. No network assets.

```tsx
import EventHorizonHero from "@/components/ui/event-horizon-hero"

<EventHorizonHero height="720px" />
<EventHorizonHero headline="Your Name" ctaLabel="Say hello" ctaHref="#contact" />
```

| Prop | Default | Notes |
|---|---|---|
| `height` | `"100svh"` | Must be a definite length (no `100%`). |
| `headline` | `"Kedhareswer"` | Drawn into the scene; also an h1 for screen readers. |
| `tagline`, `ctaLabel`, `ctaHref` | placeholders | One line and one button. |
| `particles` | `2200` | Large-screen count; tablets get 55%, phones 28%. |
| `interactive` | `true` | Pointer pushes dust and rings the water. |

Smoothness: the render scale drops by about a fifth if 90 frames run mostly over
26 ms, and the loop pauses when the hero is off-screen. With
`prefers-reduced-motion` it draws one finished still. Without WebGL2 it shows a
CSS dome and ring.

The name lies on the water below the hole, refracted by ripples; keep it short (about 12 letters).
