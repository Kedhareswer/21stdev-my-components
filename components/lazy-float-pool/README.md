# Lazy Float Pool

A bird's-eye view down into a tiled pool, with four floaters in four moods. An
otter lies back on a ring and drifts. A penguin swims hard laps around
everyone, flippers churning a foamy wake, and turns at the walls. A bear sleeps
on a lilo and slowly spins. A frog bobs under, swims somewhere else and pops
back up with a splash. Drag across the water and everyone rocks in the waves you
make.

The water is [caustic-pool](https://21st.dev/@kedhareswer)'s, grown into a pool:

- **The wave equation** still runs on a half-float texture, ping-ponged each
  step, and the caustic is still *measured* — the determinant of the refracted
  ray map, so light piles up where the surface focuses it.
- **A sharp caustic web** sits under that: two drifting cell fields whose
  borders are the bright veins, bent by the slope of the water, so every wake
  and ripple warps the light on the floor.
- **The pool** is a tiled floor and four walls in perspective. Walls get one
  width on every side, tiles stay continuous across the seam, and the water is
  shallower — paler — at the rim.
- **Foam** rides in a spare channel of the simulation: the swimmer's kick and
  flipper entries churn it, and it spreads and fades on its own.
- **Shadows** are the cast's own silhouettes, drawn into a small mask and laid
  on the floor along one light direction, softer and further away where the
  water is deeper. They block the caustics as well as darkening the tiles.
- **Rocking** happens on the GPU: each body's vertex shader reads the height and
  slope of the water under it, so it bobs and tilts in any wave without reading
  pixels back.

The cast are original characters drawn for this piece.

## Usage

```tsx
import LazyFloatPool from "@/components/ui/lazy-float-pool"

<LazyFloatPool />                              // full-bleed
<LazyFloatPool height="720px" touch="draw" />  // a fixed stage
<LazyFloatPool resolution={256} height="440px" />
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `height` | `"100svh"` | **Must be a definite length.** The canvas fills this box. |
| `resolution` | `512` | Simulation grid. `256` is plenty in a card and costs a quarter. |
| `interactive` | `true` | Pointer stirs the water. |
| `touch` | `"scroll"` | `scroll` keeps the page scrolling on touch; `draw` takes the gesture. |
| `castSrc` | hosted atlas | The cast's sprite atlas. Point it at your own copy to self-host. |
| `className` | `""` | Appended to the root. |

## Notes

- **The art is one 1940 × 712 WebP atlas** served with CORS from
  `kedhar-components.pages.dev`, because WebGL can only sample cross-origin
  images that allow it. If it fails to load, the pool keeps running without a
  cast rather than going blank, and nothing invisible stirs the water.
- **21st's capture sandbox blocks off-site images**, so `21st render` builds
  this component and then fails at capture. Publish with your own `--preview`.
- **The layout adapts to the box.** It is solved with the long axis along X and
  turned for portrait boxes, and the cast shrinks when the pool is too square to
  fit everyone inside the swimmer's lap. The test runs the same code at eleven
  sizes and checks that no one leaves the water or collides.
- **Motion runs on simulation time**, at a fixed 60 steps a second with up to
  four catch-up steps per frame, so a slow frame never detonates the wave
  equation and a paused pool resumes where it was.
- **It pauses** when scrolled out of view or when the tab is hidden.
- **`prefers-reduced-motion`** gets one still, calm frame: the water is run in
  without the cast stirring it, painted once, and painted again when the art
  arrives.
- Needs WebGL2 with float or half-float render targets. Without them the root
  shows a still turquoise gradient.
- No dependencies beyond React.
