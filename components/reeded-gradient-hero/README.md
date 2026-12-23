# Reeded Gradient Hero

A waitlist hero behind fluted glass. A gradient falls from white through grey to deep teal and navy, seen through fine vertical ribs, with a liquid nav above and the copy in the dark below.

- **It opens by itself.** The dark climbs up the ribs from the middle outwards, the nav pills well up and join, then the copy arrives in beats. After that the gradient keeps drifting slowly.
- **The glass bends near the pointer.** Ribs close to it refract harder, and a sweep leaves a wake that settles in about a second.
- **Liquid nav.** The pills melt into each other. Hover, tap or tab to a link and its pill swells, then flows on to the next one.
- **The copy stays readable.** The dark is tied to where the copy starts, so white text never lands on the pale part, at any size.
- **Reduced motion:** one still frame, nothing moves.
- **No WebGL2, a failed shader or a lost context:** the same picture, drawn on a 2D canvas. The opening, the drift and the bending ribs all stay; the slow drift runs at about 30 frames a second to spare the processor.
- It draws only while on screen.

```tsx
import ReededGradientHero from "@/components/ui/reeded-gradient-hero"

<ReededGradientHero height="min(100svh, 720px)" />

<ReededGradientHero
  title="Plans into *Progress*"
  badge=""
  description={"One supporting line.\nAnd a second one."}
  ctaLabel="Join" ctaHref="/join"
  nav={{ links: [{ label: "Home", href: "/" }, { label: "Pricing", href: "/pricing" }], actionHref: "tel:+10000000000" }}
  gradient={{ palette: { left: "#5a1230", middle: "#3a0d2c", right: "#1b0f33" } }}
/>
```

## Three pieces in one file

| Export | |
|---|---|
| `ReededGradientHero` (default) | The whole opening screen |
| `ReededGradient` | The shader alone, as a background for anything |
| `LiquidNav` | The bar alone: mark, liquid links, round button |

```tsx
import { ReededGradient, LiquidNav } from "@/components/ui/reeded-gradient-hero"

<section style={{ position: "relative", height: 600 }}>
  <ReededGradient height="auto" style={{ position: "absolute", inset: 0 }} copyTop={0.5} />
  <LiquidNav />
</section>
```

## Props

**`ReededGradientHero`**

| Prop | Default | |
|---|---|---|
| `title` | `"Notes into *Knowledge*"` | Words in asterisks are set in the italic serif |
| `badge` | `"1,234 people on the waitlist"` | **Placeholder count.** Use your real one, or `""` to hide it |
| `description` | two lines | `\n` starts a new line |
| `ctaLabel`, `ctaHref` | "Save a spot", `#join` | An empty label hides it |
| `nav` | | Any `LiquidNav` prop |
| `gradient` | | `palette`, `speed`, `pull`, `rib`, `intro` |
| `height` | `"100svh"` | At least 400px |

**`ReededGradient`**

| Prop | Default | |
|---|---|---|
| `palette` | white, `#06313c`, `#072733`, `#0c1f2b` | `light` on top; `left`, `middle`, `right` at the bottom (hex). Keep the three deep ones dark if white copy sits on them |
| `speed` | `1` | Drift speed; `0` holds it still |
| `pull` | `1` | How hard ribs near the pointer bend; `0` turns it off |
| `rib` | auto | Rib width in px, about 11.5 at 1440 wide |
| `copyTop`, `copyWidth` | `0.617`, `0.42` | Where light copy starts and how wide it is, as shares of the box |
| `intro` | `true` | Play the opening |
| `height` | `"100svh"` | |

**`LiquidNav`**

| Prop | Default | |
|---|---|---|
| `links` | four samples | `{ label, href }[]`; up to about five short ones |
| `logo`, `logoLabel`, `logoHref` | a four-point star | |
| `actionIcon`, `actionLabel`, `actionHref` | a phone, "Call us", `#call` | The round button |
| `ink` | `#0b1d26` | Text and icons; the pills are a tint of it |

On phones the links move to their own row under the mark and the button.

React only, drawn with WebGL2, or a 2D canvas where that is missing. Fonts: Manrope, Newsreader and Inter, from Google Fonts.
