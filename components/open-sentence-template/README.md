# Open Sentence Template

A one-page personal site written as a letter. Your projects sit inside the sentences, and the paragraph opens to show them.

- **The lines part.** Point at a project's sentence and its tiny still drops out of the line and opens, playing, in the gap below. The page takes that project's colour.
- **It runs by itself.** Projects open one after another until someone hovers, focuses, taps or presses Escape. It waits while off screen.
- **Nothing jumps.** Exactly one project is open and the gap keeps one height, so the rest of the page stays still.
- **Touch and keyboard:** the first tap or Tab opens a project, the next tap or Enter follows its link.
- **The portrait** is a drawn mascot whose eyes follow the pointer. Pass `portrait` to use a photo.
- **Reduced motion:** stills instead of loops, no intro and no autoplay. Projects still open, without the movement.

```tsx
import OpenSentenceTemplate from "@/components/ui/open-sentence-template"

<OpenSentenceTemplate />

<OpenSentenceTemplate
  name="Ada"
  intro="I’m Ada. I design calm software."
  projects={[
    { label: "Tide", text: " is a clock that follows the sea.", image: "/tide.webp", video: "/tide.mp4", href: "/tide", tint: "#cfe6ea" },
  ]}
  onSubscribe={(email) => fetch("/api/subscribe", { method: "POST", body: email }).then((r) => { if (!r.ok) throw new Error() })}
  email="hello@example.com"
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `name`, `intro` | Kedhareswer | `name` is the page heading for screen readers and the footer |
| `portrait` | mascot | Square image |
| `projects` | four | `label`, `text`, `image`, and optional `video`, `href`, `tint`, `focus` |
| `clients`, `newsletter`, `invite`, `inviteLabel` | text | The paragraphs after the work |
| `onSubscribe` | none | Gets the address; reject to show the error. Without it the form opens the visitor's mail app |
| `email` | | Used only by the mail links |
| `links` | GitHub, 21st.dev | `label`, `href`, `icon` |
| `autoplay`, `dwell` | `true`, `5.5` | `dwell` is seconds per project |
| `fontHref` | Host Grotesk | Pass `""` for the system font |
| `height` | `"100svh"` | Height of the opening screen; the type scales with it |

Stills and loops look best at about 1760 × 560, with the same framing in both. Keep each `tint` light, because the text stays dark.

React only. Font: Host Grotesk (SIL Open Font License), from Google Fonts. The four loops are recordings of other pieces in this collection.
