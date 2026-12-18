# Pixel Park Footer

A site footer over a snowy pixel park at night. Above: a links row, a subscribe
field and social icons. Below: a city skyline, a snowy avenue of trees and four
lamps, painted once into a canvas, with the people played over it as
frame-stepped sprites, each loop on its own clock so the park never pulses as one.

**Who is out:** stargazers who point when a shooting star falls, a snowball fight,
three dancers and a small kid spinning, tag, a sled ride and the walk back, a
skater, a snowman rolled and stacked and left to thaw, a kid feeding three ducks,
a lamplighter lifting a pole to each lamp, a dog that trots and sniffs, snowmen
with flapping scarves, twinkling stars and falling snow. Move over the park and
the snow drifts from the pointer; click for a puff.

**No dependencies.** React is the only import. Nothing loads: no images, no fonts.
Colours come from the host's `--color-background`, `--color-foreground`,
`--color-muted-foreground`, `--color-border` and `--color-primary`, so it follows
light and dark. The park itself is always night.

```tsx
import PixelParkFooter from "@/components/ui/pixel-park-footer"

<PixelParkFooter />

<PixelParkFooter
  brand="Northwall"
  seed={21}
  height="220px"
  links={[{ label: "Docs", href: "/docs" }]}
  socials={[{ kind: "github", href: "https://github.com/…" }]}
  onSubscribe={async (email) => { await save(email) }}
/>
```

| Prop | Default | Notes |
|---|---|---|
| `brand` | `The Long Weekend Company of New York` | Used in the copyright line. |
| `links` | five placeholder links | `{ label, href }[]` |
| `socials` | X and LinkedIn | `kind`: `"x"`, `"linkedin"`, `"github"`, `"instagram"`. |
| `subscribePlaceholder` | `Get updates in your inbox` | |
| `onSubscribe` | none | Called with the address; awaited. A throw shows an error. |
| `copyright` / `credit` | `© {brand} {year}` / `Painted pixel by pixel` | Over the park. |
| `seed` | `7` | Re-plants the trees and the crowd. |
| `height` | `clamp(190px, 27vw, 400px)` | Height of the park. A definite length. |
| `className` | | On the footer element. |

**Motion.** Sprites change pose on whole frames and move in whole pixels. The
animation pauses while the footer is off screen. Under `prefers-reduced-motion`
the crowd is painted in as one still frame and nothing moves.
