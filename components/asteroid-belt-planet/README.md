# Asteroid Belt Planet

A pale, cratered planet with a dense, tilted belt of tumbling rocks and dust
revolving around it, printed in a monochrome stipple. Built as a hero visual.

It is a real 3D scene, not a painted loop:

- **Rocks.** Thousands of irregular rocks orbit the planet. Each one is a
  displaced, chipped icosphere, and every rock tumbles on its own axis. Inner
  rocks orbit faster than outer ones (Kepler's law), so clumps shear apart
  slowly as you watch.
- **Planet.** Craters, ridges and dark plains are baked once into a height map
  on the GPU, then lit per pixel. The relief stays sharp at full resolution.
- **Light and shadow.** One light falls on everything. The planet shadows the
  rocks behind it, which cuts a dark wedge out of the far side of the belt. The
  belt shadows the planet, too. With the default upper-left light, that band
  falls on the far hemisphere, just as it would in space. It slides onto the
  visible face when the light grazes the belt, for example
  `{ roll: -36, tilt: 20, lightFront: 0.3 }`.
- **Depth.** One depth buffer sorts the belt in front of and behind the planet.
- **Dust.** Tens of thousands of grains plus a haze ride along the belt.
- **Print.** A post pass prints the frame as a dither or halftone stipple, or
  leaves it smooth.

Uses **three.js** (`npm i three`). Nothing is fetched: every rock, crater and
star is procedural.

## Usage

```tsx
import AsteroidBeltPlanet from "@/components/ui/asteroid-belt-planet"

<AsteroidBeltPlanet />                                   // full-bleed, 100svh
<AsteroidBeltPlanet height={640} />                      // inside a section
<AsteroidBeltPlanet params={{ stipple: "halftone", stippleSize: 3 }} />
<AsteroidBeltPlanet params={{ stipple: "none", ink: "#ffe9c7", background: "#07050a" }} />
<AsteroidBeltPlanet params={{ center: [0.5, 0.5], tilt: 12, roll: -18, speed: 3 }} />

// As a background: children are laid over the canvas.
// Text marked data-shatter breaks when you throw a rock at it.
<AsteroidBeltPlanet height="min(100svh, 900px)">
  <h1 data-shatter className="absolute bottom-10 left-10 text-5xl">Hello.</h1>
</AsteroidBeltPlanet>
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `height` | `"100svh"` | A number (px) or a CSS length. **Must be definite.** The canvas fills this box. |
| `params` | none | A `Partial<BeltPlanetParams>` layered over `BELT_PLANET_DEFAULTS`. |
| `interactive` | `true` | Pointer play: see **Interaction** below. When the pointer is idle, a slow drift takes over the tilt. |
| `shatter` | `true` | Text in `children` marked `data-shatter` breaks when a rock hits it. |
| `reform` | `9000` | Milliseconds before shattered text fades back in. `0` keeps it gone. |
| `time` | none | Freezes the scene at this many seconds. Use it for stills and screenshots. |
| `renderScale` | `1` | Multiplies the drawing buffer. |
| `children` | none | Overlay content in an `absolute inset-0` layer above the canvas. It inherits `ink` as its text colour. |
| `className`, `aria-label` | | Applied to the root `<section>`. |

### Parameters

| Group | Keys |
|---|---|
| Palette (hex) | `ink` (the light colour), `background` |
| Framing | `center` `[x, y]` as fractions of the box, `size` (the belt's diameter as a share of the shorter side) |
| Planet | `craters`, `relief`, `maria` (dark plains), `spin`, `lightAngle` (degrees on screen: 0 is right, 90 is up), `lightFront` (0 is side-lit with a deep terminator, 1 is nearly full) |
| Belt | `beltInner`, `beltOuter` (both in planet radii), `thickness`, `tilt`, `roll`, `rocks` (count), `rockSize`, `dust`, `haze`, `beltShadow` |
| Motion | `speed` (0 freezes the orbit) |
| Print | `stipple` (`"dither"`, `"halftone"` or `"none"`), `stippleSize` (CSS px), `levels` (tones in the dither; 2 is one-bit), `stars`, `grain`, `exposure`, `seed` |

Every number is clamped to the range the shaders are tuned for, and an
unparseable colour falls back to black instead of NaN.

- **Cheap to change:** palette, framing, light, tilt, roll, shadow, haze and
  stipple values are uniforms, so changing them doesn't rebuild anything.
- **Rebuilds the scene:** `seed`, `rocks`, `rockSize`, `dust`, the belt radii,
  `thickness`, `stars`, `craters` and `maria`. Rebuilding takes about a frame.

## Interaction

- **Hover.** The camera tilts slightly toward the pointer.
- **Grab a rock.** Press on any mid-size or large rock. It lifts out of the belt
  with the same shape and orientation it had there, and follows the pointer.
- **Throw it.** Let go while moving and it keeps that velocity. A gentle pull
  bends slow throws back toward the planet. If it hits the planet, it crumbles
  into grains that join the belt. A rock that leaves the screen is gone, and
  its slot in the belt grows a new rock back after a moment.
- **Smash text.** When a held or thrown rock touches an element marked
  `data-shatter`, the element's glyphs are sampled pixel by pixel. Each letter
  stays exactly where it was drawn, then bursts into specks and small rocks.
  The debris floats back over the next few seconds and settles into orbit.
  After `reform` ms, the text fades back in.
- **Fling the belt.** Drag empty space sideways to spin the belt faster in
  either direction. Drag up or down to tip it open or closed. Both ease back
  after you let go.
- **Touch.** Horizontal drags throw and fling. Vertical swipes still scroll the
  page (`touch-action: pan-y`).
- **Reduced motion.** With `prefers-reduced-motion`, all of this is off.

## Behaviour

- **Framing.** The camera distance is derived from the box, so the belt always
  spans `size` of the shorter side. On portrait boxes the planet moves to the
  middle, and the belt never leaves the box sideways.
- **Performance.**
  - The device pixel ratio is capped at 2 for the stipple and at 1.5 for the
    3D scene.
  - If frames run long, the scene buffer steps down once.
  - Rendering stops while the piece is off-screen or the tab is hidden.
- **Reduced motion.** `prefers-reduced-motion: reduce` gets one still frame.
  It redraws on resize and on parameter changes.
- **WebGL context.** A lost context is rebuilt when it's restored. Without
  WebGL, a CSS sketch of the same composition stands in.
