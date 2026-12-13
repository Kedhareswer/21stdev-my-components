"use client"

/**
 * Pomo kit: the shared base of the Pomo assistant design system.
 * Tokens, the code-drawn tomato mascot, one icon set, the phone frame (iOS and Android) and the small
 * primitives every Pomo screen is made of. Everything is scoped under .pomo, so nothing leaks to the host.
 */
import * as React from "react"

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Patrick+Hand&family=Hanken+Grotesk:wght@400;500;700&display=swap"

// #region pomo-math
/* Pure helpers, lifted out and run by tests/pomo-kit.test.mjs. */

export function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x
}

/** Frame-rate independent approach to a target. tau is the time constant in seconds. */
export function damp(cur: number, target: number, dt: number, tau: number): number {
  const d = clamp(dt, 0, 0.05)
  return cur + (target - cur) * (1 - Math.exp(-d / tau))
}

/** 90 -> "1 h 30", 30 -> "0 h 30". */
export function fmtHours(minutes: number): string {
  const m = Math.max(0, Math.round(minutes))
  const mm = m % 60
  return Math.floor(m / 60) + " h " + (mm < 10 ? "0" : "") + mm
}

/** How far the phone (390 x 844 plus its bezel) must shrink to fit a box. Never grows past 1. */
export function fitScale(boxW: number, boxH: number): number {
  if (boxW <= 0 || boxH <= 0) return 1
  return clamp(Math.min((boxW - 24) / 414, (boxH - 24) / 868), 0.2, 1)
}
// #endregion

