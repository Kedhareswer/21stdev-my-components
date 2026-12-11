# Sky Doodle Footer

A blue-sky closing footer. A big condensed line and a handwritten sub-line sit on the left. A boy and his scruffy dog sit on a grass ridge on the right, looking up. A cream tab of links rises out of the bottom edge.

The bold idea is in the sky. Point at a link cell (or tab to it) and a chalk-line doodle draws itself where the two of them are looking: a pencil loop for Work, a paper plane for Components, a hot-air balloon for Clients, a moon for the quote. Move on and it rubs itself out before the next one starts. With no cell active, a cloud and two birds rest there. On touch screens, which cannot hover, the sky cycles through the doodles every 3.4 s while the footer is on screen.

## Usage

```tsx
import SkyDoodleFooter from "@/components/ui/sky-doodle-footer"

export default function Page() {
  return <SkyDoodleFooter height="720px" />
}
```

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `headline` | `[string, string]` | `["drop a line.", "i'll write back."]` |
| `note` | `[string, string]` | two handwritten lines about the studio |
| `cta` | `{ label, href }` | "Write to me", a mailto link |
| `cells` | `SkyDoodleCell[]` (3) | Work, Components, Clients |
| `quote` | `{ lines: [string, string], signoff }` | a two-line quote, signed "see you soon." |
| `legal` | `[string, string]` | copyright and "Made slowly, in India" |
| `art` | `{ src, srcSmall?, alt }` | the boy-and-dog plate on kedhar-components.pages.dev |
| `height` | `string` | `"100svh"` (used as `min-height`) |
| `className`, `style` | | passed to the root `<footer>` |

Each cell is `{ label, lines: [string, string], link: { label, href }, icon: "pencil" | "plane" | "balloon" }`. The icon also picks the sky doodle.

## Notes

- The illustration is an original generated plate: a 3:2 image on a flat sky blue (`#3c8eb1`), with the figures right of centre. Its left edge is feathered into the footer's own sky, so a replacement plate must use the same background colour.
- The palette is fixed on the component's root, so it looks the same on light and dark pages.
- Fonts come from Google Fonts: Barlow Condensed, Cedarville Cursive and Courier Prime.
- Builds in once when a fifth of it is on screen. Under `prefers-reduced-motion` it shows the final state and swaps doodles without drawing.
- No dependencies beyond React.
