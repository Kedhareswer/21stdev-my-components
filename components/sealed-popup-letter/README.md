# Sealed Popup Letter

A newsletter popup that arrives as post. A kraft envelope waits on a warm wall, closed with a
wax seal. Press the seal and it cracks, the flap lifts to show its lining, a folded card slides
up out of the pocket, the envelope drops away and the card opens towards you. As it opens, a
paper harbour town stands up out of the fold, layer by layer, and the signup form is printed on
the lower half.

- **Real hinged paper, in CSS 3D.** The lower half turns on the fold, and every layer of the
  town (hills and lighthouse, the row of houses, the quay with its boats) stands on that half at
  its own depth. Drag the card and the town moves in parallax while its cast shadow swings on
  the wall. Double-click straightens it.
- **Look closer** moves the camera in and down, into the street.
- **Close** plays the whole sequence backwards: the card folds, slides back into the envelope,
  the flap comes down and the seal closes up. Escape does the same.
- **A real form:** a labelled email field, validation, a sending state, `onSubscribe`, and a
  confirmation that replaces the form (the windows in the town warm up when it lands).
- **Reduced motion:** the seal opens straight to the card; no idle sway or twinkle.

```tsx
import SealedPopupLetter from "@/components/ui/sealed-popup-letter"

<SealedPopupLetter
  height="min(100svh, 900px)"
  onSubscribe={async (email) => {
    await fetch("/api/subscribe", { method: "POST", body: JSON.stringify({ email }) })
  }}
/>
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `height` | `"100svh"` | Any definite CSS length. The card sizes itself to fit. |
| `name` | `"Kedhareswer"` | On the cover (its first letter is the monogram) and in the corner label. |
| `issue` | `"Studio letters · No. 07"` | Small line on the cover. |
| `eyebrow`, `headline`, `body` | about the studio letter | The copy printed above the form. |
| `placeholder`, `cta` | `"you@studio.com"`, `"Send me the letter"` | Field and button. |
| `doneEyebrow`, `doneHeadline`, `doneLink` | | What replaces the form after signing up. |
| `onSubscribe` | none | `(email) => void \| Promise<void>`. Throw or reject to show an error. |
| `className` | none | Added to the root. |

## Notes

- No dependencies beyond React. The paper, wax and town are photographed cut-outs served from
  `https://kedhar-components.pages.dev/sealed-popup-letter/`.
- The piece carries its own palette (warm wall, ivory paper, harbour blue); it never takes the
  host's text colour, so it reads the same on light and dark pages.
- Fonts are system stacks (an old-style serif and a monospace), so nothing is fetched.
