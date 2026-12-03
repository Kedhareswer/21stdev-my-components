"use client"

import { type FormEvent, type ReactNode, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react"

/**
 * Dusk CRT Auth — a sign-up and log-in panel of frosted glass over a painted
 * dusk landscape. The left half is the form. The right half is a clear
 * window onto the hills, where an old beige monitor sits in the grass and
 * talks back: it greets you per mode, says "connecting" while you submit,
 * and reports the result.
 *
 * - One component, both modes. Switching is staged: the outgoing heading,
 *   fields and labels leave first, the field block eases to its new height,
 *   then the incoming ones arrive in a stagger. The monitor collapses to a
 *   scanline and comes back on with its new message at the same moment.
 * - A working form UI with no real authentication: labelled inputs, a
 *   show/hide password toggle, inline validation, a loading state, and
 *   `onSubmit({ mode, email, password, name, remember, acceptTerms })`.
 *   Return a promise to keep the loading state; reject with an Error to show
 *   its message. `onSocial(provider)` fires for Google, Apple and X.
 * - Pointer parallax between the hills, the monitor and the panel. It stops
 *   off screen. With prefers-reduced-motion there is no parallax, flicker or
 *   build-in, and mode switches cut straight over.
 * - Below 768 px wide in portrait, the form stacks over a short strip of the
 *   scene.
 *
 * The painting and the monitor are served from the component's folder on
 * the site (SITE), because 21st caps a component file at 200 kB.
 */

export const SITE = "https://kedhar-components.pages.dev/dusk-crt-auth/"
const ART = { hills: "hills.webp", crt: "crt.webp" }
// The monitor cut-out is 1227 × 937. Its glass, as a share of that box.
const GLASS = { left: 37.1, top: 16.0, width: 37.6, height: 42.9 }

const INK = "#f6eee8"
const DIM = "rgba(246,238,232,.62)"
const ACCENT = "#ff8a4c"
const ERR = "#ffab98"

// #region validate
export type AuthMode = "signup" | "login"
export type AuthValues = { name: string; email: string; password: string; terms: boolean }
export type AuthErrors = { name?: string; email?: string; password?: string; terms?: string }

/** Field errors for a submit in this mode. An empty object means it can go. */
export function validateAuth(mode: AuthMode, v: AuthValues): AuthErrors {
  const e: AuthErrors = {}
  if (mode === "signup" && !v.name.trim()) e.name = "Required"
  const email = v.email.trim()
  if (!email) e.email = "Required"
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) e.email = "Invalid email"
  if (!v.password) e.password = "Required"
  else if (mode === "signup" && v.password.length < 8) e.password = "8+ characters"
  if (mode === "signup" && !v.terms) e.terms = "Accept the terms to continue"
  return e
}
// #endregion

// #region timeline
/**
 * The mode switch, in ms from the click. The outgoing items leave in a
 * stagger and are all gone by `swap`; only then does the content change,
 * the field block ease to its new height, and the new items arrive. The
 * monitor goes dark across the same moment, so its new message appears
 * while the form is between modes, never on top of the old one.
 */
export const SWITCH = { exitStep: 18, exitDur: 180, swap: 340, height: 340, enterDelay: 60, enterStep: 50, enterDur: 440, screen: 680 }

/** When each of `count` outgoing items has finished leaving. */
export function exitEnds(count: number): number[] {
  return Array.from({ length: count }, (_, i) => i * SWITCH.exitStep + SWITCH.exitDur)
}

/** When each of `count` incoming items starts arriving, after the swap. */
export function enterStarts(count: number): number[] {
  return Array.from({ length: count }, (_, i) => SWITCH.swap + SWITCH.enterDelay + i * SWITCH.enterStep)
}
// #endregion

export type SocialProvider = "google" | "apple" | "x"
export type AuthSubmit = {
  mode: AuthMode
  email: string
  password: string
  /** Sign up only. */
  name?: string
  /** Log in only. */
  remember?: boolean
  /** Sign up only. */
  acceptTerms?: boolean
}

export type DuskCrtAuthProps = {
  /** Brand name, shown in the corner and on the monitor. */
  brand?: string
  /** Brand mark. Defaults to a small sun-over-horizon glyph. */
  mark?: ReactNode
  /** Start in this mode (uncontrolled). */
  defaultMode?: AuthMode
  /** Control the mode yourself. The switch animation still plays. */
  mode?: AuthMode
  onModeChange?: (mode: AuthMode) => void
  /** Resolve to finish; reject with an Error to show its message. Without it the form pretends for 1.4 s. */
  onSubmit?: (values: AuthSubmit) => Promise<unknown> | void
  onSocial?: (provider: SocialProvider) => void
  onForgotPassword?: () => void
  termsHref?: string
  privacyHref?: string
  /** A definite height. Never a percentage: it collapses once installed. */
  height?: number | string
  hillsSrc?: string
  monitorSrc?: string
  className?: string
}

type Status = "idle" | "loading" | "done" | "error"
type Phase = "in" | "out"