const CSS = [
  ".pomo{--pm-paper:#ece4d6;--pm-surface:#fbf8f2;--pm-shelf:#efe9dc;--pm-card:#fffdf8;--pm-ink:#23231e;--pm-on-ink:#fbf8f2;--pm-soft:#7d7364;",
  "--pm-me:#1f4d3a;--pm-tomato:#e2372b;--pm-tomato-d:#c4281f;--pm-leaf:#2f7a3d;--pm-line:#3a1f14;--pm-mustard:#e0a82e;--pm-blue:#3b6fb5;--pm-plum:#8a4a7a;",
  "--pm-bezel:#1b1b19;--pm-hand:'Patrick Hand','Comic Sans MS',cursive;--pm-body:'Hanken Grotesk',ui-sans-serif,system-ui,sans-serif;",
  "--pm-out:cubic-bezier(.23,1,.32,1);--pm-inout:cubic-bezier(.77,0,.175,1);--pm-r-pill:999px;--pm-r-chip:999px;--pm-r-card:24px;--pm-r-bubble:18px;",
  "box-sizing:border-box;font-family:var(--pm-body);color:var(--pm-ink);font-size:16px;line-height:1.4;-webkit-font-smoothing:antialiased}",
  ":where(.dark) .pomo{--pm-paper:#1c1a16;--pm-surface:#2a2722;--pm-shelf:#23201c;--pm-card:#2f2b26;--pm-ink:#f3ecdf;--pm-on-ink:#1c1a16;--pm-soft:#a89d8b;--pm-me:#2f7a5c;--pm-bezel:#0c0c0b}",
  ".pomo *,.pomo *::before,.pomo *::after{box-sizing:border-box}",
  ".pomo button{font:inherit;color:inherit;border:0;background:none;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}",
  ".pomo button:focus-visible,.pomo a:focus-visible{outline:2px solid var(--pm-tomato);outline-offset:2px}",
  ".pomo .pm-h{font-family:var(--pm-hand);font-size:26px;line-height:1.25;letter-spacing:.05em;font-weight:400;margin:0}",
  ".pomo .pm-b{font-size:16px}.pomo .pm-s{font-size:14px}.pomo .pm-x{font-size:12px}.pomo .pm-soft{color:var(--pm-soft)}",
  ".pomo .pm-hand{font-family:var(--pm-hand);letter-spacing:.05em}",
  /* phone */
  /* The phone is out of flow, so the stage's size never depends on the phone it is measuring. */
  ".pomo .pm-stage{position:relative;width:100%;min-width:min(100%,280px);justify-self:stretch;overflow:hidden}",
  ".pomo .pm-stage>.pm-phone{position:absolute;left:50%;top:50%;margin:-422px 0 0 -195px}",
  ".pomo .pm-phone{position:relative;width:390px;height:844px;flex:none;background:var(--pm-paper);overflow:hidden;border-radius:54px;",
  "box-shadow:0 0 0 10px var(--pm-bezel),0 0 0 12px #55524c,0 40px 80px -30px rgba(40,25,10,.5);touch-action:none;user-select:none;-webkit-user-select:none}",
  ".pomo .pm-phone[data-platform=android]{border-radius:40px;--pm-r-pill:18px;--pm-r-chip:10px;--pm-r-card:20px;--pm-r-bubble:20px}",
  ".pomo .pm-island{position:absolute;left:50%;top:12px;width:120px;height:34px;margin-left:-60px;border-radius:20px;background:#0c0c0b;z-index:60}",
  ".pomo .pm-phone[data-platform=android] .pm-island{width:14px;height:14px;margin-left:-7px;top:18px;border-radius:50%}",
  ".pomo .pm-status{position:absolute;left:0;right:0;top:0;height:56px;padding:18px 32px 0;display:flex;justify-content:space-between;align-items:flex-start;font-size:14px;font-weight:700;z-index:55;pointer-events:none}",
  ".pomo .pm-phone[data-platform=android] .pm-status{padding:16px 24px 0;font-weight:500}",
  ".pomo .pm-status svg{display:block;height:14px;width:auto;margin-top:3px}",
  ".pomo .pm-homebar{position:absolute;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:var(--pm-ink);opacity:.85;z-index:55;pointer-events:none}",
  ".pomo .pm-phone[data-platform=android] .pm-homebar{width:108px;height:4px;margin-left:-54px;opacity:.5}",
  /* primitives */
  ".pomo .pm-round{width:48px;height:48px;flex:none;border-radius:var(--pm-r-pill);background:var(--pm-surface);display:grid;place-items:center;position:relative;transition:transform .16s var(--pm-out)}",
  ".pomo .pm-round:active,.pomo .pm-ink:active,.pomo .pm-chip:active,.pomo .pm-sticker:active{transform:scale(.96)}",
  ".pomo .pm-badge{position:absolute;right:-3px;top:-3px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--pm-tomato);color:#fff;font-size:12px;font-weight:700;line-height:18px;text-align:center}",
  ".pomo .pm-ink{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:54px;border-radius:var(--pm-r-pill);background:var(--pm-ink);color:var(--pm-on-ink);font-weight:700;font-size:16px;transition:transform .16s var(--pm-out),opacity .2s}",
  ".pomo .pm-ink[disabled]{opacity:.35;cursor:default}",
  ".pomo .pm-ink[data-tone=quiet]{background:var(--pm-surface);color:var(--pm-ink)}",
  ".pomo .pm-chip{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 14px;border-radius:var(--pm-r-chip);background:var(--pm-surface);font-size:14px;font-weight:500;white-space:nowrap;transition:transform .16s var(--pm-out)}",
  ".pomo .pm-bubble{max-width:290px;padding:10px 14px;border-radius:var(--pm-r-bubble);background:var(--pm-surface);font-size:16px;width:fit-content}",
  ".pomo .pm-bubble[data-from=me]{background:var(--pm-me);color:#fff;border-bottom-right-radius:5px;margin-left:auto}",
  ".pomo .pm-pill{flex:1;min-width:0;height:52px;border-radius:var(--pm-r-pill);background:var(--pm-surface);display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 18px;color:var(--pm-soft);font-size:16px;text-align:left}",
  ".pomo .pm-composer{display:flex;gap:10px;align-items:center}.pomo .pm-composer .pm-round{width:52px;height:52px}",
  ".pomo .pm-check{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:8px 16px;border-radius:var(--pm-r-bubble);background:var(--pm-surface);text-align:left;font-size:16px}",
  ".pomo .pm-check i{width:24px;height:24px;flex:none;border-radius:8px;border:2px solid var(--pm-ink);display:grid;place-items:center;transition:background .2s,transform .2s var(--pm-out)}",
  ".pomo .pm-check[aria-checked=true] i{background:var(--pm-ink);color:var(--pm-on-ink);transform:scale(1.06)}",
  ".pomo .pm-check i svg{opacity:0;transition:opacity .15s}.pomo .pm-check[aria-checked=true] i svg{opacity:1}",
  ".pomo .pm-sticker{width:58px;height:70px;flex:none;border-radius:14px;border:3px solid #fff;background:var(--pm-tone,var(--pm-tomato));color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:0 5px;text-align:center;",
  "font-size:12px;font-weight:700;line-height:1.04;box-shadow:0 1px 0 rgba(58,31,20,.18);transition:transform .3s var(--pm-out),filter .3s,opacity .3s}",
  ".pomo .pm-sticker span{font-weight:500;opacity:.9}",
  ".pomo .pm-sticker[aria-pressed=true]{transform:translateY(8px);filter:grayscale(1);opacity:.55}",
  ".pomo .pm-card{background:var(--pm-card);border-radius:var(--pm-r-card);padding:6px}",
  ".pomo .pm-shelf{background:var(--pm-shelf);border-radius:calc(var(--pm-r-card) - 5px);padding:14px}",
  ".pomo .pm-icon{display:block;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;flex:none}",
  ".pomo .pm-under{position:relative;display:inline-block}",
  ".pomo .pm-under svg{position:absolute;left:-2%;bottom:-.22em;width:104%;height:.26em;overflow:visible;fill:none;stroke:var(--pm-tomato);stroke-width:max(2.4px,.055em);stroke-linecap:round}",
  ".pomo .pm-under path{vector-effect:non-scaling-stroke}",
  ".pomo .pm-roll{display:inline-flex;overflow:hidden;vertical-align:bottom;white-space:pre;padding-bottom:.24em;margin-bottom:-.24em}",
  ".pomo .pm-roll b{display:inline-block;font-weight:inherit;animation:pm-roll .3s var(--pm-out) both}",
  "@keyframes pm-roll{from{transform:translateY(100%);opacity:0}}",
  /* The line draws on by unclipping left to right: a dash trick would fight the non-scaling stroke. */
  "@keyframes pm-draw{from{clip-path:inset(-100% 100% -100% -5%)}to{clip-path:inset(-100% -5% -100% -5%)}}",
  /* mascot */
  ".pomo .pm-tom{display:block;width:var(--pm-size,72px);height:calc(var(--pm-size,72px)*1.083);flex:none}",
  ".pomo .pm-tom-sq{width:100%;height:100%;transform-origin:50% 92%;transform:rotate(var(--pm-rot,0deg)) scale(var(--pm-sx,1),var(--pm-sy,1));transition:transform .3s var(--pm-out)}",
  ".pomo .pm-tom svg{display:block;width:100%;height:100%;overflow:visible}",
  /* On dark paper the ink outline would vanish, so the mascot gets a cream sticker edge. */
  ":where(.dark) .pomo .pm-tom svg{filter:drop-shadow(1.5px 0 0 #f3ecdf) drop-shadow(-1.5px 0 0 #f3ecdf) drop-shadow(0 1.5px 0 #f3ecdf) drop-shadow(0 -1.5px 0 #f3ecdf)}",
  ".pomo .pm-tom .pm-arm{transform-box:view-box;transition:transform .3s var(--pm-out)}",
  ".pomo .pm-tom .pm-arm-l{transform-origin:14px 74px;transform:rotate(var(--pm-arm,0deg))}",
  ".pomo .pm-tom .pm-arm-r{transform-origin:106px 74px;transform:rotate(calc(var(--pm-arm,0deg)*-1))}",
  ".pomo .pm-tom .pm-pup{transform:translate(calc(var(--pm-px,0)*4px),calc(var(--pm-py,0)*4px));transition:transform .18s var(--pm-out)}",
  ".pomo .pm-tom .pm-lid,.pomo .pm-tom .pm-dizzy,.pomo .pm-tom .pm-smile-o,.pomo .pm-tom .pm-prop{display:none}",
  ".pomo .pm-tom[data-blink=true] .pm-eye,.pomo .pm-tom[data-blink=true] .pm-pup{display:none}.pomo .pm-tom[data-blink=true] .pm-lid{display:block}",
  ".pomo .pm-tom[data-pose=crouch]{--pm-sx:1.16;--pm-sy:.78}",
  ".pomo .pm-tom[data-pose=cheer]{--pm-arm:120deg;--pm-sy:1.06;--pm-sx:.96}.pomo .pm-tom[data-pose=cheer] .pm-smile{display:none}.pomo .pm-tom[data-pose=cheer] .pm-smile-o{display:block}",
  ".pomo .pm-tom[data-pose=held]{--pm-sx:.92;--pm-sy:1.1;--pm-arm:95deg}",
  ".pomo .pm-tom[data-pose=wall]{--pm-sx:.42;--pm-sy:1.32;--pm-arm:70deg}.pomo .pm-tom[data-pose=wall] .pm-eye,.pomo .pm-tom[data-pose=wall] .pm-pup{display:none}.pomo .pm-tom[data-pose=wall] .pm-lid{display:block}",
  ".pomo .pm-tom[data-pose=pancake]{--pm-sx:1.75;--pm-sy:.26;--pm-arm:40deg}.pomo .pm-tom[data-pose=pancake] .pm-eye,.pomo .pm-tom[data-pose=pancake] .pm-pup{display:none}.pomo .pm-tom[data-pose=pancake] .pm-dizzy{display:block}",
  ".pomo .pm-tom[data-pose=think]{--pm-rot:-6deg}.pomo .pm-tom[data-pose=think] .pm-pup{transform:translate(3px,-4px)}",
  ".pomo .pm-tom[data-pose=wave] .pm-arm-r{transform:rotate(-125deg);animation:pm-wave .5s var(--pm-inout) 3 alternate}",
  "@keyframes pm-wave{to{transform:rotate(-95deg)}}",
  ".pomo .pm-tom[data-prop] .pm-prop{display:block}.pomo .pm-tom[data-prop] .pm-arm-r{transform:rotate(-70deg)}",
  "@media (prefers-reduced-motion:reduce){.pomo .pm-tom-sq,.pomo .pm-tom .pm-arm,.pomo .pm-roll b,.pomo .pm-sticker{transition:none;animation:none}}",
].join("\n")

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

