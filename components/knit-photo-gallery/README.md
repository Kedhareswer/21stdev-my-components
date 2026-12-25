# Knit Photo Gallery

A full-width photo gallery where every photo is knitted from thick yarn, words included. Scroll, and each photo comes undone row by row to show the next one. It never goes completely: a few rows of its fabric stay at the top, so the colours stack up as you go, thinning out to three rows, two and one.

- **Scroll** to undo the photos, scroll back to knit them together again. The gallery stays in place until the last photo, then the page carries on.
- **Drag down or sideways** to pull a photo away by hand. Let go halfway and it stays halfway. On a phone pull sideways, since up and down scrolls.
- **Click**, or use the left and right arrow keys, to go to the next or previous photo. A click on the last one knits everything back to the first.
- **The words are stitches too**, knitted into the photo next to the subject. Where there is no free space they get their own band of plain knitting.
- **Reduced motion:** the photos change at once, with no unravelling. Without WebGL 2 the plain photos are shown, with their colours as bars on top.

```tsx
import KnitPhotoGallery from "@/components/ui/knit-photo-gallery"

<KnitPhotoGallery />

<KnitPhotoGallery
  ink="#ffffff"
  photos={[
    { image: "/coat.webp", alt: "A green wool coat", title: "Winter", yarn: "#1f6b3a", subject: [0.45, 0.9] },
    { image: "/scarf.webp", alt: "A red scarf", title: "Scarves", yarn: "#c8202c", subject: [0.4, 0.8] },
  ]}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `photos` | four photos | Each `{ image, alt, title?, yarn, subject? }`; use two or more |
| `ink` | `#fff3df` | Colour of the knitted words (hex) |
| `stitch` | `9.5` | Width of one stitch in pixels on a wide screen |
| `scroll` | `1.25` | How far the page scrolls for each photo, in heights of the gallery |
| `onChange` | | Runs with the index when another photo is on top |
| `height` | `"100svh"` | Height of the visible frame, any definite length. The section itself is taller |

## Where it can go

The frame sticks while the page scrolls, so no parent may have `overflow: hidden`.

## Choosing photos

Use large faces or simple shapes on a plain background, since one stitch is one patch of colour. `yarn` is the photo's main colour, so take it from the background, and give neighbouring photos clearly different ones: that is what makes the stack of strips work. `subject` says where the subject starts and ends across the photo (0 to 1); the title goes to the left of it. Short titles read best. Photos on another domain need CORS headers.

React only. Font: Bricolage Grotesque, from Google Fonts.
