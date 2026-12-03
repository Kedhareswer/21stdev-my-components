# Dusk CRT Auth

A sign-up and log-in panel in one component: a frosted glass card floating over a painted dusk landscape. The left half is the form. The right half is a clear window onto the hills, where an old beige monitor sits in the grass and talks back. It greets you in each mode, says "connecting" while you submit, and reports the result.

- **Two modes, one component.** Switching is staged:
  1. The outgoing heading, fields and labels leave in a stagger.
  2. The field block eases to its new height.
  3. The new items arrive.

  The monitor collapses to a scanline and powers back on with its new message, right at the swap.
- **A working form UI with no authentication behind it.** It has labelled inputs, a show/hide password toggle (`aria-pressed`) and inline validation (`aria-invalid` plus `aria-describedby`). It also has a loading state with `aria-busy` and a centred spinner.
- **Restrained motion.** Pointer parallax moves the hills, the monitor and the panel by different amounts. The screen has a soft glow and scanlines, and the scene builds in on load. Parallax pauses off screen. Under `prefers-reduced-motion` there is no parallax, flicker or build-in, and the switch cuts straight over.
- **Phones.** Below 768 px wide in portrait, with at least 700 px of height, the form stacks over a short strip of the scene. Narrower than 660 px and too short to stack, the form stands alone over the hills.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `brand` | `string` | `"Vesper"` | Shown in the corner and on the monitor. |
| `mark` | `ReactNode` | sun-over-horizon glyph | Your logo. |
| `defaultMode` | `"signup" \| "login"` | `"signup"` | Uncontrolled start. |
| `mode`, `onModeChange` | | | Control the mode. The animation still plays. |
| `onSubmit` | `(v) => Promise \| void` | fake 1.4 s | Receives `{ mode, email, password, name?, remember?, acceptTerms? }`. Reject with an `Error` to show its message. |
| `onSocial` | `(provider) => void` | | `"google" \| "apple" \| "x"`. |
| `onForgotPassword` | `() => void` | | Log in mode. |
| `termsHref`, `privacyHref` | `string` | | Links in the terms line. |
| `height` | `number \| string` | `"100svh"` | Use a definite length. A percentage collapses once installed. |
| `hillsSrc`, `monitorSrc` | `string` | hosted art | Swap the painting or the monitor cut-out. The screen overlay is fitted to the default monitor's glass. |

## Notes

- Depends only on `react`.
- The painting (`hills.webp`) and the monitor cut-out (`crt.webp`) are original art generated for this component. They load from `https://kedhar-components.pages.dev/dusk-crt-auth/`, because 21st caps a component file at 200 kB.
- The provider icons are the generic Google, Apple and X marks.