/** Renders the scoped styles once per tree and loads the two typefaces. Put it inside any .pomo root. */
export function PomoStyles() {
  React.useEffect(() => {
    if (document.querySelector('link[data-pomo-font="1"]')) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    l.setAttribute("data-pomo-font", "1")
    document.head.appendChild(l)
  }, [])
  return <style dangerouslySetInnerHTML={{ __html: CSS }} />
}

// ---------------------------------------------------------------- icons
const ICONS: Record<string, string> = {
  menu: "M5 8h14M5 12h14M5 16h9",
  tray: "M4 13l2-7h12l2 7v5H4zM4 13h5l1 2h4l1-2h5",
  plus: "M12 5v14M5 12h14",
  mic: "M9 6a3 3 0 016 0v5a3 3 0 01-6 0zM6 11a6 6 0 0012 0M12 17v4",
  send: "M12 19V6M6.500 11.500L12 6l5.500 5.500",
  check: "M5 12.500l4.500 4.500L19 7.500",
  close: "M6 6l12 12M18 6L6 18",
  back: "M14.500 5.500L8 12l6.500 6.500",
  next: "M9.500 5.500L16 12l-6.500 6.500",
  calendar: "M5 6.500h14v13H5zM5 10.500h14M9 4v4M15 4v4",
  bell: "M6.500 17V11a5.500 5.500 0 0111 0v6l1.500 1.500H5zM10 20.500a2 2 0 004 0",
  clock: "M12 3.500a8.500 8.500 0 100 17 8.500 8.500 0 000-17zM12 7.500V12l3 2",
  spark: "M12 3.500l1.800 5.200 5.200 1.800-5.200 1.800L12 17.500l-1.800-5.200L5 10.500l5.200-1.800zM18.500 16.500l.7 1.800 1.800.7-1.800.7-.7 1.800-.7-1.800-1.800-.7 1.800-.7z",
  search: "M10.500 4.500a6 6 0 100 12 6 6 0 000-12zM15 15l4.500 4.500",
  mail: "M4 6.500h16v11H4zM4 7.500l8 6 8-6",
  note: "M6 4.500h9l3 3v12H6zM9 10h6M9 13.500h6M9 17h3",
  gym: "M4 9.500v5M7 7.500v9M17 7.500v9M20 9.500v5M7 12h10",
  chat: "M5 6h14v9.500h-7l-4 3.500v-3.500H5z",
  bowl: "M4 11.500h16a8 8 0 01-16 0zM9 7.500c0-1.500 1.500-1.500 1.500-3M13.500 7.500c0-1.500 1.500-1.500 1.500-3",
  tooth: "M8 4.500c2 0 2.500 1 4 1s2-1 4-1c2.500 0 3.500 2.500 3 5.500-.5 3-1.500 9.500-3 9.500s-1-5.500-4-5.500-2.500 5.500-4 5.500-2.500-6.500-3-9.500c-.5-3 .5-5.500 3-5.500z",
  heart: "M12 19.500S4.500 15 4.500 9.500a4 4 0 017.500-2 4 4 0 017.500 2c0 5.500-7.500 10-7.500 10z",
  walk: "M13 5.500a1.500 1.500 0 100-.01M9 20l2-5.500-2-2.500 1.500-4 3 1 2 3h2.500M13.500 14l2 2.500.5 3.500",
  sun: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400",
  lock: "M7 11h10v8.500H7zM9 11V8a3 3 0 016 0v3",
  user: "M12 4.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM5 20c.5-4 3.500-5.500 7-5.500s6.500 1.500 7 5.500",
  settings: "M5 7.500h9M18 7.500h1M5 16.500h1M10 16.500h9M16 5.500a2 2 0 100 4 2 2 0 000-4zM8 14.500a2 2 0 100 4 2 2 0 000-4z",
  arrow: "M5 12h14M13 6l6 6-6 6",
}

