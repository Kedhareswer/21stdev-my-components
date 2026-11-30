# glyph-mound-voice-input

A dictation field that shows the voice as a heap of grains. Tap the key and a mound rises from the bottom of the card, swelling and settling with the rhythm of speech. As each word is "heard", grains peel off the top of the pile and stream in an arc to the word's place in the text. The word lands blurred and dim, then sharpens. When the phrase ends, the pill switches from the timer to "thinking", the key turns to an ellipsis, and the mound sinks to a low shimmer before the mic comes back. With `autoPlay`, the text then blurs away word by word, left to right, and the placeholder returns.

Two variants share all of this. Only the grain differs:

| `variant` | Mound | Flying grains |
|---|---|---|
| `"glyph"` (default) | Monospace characters that re-roll every frame. Sparse punctuation at the edge, letters on the flanks, `#$&%@` in the core | Small squares with short trails |
| `"dots"` | A dot matrix. Dot size and brightness follow the level, and cells flicker on and off | Small dots with short trails |

- **The key.** In idle, it starts a take. While listening, it stops early: the words still to come leave in a quick burst. While thinking, it does nothing. If text is still on screen, the old words blur out first, then the mic opens.
- **Screen readers.** The key's label follows the state ("Start dictation", "Stop dictation", "Transcribing"). The text is an `aria-live="polite"` region.
- **Always black.** The piece keeps its own black palette whatever the host theme: a near-black stage (`#0b0b0b`), a charcoal card, and white grains that glow additively. It re-points `--color-background`, `--color-foreground` and `--color-muted-foreground` on its own root only, so the host page is untouched.
- **Cost.** The loop pauses while the card is off-screen or the tab is hidden. The clock pauses with it, so a take resumes where it left off. The canvas is drawn at the laid-out size × device pixel ratio (capped at 2.5).

`prefers-reduced-motion`: the mound is a still heap that doesn't flicker or breathe, no grains fly, and words fade in without blur.

It isn't wired to a real microphone. The phrase is scripted, which is what a demo or a landing-page illustration needs. To drive it from real speech recognition, feed recognised text in as `phrase`.

No dependencies beyond React and Tailwind.

## Props

| Prop | Type | Default | |
|---|---|---|---|
| `variant` | `"glyph" \| "dots"` | `"glyph"` | Grain style |
| `phrase` | `string` | "Remind me to send Client 1 the case study, then book a quiet call with Client 2 on Friday." | Words that fly in, in order. Fits about three lines |
| `placeholder` | `string` | "Tap the key and speak" | Shown while empty |
| `listeningLabel` | `string` | "Listening…" | Shown from the tap until the first word lands |
| `autoPlay` | `boolean` | `true` | Loop the whole take without interaction |
| `height` | `string \| number` | `"100svh"` | Height of the stage the card is centred in |
| `className` | `string` | | Added to the stage |
| `onTranscript` | `(text: string) => void` | | Called when a take finishes |

The card is 440 px wide at most and 136 px tall. It shrinks with the stage, keeping a 16 px side gutter.

## Timings

These were measured frame by frame on a 60 fps capture of the original, then checked side by side at 15 fps.

| Step | Time |
|---|---|
| First grains leave the mound | 1.4 s after the tap |
| Word cadence | One every 0.3 s |
| Flight, then resolve | 0.42–0.64 s, then 0.5 s from blur to sharp |
| Mound starts to sink | 0.9 s before "thinking", over 1.1 s |
| "thinking" | 0.3 s after the last word leaves, for 2.3 s |
| Text held | 3.1 s |
| Clear | 0.4 s per word, 0.02 s stagger, left to right |
| Placeholder back | 0.45 s after the last word is gone |