const COPY = {
  signup: {
    title: "Sign up",
    sub: (b: string) => "Join " + b + " in under a minute.",
    cta: "Get started",
    done: "Account created",
    via: "or join with",
    ask: "Been here before?",
    flip: "Log in",
    screen: "HELLO, NEW FRIEND",
    screenDone: "ACCOUNT READY",
  },
  login: {
    title: "Log in",
    sub: () => "Good to see you again.",
    cta: "Log in",
    done: "Logged in",
    via: "or continue with",
    ask: "First time here?",
    flip: "Make an account",
    screen: "WELCOME BACK",
    screenDone: "YOU'RE IN",
  },
}

const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'

const CHECK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 6.2 5 8.6l4.6-5' fill='none' stroke='%231a0f0b' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")"

const CSS =
  ".dca-root{position:relative;overflow:hidden;overflow:clip;container:dca/size;isolation:isolate;background:#2a130c;-webkit-font-smoothing:antialiased;text-align:left;line-height:1.35}" +
  ".dca-root *,.dca-root *::before,.dca-root *::after{box-sizing:border-box}" +
  ".dca-root img{max-width:none;display:block;user-select:none;-webkit-user-drag:none}" +
  ".dca-sky{position:absolute;inset:-28px;transform:translate3d(calc(var(--dca-px) * -10px),calc(var(--dca-py) * -6px),0)}" +
  ".dca-sky img{width:100%;height:100%;object-fit:cover;object-position:50% 62%}" +
  ".dca-veil{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 90% at 55% 45%,transparent 40%,rgba(30,8,2,.62) 100%),linear-gradient(180deg,rgba(20,6,2,.22),transparent 35%,rgba(20,6,2,.4))}" +
  ".dca-panel{position:absolute;inset:clamp(14px,7cqmin,96px);margin:auto;max-width:1080px;max-height:680px;display:grid;grid-template-columns:minmax(0,44fr) minmax(0,56fr);border-radius:22px;overflow:hidden;overflow:clip;border:1px solid rgba(255,236,224,.2);background:linear-gradient(135deg,rgba(255,240,230,.07),rgba(255,240,230,.015) 40%);box-shadow:0 40px 90px -40px rgba(24,4,0,.8),inset 0 1px 0 rgba(255,255,255,.16);transform:translate3d(calc(var(--dca-px) * 4px),calc(var(--dca-py) * 3px),0)}" +
  ".dca-col{position:relative;z-index:2;display:flex;flex-direction:column;min-height:0;min-width:0;padding:30px clamp(22px,4.2cqw,58px) clamp(26px,6cqh,64px);background:linear-gradient(180deg,rgba(22,12,10,.64),rgba(16,9,8,.76));-webkit-backdrop-filter:blur(20px) saturate(1.15);backdrop-filter:blur(20px) saturate(1.15);border-right:1px solid rgba(255,236,224,.09)}" +
  ".dca-brand{display:flex;align-items:center;gap:9px;margin-bottom:18px;font-weight:650;font-size:15px;letter-spacing:-.01em;color:" + INK + "}" +
  ".dca-brand svg{width:22px;height:22px;flex:none}" +
  ".dca-body{margin-top:auto;width:100%;max-width:360px;display:flex;flex-direction:column}" +
  ".dca-title{margin:0;font-size:clamp(24px,2.2cqw,30px);font-weight:650;letter-spacing:-.02em;line-height:1.1;color:" + INK + ";outline:none}" +
  ".dca-sub{margin:7px 0 0;font-size:13px;color:" + DIM + ";min-height:1.35em}" +
  ".dca-sub[data-err]{color:" + ERR + "}" +
  ".dca-fields{margin-top:20px}" +
  ".dca-fields-in{display:flex;flex-direction:column;gap:10px;padding:2px 0}" +
  ".dca-field{position:relative;display:flex;align-items:center;height:42px;border-radius:10px;background:rgba(255,244,236,.06);border:1px solid rgba(255,236,224,.1);transition:border-color .2s,background-color .2s,box-shadow .2s}" +
  ".dca-field:focus-within{border-color:rgba(255,138,76,.85);background:rgba(255,244,236,.09);box-shadow:0 0 0 3px rgba(255,138,76,.18)}" +
  ".dca-field[data-invalid]{border-color:rgba(255,150,120,.75)}" +
  ".dca-input{flex:1;min-width:0;height:100%;padding:0 14px;border:0;outline:none;background:transparent;color:" + INK + ";font:inherit;font-size:14px}" +
  ".dca-input::placeholder{color:rgba(246,238,232,.42)}" +
  ".dca-input:-webkit-autofill{-webkit-text-fill-color:" + INK + ";transition:background-color 99999s}" +
  ".dca-err{flex:none;padding-right:12px;font-size:11.5px;color:" + ERR + ";white-space:nowrap;pointer-events:none}" +
  ".dca-eye{flex:none;display:grid;place-items:center;width:38px;height:100%;border:0;background:transparent;color:" + DIM + ";cursor:pointer;border-radius:0 10px 10px 0}" +
  ".dca-eye:hover{color:" + INK + "}" +
  ".dca-eye svg{width:17px;height:17px}" +
  ".dca-row{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:20px;font-size:12.5px;color:" + DIM + "}" +
  ".dca-check{display:inline-flex;align-items:center;gap:8px;cursor:pointer}" +
  ".dca-check[data-invalid]{color:" + ERR + "}" +
  ".dca-box{appearance:none;-webkit-appearance:none;margin:0;flex:none;width:15px;height:15px;border-radius:4px;border:1px solid rgba(255,236,224,.4);background:transparent;cursor:pointer;transition:background-color .15s,border-color .15s}" +
  ".dca-box:checked{background:" + INK + " " + CHECK + " center/11px no-repeat;border-color:" + INK + "}" +
  ".dca-check[data-invalid] .dca-box{border-color:" + ERR + "}" +
  ".dca-link{border:0;padding:0;background:none;font:inherit;color:" + ACCENT + ";cursor:pointer;text-decoration:none;border-radius:4px}" +
  ".dca-link:hover{text-decoration:underline;text-underline-offset:3px}" +
  ".dca-check a{color:" + INK + ";text-decoration:underline;text-decoration-color:rgba(246,238,232,.35);text-underline-offset:2px}" +
  ".dca-primary{position:relative;margin-top:18px;height:42px;width:100%;border:0;border-radius:10px;background:#fbf6f2;color:#1a0f0b;font:inherit;font-size:14px;font-weight:600;cursor:pointer;box-shadow:0 10px 24px -12px rgba(255,170,120,.6);transition:background-color .2s,transform .2s}" +
  ".dca-primary:hover{background:#fff}" +
  ".dca-primary:active{transform:translateY(1px)}" +
  ".dca-primary[disabled]{cursor:default}" +
  ".dca-primary-label{display:inline-flex;align-items:center;justify-content:center;gap:8px}" +
  ".dca-primary[data-busy] .dca-primary-label{visibility:hidden}" +
  ".dca-spin{position:absolute;inset:0;margin:auto;width:18px;height:18px;border-radius:50%;border:2px solid rgba(26,15,11,.2);border-top-color:#1a0f0b;animation:dca-spin .8s linear infinite}" +
  ".dca-or{display:flex;align-items:center;gap:12px;margin:18px 0 12px;font-size:12px;color:rgba(246,238,232,.5)}" +
  ".dca-or::before,.dca-or::after{content:'';flex:1;height:1px;background:rgba(255,236,224,.12)}" +
  ".dca-social{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}" +
  ".dca-soc{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:38px;border-radius:10px;border:1px solid rgba(255,236,224,.12);background:rgba(255,244,236,.05);color:" + INK + ";font:inherit;font-size:13px;cursor:pointer;transition:background-color .2s,border-color .2s}" +
  ".dca-soc:hover{background:rgba(255,244,236,.1);border-color:rgba(255,236,224,.24)}" +
  ".dca-soc svg{width:15px;height:15px;flex:none}" +
  ".dca-foot{margin:18px 0 0;font-size:13px;color:" + DIM + ";text-align:center}" +
  ".dca-root :focus-visible{outline:2px solid " + ACCENT + ";outline-offset:2px}" +
  ".dca-input:focus-visible{outline:none}" +
  ".dca-eye:focus-visible{outline-offset:-3px}" +
  ".dca-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}" +
  ".dca-it{animation:dca-in " + SWITCH.enterDur + "ms cubic-bezier(.2,.75,.25,1) both;animation-delay:calc(var(--dca-d, 0ms) + var(--dca-i) * " + SWITCH.enterStep + "ms)}" +
  ".dca-out .dca-it{animation:dca-out " + SWITCH.exitDur + "ms cubic-bezier(.5,0,.75,.4) both;animation-delay:calc(var(--dca-i) * " + SWITCH.exitStep + "ms)}" +
  ".dca-win{position:relative;min-height:0;min-width:0;container:dcw/size}" +
  ".dca-crt{position:absolute;left:50%;bottom:9cqh;width:min(70cqw,82cqh);aspect-ratio:1227/937;transform:translateX(-50%)}" +
  ".dca-crt-in{position:absolute;inset:0;transform:translate3d(calc(var(--dca-px) * -18px),calc(var(--dca-py) * -9px),0)}" +
  ".dca-crt-in>img{position:absolute;inset:0;width:100%;height:100%}" +
  ".dca-shadow{position:absolute;left:-14%;right:6%;bottom:-3%;height:20%;background:radial-gradient(50% 50% at 52% 50%,rgba(28,6,0,.62),rgba(28,6,0,.3) 55%,transparent 100%)}" +
  ".dca-halo{position:absolute;left:" + (GLASS.left - 22) + "%;top:" + (GLASS.top - 26) + "%;width:" + (GLASS.width + 44) + "%;height:" + (GLASS.height + 52) + "%;background:radial-gradient(closest-side,rgba(255,170,70,.45),rgba(255,140,50,.14) 55%,transparent);mix-blend-mode:screen;animation:dca-breathe 5s ease-in-out infinite}" +
  ".dca-glass{position:absolute;left:" + GLASS.left + "%;top:" + GLASS.top + "%;width:" + GLASS.width + "%;height:" + GLASS.height + "%;border-radius:11% / 12%;overflow:hidden;background:radial-gradient(80% 80% at 50% 50%,#3a1a0b,#1a0b05);box-shadow:inset 0 0 0 1px rgba(60,20,4,.35);container:dcs/size}" +
  ".dca-lit{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5cqh;padding:0 7cqw;background:radial-gradient(75% 70% at 48% 44%,#ffd98c 0%,#ffb052 45%,#e07524 80%,#a9461a 100%);color:#3b1404;font-family:" + MONO + ";text-align:center;animation:dca-hum 4.2s steps(1,end) infinite}" +
  ".dca-lit::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(180deg,rgba(90,25,0,.16) 0 1px,transparent 1px 3px);pointer-events:none}" +
  ".dca-lit::after{content:'';position:absolute;left:0;right:0;top:-30%;height:30%;background:linear-gradient(180deg,transparent,rgba(255,240,200,.22),transparent);animation:dca-roll 6.5s linear infinite;pointer-events:none}" +
  ".dca-vign{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 6cqw 1cqw rgba(70,20,2,.55);background:radial-gradient(55% 35% at 28% 16%,rgba(255,250,232,.2),transparent 70%);pointer-events:none}" +
  ".dca-scr-mark{display:flex;align-items:center;gap:3cqw;font-family:" + FONT + ";font-weight:750;font-size:11cqh;letter-spacing:-.02em;filter:drop-shadow(0 0 2px rgba(255,220,150,.6))}" +
  ".dca-scr-mark svg{width:12cqh;height:12cqh}" +
  ".dca-scr-msg{font-size:7.8cqh;letter-spacing:.04em;white-space:nowrap;line-height:1.25;text-shadow:0 0 6px rgba(255,210,140,.7)}" +
  ".dca-cur{display:inline-block;width:.62em;height:1em;margin-left:.2em;vertical-align:-.12em;background:currentColor;animation:dca-blink 1.05s steps(1,end) infinite}" +
  ".dca-dots::after{content:'';display:inline-block;width:1.8em;text-align:left;animation:dca-dots 1.2s steps(1,end) infinite}" +
  ".dca-switching .dca-lit{animation:dca-offon " + SWITCH.screen + "ms cubic-bezier(.45,0,.3,1) both}" +
  ".dca-blip .dca-lit{animation:dca-blip .34s steps(1,end) both}" +
  ".dca-boot .dca-sky{animation:dca-sky 1.4s cubic-bezier(.2,.7,.2,1) both}" +
  ".dca-boot .dca-panel{animation:dca-rise .9s .12s cubic-bezier(.2,.75,.25,1) both}" +
  ".dca-boot .dca-crt-in{animation:dca-crt 1s .4s cubic-bezier(.2,.75,.25,1) both}" +
  ".dca-boot .dca-lit{animation:dca-power 1s .95s cubic-bezier(.45,0,.3,1) both}" +
  ".dca-boot .dca-halo{animation:dca-fade 1s 1.2s ease both}" +
  ".dca-panel-in{display:contents}" +
  "@keyframes dca-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}" +
  "@keyframes dca-out{from{opacity:1;transform:none}to{opacity:0;transform:translateY(-8px)}}" +
  "@keyframes dca-spin{to{transform:rotate(360deg)}}" +
  "@keyframes dca-blink{0%{opacity:1}50%{opacity:0}}" +
  "@keyframes dca-dots{0%{content:''}25%{content:'.'}50%{content:'..'}75%{content:'...'}}" +
  "@keyframes dca-roll{to{transform:translateY(440%)}}" +
  "@keyframes dca-hum{0%{opacity:1}47%{opacity:.94}48%{opacity:1}83%{opacity:.97}84%{opacity:1}}" +
  "@keyframes dca-breathe{0%,100%{opacity:.85}50%{opacity:1}}" +
  "@keyframes dca-fade{from{opacity:0}to{opacity:1}}" +
  "@keyframes dca-offon{0%{transform:none;filter:none;opacity:1}30%{transform:scale(1,.02);filter:brightness(1.9);opacity:1}42%{transform:scale(.2,.02);filter:brightness(2.2);opacity:1}48%{transform:scale(0,.02);opacity:0}58%{transform:scale(1,.02);opacity:0}66%{transform:scale(1,.02);filter:brightness(2);opacity:1}84%{transform:scale(1,1.0);filter:brightness(1.25);opacity:1}100%{transform:none;filter:none;opacity:1}}" +
  "@keyframes dca-power{0%{transform:scale(0,.02);opacity:0}30%{transform:scale(1,.02);filter:brightness(2);opacity:1}70%{transform:none;filter:brightness(1.3)}100%{transform:none;filter:none;opacity:1}}" +
  "@keyframes dca-blip{0%{opacity:1}20%{opacity:.55;transform:translateX(1.5%)}40%{opacity:1;transform:none}60%{opacity:.8}80%{opacity:1}}" +
  "@keyframes dca-sky{from{opacity:0;translate:0 10px}to{opacity:1;translate:0 0}}" +
  "@keyframes dca-rise{from{opacity:0;translate:0 16px}to{opacity:1;translate:0 0}}" +
  "@keyframes dca-crt{from{opacity:0;translate:0 12px}to{opacity:1;translate:0 0}}" +
  // Short frames (21st's preview, landscape phones): the same layout, packed tighter.
  "@container dca (max-height:560px){.dca-col{padding:24px 26px 18px}.dca-title{font-size:22px}.dca-sub{margin-top:5px;font-size:12px}.dca-fields{margin-top:14px}.dca-fields-in{gap:7px}.dca-field{height:36px;border-radius:9px}.dca-input{font-size:13px;padding:0 12px}.dca-primary{margin-top:12px;height:36px;font-size:13px}.dca-or{margin:11px 0 8px;font-size:11.5px}.dca-soc{height:32px;font-size:12px}.dca-foot{margin-top:11px;font-size:12px}.dca-row{font-size:12px}}" +
  "@container dca (max-height:460px){.dca-panel{inset:14px}.dca-col{padding:30px 24px 14px}.dca-brand{font-size:14px;margin-bottom:12px}.dca-brand svg{width:19px;height:19px}.dca-title{font-size:20px}.dca-sub{font-size:11.5px}.dca-fields{margin-top:9px}.dca-fields-in{gap:6px}.dca-field{height:32px}.dca-primary{margin-top:10px;height:33px}.dca-or{margin:8px 0 6px}.dca-soc{height:30px}.dca-foot{margin-top:8px}}" +
  // Landscape phones and other very short frames: tighter still, and the column may scroll as a last resort.
  "@container dca (max-height:400px){.dca-panel{inset:10px}.dca-col{overflow-y:auto;padding:22px 22px 10px}.dca-brand{margin-bottom:8px}.dca-title{font-size:18px}.dca-sub{margin-top:4px}.dca-fields{margin-top:8px}.dca-fields-in{gap:5px}.dca-field{height:29px}.dca-input{font-size:12.5px}.dca-primary{margin-top:8px;height:30px;font-size:12.5px}.dca-or{margin:6px 0 5px}.dca-soc{height:28px}.dca-foot{margin-top:7px}}" +
  // Phones in portrait: the form on top, a short strip of the scene under it.
  "@container dca (max-width:767px) and (max-aspect-ratio:1/1){.dca-panel{inset:12px;max-height:none;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) clamp(130px,20cqh,200px);border-radius:20px}.dca-col{border-right:0;border-bottom:1px solid rgba(255,236,224,.09);padding:26px 22px 22px}.dca-body{max-width:none}.dca-crt{bottom:6cqh;width:min(62cqw,92cqh)}}" +
  "@media (prefers-reduced-motion:reduce){.dca-root *,.dca-root *::before,.dca-root *::after{animation:none!important;transition:none!important}}"

