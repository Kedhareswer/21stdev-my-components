# Wordmark Card Hero

The name, huge and edge to edge, on one saturated field, with the product layered on top: three black profile cards that curl like paper and cast long shadows across the letters. It suits fashion, events and creator brands, so people leave remembering the name.

- **The wordmark always fills the width.** It's an SVG line whose ink is pinned to the full width at every size. On tall screens it breaks over two lines.
- **The cards curl.** Each card is a chain of hinged strips, so it bends in 3D rather than tilting flat. A blurred, multiplied copy of the fan falls across the letters as its shadow.
- **Build-in:** the colour holds a beat, and the name slams up. Then the cards fly in as a faint ghost and resolve, and the corner copy and CTA follow.
- **Alive:** the cards breathe and drift. The pointer tilts the fan and slides the shadow the other way.
- **Reduced motion:** no build-in or drift.

Kedhareswer's name and Client 1 to 3 cards are the default.

```tsx
import WordmarkCardHero from "@/components/ui/wordmark-card-hero"

<WordmarkCardHero />

<WordmarkCardHero
  word="NORTHWAVE"
  lines={["NORTH", "WAVE"]}
  field="#1f6feb"
  cards={[{ name: "Artist 1", role: "Headliner", place: "Stage A", photo: "/a1.webp" }]}
  height={720}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `word`, `lines` | "KEDHARESWER", ["KEDHAR", "ESWER"] | `lines` is used on tall screens |
| `note`, `ctaLabel`, `ctaHref` | | Corner copy and the one CTA |
| `cards` | 3 cards | `{ name, role, place, photo }` |
| `field`, `type` | `#ff6a13`, `#e4e1dc` | Field and wordmark colours |
| `height` | `"100svh"` | |

React only. Fonts: Anton and Inter, from Google Fonts.
