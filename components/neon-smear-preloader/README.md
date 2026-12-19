# Neon Smear Preloader

A looping preloader that is only a number in light. Over cool, grainy fog, a hollow neon "000%" is dragged sideways into an orange smear while it counts. When it reaches 100% the focus pulls, the tube strikes with a quick double flicker and the digits sharpen into a hot, readable outline. After a hold, the light sinks back into the fog and the cycle repeats (7.2 s). One line of mono type sits underneath.

```tsx
import NeonSmearPreloader from "@/components/ui/neon-smear-preloader"

<NeonSmearPreloader loop height="720px" />
```

- **No dependencies beyond React.** Everything is inline SVG and CSS: blur filters for the smear and bloom, and an SVG noise filter for the grain. No images.
- **Fonts** (Archivo, IBM Plex Mono) load from Google Fonts at runtime; without them it falls back to system sans and monospace faces.
- **Props:** `label`, `loop`, `duration`, `time`, `fontHref` (pass `null` to skip the Google Fonts link), `height` (default `100svh`), `onComplete`, `className`.
- **Reduced motion** shows one finished, in-focus frame at 100%.
