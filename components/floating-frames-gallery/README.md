# Floating Frames Gallery

A full-screen gallery hero. Loose pages lift out of a box of paper, fly across a night sky and soak up a picture on the way. Then crimson paint runs down a thread, sets around each one as its frame, and keeps dripping.

- **Pull a picture down.** A small tug swings it on its thread. Pull harder and the thread lets go, the paint runs off, and you are holding a loose page.
- **Throw it.** It tumbles to the picture you aimed at and the two trade places, each framed again in fresh paint. Miss, and it flies home. The long panel keeps its own picture, because no other crop survives there.
- **Move through the scene** and the air moves: frames swing and knock their neighbours, loose pages blow away and drift back. You can catch and throw those too. Until someone joins in, a gust crosses now and then.
- **Click or tap a frame** and it comes forward with its title. It goes back to its place when you close it.
- **Keyboard:** Tab to a frame, arrow keys to trade it along the wall, Enter to open. While one is open, left and right arrows show the previous and next picture and Escape closes it.
- **Touch:** sideways pulls a picture, up and down still scrolls the page.
- **At rest** the frames sway on their threads, the pictures drift slightly, paint drops fall and the sky moves. Drawing pauses when the gallery is off screen.
- **Reduced motion, or no WebGL 2:** the finished scene is shown as a still. Frames still open, and the arrow keys still rearrange them.

```tsx
import FloatingFramesGallery from "@/components/ui/floating-frames-gallery"

<FloatingFramesGallery />

<FloatingFramesGallery
  headline={["Ten years of", "drawings from", "one small", "desk"]}
  note="Choose a picture to see it up close."
  pictures={[
    { image: "/harbour.webp", alt: "Boats in a harbour at dusk", title: "Harbour", note: "Project 01" },
    // up to 16
  ]}
/>
```

## Props

| Prop | Default | |
|---|---|---|
| `pictures` | sixteen paintings | Each `{ image, alt, title, note? }`; up to 16 |
| `headline` | four lines | One string per line. Put the longest first, so the words step in along the pages' path |
| `note` | one short line | Small text under the headline. Say that the pictures can be pulled |
| `stagger` | `0.2` | Seconds between one page leaving the box and the next |
| `height` | `"100svh"` | Any definite length |
| `onOpen` | | Runs with the index of the picture that was opened |

## Which frame a picture gets

The order decides where each one starts. Pictures are cropped to fill, so keep the subject near the middle.

| Place | Frame |
|---|---|
| 1 | The large arch, tall |
| 2, 5, 8, 10, 11, 15, 16 | Upright rectangle, about 3:4 |
| 3, 7, 14 | Oval |
| 4, 9 | Diamond: the corners are lost |
| 6, 13 | Landscape, about 4:3 |
| 12 | Long panel, about 5:2 |

On a phone nine of the places are shown: 1 to 7, 9 and 12. Pictures on another domain need CORS headers.

React only. Font: Gloock, from Google Fonts.
