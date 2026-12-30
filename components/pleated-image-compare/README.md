# Pleated Image Comparison

A before/after slider made of one sheet of folded paper. Each pleat has a strip of the first photo on one side and a strip of the second on the other. Pull the sheet and the pleats turn over one after another.

- **It behaves like paper.** The pull starts at the hand and travels through the sheet, so the far side follows a little later. Each pleat has two resting positions. A flick keeps going, and a slow pull can stop half way.
- **Drag, click or type.** Drag the sheet or the ribbon, click a spot to turn the sheet that far, or use the arrow keys, Page Up, Page Down, Home and End. The ribbon is a labelled slider that announces its value.
- **Reduced motion:** the pleats change at once, with no travel.
- **Without WebGL2** the same folded sheet is drawn with canvas, with simpler shadows.

```tsx
import PleatedImageCompare from "@/components/ui/pleated-image-compare"

<PleatedImageCompare height={720} line="Pull the bridge across" />

<PleatedImageCompare
  before="/room-before.webp"
  after="/room-after.webp"
  beforeAlt="The empty room"
  afterAlt="The furnished room"
  beforeLabel="Empty"
  afterLabel="Furnished"
  defaultValue={50}
  onChange={(value) => console.log(value)}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `before`, `after` | a river, without and with a bridge | Two photos with the same size and framing |
| `beforeAlt`, `afterAlt` | "Before", "After" | Text for screen readers |
| `beforeLabel`, `afterLabel` | "Before", "After" | The words beside the ribbon |
| `label` | "Compare the two photos" | Name of the slider for screen readers |
| `line` | none | One short line of large type under the sheet |
| `pleats` | `27` | 6 to 40; narrow screens use fewer |
| `defaultValue` | `45` | How much of the second photo shows, 0 to 100 |
| `onChange` | none | Called with 0 to 100 as the pleats turn |
| `intro` | `true` | Turns the sheet to `defaultValue` the first time it is seen |
| `background`, `ink`, `accent` | `#dfe3e2`, `#15191a`, `#f0431f` | Page, text, and the colour inside the folds (hex) |
| `height` | `"100svh"` | |

The sheet settles close to the value you ask for, usually within 3 points. 0 and 100 are exact. Images from another domain must send CORS headers, because they are drawn on a canvas.

React only. Font: Bricolage Grotesque, from Google Fonts.
