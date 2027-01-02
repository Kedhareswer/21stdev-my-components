# Voice Note Chat Input

A chat message box where your voice is a satin ribbon. The record button is the spool it comes from.

1. **Rest.** Type a message, or press the spool.
2. **Record.** The ribbon pulls off the spool and folds as you speak: louder is higher, silence lies flat. What you have said winds onto a roll at the far side. Pause and the ribbon pales where it lies; resume and the colour comes back. Cancel or finish.
3. **Review.** The roll lays itself out as the whole note. Play it or drag along it: the ribbon turns over where it has been heard, and the folds under your finger stand up while the rest pales. Send it or delete it.
4. **Sent.** The same ribbon rolls up, flies into the chat and unrolls there, ready to play. The box is free for the next one straight away.

**Undo.** A note you cancel or delete rolls up and waits in an Undo button for six seconds. Undo lays the same note out again, in the state it was in: still recording, paused, or ready to send with its playback position. Starting a new recording or sending a message ends the offer, and the roll drops away. Recordings under 0.6 seconds are not kept.

The main button is the same size and in the same place in every state.

```tsx
import VoiceNoteChatInput from "@/components/ui/voice-note-chat-input"

<VoiceNoteChatInput
  them="Client 1"
  onSendVoice={(note) => upload(note)}
  onSendText={(text) => post(text)}
/>
```

No microphone is asked for and no sound is played. Levels are imitated speech, so it works in any preview. For a real recorder, pass the current loudness:

```tsx
<VoiceNoteChatInput
  getLevel={() => meter.current}
  onRecordStart={() => recorder.start()}
  onRecordPause={(paused) => (paused ? recorder.pause() : recorder.resume())}
  onRecordEnd={() => recorder.pause()}
  onRecordRestore={(state) => state === "recording" && recorder.resume()}
/>
```

Because of Undo, keep the audio after `onRecordEnd(false)` until the next `onRecordStart`.

## Props

| Prop | Default | |
|---|---|---|
| `messages` | two messages | Chat to start with: `{ id, from: "you" \| "them", text }` or `{ id, from, voice: { seconds, levels } }` |
| `you`, `them` | "Kedhareswer", "Client 1" | Names under the messages |
| `placeholder` | "Message " + `them` | |
| `getLevel` | imitated speech | Loudness from 0 to 1, read on every frame while recording |
| `maxSeconds` | `60` | Recording finishes by itself here |
| `onRecordStart`, `onRecordPause(paused)`, `onRecordEnd(kept)` | | |
| `onRecordRestore(state)` | | Undo brought a note back: `"recording"`, `"paused"` or `"review"` |
| `onSendVoice({ seconds, levels })`, `onSendText(text)` | | |
| `ribbon`, `theirRibbon` | `["#f2371f", "#ffb3c4"]`, `["#2447e0", "#a9c6ff"]` | The two sides of each ribbon: front, back (hex) |
| `colors` | `{ panel: "#b7c9f7", surface: "#ffffff", ink: "#161a45" }` | Hex |
| `width`, `height` | `"560px"`, `"560px"` | `height` must be a definite length, 396px or more |
| `fontHref` | Gabarito, from Google Fonts | `null` to use your own font |

## Controls

| | Mouse and touch | Keyboard |
|---|---|---|
| Record | Press the spool, or hold it and let go to finish | Enter or Space on the spool |
| Finish, then send | Press the spool | Enter or Space |
| Pause, resume, play | The button above the ribbon | Enter or Space |
| Scrub | Drag along the ribbon | Arrow keys (1 second), Home, End |
| Cancel or delete | The button above the ribbon | Escape |
| Undo | The button next to the spool | Ctrl or Cmd + Z, or Shift + Tab from the spool and Enter |

Dragging along a sent note also shows the exact time above your finger.

A double press never records an empty note or sends one by accident. A typed draft is kept while you record.

Reduced motion: no rolling, flying or falling, and Undo brings the note back at once. Levels, time and every control still work.

React is the only dependency.
