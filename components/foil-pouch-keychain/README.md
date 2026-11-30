# Foil Pouch Keychain

A retail pack you can pick up and turn over. A soft-PVC astronaut keychain hangs inside a
clear, diamond-dot embossed foil bag, under a folded mint header card printed in dot-matrix
type. It's all real-time 3D: the studio soft boxes are baked into an environment map, so
when the pack sways, follows your cursor or turns, the highlights slide across the crinkled
foil and the figure's clear-coat.

- **Hover** to tilt the pack towards the cursor.
- **Drag** sideways to turn it. Let go and it settles on the nearest face with a little
  overshoot, like a card hanging on a peg. The keychain jiggles inside as it moves.
- **Click** the pack, press the button, or use the **← / →** keys to flip it and read the back.

```tsx
import FoilPouchKeychain from "@/components/ui/foil-pouch-keychain"

<FoilPouchKeychain />

// Your own print
<FoilPouchKeychain
  title={["NOVA", "IN ORBIT"]}
  subtitle="BY NOVA STUDIO"
  version="V.2.0"
  tag="NOVA"
  backTitle="HELLO FROM NOVA"
  backLines={["A SMALL ASTRONAUT", "FOR YOUR KEYS."]}
  height={720}
  onFlip={(side) => console.log(side)}
/>
```

## The model

Nothing is a stock primitive standing in for the figure. The helmet shell is a parametric
surface with an elliptical face opening and a rolled lip, the cream cap is sculpted with two
cat ears and rolls down onto the shell, the face is an ellipsoid sculpted with puckered lips,
nose and cheeks (blush and mouth in vertex colour), the hair fringe is cut into points and
closed onto the skin, the eyes are domed decals, and the headphones, collar and eyelet shank
are lathed. The blue X bandage is projected onto the helmet. The chain links and the split
ring (a two-turn helix tube) are metal.

The bag is draped over the keychain: the keychain's own vertices are splatted into a height
field, and the foil sheets take the smooth maximum of that, a pillow, and a set of creases.
The orange woven tag lies on the inside of the back sheet.

All textures (the card's front and back, the tag, the dot emboss) are painted on canvases at
runtime. Nothing is fetched.

## Props

| Prop | Default | Description |
|---|---|---|
| `height` | `"100svh"` | Stage height. Any CSS length or a number of px. |
| `title` | `["KEDHAR", "IN ORBIT"]` | The two dot-matrix lines on the card. They shrink to fit. |
| `subtitle` | `"BY KEDHARESWER"` | Small line under the title. |
| `version` | `"V.1.0"` | Text in the outlined pill. Empty string hides it. |
| `spec` | `"KEYCHAIN - SOFT PVC - 31X35MM - 24G"` | Spaced line along the bottom of the card. |
| `tag` | `"KEDHAR"` | Word on the woven tag. |
| `backTitle` | `"HI, I'M KEDHAR"` | Heading on the back of the card. |
| `backLines` | four lines | Body lines on the back (up to five). |
| `backNote` | `"MADE BY KEDHARESWER - 2026 - EDITION 01"` | Spaced line along the bottom of the back. |
| `backdrop` | `"#0b0b0c"` | Stage colour. The pack is lit like a product shot, so keep it dark. |
| `sway` | `true` | The pack sways a little while it hangs. |
| `hint` | `"Drag to turn"` | Text beside the button. Empty string hides it. |
| `flipLabels` | `["See the back", "See the front"]` | Button label for each side. Empty strings hide the button. |
| `onFlip` | — | Called with `"front"` or `"back"` when the pack settles on a new side. |
| `className` | — | Extra class on the root. |

The card font is a built-in 5 × 7 dot matrix: A–Z, 0–9 and `. , - / : ' ! ? + # &`. Other
characters print as spaces.

## Notes

- **Dependencies:** `three`, plus `BufferGeometryUtils` from its `examples/jsm` folder.
- The stage is always the dark product-shot backdrop (it doesn't follow the host theme), so
  it looks the same on light and dark pages. Its hint and button are styled for it.
- With `prefers-reduced-motion`, the sway and jiggle stop and turns are quick and don't overshoot.
- It stops rendering while it's off screen or the tab is hidden.
- Without WebGL it shows a one-line message instead.
