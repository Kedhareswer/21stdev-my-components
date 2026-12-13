"use client"

/**
 * Pomo onboarding: the first-run flow of the Pomo assistant inside one phone.
 * A splash that is the mascot's face, five screens, and an exit that lands on the app's home screen.
 * One mascot element lives through the whole flow and travels between spots with WAAPI transforms.
 */
import * as React from "react"
import {
  Pomo,
  PomoBubble,
  PomoCheck,
  PomoComposer,
  PomoIcon,
  PomoInkButton,
  PomoPhone,
  PomoRoll,
  PomoRoot,
  PomoRound,
  PomoUnderline,
  type PomoIconName,
  type PomoPose,
} from "@/components/ui/pomo-kit"

type Answers = { helps: string[]; nudges: boolean; tone: string }
type Spot = { x: number; y: number; s: number }
type Phase = "splash" | "flow" | "exit" | "home"

const OUT = "cubic-bezier(.23,1,.32,1)"
const INOUT = "cubic-bezier(.77,0,.175,1)"
const BASE = 120 // the mascot is laid out at 120 and only ever scaled down
const BOX_H = 130 // 120 * 1.083
// Spots are bottom-centre anchors of the mascot box, in phone pixels.
const SPOTS: Record<number, Spot> = {
  1: { x: 195, y: 400, s: 1 },
  2: { x: 52, y: 190, s: 0.6 },
  3: { x: 195, y: 372, s: 1 },
  4: { x: 52, y: 190, s: 0.6 },
  5: { x: 195, y: 280, s: 0.8 },
}
const HOME: Spot = { x: 195, y: 372, s: 0.63 }
const PT: Record<number, number> = { 1: 424, 2: 112, 3: 400, 4: 112, 5: 304 }

const HELPS = [
  { id: "calendar", label: "My calendar", icon: "calendar" },
  { id: "reminders", label: "Reminders", icon: "bell" },
  { id: "notes", label: "Notes and drafts", icon: "note" },
  { id: "email", label: "Email triage", icon: "mail" },
  { id: "plan", label: "Daily plan", icon: "sun" },
] as { id: string; label: string; icon: PomoIconName }[]

const TONES = [
  { id: "calm", name: "Calm", line: "Dentist at 3. You have time." },
  { id: "chirpy", name: "Chirpy", line: "Dentist at 3! You've got this." },
  { id: "brief", name: "Brief", line: "Dentist, 3 pm." },
]

const tf = (s: Spot, rot: number) => "translate(" + (s.x - BASE / 2) + "px," + (s.y - BOX_H) + "px) rotate(" + rot + "deg) scale(" + s.s + ")"
const bodyOf = (s: Spot) => ({ x: s.x, y: s.y - BOX_H * s.s + 0.54 * BOX_H * s.s, r: 0.41 * BASE * s.s })
const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

