# Water Lettering Footer

A closing footer over a calm sea at first light, with your name written in water above it.

- **Real water.** The first letter drips. Drag through the name and the water tears off, falls into the sea and makes waves, and the letters fill up again.
- **Still a footer.** A large closing line with one button, two link columns, the copyright line and a way back to the top.
- **Your name, your sky.** Any short name works, and seven colours set the whole scene.
- **Reduced motion:** the finished name over a still sea.
- **Without WebGL2** the same scene is drawn with canvas.

```tsx
import WaterLetteringFooter from "@/components/ui/water-lettering-footer"

<WaterLetteringFooter
  word="MARLOW"
  owner="Marlow Studio"
  headline={["Have an idea?", "Let’s build it."]}
  cta={{ label: "Start a project", href: "mailto:hello@example.com" }}
  colors={{ top: "#0e0a2c", upper: "#3b1663", lower: "#b03a72", horizon: "#ff8f57", sun: "#ffdf9e", water: "#2a2aa6", deep: "#120a2b" }}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `word` | "KEDHAR" | The name written in water. Capitals; up to 7 letters stay clear on a phone |
| `headline` | "Have an idea?", "Let’s build it." | One entry per line |
| `cta` | Start a project | `{ label, href }` |
| `columns` | Pages, Elsewhere | `{ title, links: { label, href }[] }[]` |
| `owner` | "Kedhareswer Naidu" | Name after the copyright sign; the year is added |
| `topLabel`, `topHref` | "Back to top", "#top" | |
| `colors` | teal dawn | Any of `top`, `upper`, `lower`, `horizon`, `sun`, `water`, `deep` (hex) |
| `height` | `"100svh"` | At least 400px is used, 620px on phones |

The animation pauses when the footer is off screen, and lowers its sharpness before it drops frames.

React only. Fonts: Instrument Sans and Rock Salt, from Google Fonts.