export type PomoIconName =
  | "menu" | "tray" | "plus" | "mic" | "send" | "check" | "close" | "back" | "next" | "calendar" | "bell" | "clock" | "spark"
  | "search" | "mail" | "note" | "gym" | "chat" | "bowl" | "tooth" | "heart" | "walk" | "sun" | "lock" | "user" | "settings" | "arrow"

export const POMO_ICON_NAMES = Object.keys(ICONS) as PomoIconName[]

export function PomoIcon(props: { name: PomoIconName; size?: number; className?: string; style?: React.CSSProperties }) {
  const s = props.size ?? 22
  return (
    <svg className={"pm-icon" + (props.className ? " " + props.className : "")} style={props.style} width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[props.name]} />
    </svg>
  )
}

// ---------------------------------------------------------------- mascot
export type PomoPose = "idle" | "crouch" | "cheer" | "held" | "wall" | "pancake" | "think" | "wave"

const LINE = { stroke: "#3a1f14", strokeWidth: 3.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }

/**
 * Pomo, the tomato. Drawn in SVG, so every pose is a transform and it can squash, stretch and look around live.
 * Drive extra squash by setting --pm-sx / --pm-sy / --pm-rot / --pm-arm on the element (elRef gives it to you).
 */
export function Pomo(props: {
  size?: number
  pose?: PomoPose
  /** Pupils follow the pointer. Default true. */
  follow?: boolean
  /** A small thing held up in the right hand. */
  prop?: "note" | "calendar" | "bell"
  elRef?: React.MutableRefObject<HTMLDivElement | null>
  className?: string
  style?: React.CSSProperties
}) {
  const size = props.size ?? 72
  const own = React.useRef(null as HTMLDivElement | null)
  const [blink, setBlink] = React.useState(false)

  React.useEffect(() => {
    let t1 = 0
    let t2 = 0
    const loop = () => {
      t1 = window.setTimeout(() => {
        setBlink(true)
        t2 = window.setTimeout(() => setBlink(false), 130)
        loop()
      }, 1800 + Math.random() * 2600)
    }
    loop()
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [])

  React.useEffect(() => {
    if (props.follow === false) return
    const el = own.current
    if (!el) return
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / 140) / d
      el.style.setProperty("--pm-px", String(dx * k))
      el.style.setProperty("--pm-py", String(dy * k))
    }
    window.addEventListener("pointermove", move, { passive: true })
    return () => window.removeEventListener("pointermove", move)
  }, [props.follow])

  const style = { ...(props.style || {}), ["--pm-size" as string]: size + "px" } as React.CSSProperties
  return (
    <div
      ref={(n) => {
        own.current = n
        if (props.elRef) props.elRef.current = n
      }}
      className={"pm-tom" + (props.className ? " " + props.className : "")}
      data-pose={props.pose ?? "idle"}
      data-blink={blink ? "true" : "false"}
      data-prop={props.prop}
      style={style}
      aria-hidden="true"
    >
      <div className="pm-tom-sq">
        <svg viewBox="0 0 120 130">
          <g className="pm-arm pm-arm-l">
            <path d="M14 74 L2 90" fill="none" {...LINE} />
            <circle cx="2" cy="91" r="4.6" fill="#e2372b" {...LINE} />
          </g>
          <g className="pm-arm pm-arm-r">
            <path d="M106 74 L118 90" fill="none" {...LINE} />
            <circle cx="118" cy="91" r="4.6" fill="#e2372b" {...LINE} />
            <g className="pm-prop" transform="translate(108 86) rotate(70)">
              <rect x="-2" y="-4" width="22" height="24" rx="3" fill="#fbf8f2" {...LINE} strokeWidth={2.6} />
              {props.prop === "calendar" ? <path d="M-2 4h22M4 -7v6M14 -7v6" fill="none" {...LINE} strokeWidth={2.6} /> : null}
              {props.prop === "note" ? <path d="M3 4h12M3 10h12M3 15h7" fill="none" {...LINE} strokeWidth={2.2} /> : null}
              {props.prop === "bell" ? <path d="M4 14v-5a5 5 0 0110 0v5zM7 17h4" fill="#e0a82e" {...LINE} strokeWidth={2.2} /> : null}
            </g>
          </g>
          <path d="M47 112 L45 124 M73 112 L75 124" fill="none" {...LINE} />
          <path d="M36 126 q9 -7 13 0 z M71 126 q4 -7 13 0 z" fill="#7a4a2a" {...LINE} />
          <path d="M60 24 C90 13 113 38 110 70 C107 101 86 116 60 116 C34 116 13 101 10 70 C7 38 30 13 60 24Z" fill="#e2372b" {...LINE} />
          <path d="M96 52 C104 78 92 104 62 112 C88 112 104 96 106 70 C106 62 102 55 96 52Z" fill="#c4281f" />
          <path d="M27 46 C31 36 40 31 48 31" fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={5} strokeLinecap="round" />
          <path d="M60 25 L44 30 L52 20 L42 12 L55 15 L60 3 L65 15 L78 12 L68 20 L76 30 Z" fill="#2f7a3d" {...LINE} />
          <g className="pm-eye">
            <circle cx="46" cy="64" r="13.5" fill="#fff" {...LINE} />
            <circle cx="74" cy="64" r="13.5" fill="#fff" {...LINE} />
          </g>
          <g className="pm-pup">
            <circle cx="49" cy="65" r="7" fill="#1a1512" />
            <circle cx="71" cy="65" r="7" fill="#1a1512" />
            <circle cx="51.5" cy="62.5" r="2" fill="#fff" />
            <circle cx="73.5" cy="62.5" r="2" fill="#fff" />
          </g>
          <path className="pm-lid" d="M35 66 q11 -9 22 0 M63 66 q11 -9 22 0" fill="none" {...LINE} />
          <path className="pm-dizzy" d="M38 58 l16 12 m0 -12 l-16 12 M66 58 l16 12 m0 -12 l-16 12" fill="none" {...LINE} />
          <path className="pm-smile" d="M52 86 Q60 93 68 86" fill="none" {...LINE} />
          <path className="pm-smile-o" d="M51 85 Q60 99 69 85 Z" fill="#7a1d16" {...LINE} />
        </svg>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- phone
export type PomoPlatform = "ios" | "android"

/**
 * A 390 x 844 phone that shrinks to fit the box it is given. It uses zoom, not transform, so text and the
 * mascot stay sharp at every size and pointer coordinates stay honest (divide client deltas by the scale
 * you get from onScale when you need phone pixels).
 */
export function PomoPhone(props: {
  platform?: PomoPlatform
  /** Height of the stage the phone sits in. Any definite CSS length. */
  height?: string
  time?: string
  onScale?: (scale: number) => void
  phoneRef?: React.MutableRefObject<HTMLDivElement | null>
  children?: React.ReactNode
}) {
  const stage = React.useRef(null as HTMLDivElement | null)
  const [z, setZ] = React.useState(1)
  const onScale = props.onScale
  useIso(() => {
    const el = stage.current
    if (!el) return
    const fit = () => {
      const s = fitScale(el.clientWidth, el.clientHeight)
      setZ(s)
      if (onScale) onScale(s)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [onScale])
  const platform = props.platform ?? "ios"
  return (
    <div ref={stage} className="pm-stage" style={{ height: props.height ?? "min(100svh, 900px)" }}>
      <div
        ref={(n) => {
          if (props.phoneRef) props.phoneRef.current = n
        }}
        className="pm-phone"
        data-platform={platform}
        style={{ zoom: z } as React.CSSProperties}
      >
        <div className="pm-island" />
        <div className="pm-status">
          <span>{props.time ?? "9:41"}</span>
          <svg viewBox="0 0 62 14" fill="currentColor" aria-hidden="true">
            <path d="M0 10h3v4H0zM5 7h3v7H5zM10 4h3v10h-3zM15 1h3v13h-3z" />
            <path d="M24 6a9 9 0 0112 0l-1.500 1.700a6.700 6.700 0 00-9 0zM26.800 9a5 5 0 016.400 0L30 12.600z" />
            <rect x="41" y="1.500" width="18" height="11" rx="3.500" fill="none" stroke="currentColor" strokeWidth="1.200" />
            <rect x="43" y="3.500" width="12" height="7" rx="1.800" />
            <rect x="60" y="5" width="1.800" height="4" rx=".9" />
          </svg>
        </div>
        {props.children}
        <div className="pm-homebar" />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- primitives
export function PomoRound(props: { icon: PomoIconName; label: string; badge?: number; onClick?: () => void; btnRef?: React.MutableRefObject<HTMLButtonElement | null>; style?: React.CSSProperties }) {
  return (
    <button
      type="button"
      className="pm-round"
      aria-label={props.label}
      onClick={props.onClick}
      style={props.style}
      ref={(n) => {
        if (props.btnRef) props.btnRef.current = n
      }}
    >
      <PomoIcon name={props.icon} />
      {props.badge ? <span className="pm-badge">{props.badge}</span> : null}
    </button>
  )
}

export function PomoInkButton(props: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; tone?: "ink" | "quiet"; icon?: PomoIconName; style?: React.CSSProperties }) {
  return (
    <button type="button" className="pm-ink" data-tone={props.tone ?? "ink"} disabled={props.disabled} onClick={props.onClick} style={props.style}>
      {props.children}
      {props.icon ? <PomoIcon name={props.icon} size={20} /> : null}
    </button>
  )
}

export function PomoChip(props: { children: React.ReactNode; icon?: PomoIconName; onClick?: () => void; style?: React.CSSProperties }) {
  return (
    <button type="button" className="pm-chip" onClick={props.onClick} style={props.style}>
      {props.icon ? <PomoIcon name={props.icon} size={18} /> : null}
      {props.children}
    </button>
  )
}

export function PomoBubble(props: { from?: "pomo" | "me"; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div className="pm-bubble" data-from={props.from ?? "pomo"} style={props.style}>
      {props.children}
    </div>
  )
}

export function PomoCheck(props: { checked: boolean; onChange: (next: boolean) => void; children: React.ReactNode; icon?: PomoIconName }) {
  return (
    <button type="button" role="checkbox" aria-checked={props.checked} className="pm-check" onClick={() => props.onChange(!props.checked)}>
      <i>
        <PomoIcon name="check" size={16} />
      </i>
      <span style={{ flex: 1 }}>{props.children}</span>
      {props.icon ? <PomoIcon name={props.icon} className="pm-soft" /> : null}
    </button>
  )
}

/** The resting composer: a round plus and the ask pill. */
export function PomoComposer(props: { placeholder?: string; onPlus?: () => void; onAsk?: () => void; style?: React.CSSProperties }) {
  return (
    <div className="pm-composer" style={props.style}>
      <PomoRound icon="plus" label="Add" onClick={props.onPlus} />
      <button type="button" className="pm-pill" onClick={props.onAsk}>
        <span>{props.placeholder ?? "Ask Pomo anything"}</span>
        <PomoIcon name="mic" />
      </button>
    </div>
  )
}

export type PomoTone = "tomato" | "leaf" | "mustard" | "blue" | "plum"

/** A sticker tile: one flat colour, a white border, an icon and two short lines. Press to skip it. */
export function PomoSticker(props: { tone: PomoTone; icon: PomoIconName; label: string; sub?: string; skipped?: boolean; onClick?: () => void; btnRef?: (n: HTMLButtonElement | null) => void }) {
  const style = { ["--pm-tone" as string]: "var(--pm-" + props.tone + ")" } as React.CSSProperties
  return (
    <button type="button" className="pm-sticker" style={style} aria-pressed={props.skipped ? true : false} aria-label={props.label + (props.sub ? ", " + props.sub : "")} onClick={props.onClick} ref={props.btnRef}>
      <PomoIcon name={props.icon} size={22} style={{ strokeWidth: 2.2 }} />
      {props.label}
      {props.sub ? <span>{props.sub}</span> : null}
    </button>
  )
}

/** A word with the hand-drawn tomato underline. Set draw to have the line draw on. */
export function PomoUnderline(props: { children: React.ReactNode; draw?: boolean }) {
  return (
    <span className="pm-under">
      {props.children}
      <svg viewBox="0 0 60 6" preserveAspectRatio="none" aria-hidden="true">
        <path d="M1 4 Q10 0 20 3 T40 3 T59 2" style={props.draw ? { animation: "pm-draw .5s var(--pm-out) both" } : undefined} />
      </svg>
    </span>
  )
}

/** Text whose changed characters roll up into place. Use for counts, totals and prices. */
export function PomoRoll(props: { value: string }) {
  const prev = React.useRef(props.value)
  const before = prev.current
  React.useEffect(() => {
    prev.current = props.value
  }, [props.value])
  return (
    <span className="pm-roll" aria-label={props.value}>
      {props.value.split("").map((ch, i) =>
        before[i] === ch ? (
          <span key={i} aria-hidden="true">{ch}</span>
        ) : (
          <b key={i + ch} aria-hidden="true" style={{ animationDelay: i * 40 + "ms" }}>{ch}</b>
        ),
      )}
    </span>
  )
}

/** The .pomo root: tokens, styles and fonts. Every Pomo screen sits inside one. */
export function PomoRoot(props: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={"pomo" + (props.className ? " " + props.className : "")} style={props.style}>
      <PomoStyles />
      {props.children}
    </div>
  )
}

/** The design-system sheet: colours, type, icons, mascot poses and every primitive on one page. */
export function PomoKit(props: { height?: string }) {
  const [skip, setSkip] = React.useState(false)
  const [on, setOn] = React.useState(true)
  const [n, setN] = React.useState(4)
  const [pose, setPose] = React.useState("idle" as PomoPose)
  const swatches = ["paper", "surface", "shelf", "ink", "me", "tomato", "leaf", "mustard", "blue", "plum"]
  const poses: PomoPose[] = ["idle", "wave", "think", "crouch", "cheer", "held", "wall", "pancake"]
  const cell = { background: "var(--pm-surface)", borderRadius: 24, padding: 24, display: "flex", flexDirection: "column", gap: 16, minWidth: 0 } as React.CSSProperties
  return (
    <PomoRoot style={{ height: props.height ?? "100svh", overflow: "auto", background: "var(--pm-paper)", padding: "clamp(16px, 3vw, 40px)" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto", display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))" }}>
        <div style={{ ...cell, gridColumn: "1 / -1", flexDirection: "row", alignItems: "center", flexWrap: "wrap" }}>
          <Pomo size={96} pose={pose} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 className="pm-h" style={{ fontSize: 40 }}>
              Pomo, a calm assistant with one loud <PomoUnderline>tomato</PomoUnderline>
            </h1>
            <p className="pm-soft" style={{ margin: "8px 0 0" }}>The kit behind every Pomo screen: tokens, type, icons, the mascot and the parts.</p>
          </div>
        </div>
        <div style={cell}>
          <h2 className="pm-h">Colour</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8 }}>
            {swatches.map((s) => (
              <div key={s} className="pm-x" style={{ display: "grid", gap: 4 }}>
                <div style={{ aspectRatio: "1", borderRadius: 14, background: "var(--pm-" + s + ")", border: "1px solid color-mix(in srgb, var(--pm-ink) 12%, transparent)" }} />
                {s}
              </div>
            ))}
          </div>
        </div>
        <div style={cell}>
          <h2 className="pm-h">Type</h2>
          <p className="pm-h" style={{ margin: 0 }}>Voice lines are handwritten</p>
          <p className="pm-b" style={{ margin: 0 }}>Facts are set in a plain grotesk at 16.</p>
          <p className="pm-s pm-soft" style={{ margin: 0 }}>Chips and hints sit at 14.</p>
          <p className="pm-x pm-soft" style={{ margin: 0 }}>Stamps and labels at 12.</p>
        </div>
        <div style={cell}>
          <h2 className="pm-h">Poses</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {poses.map((p) => (
              <PomoChip key={p} onClick={() => setPose(p)} style={p === pose ? { background: "var(--pm-ink)", color: "var(--pm-on-ink)" } : undefined}>
                {p}
              </PomoChip>
            ))}
          </div>
        </div>
        <div style={{ ...cell, gridColumn: "1 / -1" }}>
          <h2 className="pm-h">Icons</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(72px, 1fr))", gap: 8 }}>
            {POMO_ICON_NAMES.map((name) => (
              <div key={name} className="pm-x pm-soft" style={{ display: "grid", justifyItems: "center", gap: 6, padding: "12px 0", borderRadius: 14, background: "var(--pm-paper)" }}>
                <PomoIcon name={name} style={{ color: "var(--pm-ink)" }} />
                {name}
              </div>
            ))}
          </div>
        </div>
        <div style={{ ...cell, background: "var(--pm-paper)", border: "1px solid color-mix(in srgb, var(--pm-ink) 10%, transparent)" }}>
          <h2 className="pm-h">Talk</h2>
          <PomoBubble from="me">Plan my Thursday around the dentist at 3</PomoBubble>
          <PomoBubble>Done. I moved two things and kept your lunch free.</PomoBubble>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <PomoChip icon="walk">Add a walk</PomoChip>
            <PomoChip icon="calendar">Show the week</PomoChip>
          </div>
          <PomoComposer />
        </div>
        <div style={{ ...cell, background: "var(--pm-paper)", border: "1px solid color-mix(in srgb, var(--pm-ink) 10%, transparent)" }}>
          <h2 className="pm-h">Decide</h2>
          <PomoCheck checked={on} onChange={setOn} icon="bell">Nudge me before each thing</PomoCheck>
          <div className="pm-card">
            <div className="pm-shelf" style={{ display: "flex", gap: 8 }}>
              <PomoSticker tone="leaf" icon="gym" label="Gym" sub="7:00" skipped={skip} onClick={() => { setSkip(!skip); setN(skip ? 4 : 3) }} />
              <PomoSticker tone="mustard" icon="chat" label="Standup" sub="9:30" />
              <PomoSticker tone="tomato" icon="bowl" label="Lunch" sub="12:30" />
              <PomoSticker tone="blue" icon="tooth" label="Dentist" sub="3:00" />
            </div>
            <PomoInkButton style={{ marginTop: 6 }}>
              <span>Book <PomoRoll value={String(n)} /> · <PomoRoll value={fmtHours(skip ? 180 : 240)} /></span>
            </PomoInkButton>
          </div>
        </div>
      </div>
    </PomoRoot>
  )
}

export default PomoKit
