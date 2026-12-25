# Flipbook Preloader Hero

A hero whose preloader does a real job. While the pictures and the lettering load, a flipbook of every project counts up to 100. It lands on the first project, grows into the hero, and your name writes itself on behind it.

- **Runs by itself.** Every few seconds the book flicks on to the next project and the name takes that project's colour. There is nothing to press.
- **The wait is real.** The preloader holds until every picture and the lettering face have arrived (six seconds at most), so nothing pops in afterwards.
- **Flat.** Hard flipbook cuts and one eased zoom; no tilt, no 3D.
- **Reduced motion:** no preloader and no flicking; the first project is shown at once.

```tsx
import FlipbookPreloaderHero from "@/components/ui/flipbook-preloader-hero"

<FlipbookPreloaderHero height={720} />

<FlipbookPreloaderHero
  wordmark="Kiln"
  headline={"Objects for the desk,\nbuilt in small runs."}
  items={[
    { image: "/lamp.webp", name: "Lamp", ink: "#1b3fa8", base: 0.5 },
    { image: "/tray.webp", name: "Tray", ink: "#8f4426", base: 0.8 },
  ]}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `items` | six kits | Two to eight, each `{ image, name, ink?, base? }`. The first is where the preloader lands |
| `wordmark` | "Kedhar" | The written word behind the picture. Keep it short |
| `headline` | two lines | A line break starts the second line |
| `loadingLabel` | "Packing the kits" | Shown beside the percentage |
| `duration` | `3.2` | Shortest time the preloader runs, in seconds |
| `intro` | `true` | `false` skips the preloader |
| `autoplay` | `7000` | Milliseconds each project is shown; `0` stops the flicking |
| `onChange` | | Runs when another project lands |
| `background` | `#e4e4e2` | Backdrop colour (hex) |
| `height` | `"100svh"` | |

## Pictures

Each picture is a cut-out on a transparent background. All of them share one size in a 3:5 shape (the defaults are 600 × 1000), with the object centred and standing on the bottom edge. `base` is the width of the object's foot as a share of the picture width; it sizes the shadow under it. `ink` is the colour of the name while that picture is shown.

React only. Fonts: Bricolage Grotesque and Yesteryear, loaded from Google Fonts by the component.
