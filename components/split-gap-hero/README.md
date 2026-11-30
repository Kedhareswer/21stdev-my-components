# Split Gap Hero

A centred hero whose headline breaks in two around a product, so the product becomes part of the sentence: "Ship interfaces. [product] That feel alive." The product stands on a curved horizon between a drifting sky and a pale field. It suits fintech, SaaS and single-product brands.

- **Build-in:** the sky fades up and the product drops into the gap with a contact shadow. Then the left half rises, the right half follows, and the copy and the one CTA arrive last, about 0.35 s apart.
- **Alive:** the product bobs gently and its shadow breathes with it. A glint sweeps across the product's shape every few seconds, and clouds drift.
- **Pointer:** the product tilts towards the cursor, and the two halves lean with it.
- **Fit:**
  - The type is sized from the headline's length, so both halves plus the product fill about 88% of the width and never overflow.
  - Both gaps come from one shared `gap`, so they are always equal.
  - Under 640 px the halves stack above and below the product.
- **Reduced motion:** no build-in, bob, glint or drift.

Kedhareswer's copy is the default. Pass your own.

```tsx
import SplitGapHero from "@/components/ui/split-gap-hero"

<SplitGapHero />

<SplitGapHero
  left="Pay anyone."
  right="In any currency."
  eyebrow="The account for global teams"
  product="/your-product-cutout.webp"
  sky={["#3f9fd3", "#7cc5e8", "#d6eef7"]}
  height={720}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `brand`, `links` | Kedhareswer, 4 links | Top bar |
| `eyebrow` | "Interface components, built to move" | Small line above the product |
| `left`, `right` | "Ship interfaces." / "That feel alive." | The two halves |
| `body`, `ctaLabel`, `ctaHref` | | Copy and the one CTA |
| `product`, `productAlt` | a clear handheld console | A transparent, portrait-ish cut-out (aspect about 0.63) |
| `sky` | `[top, middle, horizon]` blues | Sky gradient |
| `field`, `ink` | `#ebebe7`, `#111214` | Ground and text colours |
| `height` | `"100svh"` | Any CSS length or a number of px |

React only. Fonts: Inter Tight and Inter, from Google Fonts.
