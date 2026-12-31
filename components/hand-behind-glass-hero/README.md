# Hand Behind Glass Hero

A hand rests on the far side of a pane of coloured glass. Only what touches the glass is sharp; the rest melts away with distance.

- **Four real kinds of glass.** Frosted scatters, fluted slices, antique swims and doubles, milk hides all but the touch.
- **The lettering answers.** Where the hand is behind it, the word turns from dark to light.
- **It moves the panes itself.** Pick another glass and the hand plants its palm and pushes the old pane away. "All" shows the four side by side.
- **Near or far.** The slider moves the hand 0 to 14 cm from the glass, until it is only a shadow.
- **Thumbs up.** The button copies your email and the hand approves.
- **Mouse, touch and keys.** The hand follows the pointer with some weight. On a phone, tap to move it and swipe sideways to change glass. Arrow keys change glass, Escape leaves the overview.
- **Reduced motion:** each state is a still. **Without WebGL2** the scene is drawn with canvas.

```tsx
import HandBehindGlassHero from "@/components/ui/hand-behind-glass-hero"

<HandBehindGlassHero
  line="Marlow Studio makes things worth reaching for."
  email="hello@example.com"
  panes={[
    { glass: "frosted", label: "Frosted", word: "hey", color: "#ffab5a" },
    { glass: "milk", label: "Milk", word: "you", color: "#b7a4ff" },
  ]}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `panes` | hello, hola, ciao, salut | `{ glass, label, word, color }[]`; `glass` is `frosted`, `fluted`, `antique` or `milk`. Two to four panes, words of up to six letters |
| `line` | About Kedhareswer | The one line of copy, and the page heading |
| `ctaLabel` | "Copy my email" | Text on the button |
| `ctaDone` | "Copied, talk soon" | Text during the thumbs up |
| `email` | `"hello@example.com"` | What the button copies |
| `onCtaClick` | none | Runs on press, after copying |
| `height` | `"100svh"` | At least 380px is used |

The hand is computed, not filmed: there is no video, image or 3D file to load. The animation pauses off screen and lowers its sharpness before it drops frames.

React only. The font, a small part of Plus Jakarta Sans (SIL Open Font License), is inside the file.
