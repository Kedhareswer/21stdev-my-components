# Orbit Portrait Hero

A centred serif headline with portraits floating around it on a slow orbit. It suits agencies, studios, clinics and anything about people. A faint ring of monospace micro-labels circles the copy.

- **Build-in:** the copy writes in and the label ring fades up. Then the portraits pop in one at a time, clockwise.
- **Orbit:** the ring turns slowly as one piece, so portraits never run into each other. Each portrait has its own depth, so the pointer parallaxes near ones more than far ones. Some portraits carry a small companion photo.
- **Never on the copy:** a portrait that would touch the headline block is pushed outward along its ray, and it also stays clear of the nav and the frame edges. On tall screens six portraits stay, and they step up or down instead.
- **Hover or focus** a portrait and it lifts into full colour, with its name.
- **Reduced motion:** the ring is still, and nothing pops.

Kedhareswer's copy and Client 1 to 9 placeholders are the default.

```tsx
import OrbitPortraitHero from "@/components/ui/orbit-portrait-hero"

<OrbitPortraitHero />

<OrbitPortraitHero
  title={["Care that starts", "with listening."]}
  people={[{ src: "/p1.webp", name: "Dr. Rao", role: "GP", w: 600, h: 800 }]}
  accent="#0f766e"
  height={720}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `title` | two lines | One string per line |
| `body`, `ctaLabel`, `ctaHref` | | Copy and the one CTA |
| `people` | 9 portraits | `{ src, name, role?, w, h, inset? }`. `inset` adds a small companion photo |
| `labels` | 24 UI terms | Words on the faint ring |
| `background`, `ink`, `accent` | `#d8d7dd`, `#141418`, `#6d5ef0` | |
| `speed` | `1.4` | Degrees per second |
| `height` | `"100svh"` | |

React only. Fonts: Newsreader, IBM Plex Mono and Inter, from Google Fonts.
