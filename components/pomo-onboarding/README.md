# Pomo onboarding

The first-run flow of the Pomo assistant, in one phone: a splash whose red screen is the mascot's face and then
shrinks into the mascot, a hello, three short questions (what to look after, nudges, voice), a summary, and a
hand-off into the app's home screen. One mascot travels through every screen and reacts to each answer.

```tsx
<PomoOnboarding height="min(100svh, 900px)" platform="ios" name="Kedhareswer" onDone={(answers) => {}} />
```

| Prop | Default | What it does |
|---|---|---|
| `height` | `"100svh"` | Height of the stage the phone sits in. Any definite CSS length. |
| `platform` | `"ios"` | `"android"` squares the shapes, left-aligns headlines and uses a plain back icon. |
| `name` | `"Kedhareswer"` | The name on the last screen. |
| `onDone` | none | Called with `{ helps, nudges, tone }` when "Open Pomo" is pressed. |

Escape goes back, the voice cards are a radio group with arrow keys, and reduced motion skips the splash and
switches screens with a short fade.

## Dependencies

React and `pomo-kit` (install it first; this piece imports the mascot, the phone, the icons and the parts from it).
