# Neon Smear Preloader

A looping preloader where handwritten neon light is dragged sideways while the load runs, then pulled into focus as the counter lands on 100%. A hooded figure comes up out of cool, grainy fog, a glass frame draws itself round it, and the name, three clients and a few doodles are written in light that starts as an orange horizontal smear and sharpens into a hot, readable stroke. A crumpled foil scrap and a ring of small type (two project names) sit at the foot of the frame. After a hold, everything sinks back into the fog and the cycle repeats (7.2 s).

```tsx
import NeonSmearPreloader from "@/components/ui/neon-smear-preloader"

<NeonSmearPreloader loop height="720px" />
```

- **No dependencies beyond React.** Everything is inline SVG and CSS: blur filters for the smear and bloom, an SVG lighting filter for the foil, and an SVG noise filter for the grain.
- **Fonts** (Reenie Beanie, IBM Plex Mono) load from Google Fonts at runtime; without them it falls back to system handwriting and monospace faces.
- **Props:** `word`, `clients`, `projects`, `label`, `loop`, `duration`, `time`, `fontHref` (pass `null` to skip the Google Fonts link), `height` (default `100svh`), `onComplete`, `className`.
- **Reduced motion** shows one finished, in-focus frame at 100%.
- All copy is placeholder text about Kedhareswer; replace it through the props.
