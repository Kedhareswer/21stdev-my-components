# Wheel Terminal Template

A one-screen portfolio for Kedhareswer that behaves like his own machine. It boots, shows his face made of code, falls through a portal and lands on a desktop you steer with a wheel.

**The boot (about 12 s, any key or click skips it):**

- A shell types `nvim ~/kedhar/desk.tsx` and the file streams in, syntax-coloured.
- Insert mode types `// i build the things i want to use` into the file.
- `:!./face --track` rearranges the code's own characters into his portrait. Each cell takes the glyph whose ink weight matches its tone, and a tracker locks boxes and live readouts onto the eyes and mouth. The face then falls away.
- `:vsplit README.md` opens a second pane.
- Everything fades into a portal: a black ellipse ringed with light streaks that grows until it swallows the screen.

**The desktop:**

- **A wheel of folders on the left:** `whoami`, `themes/`, `stack/`, `talks/` and `work/`, flanked by ink-brush splats that sway and stretch with the spin.
  - Scroll it: one mouse notch turns one card, and a trackpad glides.
  - Drag it 1:1 and flick it: it carries on with momentum, then springs onto the nearest card.
  - Click any card to turn the short way round to it, or use ↑ ↓.
  - The folder opens once the wheel lands, so a fast spin doesn't flash every folder on the way.
- **A fish shell** types each folder's commands and streams their output:
  - `whoami` has a ridgeline chart of a contribution year whose ridges spell the monogram, with a root system growing through it and a live count table. Move the pointer over the chart and the A–A section follows it (echo at pointer): the row under the pointer lights up, a crosshair reads out its height, and the side profile shows that row's cross-section through the letters;
  - `themes/` has six palettes: hovering one previews it on the whole template, and clicking commits it;
  - `stack/` has language bars, a tool grid and a contribution calendar that fills in week by week. Hovering a day reads out its date and commit count;
  - `talks/` has a talk log and three photos that lift into full colour on hover;
  - `work/` has a role log and a mail link.
- **You can type into the shell** once a folder's output has finished:
  - `help`, `ls`, `cd <dir>` (or just type the folder's name), `whoami`, `theme <name>`, `mail`, `date`, `echo`, `clear` and `boot`, which replays the boot, plus `face` for the face tracker alone;
  - Tab completes commands, folders and palettes, listing the candidates when a prefix is ambiguous;
  - ↑ ↓ walk your history and Ctrl+L clears the screen;
  - the shell keeps the keyboard focus when a command opens another folder.
- **A point-cloud eye** tracks the pointer down a dashed leader and blinks now and then. Over anything you can click, it locks on: the pupil widens, corner brackets appear, the leader goes solid and the status bar reads `eye: locked`.
- **Two wireframe hands** under a key map light up whichever key is being pressed, whether by the page's own typing or by you.
- **A status bar** shows the folder's counts plus two live states: `eye` (focused, drifting, locked, blink) and `shell` (typing, ready, idle).

When nobody touches it, a ghost pointer walks to the next card and turns the wheel, so an unattended preview tours every folder. In `themes/` it tries the Circuit palette before putting the default back. The first touch, scroll, click or key hands control to you.

```tsx
import WheelTerminalTemplate from "@/components/ui/wheel-terminal-template"

export default function Page() {
  return <WheelTerminalTemplate />
}
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `height` | `"100svh"` | Height of the whole screen. Use a definite length, never a percentage. |
| `name` | `"Kedhareswer"` | Shown in the status bar. |
| `handle` | `"kedhareswer"` | The shell title. |
| `domain`, `monogram` | `"kedhareswer.dev"`, `"KD"` | The nav mark. The monogram also shapes the ridgeline chart and the `whoami` card. |
| `email` | `kedhareswer.12110626@gmail.com` | The `mail` link, talk titles and the `work/` mail line are `mailto:` links. |
| `githubHref` | `"#"` | The nav link and the `ls links/` entries. |
| `playIntro` | `true` | Play the boot sequence. With `false` the desktop renders straight away. |
| `autoTour` | `true` | Let the ghost turn the wheel while the page is untouched. |
| `assetBase` | component site | Where `talk-1.webp` … `talk-3.webp` live. Point it at your own copy to self-host them. |
| `className`, `style` | | Passed to the root. |

Copy lives in constants at the top of the file (`BIO`, `LANGS`, `TOOLS`, `TALKS`, `WORK`, `THEMES`). The talks, roles and numbers are placeholders: Client 1, 2 and 3.

## Notes

- **Dependencies:** React only. Everything else is canvas, SVG and CSS. The fonts are the system monospace stack, so nothing is fetched.
- **Pictures:** the three talk photos are ChatGPT-generated and were cut from one sheet by connected component. The portrait is ChatGPT-generated too, but ships only as a 112 × 56 luminance grid inside the file, so the face costs no request.
- **Reduced motion:** with `prefers-reduced-motion: reduce` there is no boot, no typing, no tour and no tracking. You get the finished desktop, and the wheel switches instantly.
- **Scroll:** wheel scrolling over the template turns the folders. While the shell still has output to scroll in that direction, it scrolls the shell first.
- **Compact (≤ 760 px):** the wheel becomes a strip of cards, the eye moves into the nav bar, and the hands show only on tall screens.
- **Theme:** the template carries its own palette in light and dark host themes. The six palettes are its own theme switch, and `Paper` is the light one.
