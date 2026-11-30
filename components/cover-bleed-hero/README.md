# Cover Bleed Hero

A magazine-cover hero for physical products. Giant two-line type sits on warm paper, with line one flush left and line two pushed to the right edge. One photo runs edge to edge across the lower half. A tilted product cut-out crosses the seam between type and photo, which binds them into one cover.

- **The camera is the shutter.** Click it (or focus it and press Enter) and the frame flashes white. The next photo develops under the flash. It's never a crossfade, so there's no double exposure.
- **Build-in:** line one, then the copy, line two, the camera dropping in with a spring, and the photo rising from the bottom edge. The CTA comes last.
- **Depth:** the pointer moves the camera one way and the photo the other, and the camera casts a soft shadow onto the photo. It also bobs slowly.
- **Reduced motion:** no build-in, bob or flash animation.

Kedhareswer's copy is the default.

```tsx
import CoverBleedHero from "@/components/ui/cover-bleed-hero"

<CoverBleedHero />

<CoverBleedHero
  line1="Built to"
  line2="go the distance"
  product="/your-product-cutout.webp"
  photos={[{ src: "/wide-1.webp", alt: "…" }, { src: "/wide-2.webp", alt: "…" }]}
  height={720}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `line1`, `line2` | "Every frame" / "tells your story" | The two lines |
| `body`, `ctaLabel`, `ctaHref` | | Side copy and the one CTA |
| `product`, `productAlt` | a yellow point-and-shoot | Transparent cut-out (about 1.27:1) that crosses the seam |
| `photos` | 3 wide photos | About 3:2; clicking the product steps through them |
| `brand`, `links` | | Top bar with a dark pill nav |
| `paper`, `ink` | `#e7e3d9`, `#121212` | |
| `height` | `"100svh"` | |

React only. Fonts: Inter Tight and Inter, from Google Fonts.
