# Red Thread Cover Hero

An editorial cover hero told as a scroll story and held together by one red line. The line draws while the photos load, the photo opens out of it, and the line drops to the foot of the screen. From there the page scroll drives every change of cover, and the line fills as the story goes on.

- **One image, one sentence.** A black-and-white portrait photo and a two-line serif sentence. The sentence runs across the photo and turns from ink to paper where it crosses.
- **One colour.** Red is used for the thread, the cover number and the menu panel, and nowhere else.
- **Words, not icons.** "Menu", "Next" and "Close" are written out.
- **Scroll-driven, never a crossfade.** As you scroll, the sentence leaves, the line rises, the photo shuts onto it, the photo is swapped while shut, it opens again, the line drops and the next sentence rises. Scrolling back plays it in reverse.
- **It is taller than one screen.** The screen is pinned while the story runs: the piece is one screen high plus `chapter` screens for each further cover. Put it at the top of a page that scrolls.
- **"Next"** scrolls one cover on; on the last cover it reads "Back to start". Escape closes the menu.
- **Reduced motion:** no loading line and no in-between states; each cover appears whole as you reach it.

Kedhareswer's copy and four placeholder covers are the default.

```tsx
import RedThreadCoverHero from "@/components/ui/red-thread-cover-hero"

<RedThreadCoverHero />

<RedThreadCoverHero
  name="Your name"
  role="What you do"
  covers={[
    { image: "/one.webp", alt: "…", line1: "First line", line2: "second line.", caption: "Project 01" },
    { image: "/two.webp", alt: "…", line1: "Another line", line2: "to finish.", caption: "Project 02" },
  ]}
  height={720}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `covers` | four placeholder covers | `{ image, alt, line1, line2, caption }[]`. Photos are portrait, about 4:5. Keep each line under about 17 characters. |
| `name`, `role` | "Kedhareswer" / "Design engineer, selected work" | Top bar |
| `menu` | Work, About, Notes, Contact | `{ label, href }[]` |
| `chapter` | `1.1` | Scroll length of each change of cover, in screens |
| `thread` | `#e3261c` | The one colour |
| `preload` | `true` | Show the loading line first |
| `height` | `"100svh"` | Height of the pinned screen: a definite CSS length, never a percentage |

No dependencies beyond React. It loads Instrument Serif and Geist from Google Fonts with a `<link>`, and the default photos from kedhar-components.pages.dev. The palette is fixed, so it looks the same on light and dark pages.
