# Glimmer Pool Preloader

A loading gate made of light, filmed through a real lens. A fountain of coloured
sparks rains onto a black lacquer floor, and at 100% every spark is drawn into
your wordmark. The focus then pulls onto the word.

1. **Dark.** A thin glint opens along the horizon of the lacquer floor, from the
   centre outward. One white-hot spark lights above it, and its reflection
   blooms in the floor a beat later.
2. **Load.** The spark becomes a fountain. Sparks fall, bounce and slide, and
   spread a pool of light across the floor that grows with the load. The count
   (`000`–`100`) has no label on screen: it glows up out of the lacquer and
   ripples with the floor's reflection. Each spark is drawn as a lens would see
   it: a soft bead in focus, a wide disc with a bright rim out of focus.
3. **Gather.** At 100% the fountain stops and the camera cranes up. Every spark
   springs, left to right, into a point of the wordmark, which stands on the
   floor with its reflection beneath. The sparks arrive out of focus, as big
   overlapping discs.
4. **Focus.** The focus pulls onto the word. The discs tighten into sharp beads
   of colour and the word resolves, with one quiet caption under it.
5. **Burst.** The word blows toward the camera, the lens opens wide, and the
   frame fills with warm bokeh that dims into the dark. With `loop` (the
   default) it then starts again. Played once (`loop={false}`), the light
   washes out to a warm white instead, which fades into the page underneath.

**Interactive.** While it loads, the pointer steers the fountain (with no
pointer it wanders on its own), and a click throws a burst of sparks. Once the
word stands, the pointer parts its sparks as it passes, and a click bursts it
early. When the preloader has focus, Enter or Space skips ahead.

```tsx
import GlimmerPoolPreloader from "@/components/ui/glimmer-pool-preloader"

// as a looping piece
<GlimmerPoolPreloader height={720} />

// as a real gate: plays once, then reveals the page
<GlimmerPoolPreloader loop={false} progress={loaded} onComplete={() => setReady(true)}>
  <YourHero />
</GlimmerPoolPreloader>
```

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Any CSS length. Give it a definite height. |
| `word` | `"Kedhar"` | The word the light writes. Keep it short: one word reads best. |
| `caption` | `"Design engineer · Interfaces in motion"` | The quiet line under the word. |
| `palette` | coral, amber, ivory, ice | Spark colours, picked at random along this gradient. |
| `duration` | `4.6` | Seconds for a simulated load when `progress` is not given. |
| `progress` | — | Controlled load, 0–100. The gather starts once it reaches 100. |
| `loop` | `true` | Plays forever. Set it to `false` to reveal `children` once. |
| `onComplete` | — | Called after the wash, when `loop` is false. |
| `children` | — | The page underneath, kept inert until it is revealed. |

**Reduced motion.** Shows one composed still: the word in focus, standing on
its reflection over a soft pool of light.

**Performance.** About 12,000 sparks on desktop and 5,000 on phones or small
frames, updated on the CPU and drawn as one instanced quad, plus a half-size
mirror pass and a bloom. The render resolution is capped at about 2.6
megapixels. The camera frames the word for the frame's shape, so on a phone it
still fills the width.

**Dependencies.** `three` (WebGL renderer, plus `UnrealBloomPass` from its
examples). The floor's ripple and sheen are generated in the shader, so no
images or fonts are loaded. The word uses the host's serif (Fraunces or
Playfair Display if present, otherwise Iowan, Palatino or Georgia), set in
italic.
