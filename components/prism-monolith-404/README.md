# Prism Monolith 404

A "page not found" told as a night landscape. A glass monolith stands in a clearing between windswept junipers, under moonlit cloud and a sky full of stars. Its face is a live screen. Two families of scanlines beat into moiré, a slow ripple runs through them and throws a rainbow caustic, and the edges refract into iridescent colour.

The screen powers on and types `no route`. A pixel-font **404** scans in with an RGB glitch, then "Not Found" types in, and one way home rises. After that it idles:
- the cursor blinks;
- the 404 glitches every few seconds;
- stars twinkle;
- a shooting star crosses now and then;
- the pointer moves sky, clouds, monolith and trees in parallax.

```tsx
import PrismMonolith404 from "@/components/ui/prism-monolith-404"

export default function NotFound() {
  return <PrismMonolith404 homeHref="/" />
}
```

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Any definite CSS length. The demo uses `min(100svh, 720px)`. |
| `homeHref` | `"/"` | Where "Back home" goes. It is a real `<a href>`. |
| `message` | "This page drifted off the edge of the map. The trail home is still lit." | The line under "Not Found". |
| `linkLabel` | `"Back home"` | The label of the way home. |
| `className` | | Added to the root. |

## Notes

- **Images:** the painted sky, the cloud bank and the trees-and-ground are images on `https://kedhar-components.pages.dev/prism-monolith-404/`. There are wide plates and tall plates for portrait screens.
- **Built in code:** the monolith, its moiré (canvas), the pixel type (SVG) and the stars (HTML) are drawn in code. React is the only import, and there are no new dependencies.
- **Layout:** the type is laid out in the clearing measured on the cut-out trees. Branches cross the glass but never the type, even at full parallax.
- **Clock:** one Web Animations clock (`id: "prism-monolith-404-clock"`) drives the intro and the glitches. It starts when the piece scrolls into view, and pauses off-screen and in hidden tabs.
- **Reduced motion:** `prefers-reduced-motion` shows the finished screen as a still, with no parallax, twinkle, shooting stars or glitches.
- **Palette:** the piece's own night palette is set on its root, so host light and dark themes don't change it.
- **Demos:** `demo.tsx` is the 21st demo, at `min(100svh, 720px)`. `demo-strict.tsx` is the full-viewport (`100svh`) route used for the local audit. Leave it out of the 21st demo list, because 100svh renders huge in 21st's preview.
