# Pomo SaaS landing template

The desktop landing page for the Pomo assistant, where every section is something to play with. A preloader whose
red screen is the mascot's face hands off into a hero with a throwable tomato on a giant handwritten headline (the
letters squash and get knocked). Below it: the real mobile app running live with three dares, a desk of task
stickers that sort themselves onto a timeline, a briefing that rewrites itself as you tick rows, and a closing
line that is a second playground.

```tsx
<PomoSaasLandingTemplate height="100svh" />
```

| Prop | Default | What it does |
|---|---|---|
| `height` | `"100svh"` | Height of the scrolling page. Any definite CSS length. |

The page scrolls inside its own root. Tiles are keyboard reachable (Enter sends one to the timeline, Left and Right
move it 15 minutes), and reduced motion replaces flights, rain and streaming with short fades.

## Dependencies

React, `pomo-kit` and `pomo-assistant-app-template` (install both first; the live phone in the page is the app template).
