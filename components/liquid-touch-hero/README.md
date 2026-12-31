# Liquid Touch Hero

A printed headline whose last word is poured in clear liquid on top of a giant fingerprint. The liquid works like a lens: it magnifies the ridges under it and makes the paper darker and richer, the way wet paper is.

- **It arrives as drops.** They land along the strokes from left to right and spread until they join into letters.
- **Drag or tap.** Drag through the word and it smears, breaks into beads and pulls itself back together.
- **Any word, any three colours.** Every shade is mixed from the paper, the ink and the liquid. The headline picks its own size and line breaks.
- **Reduced motion:** the finished word, with no movement.
- **Without WebGL2** the same poster is drawn with canvas.

```tsx
import LiquidTouchHero from "@/components/ui/liquid-touch-hero"

<LiquidTouchHero />

<LiquidTouchHero
  headline="Paper that remembers every"
  word="FOLD"
  paper="#dfe6ff"
  ink="#111a3d"
  liquid="#2b5cff"
  height={720}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `headline` | "Interfaces you want to" | The printed part of the headline |
| `word` | "TOUCH" | The last word, poured in liquid. Capitals; up to 6 letters stay clear on a phone |
| `name` | "Kedhareswer" | Top left |
| `links` | Work, About, Contact | `{ label, href }[]` |
| `line` | "Kedhareswer Naidu, design engineer" | Bottom left |
| `cta` | See my work | `{ label, href }` |
| `paper`, `ink`, `liquid` | `#ffbf14`, `#17120a`, `#ff6a08` | Hex colours |
| `height` | `"100svh"` | At least 400px is used, 560px on phones |

Screen readers get the whole headline as one `h1`. The animation pauses when the hero is off screen, and lowers its sharpness before it drops frames.

React only. Fonts: Bricolage Grotesque and Rock Salt, from Google Fonts.