const CSS = [
  ".pmo{position:relative;overflow:hidden}",
  ".pmo .pmo-mascot{position:absolute;left:0;top:0;width:120px;height:130px;z-index:20;pointer-events:none;transform-origin:60px 130px;will-change:transform}",
  ".pmo .pmo-flow{position:absolute;inset:0;z-index:10}",
  ".pmo .pmo-flow[data-gone=true],.pmo .pmo-home[data-gone=true]{opacity:0;pointer-events:none;transition:opacity .25s linear}",
  ".pmo .pmo-home{position:absolute;inset:0;z-index:10}",
  ".pmo .pmo-r{animation:pmo-in .38s var(--pm-out) both;animation-delay:calc(var(--i,0)*70ms)}",
  ".pmo .pmo-home .pmo-r{animation-delay:calc(380ms + var(--i,0)*70ms)}",
  "@keyframes pmo-in{from{opacity:0;transform:translateY(14px)}}",
  "@keyframes pmo-fade{from{opacity:0}}",
  "@keyframes pmo-draw{from{clip-path:inset(-100% 100% -100% -5%)}to{clip-path:inset(-100% -5% -100% -5%)}}",
  "@keyframes pmo-pill{from{transform:scaleX(.35)}}",
  ".pmo .pm-under path{animation-name:pmo-draw!important;animation-delay:.55s!important}",
  /* screens */
  ".pmo .pmo-scr{position:absolute;inset:0;padding:var(--pt,112px) 16px 34px;display:flex;flex-direction:column;outline:none;transition:opacity .2s linear,transform .2s var(--pm-out)}",
  ".pmo .pmo-scr[data-out=true]{opacity:0;transform:translateX(calc(var(--d,1)*-12px));pointer-events:none}",
  ".pmo .pmo-sp{flex:1;min-height:0}",
  ".pmo .pmo-hd{text-align:center;text-wrap:balance}",
  ".pmo .pm-phone[data-platform=android] .pmo-hd,.pmo .pm-phone[data-platform=android] .pmo-sub{text-align:left}",
  ".pmo .pmo-sub{margin:10px auto 0;max-width:300px;text-align:center;text-wrap:balance}",
  ".pmo .pm-phone[data-platform=android] .pmo-sub{margin-left:0;margin-right:0}",
  /* the hello sits under the centred mascot, so it stays centred on Android too */
  ".pmo .pm-phone[data-platform=android] .pmo-hd.pmo-mid,.pmo .pm-phone[data-platform=android] .pmo-sub.pmo-mid{text-align:center;margin-left:auto;margin-right:auto}",
  ".pmo .pmo-head{display:flex;align-items:center;min-height:78px;padding-left:84px;margin-bottom:16px}",
  ".pmo .pmo-list{display:flex;flex-direction:column;gap:8px}",
  ".pmo .pmo-foot{display:flex;flex-direction:column;gap:10px}",
  ".pmo .pmo-picked{text-align:center;margin-bottom:12px;min-height:20px}",
  /* chrome */
  ".pmo .pmo-back{position:absolute;left:16px;top:56px;z-index:25;opacity:1;transition:opacity .2s linear}",
  ".pmo .pmo-back[data-on=false]{opacity:0;visibility:hidden;transition:opacity .2s linear,visibility 0s linear .2s}",
  ".pmo .pmo-bk{width:48px;height:48px;display:grid;place-items:center;border-radius:50%;margin-left:-12px}",
  ".pmo .pmo-dots{position:absolute;left:50%;top:76px;width:0;height:8px;z-index:25;pointer-events:none}",
  ".pmo .pmo-dots i{position:absolute;top:0;width:8px;height:8px;border-radius:50%;background:color-mix(in srgb,var(--pm-ink) 22%,transparent)}",
  ".pmo .pmo-dots b{position:absolute;left:-56px;top:0;width:24px;height:8px;transition:transform .38s var(--pm-out)}",
  ".pmo .pmo-dots u{display:block;width:100%;height:100%;border-radius:4px;background:var(--pm-tomato);animation:pmo-pill .3s var(--pm-out) both}",
  /* wash */
  ".pmo .pmo-washw{position:absolute;left:0;right:0;top:0;height:440px;z-index:1;pointer-events:none;animation:pmo-fade .8s linear both}",
  ".pmo .pmo-wash{position:absolute;inset:0;opacity:0;transition:opacity .4s linear;",
  "background:url('data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%22160%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%22.9%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3CfeColorMatrix values=%220 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .07 0%22/%3E%3C/filter%3E%3Crect width=%22160%22 height=%22160%22 filter=%22url(%23n)%22/%3E%3C/svg%3E'),linear-gradient(180deg,color-mix(in srgb,var(--pm-tomato) 16%,var(--pm-paper)) 0%,color-mix(in srgb,var(--pm-plum) 14%,var(--pm-paper)) 50%,color-mix(in srgb,var(--pm-blue) 18%,var(--pm-paper)) 100%);",
  "-webkit-mask-image:linear-gradient(to bottom,#000 55%,transparent);mask-image:linear-gradient(to bottom,#000 55%,transparent)}",
  ".pmo .pmo-wash[data-on=true]{opacity:1}",
  /* voice cards */
  ".pmo .pmo-opt{position:relative;display:flex;flex-direction:column;gap:8px;padding:12px 14px 14px;border-radius:var(--pm-r-card);background:var(--pm-shelf);cursor:pointer;outline:none}",
  ".pmo .pmo-opt::after{content:\"\";position:absolute;inset:0;border-radius:inherit;border:2px solid var(--pm-ink);opacity:0;transition:opacity .2s linear;pointer-events:none}",
  ".pmo .pmo-opt[aria-checked=true]::after{opacity:1}",
  ".pmo .pmo-opt:focus-visible{outline:2px solid var(--pm-tomato);outline-offset:2px}",
  ".pmo .pmo-opt .pm-bubble{pointer-events:none}",
  ".pmo .pmo-opt-h{display:flex;align-items:center;justify-content:space-between;font-weight:700}",
  ".pmo .pmo-opt-h i{width:20px;height:20px;border-radius:50%;background:var(--pm-ink);color:var(--pm-on-ink);display:grid;place-items:center;opacity:0;transform:scale(.9);transition:opacity .2s linear,transform .3s var(--pm-out)}",
  ".pmo .pmo-opt[aria-checked=true] .pmo-opt-h i{opacity:1;transform:none}",
  /* ready */
  ".pmo .pmo-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}",
  ".pmo .pmo-chips .pm-chip{cursor:default}",
  /* splash */
  ".pmo .pmo-field{position:absolute;inset:0;background:var(--pm-tomato);z-index:30}",
  ".pmo .pmo-face{position:absolute;width:0;height:0;z-index:31}",
  ".pmo .pmo-face i{position:absolute;top:-45px;width:90px;height:90px;border-radius:50%;background:#fff;border:11px solid var(--pm-line)}",
  ".pmo .pmo-face i:nth-child(1){left:-97px}.pmo .pmo-face i:nth-child(2){left:7px}",
  ".pmo .pmo-face i::after{content:\"\";position:absolute;left:8px;top:8px;width:52px;height:52px;border-radius:50%;background:#1a1512;transform:translate(calc(var(--gx,0)*8px),calc(var(--gy,0)*6px));transition:transform .28s var(--pm-out)}",
  ".pmo .pmo-face.shut i{height:12px;top:-6px;background:var(--pm-line);border-width:0;border-radius:6px}.pmo .pmo-face.shut i::after{display:none}",
  ".pmo .pmo-face b{position:absolute;left:-30px;top:80px;width:60px;height:16px;border:11px solid var(--pm-line);border-top:0;border-radius:0 0 40px 40px}",
  /* home */
  ".pmo .pmo-q{position:absolute;left:16px;right:16px;top:392px;text-align:center;text-wrap:balance}",
  ".pmo .pmo-comp{position:absolute;left:16px;right:16px;bottom:34px}",
  ".pmo .pmo-replay{position:absolute;right:16px;top:60px;height:40px;padding:0 12px;border-radius:var(--pm-r-pill);color:var(--pm-soft);z-index:25}",
  ".pmo .pmo-replay:hover{color:var(--pm-ink)}",
  /* reduced motion: plain fades */
  "@media (prefers-reduced-motion:reduce){.pmo .pmo-r{animation:pmo-fade .15s linear both;animation-delay:0ms!important}",
  ".pmo .pmo-scr{transition:opacity .15s linear}.pmo .pmo-scr[data-out=true]{transform:none}.pmo .pmo-dots b{transition:none}.pmo .pmo-dots u{animation:none}",
  ".pmo .pm-under path{animation:none!important}}",
].join("\n")

