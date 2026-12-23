# Day and Night Sheet Hero

Your name stands in a daytime sky with a clear ribbed sheet lying on top. Through the sheet it is night: stars, dark clouds, and the name lit in gold.

- **Drag the sheet** anywhere, or press beside it to call it over. Left alone, it drifts slowly across the name.
- **Real rib optics.** Each rib magnifies the strip beneath it, and the last few ribs at either edge still catch the daylight.
- **The name sits in the scene.** Bright clouds drift in front of the lower part of the letters.
- **Reduced motion:** the sheet and sky hold still. Dragging still works.
- **It opens by itself:** the sheet slides in from the left and settles over the first letters.
- **Without WebGL2** (or if the graphics context is lost) a 2D canvas draws the same sky, ribs, glow and shadow, and it still moves and drags. The clouds hold still there.

```tsx
import DayNightSheetHero from "@/components/ui/day-night-sheet-hero"

<DayNightSheetHero height="min(100svh, 720px)" />

<DayNightSheetHero name="Ada" line="I design calm software." ctaLabel="See my work" ctaHref="/work" />
```

## Props

| Prop | Default | |
|---|---|---|
| `name` | "Kedhar" | Four to eight letters look best |
| `day`, `night` | sky pictures | Landscape 3:2; `night` is what the sheet shows |
| `dayInk`, `nightInk` | `#09216b`, `#ffde8c` | The name outside and under the sheet (hex) |
| `veil` | `1` | How far bright clouds cover the name; `0` for pictures without clouds |
| `stars` | `true` | Twinkling stars at the top of the night |
| `line`, `ctaLabel`, `ctaHref` | none | Optional line and button; the sheet stays clear of them |
| `height` | `"100svh"` | |

Images from another domain must send CORS headers, because they are drawn on a canvas.

React only. Font: Archivo, from Google Fonts.
