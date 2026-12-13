# Pomo SaaS landing template

The desktop landing page for the Pomo assistant, where every section is something to play with. A tomato breathes
while a count runs to 100, then its skin grows into a red field that becomes the hero: a giant cream `pomo` wordmark,
edge to edge, with the mascot dropping onto the first o. Throw it and the letters take the hits. Below it: the real
mobile app running live with three dares, a desk of task stickers that sort themselves onto a timeline, a briefing
that rewrites itself as you tick rows, and a sticker footer to play with.

```tsx
<PomoSaasLandingTemplate height="100svh" />
```

| Prop | Default | What it does |
|---|---|---|
| `height` | `"100svh"` | Height of the scrolling page. Any definite CSS length. |

The page scrolls inside its own root. The preloader plays on every load (a click or any key skips it) and is left out under reduced motion. Tiles are keyboard reachable (Enter sends one to the timeline, Left and Right
move it 15 minutes), and reduced motion replaces flights, rain and streaming with short fades.

## Dependencies

React, `pomo-kit`, `pomo-assistant-app-template` (the live phone in the page), `ink-pill-navbar` (the nav; it uses `gsap`) and `fruit-sticker-footer` (the footer). Install them first.