function Mark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="1.5" y="2.5" width="21" height="19" rx="5.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.5 15.5a5.5 5.5 0 0 1 11 0" fill="currentColor" />
      <path d="M4.5 15.5h15M7.5 18.5h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function Eye({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
      {open ? null : <path d="M4 20 20 4" />}
    </svg>
  )
}

const ICONS: { [k in SocialProvider]: ReactNode } = {
  google: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.17 3.57-8.81z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.95H1.27v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4-3.1z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.44-3.44A11.97 11.97 0 0 0 12 0 12 12 0 0 0 1.27 6.61l4 3.1C6.22 6.88 8.87 4.77 12 4.77z" />
    </svg>
  ),
  apple: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.78.74 2.99.72 1.24-.02 2.02-1.12 2.77-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.42-3.66zM14.1 5.86c.63-.77 1.06-1.83.94-2.9-.91.04-2.02.61-2.67 1.37-.58.67-1.1 1.76-.96 2.8 1.02.08 2.06-.52 2.69-1.27z"
      />
    </svg>
  ),
  x: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3zm-1.08 16.2h1.7L7.4 4.73H5.58L16.67 19.2z" />
    </svg>
  ),
}
const SOCIALS: { id: SocialProvider; label: string }[] = [
  { id: "google", label: "Google" },
  { id: "apple", label: "Apple" },
  { id: "x", label: "X" },
]

function reducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export default function DuskCrtAuth({
  brand = "Vesper",
  mark,
  defaultMode = "signup",
  mode: modeProp,
  onModeChange,
  onSubmit,
  onSocial,
  onForgotPassword,
  termsHref,
  privacyHref,
  height = "100svh",
  hillsSrc,
  monitorSrc,
  className,
}: DuskCrtAuthProps) {
  const uid = useId().replace(/:/g, "")
  const rootRef = useRef(null as HTMLDivElement | null)
  const titleRef = useRef(null as HTMLHeadingElement | null)
  const fieldsRef = useRef(null as HTMLDivElement | null)
  const formRef = useRef(null as HTMLFormElement | null)
  const fieldsInRef = useRef(null as HTMLDivElement | null)
  const prevH = useRef(0)
  const timers = useRef([] as number[])
  const switched = useRef(false)

  const [mode, setMode] = useState((modeProp || defaultMode) as AuthMode)
  const [target, setTarget] = useState((modeProp || defaultMode) as AuthMode)
  const [phase, setPhase] = useState("in" as Phase)
  const [screenAnim, setScreenAnim] = useState("" as "" | "switching" | "blip")
  const [screenMode, setScreenMode] = useState((modeProp || defaultMode) as AuthMode)
  const [boot, setBoot] = useState(true)
  const [announce, setAnnounce] = useState("")

  const [values, setValues] = useState({ name: "", email: "", password: "", terms: false } as AuthValues)
  const [remember, setRemember] = useState(true)
  const [showPw, setShowPw] = useState(false)
  const [touched, setTouched] = useState({} as { [k: string]: boolean })
  const [tried, setTried] = useState(false)
  const [status, setStatus] = useState("idle" as Status)
  const [message, setMessage] = useState("")

  const c = COPY[mode]
  const allErrors = validateAuth(mode, values)
  const shown = (k: keyof AuthErrors) => ((tried || touched[k]) && allErrors[k]) || ""

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  // Build-in runs once.
  useEffect(() => {
    if (reducedMotion()) return setBoot(false)
    const t = window.setTimeout(() => setBoot(false), 2100)
    return () => window.clearTimeout(t)
  }, [])

  const blip = useCallback(() => {
    if (reducedMotion()) return
    setScreenAnim("blip")
    later(() => setScreenAnim((a) => (a === "blip" ? "" : a)), 360)
  }, [later])

  // The staged switch: out, swap, height, in. The monitor goes dark across the swap.
  const go = useCallback(
    (next: AuthMode) => {
      if (next === target) return
      setTarget(next)
      setStatus("idle")
      setMessage("")
      setTried(false)
      setTouched({})
      setShowPw(false)
      const swap = () => {
        prevH.current = fieldsInRef.current ? fieldsInRef.current.offsetHeight : 0
        switched.current = true
        setMode(next)
        setScreenMode(next)
        setPhase("in")
        setAnnounce(next === "signup" ? "Sign up form" : "Log in form")
      }
      if (reducedMotion()) return swap()
      setPhase("out")
      setScreenAnim("switching")
      later(swap, SWITCH.swap)
      later(() => setScreenAnim((a) => (a === "switching" ? "" : a)), SWITCH.screen + 20)
    },
    [target, later],
  )

  const flip = () => {
    const next: AuthMode = target === "signup" ? "login" : "signup"
    if (onModeChange) onModeChange(next)
    if (modeProp === undefined) go(next)
  }
  useEffect(() => {
    if (modeProp && modeProp !== target) go(modeProp)
  }, [modeProp, target, go])

  // The leaving form takes no focus or clicks (set by hand: React 18 and 19 disagree on the prop).
  useEffect(() => {
    formRef.current?.toggleAttribute("inert", phase === "out")
  }, [phase])

  // After a swap: ease the field block from its old height to the new one,
  // and move focus to the new heading so keyboard users land in the new form.
  useLayoutEffect(() => {
    if (!switched.current) return
    switched.current = false
    const outer = fieldsRef.current
    const inner = fieldsInRef.current
    // The form is still marked inert from the exit; clear it first or focus is refused.
    if (formRef.current) formRef.current.removeAttribute("inert")
    if (titleRef.current) titleRef.current.focus({ preventScroll: true })
    if (!outer || !inner || reducedMotion()) return
    const from = prevH.current
    const to = inner.offsetHeight
    if (!from || from === to) return
    outer.style.height = from + "px"
    outer.style.overflow = "hidden"
    void outer.offsetHeight
    outer.style.transition = "height " + SWITCH.height + "ms cubic-bezier(.3,.7,.2,1)"
    outer.style.height = to + "px"
    const done = () => {
      outer.style.height = ""
      outer.style.overflow = ""
      outer.style.transition = ""
    }
    const t = window.setTimeout(done, SWITCH.height + 30)
    return () => window.clearTimeout(t)
  }, [mode])

  // Pointer parallax, eased, and only while on screen.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    root.style.setProperty("--dca-px", "0")
    root.style.setProperty("--dca-py", "0")
    if (reducedMotion() || !window.matchMedia("(pointer: fine)").matches) return
    let tx = 0
    let ty = 0
    let x = 0
    let y = 0
    let raf = 0
    let visible = true
    const tick = () => {
      x += (tx - x) * 0.07
      y += (ty - y) * 0.07
      root.style.setProperty("--dca-px", x.toFixed(4))
      root.style.setProperty("--dca-py", y.toFixed(4))
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.0008 && visible ? requestAnimationFrame(tick) : 0
    }
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(tick)
    }
    const move = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
      kick()
    }
    const leave = () => {
      tx = 0
      ty = 0
      kick()
    }
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      if (visible) kick()
    })
    io.observe(root)
    root.addEventListener("pointermove", move)
    root.addEventListener("pointerleave", leave)
    return () => {
      io.disconnect()
      root.removeEventListener("pointermove", move)
      root.removeEventListener("pointerleave", leave)
      cancelAnimationFrame(raf)
    }
  }, [])

  const set = (k: keyof AuthValues, v: string | boolean) => {
    setValues((o) => ({ ...o, [k]: v }))
    if (status === "done" || status === "error") {
      setStatus("idle")
      setMessage("")
    }
  }
  const blur = (k: string) => () => setTouched((t) => (t[k] ? t : { ...t, [k]: true }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (status === "loading" || phase === "out") return
    setTried(true)
    const errs = validateAuth(mode, values)
    const first = (["name", "email", "password", "terms"] as const).find((k) => errs[k])
    if (first) {
      const el = rootRef.current?.querySelector("#" + uid + "-" + first) as HTMLElement | null
      if (el) el.focus({ preventScroll: true })
      blip()
      return
    }
    setStatus("loading")
    setMessage("")
    blip()
    const payload: AuthSubmit =
      mode === "signup"
        ? { mode, email: values.email.trim(), password: values.password, name: values.name.trim(), acceptTerms: values.terms }
        : { mode, email: values.email.trim(), password: values.password, remember }
    try {
      if (onSubmit) await onSubmit(payload)
      else await new Promise((r) => window.setTimeout(r, 1400))
      setStatus("done")
    } catch (err) {
      setStatus("error")
      setMessage(err instanceof Error && err.message ? err.message : "Something went wrong. Try again.")
    }
    blip()
  }

  const busy = status === "loading"
  const screenText = status === "loading" ? "CONNECTING" : status === "done" ? COPY[screenMode].screenDone : status === "error" ? "TRY AGAIN" : COPY[screenMode].screen
  const id = (k: string) => uid + "-" + k

  // Items that change with the mode carry an index for the stagger: the heading
  // and subline first, then the fields top to bottom. The button label, divider
  // and footer link take early slots (2-4) so the button is never left blank.
  let n = 0
  const it = () => ({ className: "dca-it", style: { ["--dca-i" as string]: n++ } })

  const field = (k: "name" | "email" | "password", label: string, type: string, auto: string, extra?: ReactNode) => {
    const err = shown(k)
    return (
      <div {...it()}>
        <div className="dca-field" data-invalid={err ? "" : undefined}>
          <label htmlFor={id(k)} className="dca-sr">
            {label}
          </label>
          <input
            id={id(k)}
            className="dca-input"
            type={type}
            name={k}
            autoComplete={auto}
            placeholder={label}
            value={values[k]}
            onChange={(e) => set(k, e.target.value)}
            onBlur={blur(k)}
            aria-invalid={err ? true : undefined}
            aria-describedby={err ? id(k + "-err") : undefined}
            disabled={busy}
            spellCheck={false}
          />
          {err ? (
            <span id={id(k + "-err")} className="dca-err">
              {err}
            </span>
          ) : null}
          {extra}
        </div>
      </div>
    )
  }

  const pwToggle = (
    <button type="button" className="dca-eye" aria-label="Show password" aria-pressed={showPw} aria-controls={id("password")} onClick={() => setShowPw((s) => !s)}>
      <Eye open={showPw} />
    </button>
  )
  const termsErr = shown("terms")

  return (
    <div
      ref={rootRef}
      className={"dca-root" + (boot ? " dca-boot" : "") + (className ? " " + className : "")}
      style={{ height, width: "100%", color: INK, fontFamily: FONT, ["--dca-px" as string]: 0, ["--dca-py" as string]: 0 }}
    >
      <style>{CSS}</style>
      <div className="dca-sky" aria-hidden="true">
        <img src={hillsSrc || SITE + ART.hills} alt="" width={1672} height={941} draggable={false} style={{ maxWidth: "none" }} />
      </div>
      <div className="dca-veil" aria-hidden="true" />

      <div className="dca-panel">
        <div className="dca-panel-in">
          <section className="dca-col" aria-labelledby={id("title")}>
            <div className="dca-brand">
              {mark || <Mark />}
              <span>{brand}</span>
            </div>

            <form className={"dca-body" + (phase === "out" ? " dca-out" : "")} onSubmit={submit} noValidate aria-busy={busy || undefined} ref={formRef}>
              <div key={mode + "-head"} style={{ ["--dca-d" as string]: boot ? "380ms" : SWITCH.enterDelay + "ms" }}>
                <h2 {...it()} id={id("title")} ref={titleRef} tabIndex={-1} className="dca-title dca-it">
                  {c.title}
                </h2>
                <p
                  {...it()}
                  className="dca-sub dca-it"
                  role={status === "error" ? "alert" : undefined}
                  data-err={status === "error" ? "" : undefined}
                >
                  {status === "error" ? message : c.sub(brand)}
                </p>
              </div>

              <div ref={fieldsRef} className="dca-fields">
                <div ref={fieldsInRef} key={mode + "-fields"} className="dca-fields-in" style={{ ["--dca-d" as string]: boot ? "380ms" : SWITCH.enterDelay + "ms" }}>
                  {mode === "signup" ? field("name", "Full name", "text", "name") : null}
                  {field("email", "Email address", "email", "email")}
                  {field("password", mode === "signup" ? "Choose a password" : "Password", showPw ? "text" : "password", mode === "signup" ? "new-password" : "current-password", pwToggle)}
                  {mode === "signup" ? (
                    <div {...it()} className="dca-row dca-it">
                      <label className="dca-check" data-invalid={termsErr ? "" : undefined}>
                        <input
                          id={id("terms")}
                          className="dca-box"
                          type="checkbox"
                          checked={values.terms}
                          onChange={(e) => set("terms", e.target.checked)}
                          aria-invalid={termsErr ? true : undefined}
                          aria-describedby={termsErr ? id("terms-err") : undefined}
                          disabled={busy}
                        />
                        <span>
                          I've read the {termsHref ? <a href={termsHref}>Terms</a> : "Terms"} and {privacyHref ? <a href={privacyHref}>Privacy Policy</a> : "Privacy Policy"}
                        </span>
                      </label>
                      {termsErr ? (
                        <span id={id("terms-err")} className="dca-sr">
                          {termsErr}
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <div {...it()} className="dca-row dca-it">
                      <label className="dca-check">
                        <input className="dca-box" type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} disabled={busy} />
                        <span>Remember me</span>
                      </label>
                      <button type="button" className="dca-link" onClick={() => onForgotPassword && onForgotPassword()}>
                        Forgot password?
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <button type="submit" className="dca-primary" disabled={busy} data-busy={busy ? "" : undefined}>
                <span key={mode + "-cta"} className="dca-primary-label dca-it" style={{ ["--dca-i" as string]: 1, ["--dca-d" as string]: boot ? "380ms" : SWITCH.enterDelay + "ms" }}>
                  {status === "done" ? (
                    <>
                      <svg width="15" height="15" viewBox="0 0 12 12" aria-hidden="true">
                        <path d="M2.5 6.2 5 8.6l4.6-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {c.done}
                    </>
                  ) : (
                    c.cta
                  )}
                </span>
                {busy ? <span className="dca-spin" aria-hidden="true" /> : null}
                {busy ? <span className="dca-sr">Working</span> : null}
              </button>

              <div key={mode + "-or"} className="dca-or dca-it" style={{ ["--dca-i" as string]: 3, ["--dca-d" as string]: boot ? "380ms" : SWITCH.enterDelay + "ms" }}>
                {c.via}
              </div>
              <div className="dca-social" role="group" aria-label="Social accounts">
                {SOCIALS.map((s) => (
                  <button key={s.id} type="button" className="dca-soc" aria-label={"Continue with " + s.label} onClick={() => onSocial && onSocial(s.id)} disabled={busy}>
                    {ICONS[s.id]}
                    <span aria-hidden="true">{s.label}</span>
                  </button>
                ))}
              </div>
              <p key={mode + "-foot"} className="dca-foot dca-it" style={{ ["--dca-i" as string]: 4, ["--dca-d" as string]: boot ? "380ms" : SWITCH.enterDelay + "ms" }}>
                {c.ask}{" "}
                <button type="button" className="dca-link" onClick={flip}>
                  {c.flip}
                </button>
              </p>
            </form>
            <p className="dca-sr" aria-live="polite">
              {announce}
              {status === "loading" ? " Working." : status === "done" ? " " + c.done + "." : ""}
            </p>
          </section>

          <div className="dca-win" aria-hidden="true">
            <div className="dca-crt">
              <div className="dca-crt-in">
                <div className="dca-shadow" />
                <div className="dca-halo" />
                <img src={monitorSrc || SITE + ART.crt} alt="" width={1227} height={937} draggable={false} style={{ maxWidth: "none" }} />
                <div className={"dca-glass" + (screenAnim ? " dca-" + screenAnim : "")}>
                  <div className="dca-lit">
                    <div className="dca-scr-mark">
                      {mark || <Mark />}
                      <span>{brand}</span>
                    </div>
                    <div className="dca-scr-msg">
                      <span className={status === "loading" ? "dca-dots" : undefined}>{screenText}</span>
                      {status === "loading" ? null : <span className="dca-cur" />}
                    </div>
                  </div>
                  <div className="dca-vign" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
