# Colour Split Picker

A product colour picker that shows every colour at once. One photo is cut into strips, one per colour, so shoppers compare without clicking back and forth.

- **Drag a line** to see more of one colour, or **click a colour** to fill the frame with it. Click it again to go back to even strips.
- **One button.** It names the widest colour ("Add cobalt to bag"), so the choice and the action stay together.
- **Keyboard:** each line is a slider; the arrow keys move it.
- **Reduced motion:** no opening move, and strips change at once.
- It also works for photo edits and before-and-after shots: pass two photos.

```tsx
import ColourSplitPicker from "@/components/ui/colour-split-picker"

<ColourSplitPicker height={720} />

<ColourSplitPicker
  title="Canvas tote"
  price="$48"
  options={[
    { name: "Sand", image: "/tote-sand.webp" },
    { name: "Ink", image: "/tote-ink.webp" },
    { name: "Clay", image: "/tote-clay.webp" },
  ]}
  onAdd={(colour) => addToBag(colour.name)}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `options` | four colours | Two to six, each `{ name, image }` |
| `title`, `price` | "Silk slip dress", "$180" | An empty `price` hides it |
| `intro` | `true` | Opens one colour and closes it again the first time it is seen |
| `onAdd` | | Runs with the chosen colour when the button is pressed |
| `onChange` | | Runs when the widest colour changes; `null` while the strips are even |
| `background`, `ink` | `#ffffff`, `#131313` | Colours of the bar under the photo (hex) |
| `height` | `"100svh"` | |

Every photo must have the same size and framing, with only the colour changed. Otherwise the picture breaks at the lines. Landscape photos with the subject near the top-centre work best, because the photo is cropped to fill the frame from the top.

React only. Font: Archivo, from Google Fonts.
