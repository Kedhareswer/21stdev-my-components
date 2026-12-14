# Pop Burst CRT Hero

A poster-style landing hero. A black masthead carries the name edge to edge in heavy yellow caps over a thin ruled info row. Below it, a beige home computer sits on a wooden desk in front of a comic-book explosion: red, magenta, cobalt and lime spikes, polka dots, zigzag bolts and flames at the corners.

**The computer's screen is the intro.** The tube powers on as a thin line across a black frame and opens into a full-frame yellow field that counts up to 100. That same yellow surface then pulls in until it is the monitor's glass. The burst fires out from behind the monitor in staggered layers, and the name slams down letter by letter. The info row and the caption arrive last.

**The screen keeps talking.** It writes short notes in marker strokes, one stroke at a time, in heavy black brush ink across the glass. A doodle follows each note. Then the note fades and the next one writes itself.

## Play with it

- **Click or tap the scene** to pop a new burst. It squeezes, swaps to a new colour set and blooms out, and the screen moves on to the next note.
- **Hover the hero and type** to put your own words on the screen. Enter pops a burst, Backspace deletes, and Escape (or 6 s without typing) hands the screen back to the notes.
- **Move the pointer** and the burst layers, the desk and the computer drift at different depths.
- Every new note gives the burst a small pop too, so touch screens see it move without a pointer.

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Any definite CSS length. The demos use `720px` and `420px`. |
| `email` | his address | Where the one call to action ("Say hello") sends mail. |
| `className`, `style` | | Passed to the root. |

## Notes

- **React is the only import.** The burst and the screen lettering are drawn in code. The computer, keyboard, desk, diskette box and taped note are photo cut-outs (`computer.webp`, `desk.webp`, `diskbox.webp`, `note.webp`) served from `https://kedhar-components.pages.dev/pop-burst-crt-hero/`, because 21st caps a file at 200 kB; the sources live in `dev/public/pop-burst-crt-hero/`. Deploy the site before publishing. The Unbounded font comes from Google Fonts.
- The name is sized from canvas measurements so its ink runs exactly gutter to gutter, and it refits when the font loads. The spark sits in the counter of the D, found by scanning the glyph's pixels.
- The palette is fixed on the component's own root, so it looks the same on light and dark host pages.
- On phones the info row drops to the title and the call to action, and the caption moves to the top of the scene. In a short, narrow frame (21st's preview), the masthead keeps clear of the top-left corner and the badge in the bottom-right corner is hidden.
- `prefers-reduced-motion` gets the finished poster at once: no intro, no parallax, and notes that swap with a fade.
