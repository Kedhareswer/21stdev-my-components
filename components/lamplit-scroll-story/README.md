# Lamplit Scroll Story

A product story told sideways. The stage pins, and scrolling down carries three chapters from right to left: the lamp alone in the dark, a close look at its linen and brass, then the lamp in a lived-in corner. A pull cord hangs from the top of the stage. Pull it, and warm light grows out of the shade across the photograph, spills onto the wall around it, and shifts the whole page from deep night to evening. The light stays on as you keep scrolling.

**The job of the interaction:** a flat product photo can't show what a lamp does to a room. Here you switch it on yourself, in the room, and watch it happen.

- Each picture exists twice, lamp off and lamp on, generated as one 2-up so both share their geometry and crop. The light is a radial CSS mask on the lit copy, driven by one variable. A static blurred copy of each plate carries its colours past the feathered edge, so the light spills onto the wall instead of stopping at a box.
- Scroll is eased with time-based damping; the light eases on over about 1.1 s and off in about 0.7 s (smootherstep), and reverses smoothly from wherever it is.
- The plate trails the strip and the copy leads it, so the two read at different depths.
- The cord is a real `button` with `aria-pressed`. The frame scrolls inside itself; ← and → step between chapters when it has focus.
- Honours `prefers-reduced-motion`.

## Props

| prop | default | |
|---|---|---|
| `height` | `min(100svh, 900px)` | Give it a definite length. |
| `eyebrow` | `Kedhareswer · Design engineer` | Centred at the top. |
| `chapters` | three chapters | `kicker`, `title`, `line`, `meta`, and a `plate` (`off`, `on`, `size`, `crop`, `light`, `alt`, `frame`, and an optional `bleed` pair). `bleed` is a baked, edge-extended blurred copy of the off and on plate; leave it out and the plate simply feathers into the page. |
| `cta` | `Start a project` | The one filled call to action. |
| `defaultOn` | `false` | Start with the lamp on. |
| `onLightChange` | none | Called with the new state. |
| `assets` | the deployed image folder | Base URL for the plates. |

No dependencies beyond React. Pictures are served from `kedhar-components.pages.dev/lamplit-scroll-story/`.
