# Lightwell Case Orbit

A studio-portfolio hero. Fourteen campaign cards sit on a ring tilted in depth around a lens-flare light.
The ring's near side (lower left) is larger than its far side, and the active card lifts off the ring at the upper left.
The last cards wind back into the light, which is where each new card comes from.

- **Turning the ring:** the wheel, a drag, the arrow keys or the tick scale spin the next case to the front. The leaving card flies on past the viewer and fades.
- **Following along:** the counter, the big client name and the tick scale track the active card.
- **Opening a case:** click a card. The ring dims, then the card flattens and flies to the left as a case study. The case study has a count-up stat pair, role and channels, previous / next arrows and a close button.
- **Theme:** a sun / moon button flips between light and dark.

```tsx
import LightwellCaseOrbit, { LIGHTWELL_CASES } from "@/components/ui/lightwell-case-orbit"

<LightwellCaseOrbit height={720} />
// your own photos on the built-in placeholder cases
<LightwellCaseOrbit height={720} cases={LIGHTWELL_CASES.map((c, i) => ({ ...c, image: photos[i] }))} />
```

## Props

| Prop | Meaning |
|---|---|
| `height` | A definite length. Default `100svh`. |
| `defaultTheme` | Theme the piece starts in. |
| `studio` | Studio name. |
| `email` | Contact address. |
| `cases` | An array of `OrbitCase`. |
| `className` | Extra class for the root. |

Each `OrbitCase` can carry an `image` (a URL or data URI) and a `focus` (`object-position`).
A case without an image draws its own poster art in inline SVG, so the component fetches nothing by itself.
`side: true` puts the headline in a vertical column; otherwise it sits in a band above the photo.

## Behaviour

- The wheel is captured only while the pointer is over the piece and no case is open.
- The animation loop sleeps while the piece is off-screen.
- The piece honours `prefers-reduced-motion`.
- Headlines use the system Impact face, falling back to Arial Narrow Bold or another condensed sans. No font is embedded.

## Dependencies

None beyond React.

## Demo photos

The demo's photos are from Unsplash (Unsplash licence). They are cropped to 600 × 384 and inlined as WebP:

- rNKKUsIJNd4
- pvk6sp8fbdI
- bj7uPSgFNE8
- dLLFxSmrxQ4
- tVShVnWR0gY
- Bdl84Bx_gag
- lygVLBEebi0
- NqOInJ-ttqM
- H_5WGRRZnkQ
- sFSZuKI2CvY
- 76frT-OlWjw
- BfphcCvhl6E
- qrxcs-03V28
- LkjruCBLg9I
