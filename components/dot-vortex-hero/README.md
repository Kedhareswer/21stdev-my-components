# Dot Vortex Hero

A near-black hero whose headline is drawn as a lattice of tiny dots. A crosshair pointer carries a lens over it: the dots under the lens are pushed out of a dark pupil, magnified into a bright band of radial streaks, and tinted with a rainbow that shifts as the lens travels and holds still while it rests. Moving fast stretches the lens along its path and opens the pupil, leaving a dark wake. Four toy-like props sit in the corners, with a pill header on top.

- **Plays on its own.** With no pointer on the stage, the lens follows a recorded route across the headline, then glides back and starts again. A real pointer takes over at once, and the route resumes when the pointer leaves.
- **One canvas, no dependencies.** The headline is rasterised once per resize into a coverage mask; every frame draws the grey lattice in one path and the lens dots in hue buckets. The loop pauses while the stage is off screen or the tab is hidden.
- **Reduced motion:** no route. The lens parks on the headline and follows the pointer only.
- The menu button's two eyes follow the pointer.

## Usage

```tsx
import DotVortexHero from "@/components/ui/dot-vortex-hero"

export default function Page() {
  return <DotVortexHero height="100svh" onWork={() => {}} onMenu={() => {}} />
}
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `lines` | `["People don't", "remember pages.", "They remember", "experiences."]` | One string per headline line. Upper-cased on the canvas; read as real text by an `h1`. |
| `workLabel` / `menuLabel` / `tabLabel` | `"Let's work"` / `"Menu"` / `"See all works >"` | Header labels. |
| `onWork` / `onMenu` / `onTab` | | Click handlers. |
| `props` | four original renders | `{ src, alt, x, y, w, aspect, rotate? }`. Centre and width as shares of the stage. |
| `height` | `"100svh"` | Keep it a definite length. Percentages collapse once installed. |
| `className` | | On the root. |

## Notes

- The headline font stack is `Anton, Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif`. Load Anton on your page for the intended look; Impact is the fallback on most systems.
- The four props (`computer.webp`, `handheld.webp`, `box.webp`, `cartridge.webp`) are original art generated for this component. They load from `https://kedhar-components.pages.dev/dot-vortex-hero/` because 21st caps a component file at 200 kB.
- No dependencies beyond React.
