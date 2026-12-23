# Sequin Wall Hero

A heavy curtain of flip sequins hangs in folds across the hero and writes your name on itself, as if a finger were dragged through it.

- **It writes any name.** Letters A to Z, digits, space, `.`, `!` and `-`. Accents are dropped. Each word gets its own row, long words split in two on phones, and long names get narrower letters and smaller sequins so they stay readable. Change `name` and the old one is smoothed away before the new one is written.
- **Brush it.** Move down to turn sequins to the back colour and up to turn them forward again. Each one swings over on its thread and sends a ripple through the cloth. Leave it alone and a sweep clears the strays, then only the damaged letters are written again.
- **Touch.** Vertical swipes scroll the page as usual. Start sideways and the thumb brushes in any direction.
- **Real folds.** Light, sparkle and the wavy hem all follow the same slow movement of the cloth, which casts a shadow on the wall.
- **Reduced motion:** the name is already written and the cloth hangs still. Brushing still works.
- **No WebGL2:** a plain curtain with the name in the same lettering.
- It draws only while on screen, and softens the picture slightly on slow machines instead of dropping frames.

```tsx
import SequinWallHero from "@/components/ui/sequin-wall-hero"

<SequinWallHero height={720} />

<SequinWallHero name="Ada" front="#123fd6" back="#ffd35c" wall="#c9d6f2" ink="#0b1838" button="#0b1838" />
```

## Props

| Prop | Default | |
|---|---|---|
| `name` | "Kedhar" | Four to eight letters look best; up to about eleven a word reads well |
| `line` | | One supporting line, or any small element |
| `ctaLabel`, `ctaHref` | "See my work", `#work` | The one CTA; an empty label hides it |
| `front`, `back` | `#e41637`, `#f7f7fb` | The two sides of the sequins (hex) |
| `wall`, `ink`, `button` | `#f2c3bb`, `#3b040b`, `#8d0a1a` | Wall, text and button (hex). A light button gets `ink` text |
| `height` | `"100svh"` | |

Palettes that work well:

| | `front` | `back` | `wall` | `ink` | `button` |
|---|---|---|---|---|---|
| Cobalt and gold | `#123fd6` | `#ffd35c` | `#c9d6f2` | `#0b1838` | `#0b1838` |
| Emerald and shell | `#0b6b4f` | `#f4d9c6` | `#dfe6d2` | `#082a20` | `#f0b79c` |
| Black and pink | `#17171b` | `#ff4fa0` | `#e9e6ea` | `#17171b` | `#17171b` |

`demo-your-name.tsx` puts a text field in `line`, so visitors can write their own name.

React only, drawn with WebGL2. Font: Archivo, from Google Fonts.
