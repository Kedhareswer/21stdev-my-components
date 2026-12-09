# Film Ridge Gallery Hero

A dark gallery hero. A two-voice headline sits above a ridge of twenty film photographs: a plain sans line over an italic serif line, a short line about Kedhareswer, and one glass CTA resting on the crown of the ridge. The strip is endless. Its cards stand on a hill: the further a card is from the centre, the lower and slightly smaller it sits, and the card at the crown is always on top.

**Its job:** a portfolio's first screen that shows a body of work moving, with no slideshow controls. The strip runs on its own clock and stays in the visitor's hands. Drag or swipe it (with inertia), click any card to bring it to the crown, or use the arrow keys. Whatever the visitor leaves, the clock picks up from there. A live counter in the top-right corner names the frame at the crown.

The clock is a velocity curve measured with optical flow from a 20-second reference loop. A steady drift gathers into two bursts with a near-stop between them, then comes a hold. Next is a long, cubic-like swing back, a small residual slide, and a firm, quint-like return, and the loop lands exactly where it began. On arrival, the cards rise into the ridge from the crown outwards while the headline lines lift out of their masks.

```tsx
import FilmRidgeGalleryHero from "@/components/ui/film-ridge-gallery-hero"

export default function Page() {
  return <FilmRidgeGalleryHero />
}
```

## Props

| Prop | Default | |
|---|---|---|
| `line1` / `line2` | "Interfaces that" / "never sit still" | Sans line, then italic serif line |
| `body` | a line about Kedhareswer, Client 1/2/3 | Supporting line |
| `ctaLabel` / `ctaHref` | "Start a project" / `mailto:` | The one CTA |
| `labels` | `["Kedhareswer", "Interface design, motion and front-end", "Frame"]` | Faint top row; the frame counter follows the third |
| `photos` | 20 film photographs | `{ src, w, h, alt }`; cards keep each photo's aspect at one shared area |
| `autoplay` | `true` | Run the strip's own clock |
| `height` | `"min(100svh, 900px)"` | Any CSS length; the hero never scrolls |

## Notes

- The photographs are original and generated for this piece. They load from `kedhar-components.pages.dev/film-ridge-gallery-hero/`. Pass your own `photos` to use yours.
- Type: Roboto and Playfair Display Italic from Google Fonts, linked by the component.
- Sizes come from the component's own box, never the viewport. Cards are laid out at their on-screen size and only ever scaled down.
- Under `prefers-reduced-motion`, there is no intro and no autoplay. Drag, click and the keys still move the strip, without easing.
- Below 760 px wide, only the frame counter stays, top-right, so nothing sits under a host's corner controls. On portrait frames the copy and the strip centre together as one group.
