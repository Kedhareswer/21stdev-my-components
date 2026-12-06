# Splash Stencil Hero

A preloader that hands off into a full-screen wordmark hero, with no fade between them, only more paint.

1. **Load.** Paint is thrown at warm paper. Each splat lands with a swelling blob, streaks shooting out, and drops flying off. Coverage is the progress: big throws come first, then mid splats, then specks. The count (000–100) is a paper knockout in the paint.
2. **Seal.** At 100 the last throws paint the count out.
3. **Stencil.** Paper is splashed back on everywhere *except* inside the letters of the wordmark. The paint that loaded the page becomes the inside of the letters, which cast a thick-paint shadow onto the paper.
4. **Hero.** Wet drips run off the letters. Then the nav, the line and one CTA rise in on 0.35 s beats.
5. **Play.** Click to throw paint: it repaints a letter and leaves drops on the paper. A fast drag flicks a streak along the pointer.

Canvas 2D only: no dependencies and no image assets. Every splat comes from a seed, so a `seed` always throws the same painting, and a resize re-paints it at the new size.

```tsx
import SplashStencilHero from "@/components/ui/splash-stencil-hero"

<SplashStencilHero
  height="min(100svh, 900px)"
  word="KEDHAR"
  line="Independent designer and engineer."
  cta={{ label: "Start a project", href: "#contact" }}
  onLoaded={() => console.log("hero in")}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Give it a definite length. A hero should not scroll, so `min(100svh, 900px)` is a good choice. |
| `word` | `"KEDHAR"` | The wordmark. It splits onto two rows on portrait screens. |
| `line` | a line about Kedhareswer | The one supporting line. |
| `cta` | `Start a project` | The one filled call to action. |
| `links` | Work, About, Contact | Thin nav, top right. |
| `seed` | `7` | Repeatable paint. |
| `duration` | `3.8` | Seconds of the load beat. |
| `palette` | vermilion, cobalt, sun, ink | Three hues and an ink. |
| `onLoaded` | | Called once the hero is in. |

## Notes

- The wordmark is set in **Anton**, loaded from Google Fonts. The stencil waits up to 0.3 s for it, and recuts itself if the face arrives later during the load. Without the font it falls back to Impact.
- `prefers-reduced-motion`: the finished hero is painted at once, drips included, with no motion.
- The canvas wordmark is mirrored by a real `<h1>`. Loading is reported through `role="progressbar"`. The nav and CTA are `inert` until the hero is in.
- Text and controls keep out of the top-left and bottom-right corners, where 21st's preview places its own buttons.