function Row(props: { i: number; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={"pmo-r" + (props.className ? " " + props.className : "")} style={{ ...(props.style || {}), ["--i" as string]: props.i } as React.CSSProperties}>
      {props.children}
    </div>
  )
}

export function PomoOnboarding(props: { height?: string; platform?: "ios" | "android"; name?: string; onDone?: (answers: Answers) => void }) {
  const height = props.height ?? "100svh"
  const platform = props.platform ?? "ios"
  const name = props.name ?? "Kedhareswer"
  const [phase, setPhase] = React.useState("splash" as Phase)
  const [scr, setScr] = React.useState(1 as number)
  const [leaving, setLeaving] = React.useState(false)
  const [dir, setDir] = React.useState(1 as number)
  const [helps, setHelps] = React.useState([] as string[])
  const [nudges, setNudges] = React.useState(true)
  const [tone, setTone] = React.useState("calm")
  const [pose, setPose] = React.useState("idle" as PomoPose)
  const [rm, setRm] = React.useState(false)
  const [run, setRun] = React.useState(0 as number)

  const wrapRef = React.useRef(null as HTMLDivElement | null)
  const mascotEl = React.useRef(null as HTMLDivElement | null)
  const fieldRef = React.useRef(null as HTMLDivElement | null)
  const faceRef = React.useRef(null as HTMLDivElement | null)
  const scrRef = React.useRef(null as HTMLDivElement | null)
  const rowRefs = React.useRef([] as (HTMLDivElement | null)[])
  const optRefs = React.useRef([] as (HTMLDivElement | null)[])
  const timers = React.useRef([] as number[])
  const moveAnim = React.useRef(null as Animation | null)
  const cur = React.useRef(SPOTS[1])
  const busy = React.useRef(false)
  const lock = React.useRef(0 as number)
  const focusNext = React.useRef(false)

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
    return id
  }

  // Put the one mascot at a spot instantly, or carry it there with an in-out curve and a lean into the travel.
  const place = (s: Spot) => {
    const w = wrapRef.current
    if (!w) return
    if (moveAnim.current) moveAnim.current.cancel()
    cur.current = s
    w.style.transform = tf(s, 0)
  }
  const travel = (to: Spot, lean: number, dur: number, delay: number) => {
    const w = wrapRef.current
    if (!w) return
    const from = cur.current
    place(to)
    if (rm || dur === 0) return
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, s: (from.s + to.s) / 2 }
    moveAnim.current = w.animate([{ transform: tf(from, 0) }, { transform: tf(mid, lean * 6) }, { transform: tf(to, 0) }], { duration: dur, delay, easing: INOUT, fill: "backwards" })
  }

  const look = (el: HTMLElement | null) => {
    const m = mascotEl.current
    if (!m || !el) return
    const a = m.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    const dx = b.left + b.width / 2 - (a.left + a.width / 2)
    const dy = b.top + b.height / 2 - (a.top + a.height / 2)
    const d = Math.hypot(dx, dy) || 1
    const k = Math.min(1, d / 140) / d
    m.style.setProperty("--pm-px", String(dx * k))
    m.style.setProperty("--pm-py", String(dy * k))
    lock.current = performance.now() + 1400
  }
  const hop = () => {
    const m = mascotEl.current
    setPose("crouch")
    later(() => setPose("idle"), 120)
    if (m && !rm) m.animate([{ transform: "translateY(0)" }, { transform: "translateY(-10px)", offset: 0.45 }, { transform: "translateY(0)" }], { duration: 340, delay: 90, easing: OUT })
  }
  const poseFor = (p: PomoPose, ms: number) => {
    setPose(p)
    later(() => setPose("idle"), ms)
  }

  // Splash: the screen is the face, glances, blinks, then shrinks into the mascot's body.
  useIso(() => {
    const mq = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false
    if (mq !== rm) setRm(mq)
    const w = wrapRef.current
    place(SPOTS[1])
    if (mq) {
      if (w) w.style.opacity = "1"
      setPhase("flow")
      return
    }
    if (w) w.style.opacity = "0"
    const field = fieldRef.current
    const face = faceRef.current
    if (!field || !face) return
    const b = bodyOf(SPOTS[1])
    const ts = [] as number[]
    const an = [] as Animation[]
    const at = (ms: number, fn: () => void) => ts.push(window.setTimeout(fn, ms))
    at(250, () => face.style.setProperty("--gx", "-1"))
    at(560, () => face.style.setProperty("--gx", "1"))
    at(840, () => {
      face.style.setProperty("--gx", "0")
      face.classList.add("shut")
    })
    at(960, () => face.classList.remove("shut"))
    at(1050, () => {
      an.push(field.animate([{ clipPath: "circle(1000px at " + b.x + "px " + b.y + "px)" }, { clipPath: "circle(" + b.r + "px at " + b.x + "px " + b.y + "px)" }], { duration: 460, easing: INOUT, fill: "forwards" }))
      an.push(face.animate([{ transform: "scale(1)" }, { transform: "scale(.27)" }], { duration: 460, easing: INOUT, fill: "forwards" }))
    })
    // Last 120 ms of the shrink: mascot fades in on the exact same body while the field and face fade out.
    at(1390, () => {
      if (w) an.push(w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "linear", fill: "forwards" }))
      an.push(field.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "linear", fill: "forwards" }))
      an.push(face.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "linear", fill: "forwards" }))
    })
    at(1512, () => {
      if (w) w.style.opacity = "1"
      const sq = w ? w.querySelector(".pm-tom-sq") : null
      if (sq) an.push(sq.animate([{ transform: "scale(1,1)" }, { transform: "scale(1.22,.8)", offset: 0.35 }, { transform: "scale(.94,1.08)", offset: 0.7 }, { transform: "scale(1,1)" }], { duration: 520, easing: OUT }))
    })
    at(2300, () => setPhase("flow"))
    return () => {
      ts.forEach(window.clearTimeout)
      an.forEach((a) => a.cancel())
    }
  }, [run])

  React.useEffect(() => {
    const mv = (e: PointerEvent) => {
      if (performance.now() < lock.current) return
      const m = mascotEl.current
      if (!m) return
      const r = m.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / 140) / d
      m.style.setProperty("--pm-px", String(dx * k))
      m.style.setProperty("--pm-py", String(dy * k))
    }
    window.addEventListener("pointermove", mv, { passive: true })
    return () => window.removeEventListener("pointermove", mv)
  }, [])

  React.useEffect(
    () => () => {
      timers.current.forEach(window.clearTimeout)
      if (moveAnim.current) moveAnim.current.cancel()
    },
    [],
  )

  // Poses that belong to a screen.
  React.useEffect(() => {
    if (phase !== "flow") return
    if (scr === 1) poseFor("wave", 1700)
    else if (scr === 5) poseFor("cheer", 1200)
    else setPose("idle")
  }, [scr, phase])

  React.useEffect(() => {
    if (focusNext.current) {
      focusNext.current = false
      if (scrRef.current) scrRef.current.focus({ preventScroll: true })
    }
  }, [scr])

  const go = (to: number) => {
    if (busy.current || phase !== "flow" || to < 1 || to > 5) return
    busy.current = true
    const d = to > scr ? 1 : -1
    const out = rm ? 150 : 200
    setDir(d)
    setLeaving(true)
    travel(SPOTS[to], d, 560, 40)
    later(() => {
      focusNext.current = true
      setScr(to)
      setLeaving(false)
    }, out)
    later(() => {
      busy.current = false
    }, out + 120)
  }

  const openPomo = () => {
    if (busy.current || phase !== "flow") return
    busy.current = true
    if (props.onDone) props.onDone({ helps: helps.slice(), nudges, tone })
    setPose("idle")
    setPhase("exit")
    travel(HOME, 0, 640, 120)
    later(() => {
      setPhase("home")
      busy.current = false
    }, rm ? 160 : 320)
  }

  const restart = () => {
    busy.current = false
    timers.current.forEach(window.clearTimeout)
    timers.current = []
    setScr(1)
    setLeaving(false)
    setHelps([])
    setNudges(true)
    setTone("calm")
    setPose("idle")
    setPhase("splash")
    setRun(run + 1)
  }

  const toggle = (id: string, i: number, next: boolean) => {
    setHelps(next ? helps.concat(id) : helps.filter((h) => h !== id))
    look(rowRefs.current[i])
    if (next) hop()
  }
  const pick = (id: string) => {
    setTone(id)
    if (id === "chirpy") poseFor("cheer", 900)
    else if (id === "brief") setPose("think")
    else setPose("idle")
  }
  const onOptKey = (e: React.KeyboardEvent, i: number) => {
    const k = e.key
    if (k === "Enter" || k === " ") {
      e.preventDefault()
      pick(TONES[i].id)
      return
    }
    const step = k === "ArrowDown" || k === "ArrowRight" ? 1 : k === "ArrowUp" || k === "ArrowLeft" ? -1 : 0
    if (!step) return
    e.preventDefault()
    const n = (i + step + TONES.length) % TONES.length
    pick(TONES[n].id)
    const el = optRefs.current[n]
    if (el) el.focus()
  }
  const nudgeYes = () => {
    if (busy.current) return
    busy.current = true
    setNudges(true)
    poseFor("cheer", 800)
    later(() => {
      busy.current = false
      go(4)
    }, 800)
  }
  const nudgeNo = () => {
    setNudges(false)
    go(4)
  }

  const android = platform === "android"
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && phase === "flow" && scr > 1) {
      e.preventDefault()
      go(scr - 1)
    }
  }
  const b1 = bodyOf(SPOTS[1])
  const toneName = TONES.filter((t) => t.id === tone)[0].name
  const screenProps = {
    className: "pmo-scr",
    "data-out": leaving ? "true" : "false",
    tabIndex: -1,
    ref: scrRef,
    style: { ["--pt" as string]: PT[scr] + "px", ["--d" as string]: dir } as React.CSSProperties,
  }

  let body = null as React.ReactNode
  if (scr === 1) {
    body = (
      <div key="s1" {...screenProps}>
        <Row i={0}>
          <h1 className="pm-h pmo-hd pmo-mid">Hi, I'm Pomo.</h1>
        </Row>
        <Row i={1}>
          <p className="pm-b pm-soft pmo-sub pmo-mid">I keep your day in order so you don't have to.</p>
        </Row>
        <div className="pmo-sp" />
        <Row i={2}>
          <PomoInkButton onClick={() => go(2)}>Let's set you up</PomoInkButton>
        </Row>
      </div>
    )
  } else if (scr === 2) {
    body = (
      <div key="s2" {...screenProps}>
        <Row i={0} className="pmo-head">
          <h2 className="pm-h">What should I look after?</h2>
        </Row>
        <div className="pmo-list">
          {HELPS.map((h, i) => (
            <Row i={i + 1} key={h.id}>
              <div ref={(n) => { rowRefs.current[i] = n }}>
                <PomoCheck checked={helps.indexOf(h.id) >= 0} onChange={(v) => toggle(h.id, i, v)} icon={h.icon}>
                  {h.label}
                </PomoCheck>
              </div>
            </Row>
          ))}
        </div>
        <div className="pmo-sp" />
        <Row i={6}>
          <div className="pm-s pm-soft pmo-picked">{helps.length ? <><PomoRoll value={String(helps.length)} /> picked</> : "Pick at least one"}</div>
          <PomoInkButton disabled={helps.length === 0} onClick={() => go(3)}>Continue</PomoInkButton>
        </Row>
      </div>
    )
  } else if (scr === 3) {
    body = (
      <div key="s3" {...screenProps}>
        <Row i={0}>
          <h2 className="pm-h pmo-hd">Can I nudge you?</h2>
        </Row>
        <Row i={1}>
          <p className="pm-b pm-soft pmo-sub">Ten minutes before each thing. Never at night.</p>
        </Row>
        <div className="pmo-sp" />
        <div className="pmo-foot">
          <Row i={2}>
            <PomoInkButton onClick={nudgeYes}>Yes, nudge me</PomoInkButton>
          </Row>
          <Row i={3}>
            <PomoInkButton tone="quiet" onClick={nudgeNo}>Not now</PomoInkButton>
          </Row>
        </div>
      </div>
    )
  } else if (scr === 4) {
    body = (
      <div key="s4" {...screenProps}>
        <Row i={0} className="pmo-head">
          <h2 className="pm-h">How should I sound?</h2>
        </Row>
        <div className="pmo-list" role="radiogroup" aria-label="How Pomo sounds" style={{ gap: 10 }}>
          {TONES.map((t, i) => (
            <Row i={i + 1} key={t.id}>
              <div
                ref={(n) => { optRefs.current[i] = n }}
                className="pmo-opt"
                role="radio"
                aria-checked={tone === t.id}
                tabIndex={tone === t.id ? 0 : -1}
                onClick={() => pick(t.id)}
                onKeyDown={(e) => onOptKey(e, i)}
              >
                <div className="pmo-opt-h pm-s">
                  {t.name}
                  <i><PomoIcon name="check" size={14} style={{ strokeWidth: 2.4 }} /></i>
                </div>
                <PomoBubble>{t.line}</PomoBubble>
              </div>
            </Row>
          ))}
        </div>
        <div className="pmo-sp" />
        <Row i={4}>
          <PomoInkButton onClick={() => go(5)}>Sounds good</PomoInkButton>
        </Row>
      </div>
    )
  } else {
    const picked = HELPS.filter((h) => helps.indexOf(h.id) >= 0)
    body = (
      <div key="s5" {...screenProps}>
        <Row i={0}>
          <h2 className="pm-h pmo-hd">
            All set, <PomoUnderline draw>{name}</PomoUnderline>.
          </h2>
        </Row>
        <Row i={1} style={{ marginTop: 26 }}>
          <div className="pm-card">
            <div className="pm-shelf">
              <div className="pm-s pm-soft">I'll look after</div>
              <div className="pmo-chips">
                {picked.map((h, i) => (
                  <Row i={2 + i} key={h.id} className="pm-chip">
                    <PomoIcon name={h.icon} size={18} />
                    {h.label}
                  </Row>
                ))}
                <Row i={2 + picked.length} className="pm-chip">
                  <PomoIcon name="bell" size={18} />
                  {nudges ? "Nudges on" : "No nudges"}
                </Row>
                <Row i={3 + picked.length} className="pm-chip">
                  <PomoIcon name="chat" size={18} />
                  {toneName} voice
                </Row>
              </div>
            </div>
          </div>
        </Row>
        <div className="pmo-sp" />
        <Row i={3}>
          <PomoInkButton onClick={openPomo}>Open Pomo</PomoInkButton>
        </Row>
      </div>
    )
  }

  return (
    <PomoRoot className="pmo" style={{ height, background: "color-mix(in srgb, var(--pm-paper) 88%, var(--pm-ink))" }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div onKeyDown={onKey}>
        <PomoPhone platform={platform} height={height}>
          {phase === "flow" || phase === "exit" ? (
            <div className="pmo-flow" data-gone={phase === "exit" ? "true" : "false"}>
              <div className="pmo-washw">
                <div className="pmo-wash" data-on={scr === 1 && !leaving ? "true" : "false"} />
              </div>
              <div className="pmo-back" data-on={scr > 1 && phase === "flow" ? "true" : "false"}>
                {android ? (
                  <button type="button" className="pmo-bk" aria-label="Back" tabIndex={scr > 1 ? 0 : -1} onClick={() => go(scr - 1)}>
                    <PomoIcon name="back" />
                  </button>
                ) : (
                  <PomoRound icon="back" label="Back" onClick={() => go(scr - 1)} />
                )}
              </div>
              <div className="pmo-dots pmo-r" role="img" aria-label={"Step " + scr + " of 5"}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <i key={i} style={{ left: (i - 2) * 22 - 4 }} />
                ))}
                <b style={{ transform: "translateX(" + (scr - 1) * 22 + "px)" }}>
                  <u key={scr} />
                </b>
              </div>
              {body}
            </div>
          ) : null}
          {phase === "exit" || phase === "home" ? (
            <div className="pmo-home">
              <p className="pm-h pmo-q pmo-r" style={{ ["--i" as string]: 0 } as React.CSSProperties}>
                So, what's on your plate <PomoUnderline draw>today</PomoUnderline>?
              </p>
              <Row i={1} className="pmo-comp">
                <PomoComposer />
              </Row>
              {phase === "home" ? (
                <Row i={2}>
                  <button type="button" className="pm-s pmo-replay" onClick={restart}>Replay</button>
                </Row>
              ) : null}
            </div>
          ) : null}
          {phase === "splash" && !rm ? (
            <>
              <div ref={fieldRef} className="pmo-field" style={{ clipPath: "circle(1000px at " + b1.x + "px " + b1.y + "px)" }} />
              <div ref={faceRef} className="pmo-face" style={{ left: b1.x, top: b1.y - 5.5 }}>
                <i />
                <i />
                <b />
              </div>
            </>
          ) : null}
          <div ref={wrapRef} className="pmo-mascot">
            <Pomo size={BASE} pose={pose} follow={false} prop={scr === 3 && phase === "flow" ? "bell" : undefined} elRef={mascotEl} />
          </div>
        </PomoPhone>
      </div>
    </PomoRoot>
  )
}

export default PomoOnboarding
