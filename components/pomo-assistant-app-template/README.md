# Pomo assistant app template

The Pomo assistant as a working mobile app in one phone: a home screen with a mascot you can grab and throw
(it sticks to walls, pancakes on the floor and hops home), a composer that opens into a card, messages that fly
from the composer into the thread, a plan card whose tiles you tap to skip, booking that sends the tiles into the
tray, and a tray sheet. It answers three kinds of request: plan a day, draft a note, what's next.

```tsx
<PomoAssistantAppTemplate height="min(100svh, 900px)" platform="ios" autoplay onEvent={(name) => {}} />
```

| Prop | Default | What it does |
|---|---|---|
| `height` | `"100svh"` | Height of the stage the phone sits in. Any definite CSS length. |
| `platform` | `"ios"` | `"android"` squares the shapes and changes the system bars. |
| `autoplay` | `false` | Types and sends the first request by itself. |
| `onEvent` | none | Called with `"toss"`, `"send"`, `"skip"`, `"book"` or `"tray"` when the visitor does that. |

Reduced motion replaces flights and physics with short fades.

## Dependencies

React and `pomo-kit` (install it first; this piece imports the mascot, the phone, the icons and the parts from it).
