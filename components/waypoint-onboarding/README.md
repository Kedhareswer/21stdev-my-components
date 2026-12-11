# Waypoint Onboarding

A four-step onboarding for working with Kedhareswer: the brief, the files, the budget and the plan. Each step is a small collage of matte paper cards: project tickets with black label chips and worn passport-style stamps, frosted tiles, a line-item slip and a launch pass.

All four collages sit on one continuous strip. Stepping slides the whole strip sideways. The paper cards turn as they travel, the frosted tiles in front trail them by a beat and fade, and the next step's lead card is always peeking in from the right. The title, body and button label swap out first and in after, so they never sit on top of each other.

## Usage

```tsx
import WaypointOnboarding from "@/components/ui/waypoint-onboarding"

export default function Page() {
  return <WaypointOnboarding height="720px" />
}
```

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `steps` | `WaypointStep[]` (4) | Brief, Files, Budget, Plan |
| `brand` | `string` | `"Kedhareswer"` |
| `finishHref` | `string` | a mailto link to Kedhareswer |
| `height` | `string` | `"min(100svh, 860px)"` |
| `className`, `style` | | passed to the root `<section>` |

Each step is `{ rail, title, body, cta }`. The card scenes are fixed, so keep four steps.

## Layout and input

- **Desktop (880 px and up):** the copy, step rail and buttons sit in a left column. The strip fills the rest of the width and bleeds off the right edge.
- **Tablet and phone:** the title, body, strip, rail and buttons stack, down to 390 px.
- **Input:** the main button, Back and the step rail all work. So do the arrow keys, Home and End, and dragging or swiping the strip: it follows the finger, rubber-bands past the ends, then springs to the nearest step. A quick flick moves one step.
- **Last step:** the main button becomes a link to `finishHref`, and keyboard focus moves with it.

## Notes

- There are no images. The cards, stamps, icons and pass code are HTML and SVG. The paper grain and the worn ink are small inline SVG noise textures.
- The palette is fixed on the component's root, so it looks the same on light and dark pages.
- The font is Manrope, loaded from Google Fonts.
- It builds in once when a quarter of it is on screen. Under `prefers-reduced-motion` the strip jumps instead of sliding, and the copy swaps without moving.
- No dependencies beyond React.
