# Folding Fan Gallery

A gallery that shows one large picture at a time, printed across the pleats of a paper fan. The next picture waits at the right, folded almost shut. Pull it across and it opens over the first one.

- **It moves like a fan.** Your hand holds the outer stick. The pleats beside it pull tight first and the others follow, then they even out. Let go past half way and the fan opens; let go sooner and it folds back.
- **Never an empty frame.** The next fan opens on top of the current one, so there is always a picture to look at.
- **Drag, tap or type.** Drag left for the next picture and right for the one before, tap the fan, use the Previous and Next buttons, or press the arrow keys. On a phone, vertical swipes still scroll the page.
- **Reduced motion:** the picture changes at once.
- **Without WebGL2** the same fan is drawn with canvas, with simpler shadows.

```tsx
import FoldingFanGallery from "@/components/ui/folding-fan-gallery"

<FoldingFanGallery height={720} />

<FoldingFanGallery
  items={[
    { src: "/harbour.webp", alt: "Boats in a harbour", title: "Harbour", note: "2026", color: "#f7b32b" },
    { src: "/market.webp", alt: "A flower market", title: "Market", note: "2025", color: "#8fd0e8", href: "/work/market" },
  ]}
  onChange={(index) => console.log(index)}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `items` | four landscapes | `src`, `alt` and `title`, plus optional `note`, `href` and `color` (the table under that picture, hex) |
| `defaultIndex` | `0` | The picture that is open first |
| `onChange` | none | Called with the index when the picture changes |
| `label` | "Gallery" | Name of the gallery for screen readers |
| `previousLabel`, `nextLabel` | "Previous", "Next" | The words on the two buttons |
| `pleats` | `24` | 12 to 30; narrow screens use fewer |
| `hint` | `true` | The next fan slides out the first time the gallery is seen |
| `accent`, `sticks`, `ink` | `#d5281b`, `#7a1a14`, `#1b1210` | Outer sticks, inner sticks, text (hex) |
| `height` | `"100svh"` | Any CSS length, 340px or more |

Use landscape pictures, about 1600 x 700 or larger, with the subject near the middle. Images from another domain must send CORS headers, because they are drawn on a canvas.

React only. Font: Familjen Grotesk, from Google Fonts.
