# Work Wall Hero

A centred serif headline framed by a curved wall of work. It suits AI tools, studios and portfolios with a lot to show. The cards stand on the inside of a cylinder seen from near its front, so the far middle is small and the edges sweep up close and tall. That's real 3D (CSS `preserve-3d`), not scaled images.

- **Build-in:** the headline writes in line by line. Then the wall unfolds from a thin strip at the centre out to both edges, and the copy and CTA arrive.
- **Alive:** the wall drifts slowly and loops forever. Drag or swipe to spin it, and it carries on with inertia. Hover a card to pull it forward.
- **The CTA demos the product:** a prompt pill types example briefs, one after another.
- **Reduced motion:** the wall is still, and the first brief shows without typing.

Kedhareswer's copy is the default.

```tsx
import WorkWallHero from "@/components/ui/work-wall-hero"

<WorkWallHero />

<WorkWallHero
  title={["Your whole studio,", "on one wall."]}
  prompts={["Design a launch film…", "Write the landing page…"]}
  works={[{ src: "/work-1.webp", w: 600, h: 800 }]}
  height={720}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `title` | two lines | |
| `body` | | |
| `prompts`, `ctaHref` | 3 briefs | Typed into the prompt pill |
| `works` | 18 images | `{ src, w, h, title? }` |
| `background`, `ink`, `accent` | `#cdcdd0`, `#141416`, `#f26b1d` | |
| `drift` | `2.2` | Degrees per second when left alone |
| `height` | `"100svh"` | |

React only. Fonts: Newsreader and Inter, from Google Fonts.
