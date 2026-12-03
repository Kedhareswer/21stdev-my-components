# Dither Resolve Upload

An image dropzone that shows the upload as the picture arriving.

- **Empty:** a dotted grid with a dashed edge. Hovering stirs the dots under the pointer.
- **Drag a file over it:** the dots under the pointer swell into a dithered patch of ink squares that follows the pointer, and the edge darkens.
- **Drop:** the photo spreads out from the drop point as a coarse 1-bit print, and the card opens a meta row under it.
- **Uploading:** a scan line sweeps down once per pass, leaving a finer print behind it each time: 1-bit, then grey, then a rough colour dither, then a fine one, and finally the photo itself. The progress bar is dithered too, with a ragged leading edge. The meta row shows the file name, live speed, time left and bytes sent.
- **Done:** a green "Uploaded · size · width × height" line and a remove button.
- **Remove:** the passes run backwards, the 1-bit print dissolves into the grid, and the dropzone comes back.

It is a working control:

- Drop a real image, or click the panel to pick one. Enter or Space opens the picker from the keyboard.
- Non-images and files over `maxBytes` are turned away with a short note.
- `onUpload` gets the `File`, a progress callback and an abort signal. Leave it out and a simulated upload runs.
- Progress is announced to screen readers at each quarter.

The prints are computed once per image from the real pixels: averaged per cell, then quantised with a 4×4 Bayer matrix.

```tsx
import DitherResolveUpload from "@/components/ui/dither-resolve-upload"

export default function Page() {
  return (
    <DitherResolveUpload
      height={480}
      onUpload={(file, { onProgress, signal }) => uploadWithProgress(file, onProgress, signal)}
    />
  )
}
```

## Props

| Prop | Default | |
|---|---|---|
| `height` | `"100svh"` | Any definite CSS length. The card sizes itself to fit it. |
| `accept` | `"image/*"` | Passed to the file input. |
| `maxBytes` | 20 MB | Larger files are refused. |
| `onUpload` | simulated | `(file, { onProgress, signal }) => Promise<void>`. Call `onProgress(0..1)` as it goes. Reject to show an error. |
| `onRemove` | none | Called when the remove button is pressed. |
| `autoplay` | `false` | Loops a ghost-cursor demo that drags in `sample`, uploads it and removes it. Any real drag, click or key press stops it. |
| `sample` | none | `{ src, name, bytes }`: the image the demo drops in. |
| `title`, `dragTitle`, `browseLabel`, `hint` | | Dropzone copy. |

## Notes

- No dependencies beyond React. Everything is one canvas for the panel and one for the bar. Text is DOM.
- The palette is fixed and set on the component's own root, so the host theme never changes it.
- **Images from another origin:** to read their pixels they need CORS (`Access-Control-Allow-Origin`). Without it the dither falls back to plain mosaics. Dropped files, `blob:` URLs and `data:` URLs always dither.
- Rendering pauses while the component is off screen. With `prefers-reduced-motion`, the sweeps, the drag field and the autoplay are skipped.
