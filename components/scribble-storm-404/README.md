# Scribble Storm 404

A "page not found" screen told as an illustrated scene. A round yellow emoji-style face sits at the bottom of a painted funnel of paper covered in handwritten maths, holding its head. The 404 is brushed into the scene in ink, not laid over it as text.

## The story

It plays once, about 5.5 s, when the scene first scrolls into view. The 404 is fully written by about 4 s and the way home is readable by about 5.3 s.

1. **Swirl.** The paper vortex turns into place around the face, and loose sheets whirl in from the edges.
2. **Attempts.** The face scratches its head and tries a few sums, written straight onto the floor: `2 + 2 = 5 ?`, `4 ÷ 0 = ?` and `7 x 8 = 54 ?`. It looks up at each one as it is written. The pencil twitches.
3. **Frustration.** Two of the sums are crossed out in red pencil. The face clutches its head and squeezes its eyes shut, a sweat drop runs, the storm jolts, and ink flicks, splats and droplet trails spray across the floor.
4. **The 404.** The sums' ink drains off the floor and runs in as droplets. A huge 404 is brushed in with real pressure (thick downstrokes, tapering tails) and the 0 circles the face. It is the answer to `4 ÷ 0`.
5. **Reveal.** The face looks puzzled, a light bulb goes on with a raised finger, and then it flickers out: uh-oh. A note drops onto the floor, and its heading, message and "take me home" link are written on in turn.

After that the face stays lost and scared, in a loop like a preloader:

- It trembles, sways and clutches its head, wide-eyed with a gasping mouth, and every couple of seconds squeezes its eyes shut.
- Sweat drops keep running, "?" marks orbit its head, and a tangled confusion scribble draws and rubs itself out.
- Every 3.8 s a gust shoves the storm, and the face flinches, arms flung up, with a red "!".
- The papers keep drifting and the pencil twitches now and then.

## Interaction

| Input | What happens |
|---|---|
| Move the pointer | Loose sheets near it lean away, the painted storm shifts slightly in parallax, and the face keeps trembling. |
| Hover or focus "take me home" | Relief: the face grins, points at the note and the bulb comes back on. |
| Tab | The link is a real `<a href>`. Focusing it mid-story shows the note at once. |

## Usage

```tsx
import ScribbleStorm404 from "@/components/ui/scribble-storm-404"

<ScribbleStorm404 height={720} />

// Client-side routing and your own copy
<ScribbleStorm404
  homeHref="/"
  onHome={(e) => { e.preventDefault(); router.push("/") }}
  title="Lost in the maths"
  message="Whatever you were looking for has been carried off by the paper storm."
  linkLabel="back to the start"
/>
```

## Props

| Prop | Default | Notes |
|---|---|---|
| `homeHref` | `"/"` | Where the link on the note goes. |
| `onHome` | none | Click handler; call `e.preventDefault()` for client-side routing. |
| `title` | `"Page not found"` | Note heading, rendered as an `h1` with a screen-reader-only "404." in front. |
| `message` | `"We ran the numbers twice. This page doesn’t add up."` | Note body. The note grows to fit and stays inside the frame. |
| `linkLabel` | `"take me home"` | Link text. |
| `height` | `"100svh"` | Any definite CSS length or a number of pixels. The scene never inherits its height. |
| `className`, `style` | | Passed to the root. |

## Notes

- **No dependencies.** React is the only import.
- **Pictures.** The paper vortex is one painted plate, wide or tall depending on the frame. The loose sheets, the pencil and the seven poses of the face are separate cut-outs. All are original illustrations made for this component and loaded from `https://kedhar-components.pages.dev/scribble-storm-404/` (about 0.85 MB in all, WebP). The ink, the 404, the sums, the question marks and the note are inline SVG and HTML in the file.
- **Install.** To self-host the pictures, copy them and change `SITE` at the top of the file.
- **Font.** The handwriting is Caveat SemiBold (SIL Open Font License 1.1). It's subset to Basic Latin plus a few punctuation marks and embedded as a 15 KB woff2, with the system `cursive` font as a fallback for other characters.
- **Palette.** The paper, ink and red-pencil colours are fixed and set on the root, so a dark host theme doesn't recolour the drawing.
- **Layout.** It's computed from the component's own size. The plate covers the frame with a little bleed for parallax. Wide frames get a 404 spanning about two thirds of the width, with the note under the right-hand 4, clear of the painted abacus and the pencil. Portrait frames switch to the tall plate and stack the 404 above the note.
- **Motion.** Everything moving runs on one Web Animations clock with the id `scribble-storm-404-clock`. You can pause and seek it from `document.getAnimations()`.
  - The clock starts when the scene first becomes visible.
  - It pauses off-screen and in hidden tabs.
  - With `prefers-reduced-motion` the scene renders as the finished still: the 404 written, the note in place, nothing moving.
- **Character.** An original drawing of a universally known idea, the round emoji face, not anyone's emoji artwork or an existing character. Its poses are swapped like animation drawings, never crossfaded, each landing on a small squash, with the tremble, sway and flinch moving the whole figure.
