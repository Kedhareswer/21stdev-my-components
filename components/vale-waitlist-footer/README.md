# Vale Waitlist Footer

A closing footer that ends the page in a painted highland valley. A hiker stands on a stone
path looking out over green meadows, and the whole scene dissolves into the page through soft,
cloudy, watercolour edges. Two frosted cards float over it: a waitlist sign-up and a contact
strip.

- **Edges that melt into any page.** The cloudy edge is a CSS mask (fractal noise pushed
  through a blurred shape), not a white overlay, so the valley fades into whatever background
  the page has, dark included.
- **A waitlist that morphs in place.** The black pill pulls back into a small **Join** button
  and an email field opens where it was. It validates inline, shows a spinner while `onJoin`
  runs, then fills the pill again with a tick and "Added", while the headline and the line under
  it change to say where the next drop will land. Errors (a bad address, or `onJoin` throwing)
  replace the line above the field, so the card never changes height. Escape closes the field.
- **Depth.** Four painted layers (sky, valley, hiker, grass) shift against each other with the
  pointer, eased toward it. The clouds and mist drift, and the grass sways.
- **Build-in.** When a fifth of the footer scrolls into view, the scene rises out of a blur,
  the hiker steps up onto the path, and the two cards follow.
- **Reduced motion:** no parallax, drift or sway; the build-in is a plain fade.
- Below 640 px wide, the contact strip stacks its buttons under the text.

```tsx
import ValeWaitlistFooter from "@/components/ui/vale-waitlist-footer"

<ValeWaitlistFooter
  height={640}
  onJoin={async (email) => {
    const res = await fetch("/api/waitlist", { method: "POST", body: JSON.stringify({ email }) })
    if (!res.ok) throw new Error("waitlist")
  }}
  links={[
    { label: "Follow on X", href: "https://x.com/yourhandle" },
    { label: "Read the blog", href: "https://example.com/blog" },
  ]}
/>
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `height` | `"100svh"` | Any definite CSS length. Give it a real length; the scene sizes itself against it. |
| `brand` | `"Kedhar"` | Used in the default copy and as the mark's label. |
| `mark` | mountain-and-path disc | Any node, about 40 × 40. |
| `headline`, `subline` | about Kedhar's component drops | Top card copy. |
| `cta`, `placeholder`, `submitLabel` | `"Join the drop list"`, `"you@studio.com"`, `"Join"` | The pill, the field and the small submit button. |
| `doneHeadline`, `doneSubline`, `doneLabel` | `"You're on the drop list"`, where the next drop lands, `"Added"` | Replace the headline and subline after joining. |
| `contactTitle`, `contactLine` | `"Building something?"`, a line about client builds | Contact strip text. |
| `links` | X, and email to Kedhar | Two `{ label, href }` links. `http(s)` links open in a new tab. |
| `onJoin` | resolves after 0.9 s | `(email) => void \| Promise<void>`. Throw or reject to show an error. |
| `art` | painted layers on kedhar-components.pages.dev | Override `sky`, `land`, `hiker` or `tufts` with your own URLs. |
| `className` | | Added to the root `section`. |

## Notes

- The painted layers load from `https://kedhar-components.pages.dev/vale-waitlist-footer/`
  (sky, valley, hiker and four grass tufts, about 760 kB of WebP in all).
- The cards use their own fixed palette (dark text on frosted white), so they read the same on
  light and dark pages.
- No dependencies beyond React.
