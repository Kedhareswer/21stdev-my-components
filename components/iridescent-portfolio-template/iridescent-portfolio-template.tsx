"use client"

import * as React from "react"
import { flushSync } from "react-dom"

// One body of liquid film carries the whole site. It pours into the letters of the name, then turns straight
// into whatever comes next, on scroll or on a page change: a picture, a word, a sheet with a word cut out.

export type IridescentProject = {
  id: string
  title: string
  client: string
  year: string
  role: string
  line: string
  body: string
  more: string
  image: string
  imageAlt: string
  second: string
  secondAlt: string
}
export type IridescentService = { title: string; word: string; line: string }
export type IridescentFact = { word: string; title: string; line: string }
export type IridescentLink = { label: string; href: string }

export type IridescentPortfolioTemplateProps = {
  /** A definite length. Never a percentage: an installed page has no height chain to resolve it against. */
  height?: string
  /** Up to eight letters, A to Z. They are drawn in film as the headline. */
  name?: string
  fullName?: string
  line?: string
  cta?: string
  email?: string
  projects?: IridescentProject[]
  services?: IridescentService[]
  about?: IridescentFact[]
  links?: IridescentLink[]
  className?: string
}

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500&family=Marcellus&display=swap"
const ART = "https://kedhar-components.pages.dev/iridescent-portfolio-template/"
const EMAIL = "kedhareswer.12110626@gmail.com"

const work = (n: number, line: string, body: string, more: string, imageAlt: string, secondAlt: string): IridescentProject => ({
  id: "project-" + n,
  title: "Project 0" + n,
  client: "Client " + (((n - 1) % 3) + 1),
  year: "2026",
  role: "Design and build",
  line, body, more, imageAlt, secondAlt,
  image: ART + "project-0" + n + ".webp",
  second: ART + "project-0" + n + "-b.webp",
})
const PROJECTS = [
  work(1, "A pool full of floats that drift apart when you push one.", "The water is the interface. Drag a float across it and the others rock out of the way, then settle back to sunbathing.", "Drop the diver in and the splash is worked out live, so no two look the same.", "An otter and a bear asleep on pool floats, seen from above", "A penguin diving into the pool beside a small frog"),
  work(2, "One small lamp on a cliff above the clouds.", "A quiet opening for people who work late. The hut and the cliff stay put while the cloud sea moves below them.", "Without the cliff in front, the sky still holds the page on its own. That was the test it had to pass.", "A person reading by lamplight on a grassy cliff above the clouds", "Night clouds lit from the horizon"),
  work(3, "A wall of painted frames you can pull off and throw.", "Every frame hangs from a string with real weight. Pull one down, let go, and it swings back or falls to the pile.", "The paintings share one evening sky, so the wall reads as a single picture from a distance.", "A steam train crossing a viaduct above violet clouds", "A comet falling over mountains and a still lake"),
  work(4, "A coastline built from small tiles that turn as you cross them.", "The view is cut into a grid. Move over it and the tiles flip in a wave, each one catching the light on the way round.", "It starts with the trees and ends at the columns, so there is a reason to cross the whole page.", "Columns beside a calm blue bay at sunset", "A pine tree and a statue on a terrace above the sea"),
  work(5, "A lookbook that opens like a folder on a desk.", "Frosted covers, a clip and loose paper edges. You leaf through it the way you would with the real thing in your hands.", "Closed, it is one frosted cover and a clip. The looks stay inside until you open it.", "An open teal folder with four portrait prints laid across it", "The same folder closed, a frosted cover held by a clip"),
  work(6, "A product page that sinks underwater as you scroll.", "The bottle starts on a dry shelf. Scroll and the water rises around it, and the light changes with the depth.", "The dropper comes out last, once there is something in the bottle worth looking at.", "A green glass bottle on a stone shelf under rippling light", "A glass dropper against a pink wall"),
]
const SERVICES: IridescentService[] = [
  { title: "Design", word: "UI", line: "Screens drawn around the one thing people came to do." },
  { title: "Motion", word: "FX", line: "Movement that shows where you are and what just changed." },
  { title: "Build", word: "DEV", line: "React, TypeScript and shaders, written to be handed over." },
]
const ABOUT: IridescentFact[] = [
  { word: "WHO", title: "I'm Kedhareswer, a design engineer", line: "I draw the interface and write the code that moves it, so nothing gets lost between the two." },
  { word: "HOW", title: "I start with something you can press", line: "A rough version in the browser comes first. We push it around together, then I finish the parts that felt right." },
  { word: "NOW", title: "I'm making components in the open", line: "Most of what I learn ends up on 21st.dev, where you can take it apart and use it." },
]
const LINKS: IridescentLink[] = [
  { label: "GitHub", href: "https://github.com/Kedhareswer" },
  { label: "21st.dev", href: "https://21st.dev/@kedhareswer" },
]

// #region logic
const GAP = 0.55
/** Every capital on a 5 by 5 cell: boxes as x0 y0 x1 y1, quarter rings as r cx cy radius corner. */
const LETTERS: { [k: string]: string } = {
  A: "r 2.5 2.5 2.5 0|2.5 0 5 1.25|3.75 1 5 5|0 2.5 1.25 5|1 2.55 4 3.65",
  B: "0 0 1.25 5|1 0 5 1.25|3.75 1 5 2.5|1 1.875 3.2 3.125|r 3.1 3.1 1.9 2|r 3.1 3.775 1.9 1|1 3.75 3.1 5",
  C: "r 2.5 2.5 2.5 0|r 2.5 2.5 2.5 3|2.5 0 5 1.25|2.5 3.75 5 5",
  D: "0 0 1.25 5|1 0 2.5 1.25|1 3.75 2.5 5|r 2.5 2.5 2.5 1|r 2.5 2.5 2.5 2",
  E: "r 2.5 2.5 2.5 0|2.5 0 5 1.25|0 2.5 1.25 5|1 1.875 5 3.125|1 3.75 5 5",
  F: "r 2.5 2.5 2.5 0|2.5 0 5 1.25|0 2.5 1.25 5|1 1.875 5 3.125",
  G: "r 2.5 2.5 2.5 0|r 2.5 2.5 2.5 3|2.5 0 5 1.25|2.5 3.75 5 5|3.75 2 5 5|2.6 2 4 3.1",
  H: "0 0 1.25 5|1 1.875 4 3.125|3.75 0 5 5",
  I: "0 0 1.25 5",
  J: "3.75 0 5 2.5|r 2.5 2.5 2.5 2|r 2.5 2.5 2.5 3",
  K: "0 0 1.25 5|1 1.875 1.9 3.125|r 1.875 0 3.125 2|r 1.875 5 3.125 1",
  L: "0 0 1.25 2.5|r 2.5 2.5 2.5 3|2.5 3.75 5 5",
  M: "r 2.5 2.5 2.5 0|2.5 0 5 1.25|0 2.5 1.25 5|1.95 1 3.05 5|3.75 1 5 5",
  N: "0 0 1.25 5|1 0 2.5 1.25|r 2.5 2.5 2.5 1|3.75 2.5 5 5",
  O: "r 2.5 2.5 2.5 0|r 2.5 2.5 2.5 1|r 2.5 2.5 2.5 2|r 2.5 2.5 2.5 3",
  P: "0 0 1.25 5|1 0 3.2 1.25|1 2.45 3.2 3.7|r 3.15 1.85 1.85 1|r 3.15 1.85 1.85 2",
  Q: "r 2.5 2.5 2.5 0|r 2.5 2.5 2.5 1|r 2.5 2.5 2.5 3|2.5 3.75 5 5|3.75 2.5 5 5",
  R: "0 0 1.25 5|1 0 3.5 1.25|1 1.875 3.5 3.125|r 3.4375 1.5625 1.5625 1|r 3.4375 1.5625 1.5625 2|r 1.875 5 3.125 1",
  S: "r 1.5625 1.5625 1.5625 0|r 1.5625 1.5625 1.5625 3|1.5625 0 5 1.25|1.5625 1.875 3.4375 3.125|r 3.4375 3.4375 1.5625 1|r 3.4375 3.4375 1.5625 2|0 3.75 3.4375 5",
  T: "0 0 5 1.25|1.875 1 3.125 5",
  U: "0 0 1.25 2.5|r 2.5 2.5 2.5 3|2.5 3.75 5 5|3.75 0 5 4",
  V: "0 0 1.25 2.5|r 2.5 2.5 2.5 3|r 2.5 2.5 2.5 2|3.75 0 5 2.5",
  W: "0 0 1.25 2.5|r 2.5 2.5 2.5 3|2.5 3.75 5 5|1.95 0 3.05 4|3.75 0 5 4",
  X: "r 2.5 0.625 2.5 2|r 2.5 0.625 2.5 3|r 2.5 4.375 2.5 0|r 2.5 4.375 2.5 1|0 0 1.25 .7|3.75 0 5 .7|0 4.3 1.25 5|3.75 4.3 5 5",
  Y: "r 2.5 0.625 2.5 2|r 2.5 0.625 2.5 3|0 0 1.25 .7|3.75 0 5 .7|1.875 2 3.125 5",
  Z: "0 0 3.4375 1.25|r 3.4375 1.5625 1.5625 1|r 3.4375 1.5625 1.5625 2|1.5625 1.875 3.4375 3.125|r 1.5625 3.4375 1.5625 0|r 1.5625 3.4375 1.5625 3|1.5625 3.75 5 5",
}
/** Break a word into rows: spaces win, short words stay whole, long ones stack so they fill a square or a phone. A band is wide, so it keeps one row. */
function rowsOf(word: string, tall: boolean, band = false): string[] {
  const clean = word.toUpperCase().replace(/[^A-Z ]/g, "").trim()
  if (clean.includes(" ")) return clean.split(/ +/)
  const rows = clean.length <= 4 || (band && !tall) ? 1 : tall && !band ? Math.ceil(clean.length / 2) : 2
  const per = Math.ceil(clean.length / rows)
  const out = [] as string[]
  for (let i = 0; i < clean.length; i += per) out.push(clean.slice(i, i + per))
  return out.length ? out : ["K"]
}
/** Every stroke of the rows as four numbers: a box, or a quarter ring when the last one is negative. */
function strokes(rows: string[]): { prims: number[][]; w: number; h: number } {
  const prims = [] as number[][]
  let w = 0
  rows.forEach((row, j) => {
    let x = 0
    const y = j * (5 + GAP)
    for (const ch of row) {
      const g = LETTERS[ch]
      if (!g) continue
      for (const s of g.split("|")) {
        const ring = s[0] === "r"
        const n = (ring ? s.slice(2) : s).split(" ").map(Number)
        prims.push(ring ? [n[0] + x, n[1] + y, n[2], -(1 + n[3])] : [n[0] + x, n[1] + y, n[2] + x, n[3] + y])
      }
      x += (ch === "I" ? 1.25 : 5) + GAP
    }
    w = Math.max(w, x - GAP)
  })
  return { prims, w, h: rows.length * (5 + GAP) - GAP }
}
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
const easeIO = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
/** How far a shape has gone between two stops: it moves the whole way, and only rests close to each end. */
const passage = (f: number) => { const k = clamp((f - 0.03) / 0.94); return k * k * (3 - 2 * k) }
/** One box on its way to another. The sides facing the way it travels go first, so it stretches like something wet. */
function carry(a: number[], b: number[], k: number): number[] {
  const out = [0, 0, 0, 0]
  for (const x of [0, 1]) {
    const go = b[x] - a[x]
    const e = Math.abs(go) < 1 ? 0 : 0.15 * Math.sin(Math.PI * k) * Math.sign(go)
    const lo = mix(a[x] - a[x + 2], b[x] - b[x + 2], clamp(k - e))
    const hi = mix(a[x] + a[x + 2], b[x] + b[x + 2], clamp(k + e))
    out[x] = (lo + hi) / 2
    out[x + 2] = Math.max(6, (hi - lo) / 2)
  }
  return out
}
/** Which letters of one heading become which letters of the next: the longest run they share, in order. */
function pair(a: string, b: string): number[][] {
  const n = a.length, m = b.length
  const t = [] as number[][]
  for (let i = n; i >= 0; i--) {
    t[i] = []
    for (let j = m; j >= 0; j--) t[i][j] = i === n || j === m ? 0 : a[i] === b[j] ? 1 + t[i + 1][j + 1] : Math.max(t[i + 1][j], t[i][j + 1])
  }
  const out = [] as number[][]
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] === b[j]) out.push([i++, j++])
    else if (t[i + 1][j] >= t[i][j + 1]) i++
    else j++
  }
  // a few stray letters flying alone look like a mistake
  return out.length * 2 >= Math.max(n, m) ? out : []
}
/** The stop a scroll should come to rest on: onwards the way it was going, unless it hardly left. */
function rest(goal: number, way: number): number {
  const f = goal - Math.floor(goal)
  if (f < 0.04 || f > 0.96) return Math.round(goal)
  return way >= 0 ? Math.ceil(goal) : Math.floor(goal)
}
/** The page an address or a history entry names, or home when it names nothing here. */
function routeFrom(x: unknown, ids: string[]): string {
  return typeof x === "string" && (x === "work" || x === "about" || x === "contact" || ids.includes(x)) ? x : "home"
}
/** A letter to the inbox, filled in from the form. */
function letter(email: string, from: string, text: string): string {
  const who = from.trim()
  return "mailto:" + email + "?subject=" + encodeURIComponent(who ? "A project for " + who : "A project") + "&body=" + encodeURIComponent(text.trim())
}
// #endregion

// ---------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------
const VS = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 o;
`
// distance to a word, in letter units
const FS_SDF = HEAD + `uniform vec4 uP[96];uniform int uN;uniform vec2 uHalf,uSize;
float bx(vec2 p,vec4 b){vec2 c=(b.xy+b.zw)*.5,h=(b.zw-b.xy)*.5;vec2 q=abs(p-c)-h;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float rg(vec2 p,vec4 b){int q=int(-b.w-.5);vec2 s=q==0?vec2(-1,-1):q==1?vec2(1,-1):q==2?vec2(1,1):vec2(-1,1);
 vec2 l=(p-b.xy)*s;float w=.625,r=b.z-w;if(l.x>=0.&&l.y>=0.)return abs(length(l)-r)-w;
 return min(seg(l,vec2(r-w,0.),vec2(r+w,0.)),seg(l,vec2(0.,r-w),vec2(0.,r+w)));}
void main(){vec2 p=(gl_FragCoord.xy/uSize*2.-1.)*uHalf;p+=uHalf-2.;float d=1e3;
 for(int i=0;i<uN;i++){vec4 b=uP[i];d=min(d,b.w<0.?rg(p,b):bx(p,b));}o=vec4(d,0.,0.,1.);}`
const NOISE = `
uniform sampler2D uGrit;
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);vec4 c=texelFetch(uGrit,ivec2(i)&255,0);c.xy=mix(c.xz,c.yw,f.x);return mix(c.x,c.y,f.y);}
const mat2 R=mat2(.8,.6,-.6,.8);
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=R*p*2.03+7.1;a*=.5;}return s;}
float f2(vec2 p){return .6*vn(p)+.4*vn(R*p*2.1+3.7);}`
// the push of a hand: xy how far the film has been dragged, zw how fast it is still going
const FS_SIM = HEAD + `uniform sampler2D uS;uniform vec2 uSize,uAsp;uniform float uDt;uniform vec4 uSeg;uniform vec2 uV;
void main(){vec2 u=gl_FragCoord.xy/uSize;vec4 c=texture(uS,u);vec4 b=texture(uS,u-c.zw*uDt/uAsp);
 vec2 p=u*uAsp;vec2 a=uSeg.xy,d=uSeg.zw-a;float t=clamp(dot(p-a,d)/max(dot(d,d),1e-6),0.,1.);float g=exp(-dot(p-a-d*t,p-a-d*t)/.011);
 vec2 v=b.zw*exp(-uDt*1.7)+uV*g;v*=min(1.,1.6/max(length(v),1e-4));
 // where the drag has folded the film over itself, let it flow level again before it tears
 vec2 q=u-c.zw*uDt/uAsp,e=1./uSize;vec2 l=texture(uS,q-vec2(e.x,0.)).xy,r=texture(uS,q+vec2(e.x,0.)).xy,m=texture(uS,q-vec2(0.,e.y)).xy,n=texture(uS,q+vec2(0.,e.y)).xy;
 float fold=max(length(r-l),length(n-m))/(2.*e.y);
 b.xy=mix(b.xy,(l+r+m+n)*.25,1.-exp(-uDt*(5.+90.*smoothstep(.35,1.1,fold))));
 vec2 k=b.xy*exp(-uDt*.3)-v*uDt;k*=min(1.,.9/max(length(k),1e-4));o=vec4(k,v);}`
// the film itself: r where it is in the colour cycle, g light and dark folds, ba slope
const FS_FILM = HEAD + NOISE + `uniform sampler2D uS;uniform vec2 uSize,uAsp;uniform float uT;
// the push is kept on a small grid: read it along a curve, so a steep fold never shows the cells
vec2 push(vec2 u){vec2 z=vec2(textureSize(uS,0)),x=u*z-.5,i=floor(x),f=x-i,g=1.-f;
 vec2 w0=g*g*g/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3;
 vec2 s0=w0+w1,s1=w2+w3,p0=(i-.5+w1/s0)/z,p1=(i+1.5+w3/s1)/z;
 return (texture(uS,p0).xy*s0.x+texture(uS,vec2(p1.x,p0.y)).xy*s1.x)*s0.y+(texture(uS,vec2(p0.x,p1.y)).xy*s0.x+texture(uS,p1).xy*s1.x)*s1.y;}
void main(){vec2 u=gl_FragCoord.xy/uSize;vec2 p=(u-.5)*uAsp+vec2(.8,.5)+push(u);float t=uT;
 vec2 q=p*1.35+vec2(0.,t*.018);
 vec2 a=vec2(f2(q*1.2+vec2(t*.031,1.7)),f2(q*1.2+vec2(5.2,-t*.027)))-.5;
 vec2 r=q+a*2.3;
 vec2 b=vec2(fb(r*1.25+vec2(8.3,t*.022)),fb(r*1.25+vec2(-t*.02,2.8)))-.5;
 vec2 s=r+b*1.9;
 float c=fb(s*vec2(1.1,.75)+3.);
 float e=fb(s*vec2(3.4,1.1)+11.);
 float ph=c*3.6+b.x*1.5+p.y*.18+t*.012;
 float fold=(.42+.58*smoothstep(.28,.6,c+.4*(e-.5)))*(.62+.5*smoothstep(.3,.7,e));
 float lx=s.x*2.6+e*1.4,ln=abs(fract(lx)-.5)*2.;
 // a bright thread, left out where it would be thinner than a pixel and break into beads
 fold+=.34*pow(ln,18.)*(1.-smoothstep(.008,.02,max(length(dFdx(s)),length(dFdy(s)))*2.6));
 o=vec4(ph,fold,b);}`
const GRIT = `
uniform sampler2D uGrit;float vt(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(uGrit,(i+f+.5)/256.).r;}`
const PAL = `
vec3 pal(float x){x=fract(x)*7.;
 const vec3 c0=vec3(.13,.07,.62),c1=vec3(.10,.36,1.),c2=vec3(.06,.82,.98),c3=vec3(.52,.98,.84),c4=vec3(1.,.91,.60),c5=vec3(1.,.60,.72),c6=vec3(.66,.47,1.);
 float f=fract(x);f=f*f*(3.-2.*f);int i=int(x);
 vec3 a=i==0?c0:i==1?c1:i==2?c2:i==3?c3:i==4?c4:i==5?c5:c6;vec3 b=i==0?c1:i==1?c2:i==2?c3:i==3?c4:i==4?c5:i==5?c6:c0;return mix(a,b,f);}`
// the liquid on its own, at half size: slope, depth and how close each ray came, so the edge can be cut sharp later
const FS_DROP = HEAD + `uniform vec2 uRes,uSize;uniform float uT,uKs;uniform vec4 uBall[18];
float body(vec3 p,out vec3 n){float s=0.;n=vec3(0.);float k=2.6/uKs;p.xy+=vec2(sin(p.y*.021+uT*.21),sin(p.x*.017-uT*.17))*uKs*.32;for(int i=0;i<18;i++){vec4 b=uBall[i];if(b.w<.8)continue;vec3 v=p-b.xyz;float l=length(v);float e=exp(-(l-b.w)*k);s+=e;n+=v/max(l,1e-3)*e;}n=normalize(n+1e-6);return -log(max(s,1e-9))/k;}
void main(){vec2 p=gl_FragCoord.xy/uSize*uRes;p.y=uRes.y-p.y;float z0=0.,z1=1e3;bool near=false;for(int i=0;i<18;i++){vec4 b=uBall[i];if(b.w<.8)continue;float l=length(p-b.xy)-b.w*1.08;
 // where the ray can start, and where nothing is left to hit
 if(l<uKs*1.9+8.){z1=min(z1,b.z-b.w-uKs*.4);}if(l<b.w*.22+8.+uKs*.75){near=true;z0=max(z0,b.z+b.w*1.1+uKs*.75);}}
 o=vec4(0.,0.,0.,40.);if(!near)return;
 vec3 rp=vec3(p,z0),n,bn=vec3(0.,0.,1.);float mn=40.,bz=0.;for(int i=0;i<48;i++){float s=body(rp,n);if(s<mn){mn=s;bn=n;bz=rp.z;}if(s<.35)break;rp.z-=max(s*.88,.5);if(rp.z<z1)break;}
 // distance to the outline, below zero inside it, so the edge can be redrawn sharp at full size
 o=vec4(bn.xy,bz,mn<.35?-26.*max(0.,1.-length(bn.xy)):mn-.35);}`
const FS_SCENE = HEAD + GRIT + PAL + `
uniform vec2 uRes;uniform float uDpr,uT;uniform sampler2D uFilm,uSA,uSB,uPA,uPB,uDrop;
/* box: centre, half px. kind: x 0 word 1 plate 2 word cut out of a sheet, yz px per unit, w corner px. sheet: centre, half px */
uniform vec4 uBA,uBB,uKA,uKB,uQA,uQB;uniform vec2 uHA,uHB,uCov,uAsp,uLod,uSweep;uniform float uKs,uMix,uUni,uOff,uWob,uRim,uLit,uClip,uEdge,uTurn;uniform vec4 uPop[4];float gA,gB;
float word(sampler2D s,vec2 p,vec4 b,vec4 k,vec2 hf){vec2 l=(p-b.xy)/k.yz;vec2 c=clamp(l,-hf+.02,hf-.02);return (texture(s,c/hf*.5+.5).r+length(l-c))*min(k.y,k.z);}
float plate(vec2 p,vec4 b,float r){vec2 q=abs(p-b.xy)-b.zw+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float shp(sampler2D s,vec2 p,vec4 b,vec4 k,vec2 hf,vec4 q){if(k.x<.5)return word(s,p,b,k,hf);if(k.x<1.5)return plate(p,b,k.w);
 vec2 e=vec2(sin(p.y*.017+uT*.5)*6.+sin(p.y*.041-uT*.35)*3.,sin(p.x*.014+uT*.55)*7.+sin(p.x*.037-uT*.4)*3.);return max(-word(s,p,b,k,hf),plate(p+e,q,0.));}
float region(vec2 p){gA=shp(uSA,p,uBA,uKA,uHA,uQA);gB=1e4;float d=gA;
 if(uUni>.5){gB=shp(uSB,p,uBB,uKB,uHB,uQB);d=min(gA,gB);}else if(uMix>.001){float b=shp(uSB,p,uBB,uKB,uHB,uQB);d=mix(gA,b,uMix);}
 d=max(d,uClip-p.y);
 if(uWob>.01)d+=uWob*(vt(p*.012+uT*.35)-.5+.4*(vt(p*.034-uT*.5)-.5));
 d-=uOff;for(int i=0;i<4;i++){vec4 o4=uPop[i];if(o4.z>.5){vec2 v=p-o4.xy;float an=.06*sin(atan(v.y,v.x)*5.+o4.w)*o4.z;d=max(d,o4.z+an-length(v));}}return d;}
vec4 film(vec2 p){return texture(uFilm,vec2(p.x/uRes.x,1.-p.y/uRes.y));}
float gr(vec2 p){vec3 a=fract(vec3(floor(p*uDpr),mod(floor(uT*12.),89.)*7.3).xyz*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec3 coat(vec2 p,vec4 f){float w=vt(p*vec2(.09,.022)+f.ba*22.)*.45+vt(p*vec2(.31,.05)+f.ba*30.)*.33+vt(p*vec2(.83,.045)+f.ba*40.)*.22;
 vec3 c=pal(f.r+.035*(w-.5));float l=.10+.86*f.g+.44*(w-.5)*f.g;float wm=clamp((c.r-c.b)*1.6+.25,0.,1.);c=mix(mix(vec3(.05,.10,.62),vec3(.16,.06,.52),vt(p*.006))*(.22+l*1.5),c*(.25+.75*l),smoothstep(.14+.24*wm,.56+.16*wm,l))+vec3(1.,.95,.86)*pow(max(f.g-.86,0.),1.3)*.9;
 c+=c*pow(w,9.)*1.1;return c;}
/* one side of the film: its picture, bent at the rim, with film still lying where it has not opened yet */
vec3 side(bool sb,vec2 p,vec4 f,vec3 c,float melt){float cv=sb?uCov.y:uCov.x;if(cv>=1.29)return c;
 vec4 b=sb?uBB:uBA;float asp=sb?uAsp.y:uAsp.x;vec2 l=p-b.xy,hh=b.zw;float ed=-plate(p,b,sb?uKB.w:uKA.w);vec2 n=normalize(l/hh+1e-4);
 float bend=exp(-max(ed,0.)/uEdge);vec2 uv=(l+n*bend*-1.8*uEdge+f.ba*(5.+melt))/hh;
 float ba=hh.x/hh.y;uv*=ba>asp?vec2(1.,asp/ba):vec2(ba/asp,1.);uv=uv*.5+.5;
 vec3 im=sb?textureLod(uPB,uv,uLod.y).rgb:textureLod(uPA,uv,uLod.x).rgb;im=mix(im,im*im*(3.-2.*im),.35)*.92+pal(f.r)*bend*.75;
 if(cv<=-.09)return im;
 float n1=f.g*.45+vt(p*.011+f.ba*9.)*.55;float line=exp(-abs(cv-n1)*22.)*smoothstep(-.08,.12,cv);return mix(im+c*line*.6,c,smoothstep(n1-.09,n1+.09,cv));}
vec3 surf(vec2 p,out float cov,out float d){d=region(p);bool sb=gB<gA;cov=clamp(.5-d*uDpr,0.,1.);if(cov<=0.)return vec3(0.);vec4 f=film(p);vec3 c=coat(p,f);
 /* one picture runs out as the next runs in, behind a wet edge */
 float a=0.,g=0.;bool turn=uUni<.5&&uTurn>-.09;
 if(turn){vec2 l=(p-uBA.xy)/uBA.zw;float n1=.2*f.g+.36*vt(p*.008+f.ba*7.)+.44*clamp(.5-.5*dot(l,uSweep),0.,1.);a=smoothstep(n1-.03,n1+.03,uTurn);g=exp(-abs(uTurn-n1)*9.);}
 vec3 x=side(turn?a>.5:sb&&uUni>.5,p,f,c,150.*g);c=mix(x,c,smoothstep(.42,.85,g));
 if(uRim>.001){float e=exp(-abs(d+1.6)*.55);c=mix(c,vec3(1.,.97,.92)*1.15,e*uRim)*(1.-.45*uRim*exp(-abs(d+7.)*.3));}
 return c*cov;}
vec3 env(vec3 n,float ph){
 float rr=length(n.xy);float an=atan(n.y,n.x);
 float wv=.05*sin(an*3.+uT*.3)+.03*sin(an*5.-uT*.2);
 float s1=smoothstep(.055,.0,abs(rr-.80-wv))*(.25+.75*smoothstep(-.35,.8,cos(an+2.3)));
 float s2=smoothstep(.13,.02,abs(rr-.56-wv*1.6))*smoothstep(.1,.95,cos(an+2.15+wv*3.));
 float s3=smoothstep(.10,.01,abs(rr-.68+wv))*smoothstep(.35,1.,cos(an-.75));
 float key=smoothstep(.30,.06,length((n.xy-vec2(-.24,-.36))*vec2(1.,1.55)));
 vec3 c=pal(ph+rr*.55+an*.07);vec3 wh=vec3(1.,.98,.96);
 return mix(c,wh,.55)*s1*1.25+mix(c,wh,.62)*s2*1.35+mix(c,wh,.35)*s3*1.1+mix(c,wh,.8)*key*1.25;}
void main(){vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
 // the liquid bends what is behind it, so look up the film once, at the place this pixel really sees
 vec4 w=texture(uDrop,vec2(p.x/uRes.x,1.-p.y/uRes.y));float ea=smoothstep(.9,-.9,w.w*uDpr);
 vec3 n=vec3(w.xy,sqrt(max(0.,1.-dot(w.xy,w.xy))));float fr=pow(1.-clamp(n.z,0.,1.),2.2);
 vec2 see=p-ea*n.xy*(18.+34.*(clamp(w.z/60.,0.,1.6)+.5))*(.35+fr)*clamp(uKs/48.,.3,1.3);
 float cov,d;vec3 back=surf(see,cov,d);float al=cov;vec3 c=back;float dd=max(d,0.);
 // light the film throws on the dark around it
 if(cov<1.&&dd<420.)c+=pal(film(p).r)*(exp(-dd/26.)*.10+exp(-dd/130.)*.035)*uLit*(1.-cov);
 if(ea>.01){vec4 ff=film(p+n.xy*30.);float lit=exp(-max(dd-40.,0.)/240.);
  vec3 e=env(n,ff.r*.6+.18)*(.10+1.*lit)*uLit;float dark=smoothstep(.0,.55,fr);
  vec3 liq=back*(.92-.72*dark)+e+pal(ff.r+fr*.8)*pow(fr,1.3)*(.12+.5*smoothstep(-.5,.9,dot(normalize(n.xy+1e-4),vec2(-.62,-.78))))*lit+pal(ff.r+.3)*.05*lit;
  liq*=1.-.6*smoothstep(.93,1.,fr);c=mix(c,liq,ea);al=max(al,ea*min(1.,cov+max(liq.r,max(liq.g,liq.b))));}
 c+=(gr(p)-.5)*.035*(.25+al);
 o=vec4(max(c,0.),al);}`
const FS_DOWN = HEAD + `uniform sampler2D uS;uniform vec2 uSize;uniform float uK;void main(){vec2 u=gl_FragCoord.xy/uSize,e=1./uSize*.5;vec3 c=vec3(0.);
 for(int i=0;i<4;i++){vec3 s=texture(uS,u+e*(vec2(i&1,i>>1)*2.-1.)).rgb;c+=uK>.5?s*smoothstep(.45,1.25,max(s.r,max(s.g,s.b))):s;}o=vec4(c*.25,1.);}`
const FS_BLUR = HEAD + `uniform sampler2D uS;uniform vec2 uSize,uD;void main(){vec2 u=gl_FragCoord.xy/uSize,e=uD/uSize;vec3 c=texture(uS,u).rgb*.227;
 c+=(texture(uS,u+e*1.385).rgb+texture(uS,u-e*1.385).rgb)*.316+(texture(uS,u+e*3.231).rgb+texture(uS,u-e*3.231).rgb)*.0702;o=vec4(c,1.);}`
const FS_OUT = HEAD + `uniform sampler2D uS,uB1,uB2;uniform vec2 uSize;uniform float uK;void main(){vec2 u=gl_FragCoord.xy/uSize;vec4 c=texture(uS,u);vec3 b=texture(uB1,u).rgb*.28+texture(uB2,u).rgb*.42;
 vec3 x=c.rgb+b*uK;x=1.-exp(-x*1.42);x=mix(x,x*x*(3.-2.*x),.55);float yl=dot(x,vec3(.3,.55,.15));x=clamp(yl+(x-yl)*1.12,0.,1.);float a=clamp(max(c.a,max(x.r,max(x.g,x.b))*.0),0.,1.);o=vec4(x,a);}`

// ---------------------------------------------------------------------------
// The film
// ---------------------------------------------------------------------------
type Stop = {
  kind: number
  key: string
  cx: number; cy: number; hx: number; hy: number
  u: number; v: number; r: number
  q: number[]
  pic: string
  sx: number; sy: number
  room: number
}
type Shot = {
  A: Stop; B: Stop | null
  mix: number; uni: boolean; turn: number; sweep: number[]
  goal: Stop
  covA: number; covB: number
  balls: Float32Array; ks: number
  off: number; wob: number; rim: number; lit: number; edge: number; clip: number
  pops: Float32Array
  push: number[]
}
type Prog = { p: WebGLProgram; u: { [k: string]: WebGLUniformLocation | null } }
type Tex = { t: WebGLTexture | null; f: WebGLFramebuffer | null; w: number; h: number }
type Pic = { t: WebGLTexture | null; w: number; h: number; k: number }
type Word = Tex & { hf: number[] }

function openFilm(host: HTMLElement): Film | null {
  const cv = document.createElement("canvas")
  cv.setAttribute("aria-hidden", "true")
  const got = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" })
  if (!got) return null
  const gl = got
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null
  host.appendChild(cv)
  const par = gl.getExtension("KHR_parallel_shader_compile")
  // start every compile first and ask about them later, so the loader never freezes on one
  const vs = gl.createShader(gl.VERTEX_SHADER) as WebGLShader
  gl.shaderSource(vs, VS)
  gl.compileShader(vs)
  const src = { sdf: FS_SDF, sim: FS_SIM, film: FS_FILM, drop: FS_DROP, scene: FS_SCENE, down: FS_DOWN, blur: FS_BLUR, out: FS_OUT } as { [k: string]: string }
  const names = Object.keys(src)
  const raw = names.map((n) => {
    const p = gl.createProgram() as WebGLProgram
    const f = gl.createShader(gl.FRAGMENT_SHADER) as WebGLShader
    gl.shaderSource(f, src[n])
    gl.compileShader(f)
    gl.attachShader(p, vs)
    gl.attachShader(p, f)
    gl.linkProgram(p)
    return p
  })
  const P = {} as { [k: string]: Prog }
  let asked = 0
  /** Share of the programs that are ready. -1 when one failed. */
  const poll = () => {
    if (asked === names.length) return 1
    const p = raw[asked]
    if (par && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) return asked / names.length
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return -1
    const u = {} as Prog["u"]
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number
    for (let i = 0; i < n; i++) {
      const a = (gl.getActiveUniform(p, i) as WebGLActiveInfo).name.replace("[0]", "")
      u[a] = gl.getUniformLocation(p, a)
    }
    P[names[asked]] = { p, u }
    asked++
    return asked / names.length
  }
  const params = (min: number) => {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }
  const target = (w: number, h: number, half: boolean): Tex => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE7)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null)
    params(gl.LINEAR)
    const f = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    return { t, f, w, h }
  }
  const drop = (x: Tex) => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f) }
  const tex = (i: number, t: WebGLTexture | null, l: WebGLUniformLocation | null) => {
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.uniform1i(l, i)
  }
  const draw = (x: Tex | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, x ? x.f : null)
    gl.viewport(0, 0, x ? x.w : cv.width, x ? x.h : cv.height)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const use = (n: string) => { gl.useProgram(P[n].p); return P[n].u }

  // one table of random greys, each with its right, lower and diagonal neighbour, stands in for noise worked out again at every pixel
  const speck = (x: number, y: number) => {
    const f = (v: number) => v - Math.floor(v)
    const a = f((((x + 64) & 255) - 64) * 123.34), b = f((((y + 64) & 255) - 64) * 456.21)
    const d = a * (a + 45.32) + b * (b + 45.32)
    return Math.floor(f((a + d) * (b + d)) * 255.99)
  }
  const specks = new Uint8Array(262144)
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) specks.set([speck(x, y), speck(x + 1, y), speck(x, y + 1), speck(x + 1, y + 1)], (y * 256 + x) * 4)
  const grit = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, grit)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, specks)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)

  const words = {} as { [k: string]: Word }
  const word = (key: string): Word => {
    if (words[key]) return words[key]
    const s = strokes(key.split("/"))
    const hf = [s.w / 2 + 2, s.h / 2 + 2]
    const big = Math.min(1536, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number)
    const k = big / Math.max(hf[0], hf[1])
    const x = target(Math.round(hf[0] * k), Math.round(hf[1] * k), true)
    const u = use("sdf")
    const a = new Float32Array(96 * 4)
    s.prims.slice(0, 96).forEach((b, i) => a.set(b, i * 4))
    gl.uniform4fv(u.uP, a)
    gl.uniform1i(u.uN, Math.min(96, s.prims.length))
    gl.uniform2f(u.uHalf, hf[0], hf[1])
    gl.uniform2f(u.uSize, x.w, x.h)
    draw(x)
    words[key] = { ...x, hf }
    return words[key]
  }

  const pics = {} as { [k: string]: Pic }
  let gone = false
  const pic = (url: string): Pic => {
    if (pics[url]) return pics[url]
    const p = { t: null, w: 3, h: 2, k: 0 } as Pic
    pics[url] = p
    if (!url) return p
    const im = new Image()
    im.crossOrigin = "anonymous"
    im.src = url
    im.decode().then(() => createImageBitmap(im)).then((bits) => {
      if (gone) return
      p.t = gl.createTexture()
      gl.activeTexture(gl.TEXTURE7)
      gl.bindTexture(gl.TEXTURE_2D, p.t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bits)
      bits.close()
      gl.generateMipmap(gl.TEXTURE_2D)
      params(gl.LINEAR_MIPMAP_LINEAR)
      p.w = im.naturalWidth
      p.h = im.naturalHeight
    }).catch(() => { /* the film stays closed over a picture that never came */ })
    return p
  }

  let W = 1, H = 1, dpr = 1
  let sims = [] as Tex[]
  let rest = [] as Tex[]
  const resize = (w: number, h: number, q: number) => {
    W = w; H = h; dpr = q
    cv.width = Math.max(2, Math.round(w * q))
    cv.height = Math.max(2, Math.round(h * q))
    rest.forEach(drop)
    const at = (k: number, half = false) => target(Math.max(2, Math.ceil(cv.width / k)), Math.max(2, Math.ceil(cv.height / k)), half)
    rest = [target(Math.max(2, Math.ceil(w / 2)), Math.max(2, Math.ceil(h / 2)), true), at(2, true), at(1), at(4), at(4), at(16), at(16)]
    if (!sims.length) {
      sims = [target(256, 160, true), target(256, 160, true)]
      gl.clearColor(0, 0, 0, 0)
      for (const s of sims) { gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.clear(gl.COLOR_BUFFER_BIT) }
    }
  }
  const frame = (s: Shot, dt: number, t: number) => {
    const [film, wet, scene, b1, b2, b3, b4] = rest
    const asp = W / H
    let u = use("sim")
    if (dt > 0) {
      tex(0, sims[0].t, u.uS)
      gl.uniform2f(u.uSize, sims[1].w, sims[1].h)
      gl.uniform2f(u.uAsp, asp, 1)
      gl.uniform1f(u.uDt, dt)
      gl.uniform4f(u.uSeg, s.push[0] / H, 1 - s.push[1] / H, s.push[2] / H, 1 - s.push[3] / H)
      gl.uniform2f(u.uV, s.push[4], -s.push[5])
      draw(sims[1])
      sims.reverse()
    }
    u = use("film")
    tex(0, sims[0].t, u.uS)
    tex(6, grit, u.uGrit)
    gl.uniform2f(u.uSize, film.w, film.h)
    // the pattern keeps its size on a phone: a narrow view is a narrow window onto the same sheet
    const zoom = clamp(H / 900, 0.55, 1.25)
    gl.uniform2f(u.uAsp, asp * zoom, zoom)
    gl.uniform1f(u.uT, t + 95)
    draw(film)

    // the liquid only costs the patch of view it covers
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
    for (let i = 0; i < 72; i += 4) {
      const g = s.balls[i + 3] * 1.3 + 8 + s.ks * 0.75
      if (s.balls[i + 3] < 0.8) continue
      x0 = Math.min(x0, s.balls[i] - g); x1 = Math.max(x1, s.balls[i] + g)
      y0 = Math.min(y0, s.balls[i + 1] - g); y1 = Math.max(y1, s.balls[i + 1] + g)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, wet.f)
    gl.clearColor(0, 0, 0, 40)
    gl.clear(gl.COLOR_BUFFER_BIT)
    x0 = clamp(x0, 0, W); x1 = clamp(x1, 0, W); y0 = clamp(y0, 0, H); y1 = clamp(y1, 0, H)
    if (x1 > x0 && y1 > y0) {
      u = use("drop")
      gl.uniform2f(u.uRes, W, H)
      gl.uniform2f(u.uSize, wet.w, wet.h)
      gl.uniform1f(u.uT, t)
      gl.uniform1f(u.uKs, s.ks)
      gl.uniform4fv(u.uBall, s.balls)
      const kx = wet.w / W, ky = wet.h / H
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(Math.floor(x0 * kx), Math.floor((H - y1) * ky), Math.ceil((x1 - x0) * kx) + 1, Math.ceil((y1 - y0) * ky) + 1)
      draw(wet)
      gl.disable(gl.SCISSOR_TEST)
    }

    u = use("scene")
    const A = s.A
    const B = s.B || s.A
    const wa = word(A.kind === 1 ? "I" : A.key)
    const wb = word(B.kind === 1 ? "I" : B.key)
    const pa = pic(A.pic)
    const pb = pic(B.pic)
    gl.useProgram(P.scene.p)
    tex(0, film.t, u.uFilm)
    tex(1, wa.t, u.uSA)
    tex(2, wb.t, u.uSB)
    tex(3, pa.t, u.uPA)
    tex(4, pb.t, u.uPB)
    tex(5, wet.t, u.uDrop)
    tex(6, grit, u.uGrit)
    gl.uniform2f(u.uRes, W, H)
    gl.uniform1f(u.uDpr, dpr)
    gl.uniform1f(u.uT, t)
    gl.uniform4f(u.uBA, A.cx, A.cy, A.hx, A.hy)
    gl.uniform4f(u.uBB, B.cx, B.cy, B.hx, B.hy)
    gl.uniform4f(u.uKA, A.kind, A.u, A.v, A.r)
    gl.uniform4f(u.uKB, B.kind, B.u, B.v, B.r)
    gl.uniform4f(u.uQA, A.q[0], A.q[1], A.q[2], A.q[3])
    gl.uniform4f(u.uQB, B.q[0], B.q[1], B.q[2], B.q[3])
    gl.uniform2f(u.uHA, wa.hf[0], wa.hf[1])
    gl.uniform2f(u.uHB, wb.hf[0], wb.hf[1])
    gl.uniform2f(u.uCov, pa.t ? s.covA : 1.3, pb.t ? s.covB : 1.3)
    gl.uniform2f(u.uAsp, pa.w / pa.h, pb.w / pb.h)
    const lod = (p: Pic, x: Stop) => Math.max(0, Math.log2(Math.min(p.w / (x.hx * 2 * dpr), p.h / (x.hy * 2 * dpr))) - 0.2)
    gl.uniform2f(u.uLod, lod(pa, A), lod(pb, B))
    gl.uniform1f(u.uKs, s.ks)
    gl.uniform1f(u.uMix, s.B ? s.mix : 0)
    gl.uniform1f(u.uUni, s.B && s.uni ? 1 : 0)
    gl.uniform1f(u.uOff, s.off)
    gl.uniform1f(u.uTurn, s.B && !s.uni ? s.turn : -0.1)
    gl.uniform2f(u.uSweep, s.sweep[0], s.sweep[1])
    gl.uniform1f(u.uWob, s.wob)
    gl.uniform1f(u.uRim, s.rim)
    gl.uniform1f(u.uLit, s.lit)
    gl.uniform1f(u.uClip, s.clip)
    gl.uniform1f(u.uEdge, s.edge)
    gl.uniform4fv(u.uPop, s.pops)
    draw(scene)

    const down = (a: Tex, b: Tex, k: number) => { const d = use("down"); tex(0, a.t, d.uS); gl.uniform2f(d.uSize, b.w, b.h); gl.uniform1f(d.uK, k); draw(b) }
    const blur = (a: Tex, b: Tex, x: number, y: number) => { const d = use("blur"); tex(0, a.t, d.uS); gl.uniform2f(d.uSize, b.w, b.h); gl.uniform2f(d.uD, x, y); draw(b) }
    down(scene, b1, 1)
    blur(b1, b2, 1, 0)
    blur(b2, b1, 0, 1)
    down(b1, b3, 0)
    blur(b3, b4, 1, 0)
    blur(b4, b3, 0, 1)
    u = use("out")
    tex(0, scene.t, u.uS)
    tex(1, b1.t, u.uB1)
    tex(2, b3.t, u.uB2)
    gl.uniform2f(u.uSize, cv.width, cv.height)
    gl.uniform1f(u.uK, 1)
    draw(null)
  }
  /** What one frame of this really costs, in milliseconds, with the graphics chip made to finish it. */
  const cost = (s: Shot) => {
    const px = new Uint8Array(4)
    let best = 1e3
    for (let i = 0; i < 4; i++) {
      const a = performance.now()
      frame(s, 0, 60)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
      if (i) best = Math.min(best, performance.now() - a)
    }
    return best
  }
  const close = () => {
    gone = true
    cv.remove()
    // letting go of a context that is still compiling freezes the page until it is done, so wait for it out of the way
    const end = () => {
      if (par && !gl.isContextLost() && raw.some((p) => !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR))) window.setTimeout(end, 200)
      else gl.getExtension("WEBGL_lose_context")?.loseContext()
    }
    end()
  }
  const age = (d: number) => { for (const k of Object.keys(pics)) if (pics[k].t) pics[k].k = Math.min(1, pics[k].k + d) }
  return { cv, poll, resize, frame, cost, age, pic, close, lost: () => gl.isContextLost() }
}
type Film = {
  cv: HTMLCanvasElement
  poll: () => number
  resize: (w: number, h: number, q: number) => void
  frame: (s: Shot, dt: number, t: number) => void
  cost: (s: Shot) => number
  age: (d: number) => void
  pic: (url: string) => Pic
  close: () => void
  lost: () => boolean
}

const CSS = `
.ip{--bg:#030305;--ink:#f0edf6;--dim:#a5a0b5;--line:#2b2935;--glow:#ffe7a8;--g:clamp(20px,2.8cqw,52px);--nav:72px;--serif:Marcellus,"Times New Roman",serif;position:relative;overflow:hidden;width:100%;background:var(--bg);color:var(--ink);font:400 17px/1.5 "Hanken Grotesk",system-ui,sans-serif;container-type:size;isolation:isolate;-webkit-font-smoothing:antialiased;text-align:left}
.ip *,.ip *::before,.ip *::after{box-sizing:border-box}
.ip h1,.ip h2,.ip h3,.ip p,.ip ul,.ip dl,.ip dd,.ip dt{margin:0;padding:0;font-weight:400}
.ip ul{list-style:none}
.ip h1,.ip h2,.ip h3{font-family:var(--serif);line-height:1.04;letter-spacing:-.012em;text-wrap:balance}
.ip a{color:inherit;text-decoration:none}
.ip button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer}
.ip :focus{outline:none}
.ip :focus-visible{outline:2px solid var(--glow);outline-offset:5px;border-radius:3px}
.ip h1:focus-visible{outline:none}
.ip-st:not([data-live]) :focus-visible{outline-color:transparent}
.ip-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ip-film{position:absolute;inset:0;z-index:5;pointer-events:none}
.ip-film canvas{position:absolute;inset:0;width:100%;height:100%;display:block;max-width:none}
.ip-scroll{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:auto;scrollbar-width:none;-webkit-tap-highlight-color:transparent}
.ip-scroll::-webkit-scrollbar{display:none}
.ip-scroll[data-wait],.ip-nav[data-wait]{visibility:hidden}
.ip [data-big]{position:relative}
.ip-wd{white-space:nowrap}
.ip-wd,.ip-ch{display:inline-block}
.ip-ghost{pointer-events:none;z-index:4;animation:ip-leave .24s ease-out both}
@keyframes ip-leave{to{opacity:0;transform:translateY(-14px)}}
.ip-hush{visibility:hidden}

.ip-nav{position:absolute;inset:0 0 auto;height:var(--nav);z-index:3;display:flex;align-items:center;justify-content:space-between;padding:0 var(--g);background:var(--bg)}
.ip-nav nav{display:flex;gap:36px}
.ip-brand{font-family:var(--serif);font-size:21px}
.ip-nav a,.ip-menu-b{display:inline-flex;align-items:center;min-height:44px}
.ip-nav nav a[aria-current]{color:var(--glow)}
.ip-menu-b{display:none}
.ip-t{background:linear-gradient(currentColor,currentColor) 0 100%/0 1px no-repeat;transition:background-size .4s cubic-bezier(.2,.7,.2,1);padding-bottom:2px}
a:hover>.ip-t,button:hover>.ip-t,.ip-t[data-on]{background-size:100% 1px}
.ip-go{display:inline-flex;align-items:center;min-height:44px;font-size:18px;color:var(--ink);width:fit-content}
.ip-go .ip-t{background-size:100% 1px;background-image:linear-gradient(var(--dim),var(--dim))}
.ip-go:hover .ip-t{background-image:linear-gradient(var(--glow),var(--glow))}
.ip-go:active{color:var(--glow)}
.ip .ip-cta{display:inline-flex;align-items:center;justify-content:center;min-height:54px;padding:0 30px;background:var(--glow);color:#15110a;font-weight:500;font-size:18px;border-radius:27px 27px 5px 27px;transition:border-radius .35s cubic-bezier(.2,.7,.2,1),scale .2s ease;white-space:nowrap}
.ip .ip-cta:hover{border-radius:5px 27px 27px 27px}
.ip-cta:active{scale:.96}

.ip-key{position:absolute;left:50%;top:50%;translate:-50% -50%;min-height:44px;padding:0 14px;border-radius:22px;background:var(--bg);color:var(--glow);font-size:15px;white-space:nowrap;opacity:0;pointer-events:none}
.ip-key:focus-visible{opacity:1}
.ip[data-wet] *{cursor:grab}
.ip[data-wet=held] *{cursor:grabbing}
/* the stops share one screen, so until they are first arranged only the first one shows */
.ip:not([data-set]) [data-st]~[data-st]{visibility:hidden}
.ip-pour{position:absolute;display:block}
.ip-pour[data-open]{cursor:pointer}
.ip-track{position:relative}
.ip-stage{position:sticky;top:0;height:100cqh;overflow:hidden}
.ip-st{position:absolute;inset:0;pointer-events:none}
.ip-st>*{pointer-events:none}
.ip-st[data-live]>*{pointer-events:auto}

.ip-s0 .ip-pour{left:var(--g);right:var(--g);top:calc(var(--nav) + 8px);bottom:clamp(104px,20cqh,190px);width:auto}
.ip-s0 .ip-pour button{position:absolute;inset:0;margin:auto;width:var(--lk,100%);height:var(--lh,100%);display:block;touch-action:pan-y}
.ip-s0-copy{position:absolute;left:50%;translate:-50% 0;width:var(--lk,calc(100% - 2*var(--g)));bottom:0;height:clamp(104px,20cqh,190px);display:flex;align-items:center;justify-content:space-between;gap:40px}
.ip-s0-copy p{font-size:clamp(17px,1.5cqw,23px);line-height:1.4;max-width:27em;text-wrap:balance}

.ip-st h2{font-size:clamp(40px,6.4cqw,112px)}
.ip-st .ip-say{font-size:clamp(17px,1.45cqw,22px);line-height:1.45;color:var(--ink);text-wrap:pretty;max-width:24em}
.ip-who{color:var(--dim)}
.ip-p1 .ip-pour{left:var(--g);top:calc(var(--nav) + 12px);bottom:8cqh;width:60cqw}
.ip-p1 .ip-copy{position:absolute;left:calc(var(--g) + 60cqw + 4cqw);right:var(--g);bottom:8cqh;display:grid;gap:18px}
.ip-p2 .ip-pour{right:0;top:calc(var(--nav) + 12px);bottom:0;width:58cqw}
.ip-p2 .ip-copy{position:absolute;left:var(--g);width:calc(42cqw - var(--g) - 5cqw);top:calc(var(--nav) + 12px);bottom:8cqh;display:flex;flex-direction:column;gap:18px}
.ip-p2 .ip-copy h2{margin-bottom:auto}
.ip-p3 .ip-pour{left:var(--g);right:var(--g);top:calc(var(--nav) + 12px);bottom:29cqh}
.ip-p3 .ip-copy{position:absolute;left:var(--g);right:var(--g);bottom:0;height:29cqh;display:grid;grid-template-columns:1.15fr 1fr auto;align-items:center;gap:4cqw}

.ip-sv .ip-pour{right:var(--g);top:calc(var(--nav) + 12px);bottom:8cqh;width:44cqw}
.ip-sv .ip-copy{position:absolute;left:var(--g);width:42cqw;top:calc(var(--nav) + 12px);bottom:8cqh;display:flex;flex-direction:column;justify-content:center;gap:8px}
.ip-sv h2{font-size:clamp(20px,1.8cqw,28px);margin-bottom:2.5cqh}
.ip-sv li{border-top:1px solid var(--line)}
.ip-sv li:last-child{border-bottom:1px solid var(--line)}
.ip-sv li button{display:block;width:100%;padding:2.2cqh 0;color:var(--dim);transition:color .3s ease}
.ip-sv li button[aria-pressed=true],.ip-sv li button:hover{color:var(--ink)}
.ip-sv li b{display:block;font:400 clamp(38px,5.6cqw,96px)/1 var(--serif);letter-spacing:-.012em}
.ip-sv li i{display:block;font-style:normal;font-size:clamp(16px,1.25cqw,19px);margin-top:10px;max-width:26em}

.ip-end .ip-pour{left:0;right:0;top:var(--nav);bottom:46cqh}
.ip-end .ip-copy{position:absolute;left:var(--g);right:var(--g);bottom:0;height:46cqh;display:flex;flex-direction:column}
.ip-end-in{flex:1;display:flex;align-items:center;justify-content:space-between;gap:5cqw}
.ip-end h2{font-size:clamp(34px,4.6cqw,80px);max-width:12em}
.ip-end-in>div{display:grid;gap:14px;justify-items:start;flex:none}
.ip-foot{display:flex;flex-wrap:wrap;column-gap:24px;row-gap:0;white-space:nowrap;justify-content:space-between;align-items:center;min-height:72px;color:var(--dim);font-size:16px;flex:none}
.ip-foot ul{display:flex;gap:28px}
.ip-foot a,.ip-foot button{display:inline-flex;align-items:center;min-height:44px}
.ip-foot a:hover,.ip-foot button:hover{color:var(--ink)}

.ip-ab .ip-pour{left:var(--g);right:var(--g);top:calc(var(--nav) + 12px);bottom:44cqh}
.ip-ab .ip-copy{position:absolute;left:var(--g);right:var(--g);bottom:0;height:44cqh;display:flex;flex-direction:column}
.ip-ab-in{flex:1;display:grid;grid-template-columns:1.25fr 1fr;gap:6cqw;align-items:center}
.ip-ab-in h1,.ip-ab-in h2{font-size:clamp(32px,4.6cqw,80px)}
.ip-ab-in>div{display:grid;gap:14px;justify-items:start}

.ip-wk{display:grid;grid-template-columns:minmax(0,1fr) 56cqw;padding-left:var(--g)}
.ip-wk-side{grid-column:2;grid-row:1}
.ip-wk-pin{position:sticky;top:0;height:100cqh}
.ip-wk-pin .ip-pour{left:0;right:0;top:calc(var(--nav) + 12px);bottom:0}
.ip-wk ul{padding:28cqh 0 28cqh;padding-right:3cqw;grid-column:1;grid-row:1}
.ip-wk li a{display:flex;flex-direction:column;justify-content:center;gap:10px;min-height:44cqh;color:var(--dim);transition:color .35s ease}
.ip-wk li a[data-on]{color:var(--ink)}
.ip-wk li h2{font-size:clamp(38px,6cqw,104px);white-space:nowrap}
.ip-wk li p{max-width:21em;font-size:clamp(16px,1.3cqw,20px)}
.ip-foot-w{padding:0 var(--g);position:relative}

.ip-pj-top{position:relative;height:calc(var(--nav) + 12px + 58cqh)}
.ip-pj-top .ip-pour{left:var(--g);right:var(--g);top:calc(var(--nav) + 12px);bottom:0}
.ip-pj-head{padding:6cqh var(--g) 0;display:grid;grid-template-columns:1.25fr 1fr;gap:6cqw;align-items:start}
.ip-pj-head h1{font-size:clamp(46px,8.6cqw,150px)}
.ip-pj-head p{font-size:clamp(18px,1.6cqw,24px);line-height:1.45;padding-top:1.2cqw;text-wrap:pretty}
.ip-pj dl{margin:7cqh var(--g) 0;display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--line);padding-top:18px}
.ip-pj dt{color:var(--dim);font-size:16px}
.ip-pj dd{font-size:19px}
.ip-pj-two{position:relative;margin-top:16cqh;height:74cqh;display:flex;align-items:flex-end;padding:0 var(--g)}
.ip-pj-two .ip-pour{right:0;top:0;bottom:0;width:58cqw}
.ip-pj-two p{width:calc(42cqw - var(--g) - 6cqw);font-size:clamp(18px,1.6cqw,24px);line-height:1.45;text-wrap:pretty}
.ip-pj-next{position:relative;display:block;margin:18cqh var(--g) 6cqh;height:52cqh}
.ip-pj-next .ip-pour{left:0;top:0;bottom:0;width:46cqw}
.ip-pj-next>span:last-child{position:absolute;left:50cqw;right:0;bottom:0;display:grid;gap:10px}
.ip-pj-next h2{font-size:clamp(40px,6.4cqw,112px)}
.ip-pj-next em{font-style:normal;color:var(--dim)}

.ip-ct{position:relative;min-height:100cqh}
.ip-ct .ip-pour{left:0;top:var(--nav);height:calc(100cqh - var(--nav));width:42cqw}
.ip-ct-in{margin-left:calc(42cqw + 6cqw);margin-right:var(--g);min-height:100cqh;padding:calc(var(--nav) + 4cqh) 0 0;display:flex;flex-direction:column;gap:4cqh}
.ip-ct h1{font-size:clamp(40px,5.6cqw,96px)}
.ip-ct form{display:grid;gap:20px;max-width:620px}
.ip-ct label{display:grid;gap:8px;font-size:17px}
.ip-ct input,.ip-ct textarea{font:inherit;font-size:18px;color:var(--ink);background:#111017;border:1px solid #6d687c;border-radius:16px 16px 4px 16px;padding:13px 16px;width:100%;resize:none;transition:border-color .2s ease}
.ip-ct textarea{height:clamp(96px,17cqh,190px)}
.ip-ct input:focus,.ip-ct textarea:focus{border-color:var(--glow);outline:none}
.ip-ct-act{display:flex;align-items:center;gap:30px;flex-wrap:wrap}
.ip-ct .ip-foot{margin-top:auto}

.ip-menu{position:absolute;inset:0;z-index:4;background:var(--bg);padding:0 var(--g)}
.ip-menu-x{display:flex;justify-content:flex-end;height:var(--nav);align-items:center}
.ip-menu-x button{min-height:44px;font-size:17px}
.ip-menu ul{display:grid;gap:0;padding-top:2cqh}
.ip-menu li a{display:block;font:400 clamp(38px,min(13cqw,9.5cqh),72px)/1 var(--serif);padding:1.6cqh 0}
.ip-menu li a[aria-current]{color:var(--glow)}
.ip-menu .ip-pour{left:0;right:0;bottom:0;height:34cqh}

.ip-seed{position:absolute;z-index:6;left:50%;top:50%;width:120px;height:120px;margin:-60px 0 0 -60px;overflow:visible;pointer-events:none}
.ip-seed circle{fill:none;stroke-width:5;vector-effect:non-scaling-stroke}
.ip-seed g{transform-origin:60px 60px}
.ip-seed{animation:ip-breathe 2.4s linear infinite}
@keyframes ip-breathe{from{transform:rotate(0)}to{transform:rotate(360deg)}}
.ip-seed[data-set]{animation:none}
.ip-sheet{position:absolute;inset:0;z-index:6;translate:0 101%;pointer-events:none}
.ip-sheet,.ip-flat-sheet{background:radial-gradient(60% 80% at 18% 20%,#7ff5ea,transparent 70%),radial-gradient(50% 70% at 70% 15%,#ffe9a6,transparent 70%),radial-gradient(60% 70% at 85% 75%,#b48bff,transparent 72%),radial-gradient(70% 70% at 35% 90%,#1f7dff,transparent 75%),#2a18a8}
.ip-flat{position:absolute;inset:0;width:100%;height:100%;display:block}
.ip-flat img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;border-radius:28px}
.ip[data-flat] .ip-p2 .ip-pour,.ip[data-flat] .ip-pj-two .ip-pour{overflow:hidden}

@container (max-width:900px) and (min-width:761px){.ip-nav nav{gap:26px}}
@container (max-height:560px){.ip{}
 .ip-s0-copy p,.ip-st .ip-say{font-size:16px;line-height:1.35}
 .ip .ip-cta{min-height:46px;padding:0 22px;font-size:16px}
 .ip-p3 .ip-pour{bottom:32cqh}.ip-p3 .ip-copy{height:32cqh}
 .ip-end .ip-pour{bottom:56cqh}.ip-end .ip-copy{height:56cqh}
 .ip-ab .ip-pour{bottom:56cqh}.ip-ab .ip-copy{height:56cqh}
 .ip-foot{min-height:52px}
 .ip-sv li button{padding:7px 0}
 .ip-sv .ip-copy{bottom:3cqh;gap:0}
 .ip-sv h2{margin-bottom:8px}
 .ip-sv li i{margin-top:3px;line-height:1.3}
 .ip-menu ul{grid-template-columns:1fr 1fr;max-width:420px}
 .ip-ct-in{gap:18px;padding-top:calc(var(--nav) + 10px)}
}
@container (max-width:760px){
 .ip-nav nav{display:none}
 .ip-menu-b{display:inline-flex;font-size:17px}
}
@container (max-width:760px) and (min-aspect-ratio:1/1){
 .ip-st h2,.ip-ab-in h1,.ip-ab-in h2,.ip-end h2{font-size:clamp(28px,5.4cqw,44px)}
 .ip-sv li b{font-size:30px}
 .ip-end-in,.ip-ab-in{gap:4cqw}
}
@container (max-width:760px) and (max-aspect-ratio:1/1){
 .ip-s0 .ip-pour{bottom:clamp(200px,29cqh,250px)}
 .ip-s0-copy{flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:20px;height:clamp(200px,29cqh,250px);padding-top:22px;width:calc(100% - 2*var(--g))}
 .ip-s0-copy p{font-size:18px}
 .ip-st h2{font-size:clamp(40px,13cqw,72px)}
 .ip-st .ip-say{font-size:18px}
 .ip-p1 .ip-pour,.ip-p3 .ip-pour{left:var(--g);right:var(--g);width:auto;bottom:40cqh}
 .ip-p2 .ip-pour{left:var(--g);right:0;width:auto;bottom:40cqh}
 .ip-p1 .ip-copy,.ip-p2 .ip-copy,.ip-p3 .ip-copy{left:var(--g);right:var(--g);width:auto;top:auto;bottom:0;height:40cqh;display:flex;flex-direction:column;justify-content:flex-start;align-items:flex-start;gap:10px;padding-top:24px}
 .ip-p2 .ip-copy h2{margin-bottom:0}
 .ip-sv .ip-pour{left:var(--g);right:var(--g);width:auto;bottom:62cqh}
 .ip-sv .ip-copy{width:auto;right:var(--g);top:auto;bottom:0;height:60cqh;justify-content:flex-start;padding-top:12px}
 .ip-sv li b{font-size:clamp(34px,11cqw,60px)}
 .ip-sv li button{padding:1.5cqh 0}
 .ip-sv li i{font-size:17px;margin-top:6px}
 .ip-sv h2{font-size:20px;margin-bottom:8px}
 .ip-end .ip-pour{bottom:52cqh}
 .ip-end .ip-copy{height:52cqh}
 .ip-end-in{flex-direction:column;align-items:flex-start;justify-content:center;gap:24px}
 .ip-end h2{font-size:clamp(32px,10cqw,56px)}
 .ip-foot{flex-wrap:wrap;gap:0 24px;padding-top:6px;padding-bottom:6px;font-size:16px}
 .ip-foot ul{gap:20px}
 .ip-ab .ip-pour{bottom:58cqh}
 .ip-ab .ip-copy{height:54cqh}
 .ip-ab-in{grid-template-columns:1fr;gap:18px;align-content:start;padding-top:10px}
 .ip-ab-in h1,.ip-ab-in h2{font-size:clamp(34px,10cqw,56px)}
 .ip-wk{display:block;padding:0 var(--g)}
 .ip-wk-side{position:sticky;top:0;z-index:1;margin:0 calc(-1*var(--g));background:var(--bg);height:calc(var(--nav) + 40cqh)}
 .ip-wk-pin{position:static;height:100%}
 .ip-wk-pin .ip-pour{left:var(--g);right:0;top:calc(var(--nav) + 4px);bottom:20px}
 .ip-wk ul{padding:1cqh 0 14cqh}
 .ip-wk li a{min-height:30cqh;gap:8px}
 .ip-wk li h2{font-size:clamp(40px,13cqw,72px)}
 .ip-wk li p{font-size:18px}
 .ip-pj-top{height:calc(var(--nav) + 46cqh)}
 .ip-pj-head{grid-template-columns:1fr;gap:16px;padding-top:4cqh}
 .ip-pj-head h1{font-size:clamp(48px,16cqw,96px)}
 .ip-pj dl{grid-template-columns:1fr;gap:14px}
 .ip-pj-two{margin-top:8cqh;height:auto;padding-top:calc(48cqh + 24px)}
 .ip-pj-two .ip-pour{left:var(--g);width:auto;bottom:auto;height:48cqh}
 .ip-pj-two p{width:auto}
 .ip-pj-next{height:auto;padding-top:calc(40cqh + 24px);margin-top:12cqh}
 .ip-pj-next .ip-pour{width:auto;right:0;bottom:auto;height:40cqh}
 .ip-pj-next>span:last-child{position:static}
 .ip-ct .ip-pour{width:100%;height:27cqh}
 .ip-ct-in{margin-left:var(--g);padding-top:calc(var(--nav) + 27cqh + 26px);gap:22px}
 .ip-ct-act{gap:12px 26px}
}
@media (prefers-reduced-motion:reduce){.ip *,.ip *::before,.ip *::after{transition:none!important;animation:none!important}}
`

// ---------------------------------------------------------------------------
// Pieces of page
// ---------------------------------------------------------------------------
type PourProps = { kind: 0 | 1 | 2; word?: string; pic?: string; alt?: string; drop?: string; pad?: string; left?: boolean; room?: boolean; flat: boolean; tall: boolean; onOpen?: () => void; children?: React.ReactNode }
/** A place on the page for the film to pour into. It is empty: the film reads its box. Without WebGL it draws itself. */
function Pour({ kind, word = "", pic = "", alt = "", drop = "br", pad = "0", left = false, room = false, flat, tall, onOpen, children }: PourProps) {
  const id = React.useId()
  let still = null as React.ReactNode
  if (flat && kind === 1) still = <span className="ip-flat"><img src={pic} alt="" /></span>
  else if (flat) {
    const s = strokes(rowsOf(word, tall, kind === 2))
    const m = kind === 2 ? 0.9 : 0
    still = (
      <>
        {kind === 2 ? <span className="ip-flat ip-flat-sheet" /> : null}
        <svg className="ip-flat" viewBox={[-m, -m, s.w + 2 * m, s.h + 2 * m].join(" ")} preserveAspectRatio={left ? "xMinYMid meet" : "xMidYMid meet"} aria-hidden="true">
          <defs>
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={s.w} y2={s.h}>
              <stop offset="0" stopColor="#2f35e6" /><stop offset=".2" stopColor="#18c9f5" /><stop offset=".38" stopColor="#a9fbe0" /><stop offset=".52" stopColor="#ffe9a6" /><stop offset=".68" stopColor="#ff9fc0" /><stop offset=".84" stopColor="#a67bff" /><stop offset="1" stopColor="#2a6bff" />
            </linearGradient>
          </defs>
          {s.prims.map((p, i) => {
            const paint = kind === 2 ? "#030305" : "url(#" + id + ")"
            if (p[3] >= 0) return <rect key={i} x={p[0]} y={p[1]} width={p[2] - p[0]} height={p[3] - p[1]} fill={paint} />
            const c = -p[3] - 1
            const r = p[2] - 0.625
            const sx = c === 1 || c === 2 ? r : -r
            const sy = c >= 2 ? r : -r
            return <path key={i} d={"M" + (p[0] + sx) + " " + (p[1] - Math.sign(sy) * 0.03) + "V" + p[1] + "A" + r + " " + r + " 0 0 " + (sx * sy > 0 ? 1 : 0) + " " + p[0] + " " + (p[1] + sy) + "h" + -Math.sign(sx) * 0.03} fill="none" stroke={paint} strokeWidth="1.25" />
          })}
        </svg>
      </>
    )
  }
  return (
    <span className="ip-pour" data-film={kind} data-word={word} data-pic={pic} data-drop={drop} data-pad={pad} data-left={left || undefined} data-room={room || undefined} data-m={flat ? "1" : undefined} data-open={onOpen ? "" : undefined} role={kind === 1 ? "img" : undefined} aria-label={kind === 1 ? alt : undefined} onClick={onOpen}>
      {still}
      {children}
    </span>
  )
}

/** A heading in single letters, so each one can travel to its place in the next heading. Read out as one phrase. */
function Big({ as = "h2", text, focus }: { as?: "h1" | "h2"; text: string; focus?: boolean }) {
  const Tag = as
  return (
    <Tag data-big="" tabIndex={focus ? -1 : undefined}>
      <span className="ip-sr">{text}</span>
      <span aria-hidden="true">{text.split(" ").map((w, i) => <React.Fragment key={i}>{i ? " " : ""}<span className="ip-wd">{Array.from(w).map((c, j) => <span key={j} className="ip-ch">{c}</span>)}</span></React.Fragment>)}</span>
    </Tag>
  )
}

type Go = (to: string, from?: Element | null) => void
type Kit = { go: Go; href: (to: string) => string; flat: boolean; tall: boolean; email: string; fullName: string; links: IridescentLink[]; top: () => void; find: (q: string) => Element | null }
type LinkProps = { kit: Kit; to: string; className?: string; current?: boolean; move?: string; from?: () => Element | null; children: React.ReactNode }
function To({ kit, to, className, current, move, from, children }: LinkProps) {
  const click = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    e.preventDefault()
    kit.go(to, from ? from() : null)
  }
  return <a data-m={move || undefined} className={className} href={kit.href(to)} aria-current={current ? "page" : undefined} onClick={click}>{children}</a>
}
function Foot({ kit }: { kit: Kit }) {
  return (
    <footer className="ip-foot" data-m="1">
      <span>{kit.fullName}</span>
      <ul>{kit.links.map((l) => <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer"><span className="ip-t">{l.label}</span></a></li>)}</ul>
      <button type="button" onClick={kit.top}><span className="ip-t">Back to the top</span></button>
    </footer>
  )
}

type HomeProps = { kit: Kit; name: string; line: string; cta: string; projects: IridescentProject[]; services: IridescentService[]; onPop: (e: React.MouseEvent) => void }
function Home({ kit, name, line, cta, projects, services, onPop }: HomeProps) {
  const [sel, setSel] = React.useState(0)
  const three = projects.slice(0, 3)
  const n = three.length + 3
  const near = (e: HTMLElement | null) => e?.closest(".ip-st")?.querySelector(".ip-pour") || null
  return (
    <main data-mode="stations" className="ip-track" style={{ height: "calc(100cqh + " + (n - 1) * 100 + "cqh)" }}>
      <div className="ip-stage">
        <section className="ip-st ip-s0" data-st="0">
          <h1 className="ip-sr" tabIndex={-1}>{kit.fullName}</h1>
          <Pour kind={0} word={name} room flat={kit.flat} tall={kit.tall}><button type="button" aria-label="Pop a hole in the film" onClick={onPop} /></Pour>
          <div className="ip-s0-copy"><p data-m="1">{line}</p><To kit={kit} to="work" className="ip-cta" move="1">{cta}</To></div>
        </section>
        {three.map((p, i) => (
          <section key={p.id} className={"ip-st ip-p" + (i + 1)} data-st={i + 1}>
            <Pour kind={1} pic={p.image} alt={p.imageAlt} drop={["tr", "bl", "tl"][i]} flat={kit.flat} tall={kit.tall} onOpen={() => kit.go(p.id, kit.find(".ip-p" + (i + 1) + " .ip-pour"))} />
            <Station p={p} kit={kit} near={near} />
          </section>
        ))}
        <section className="ip-st ip-sv" data-st={three.length + 1}>
          <Pour kind={0} word={services[sel].word} flat={kit.flat} tall={kit.tall} />
          <div className="ip-copy">
            <Big text="What I do" />
            <ul>
              {services.map((s, i) => (
                <li key={s.title} data-m="1"><button type="button" aria-pressed={i === sel} onClick={() => setSel(i)} onFocus={() => setSel(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setSel(i)}><b>{s.title}</b><i>{s.line}</i></button></li>
              ))}
            </ul>
          </div>
        </section>
        <section className="ip-st ip-end" data-st={three.length + 2}>
          <Pour kind={2} word="HELLO" pad=".12" flat={kit.flat} tall={kit.tall} />
          <div className="ip-copy">
            <div className="ip-end-in">
              <Big text="Have something that should feel better?" />
              <div data-m="1"><To kit={kit} to="contact" className="ip-go"><span className="ip-t">Write to me</span></To><a className="ip-go" href={"mailto:" + kit.email}><span className="ip-t">{kit.email}</span></a></div>
            </div>
            <Foot kit={kit} />
          </div>
        </section>
      </div>
    </main>
  )
}
function Station({ p, kit, near }: { p: IridescentProject; kit: Kit; near: (e: HTMLElement | null) => Element | null }) {
  const at = React.useRef(null as HTMLDivElement | null)
  return (
    <div className="ip-copy" ref={at}>
      <Big text={p.title} />
      <p className="ip-say" data-m="1">{p.line} <span className="ip-who">For {p.client}.</span></p>
      <To kit={kit} to={p.id} className="ip-go" move="1" from={() => near(at.current)}><span className="ip-t">Open {p.title}</span></To>
    </div>
  )
}

function Work({ kit, projects, active, setActive }: { kit: Kit; projects: IridescentProject[]; active: number; setActive: (i: number) => void }) {
  const pin = () => kit.find(".ip-wk-pin .ip-pour")
  const p = projects[active] || projects[0]
  return (
    <main data-mode="index">
      <h1 className="ip-sr" tabIndex={-1}>Work</h1>
      <div className="ip-wk">
        <div className="ip-wk-side"><div className="ip-wk-pin"><Pour kind={1} pic={p.image} alt={p.imageAlt} drop="bl" flat={kit.flat} tall={kit.tall} onOpen={() => kit.go(p.id, pin())} /></div></div>
        <ul>
          {projects.map((x, i) => (
            <li key={x.id} data-row={i} onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)} onFocus={() => setActive(i)}>
              <RowLink kit={kit} x={x} on={i === active} pin={pin} />
            </li>
          ))}
        </ul>
      </div>
      <div className="ip-foot-w"><Foot kit={kit} /></div>
    </main>
  )
}
function RowLink({ kit, x, on, pin }: { kit: Kit; x: IridescentProject; on: boolean; pin: () => Element | null }) {
  return (
    <a href={kit.href(x.id)} data-on={on ? "" : undefined} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); kit.go(x.id, on ? pin() : null) }}>
      <Big text={x.title} />
      <p data-m="1">{x.line}</p>
    </a>
  )
}

function Project({ kit, p, next }: { kit: Kit; p: IridescentProject; next: IridescentProject }) {
  const pic = () => kit.find(".ip-pj-next .ip-pour")
  return (
    <main data-mode="flow" className="ip-pj" key={p.id}>
      <div className="ip-pj-top"><Pour kind={1} pic={p.image} alt={p.imageAlt} drop="br" flat={kit.flat} tall={kit.tall} /></div>
      <div className="ip-pj-head"><Big as="h1" focus text={p.title} /><p data-m="1">{p.body}</p></div>
      <dl data-m="1">
        <div><dt>Made for</dt><dd>{p.client}</dd></div>
        <div><dt>My part</dt><dd>{p.role}</dd></div>
        <div><dt>Year</dt><dd>{p.year}</dd></div>
      </dl>
      <div className="ip-pj-two"><Pour kind={1} pic={p.second} alt={p.secondAlt} drop="tl" flat={kit.flat} tall={kit.tall} /><p data-m="1">{p.more}</p></div>
      <To kit={kit} to={next.id} className="ip-pj-next" from={pic}><Pour kind={1} pic={next.image} alt="" drop="tr" flat={kit.flat} tall={kit.tall} /><span><em>Next</em><Big text={next.title} /></span></To>
      <div className="ip-foot-w"><Foot kit={kit} /></div>
    </main>
  )
}

function About({ kit, about }: { kit: Kit; about: IridescentFact[] }) {
  return (
    <main data-mode="stations" className="ip-track" style={{ height: "calc(100cqh + " + (about.length - 1) * 100 + "cqh)" }}>
      <div className="ip-stage">
        {about.map((a, i) => (
          <section key={a.word} className="ip-st ip-ab" data-st={i}>
            <Pour kind={0} word={a.word} left flat={kit.flat} tall={false} />
            <div className="ip-copy">
              <div className="ip-ab-in">
                <Big as={i ? "h2" : "h1"} focus={!i} text={a.title} />
                <div data-m="1"><p className="ip-say">{a.line}</p>{i === about.length - 1 ? <To kit={kit} to="contact" className="ip-go"><span className="ip-t">Write to me</span></To> : null}</div>
              </div>
              {i === about.length - 1 ? <Foot kit={kit} /> : null}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}

function Contact({ kit, stir }: { kit: Kit; stir: () => void }) {
  const [who, setWho] = React.useState("")
  const [text, setText] = React.useState("")
  const [said, setSaid] = React.useState("")
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(kit.email)
      setSaid("Copied")
    } catch {
      setSaid(kit.email)
    }
  }
  React.useEffect(() => {
    if (said !== "Copied") return
    const t = window.setTimeout(() => setSaid(""), 2200)
    return () => window.clearTimeout(t)
  }, [said])
  return (
    <main data-mode="still" className="ip-ct">
      <Pour kind={2} word="HI" pad=".2" flat={kit.flat} tall={false} />
      <div className="ip-ct-in">
        <Big as="h1" focus text="Write to me" />
        <form data-m="1" onSubmit={(e) => { e.preventDefault(); window.location.href = letter(kit.email, who, text) }}>
          <label>Who is it for?<input value={who} autoComplete="organization" onChange={(e) => { setWho(e.target.value); stir() }} /></label>
          <label>What should it do?<textarea required value={text} onChange={(e) => { setText(e.target.value); stir() }} /></label>
          <div className="ip-ct-act">
            <button type="submit" className="ip-cta">Open in my mail app</button>
            <button type="button" className="ip-go" onClick={copy}><span className="ip-t" aria-live="polite">{said || "Copy my address"}</span></button>
          </div>
        </form>
        <Foot kit={kit} />
      </div>
    </main>
  )
}

// ---------------------------------------------------------------------------
// Where the liquid sits on each kind of stop: x, y, radius, in heights of the box, from its middle or its corner
// ---------------------------------------------------------------------------
const BODY = [[-0.43, -0.47, 0.045], [-0.385, -0.4, 0.056], [-0.335, -0.31, 0.068], [-0.275, -0.215, 0.083], [-0.2, -0.12, 0.1], [-0.1, -0.03, 0.12], [0.04, 0.06, 0.135], [0.16, 0.04, 0.12], [0.228, -0.06, 0.096], [0.258, -0.165, 0.076], [0.288, -0.265, 0.056]]
const LOOSE = [[0.2, 0.4, 0.055], [0.285, 0.44, 0.04], [-0.62, -0.1, 0.045], [-0.635, 0.02, 0.035], [-0.6, 0.13, 0.02], [0.6, -0.36, 0.05], [0.645, -0.3, 0.03]]
const EDGE = [[-0.09, -0.9, 0.05], [-0.06, -0.77, 0.066], [-0.035, -0.62, 0.085], [-0.06, -0.45, 0.11], [-0.16, -0.29, 0.135], [-0.31, -0.19, 0.125], [-0.46, -0.13, 0.095], [-0.6, -0.09, 0.07], [-0.72, -0.07, 0.05]]

/** The shapes a tap can give the liquid, besides the one it starts in. Same units as BODY; i of n balls. */
const FORMS = 5
function form(f: number, i: number, n: number): number[] {
  const a = i / n, w = a * Math.PI * 2, e = i / (n - 1)
  if (f === 1) return [0.265 * Math.cos(w), 0.265 * Math.sin(w), 0.094]
  if (f === 2) return [-0.5 + e, 0.13 * Math.sin(e * Math.PI * 2.4), 0.072 + 0.04 * Math.sin(e * Math.PI)]
  if (f === 3) return [0.02 * Math.sin(e * 3), -0.42 + 0.56 * e, 0.012 + 0.2 * Math.pow(e, 1.5)]
  const g = i * 2.4, r = 0.13 + 0.36 * Math.sqrt(a)
  return [1.35 * r * Math.cos(g), r * Math.sin(g), 0.05 + 0.045 * ((i * 7) % 5) / 4]
}
/** Which shape the liquid has, which it had, and how far each ball is on its way. */
const mold = { was: 0, now: 0, t: 9, from: 0 }
const melt = (i: number) => easeIO(clamp((mold.t - Math.abs(i - mold.from) * 0.028) / 0.62))
const cast = (own: number[], f: number, i: number, n: number, edge: boolean) => {
  if (!f) return own
  const c = form(f, i, n)
  return edge ? [-0.42 + c[0] * 0.8, -0.42 + c[1] * 0.8, c[2] * 0.85] : c
}
const shape = (own: number[], i: number, n: number, edge: boolean) => {
  const b = cast(own, mold.now, i, n, edge)
  const k = melt(i)
  if (k >= 1) return b
  const a = cast(own, mold.was, i, n, edge)
  return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
}

function lay(st: Stop, t: number, out: Float32Array, from: number, k: number, clip: number) {
  const put = (i: number, x: number, y: number, z: number, r: number) => out.set([x, y, z, r * k * smooth(clip - 6, clip + 44, y - r)], i * 4)
  if (st.kind === 1) {
    const m = Math.min(st.hx, st.hy, 330)
    EDGE.forEach((own, i) => {
      const c = shape(own, i, EDGE.length, true)
      const a = t * 0.3 + i * 1.1 + st.sx
      put(from + i, st.cx + st.sx * (st.hx + (c[0] - 0.02 * Math.sin(a)) * m), st.cy + st.sy * (st.hy + (c[1] + 0.03 * Math.sin(a * 0.8 + 1)) * m), 0.06 * m, c[2] * m * (1 + 0.07 * Math.sin(a * 1.4)))
    })
    return
  }
  const H = Math.min(st.hy * 2, st.hx * 1.5)
  BODY.forEach((own, i) => {
    const c = shape(own, i, BODY.length, false)
    put(from + i, st.cx + (c[0] + 0.02 * Math.sin(t * 0.31 + i * 1.3)) * H * 1.12, st.cy + (c[1] + 0.028 * Math.sin(t * 0.27 + i * 0.9 + 1)) * H, 0.055 * H + 0.02 * H * Math.sin(t * 0.22 + i * 2), c[2] * H * (1 + 0.08 * Math.sin(t * 0.4 + i)))
  })
  LOOSE.forEach((c, i) => put(from + 11 + i, st.cx + clamp((c[0] + 0.012 * Math.sin(t * 0.16 + i * 2.1)) * st.hx * 2, -st.hx - st.room, st.hx + st.room), st.cy + (c[1] + 0.03 * Math.sin(t * 0.13 + i * 1.7)) * H, 0, c[2] * H * (st.kind === 2 ? 0.7 : 1)))
}
const bounds = (x: Stop) => (x.kind === 2 ? x.q : [x.cx, x.cy, x.hx, x.hy])
/** The same stop, stretched to fill another box. */
const fill = (x: Stop, c: number[], r: number): Stop => {
  const o = bounds(x)
  const kx = c[2] / o[2], ky = c[3] / o[3]
  return { ...x, cx: c[0] + (x.cx - o[0]) * kx, cy: c[1] + (x.cy - o[1]) * ky, hx: x.hx * kx, hy: x.hy * ky, u: x.u * kx, v: x.v * ky, r, q: x.kind === 2 ? c : x.q }
}
/** One thing on its way to being another: both take the same moving box, so the shape travels, stretches and turns at once. */
function blend(z: Shot, a: Stop, b: Stop, k: number) {
  const p = bounds(a), g = bounds(b)
  const c = carry(p, g, k)
  const r = mix(a.r, b.r, k)
  z.A = fill(a, c, r)
  z.B = fill(b, c, r)
  z.uni = false
  z.mix = smooth(0.06, 0.94, k)
  const dx = g[0] - p[0], dy = g[1] - p[1], l = Math.hypot(dx, dy)
  z.sweep = l > 40 ? [dx / l, dy / l] : [0.7, 0.7]
  z.turn = (a.pic || b.pic) && a.pic !== b.pic ? mix(-0.1, 1.3, smooth(0.04, 0.92, k)) : -0.1
  const puff = Math.sin(Math.PI * k)
  const words = a.kind !== 1 || b.kind !== 1
  z.off = puff * (words ? 7 : 0)
  z.wob = puff * (words ? 16 : 11)
}

const SEED = 56
const ROUTE_KEY = "iridescentPage"
type View = { route: string; menu: boolean }
/** A change of page: first the old shape comes to rest, then it turns into the first shape of the new page. */
type Trip = { t: number; rate: number; from: Stop | null; s0: number; pic: string; link: Element | null; seed: boolean }
type Glyph = { el: HTMLElement | null; ch: string; x: number; y: number; fs: number }
type Sect = { chars: Glyph[]; rest: HTMLElement[] }
type Flip = { t: number; go: { g: Glyph; from: Glyph | null; i: number }[]; rest: HTMLElement[] }

export default function IridescentPortfolioTemplate({
  height = "100svh",
  name = "Kedhar",
  fullName = "Kedhareswer",
  line = "I design and build interfaces that move the way you expect them to.",
  cta = "See the work",
  email = EMAIL,
  projects = PROJECTS,
  services = SERVICES,
  about = ABOUT,
  links = LINKS,
  className = "",
}: IridescentPortfolioTemplateProps) {
  const root = React.useRef(null as HTMLDivElement | null)
  const film = React.useRef(null as HTMLDivElement | null)
  const scroller = React.useRef(null as HTMLDivElement | null)
  const page = React.useRef(null as HTMLDivElement | null)
  const menuEl = React.useRef(null as HTMLDivElement | null)
  const seed = React.useRef(null as SVGSVGElement | null)
  const sheet = React.useRef(null as HTMLDivElement | null)
  const [view, setView] = React.useState({ route: "home", menu: false } as View)
  const [ready, setReady] = React.useState(false)
  const [seeded, setSeeded] = React.useState(true)
  const [flat, setFlat] = React.useState(false)
  const [tall, setTall] = React.useState(false)
  const [active, setActive] = React.useState(0)
  const [tail, setTail] = React.useState("")
  const ids = projects.map((p) => p.id)
  const api = React.useRef({ go: (() => {}) as (v: View, push: boolean, from: Element | null) => void, top: () => {}, pop: (() => {}) as (e: React.MouseEvent) => void, stir: () => {}, reshape: () => {}, relay: () => {}, ids, pics: [] as string[] })
  api.current.ids = ids
  api.current.pics = projects.map((p) => p.image)
  const ring = "ip-ring" + React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const now = React.useRef(view)
  now.current = view
  // the plain stills arrive with the switch to flat, so take stock of the copy again before anything is painted
  React.useLayoutEffect(() => { if (flat) api.current.relay() }, [flat])

  React.useEffect(() => {
    setTail(window.location.hash)
    if (document.querySelector("link[data-iridescent-font]")) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    l.setAttribute("data-iridescent-font", "")
    document.head.appendChild(l)
  }, [])

  React.useLayoutEffect(() => {
    const el = root.current as HTMLDivElement
    const sc = scroller.current as HTMLDivElement
    const pg = page.current as HTMLDivElement
    const calmQ = window.matchMedia("(prefers-reduced-motion: reduce)")
    let calm = calmQ.matches
    let gl = null as Film | null
    let raf = 0
    let last = 0
    let t = 60 // the film opens on its clearest colours
    let W = 1, H = 1, nav = 72, q = 1
    let boot = 0 // 0 loading, 1 the drop fills, 2 running
    let bootT = 0, prog = 0
    let fonts = false
    let s = 0
    let stops = [] as HTMLElement[]
    let parts = [] as HTMLElement[]
    let mode = ""
    let want = { ...now.current }
    let back = false
    let trip = null as Trip | null
    let flip = null as Flip | null
    let ghost = null as HTMLElement | null
    let sects = [] as Sect[]
    let dressed = ""
    const pairs = {} as { [k: number]: number[][] }
    const shapes = {} as { [k: string]: { key: string; w: number; h: number } }
    let arr = 9
    let shot = null as Shot | null
    let near = -1
    let edge = 9, over = false
    const tops = {} as { [k: string]: number }
    const words = {} as { [k: string]: { key: string; old: string; k: number } }
    const wall = { cur: "", next: "", k: 0, way: 1 }
    const pops = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, r: 0, t: 9, seed: 0 }))
    const push = [0, 0, 0, 0, 0, 0]
    const ptr = { x: 0, y: 0, on: false, in: false }
    const pull = { on: false, ax: 0, ay: 0, px: 0, py: 0, far: 0 }
    const balls = new Float32Array(72)
    const spare = new Float32Array(72)
    const slow = { n: 0, sum: 0 }
    // one spring moves the page, so a flick, a jump and coming to rest all run into each other
    const roll = { on: false, to: 0, x: 0, v: 0, w: 11 }
    let way = 1, was = 0
    let idle = 0
    let drawn = ""
    let nextPic = 0
    const gone = new Set([""])

    const collect = () => {
      const scene = now.current.menu ? (menuEl.current as HTMLElement) : pg
      stops = Array.from(scene.querySelectorAll("[data-film]")) as HTMLElement[]
      parts = Array.from(scene.querySelectorAll("[data-st]")) as HTMLElement[]
      mode = now.current.menu ? "still" : (pg.firstElementChild as HTMLElement).dataset.mode || "still"
      near = -1
      for (const k of Object.keys(words)) delete words[k]
      for (const p of pops) p.t = 9
      type()
    }
    /** Where every heading letter and line of copy sits when nothing is moving it. */
    const glyphs = (n: Element): Glyph[] => {
      const o = el.getBoundingClientRect()
      const fs = parseFloat(getComputedStyle(n).fontSize)
      const own = Array.from(n.querySelectorAll(".ip-ch")) as HTMLElement[]
      if (own.length) return own.map((e) => { const r = e.getBoundingClientRect(); return { el: e, ch: e.textContent || "", x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, fs } })
      const out = [] as Glyph[]
      const walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT)
      const g = document.createRange()
      for (let x = walk.nextNode(); x; x = walk.nextNode()) Array.from(x.textContent || "").forEach((ch, i) => {
        if (!ch.trim()) return
        g.setStart(x as Node, i)
        g.setEnd(x as Node, i + 1)
        const r = g.getBoundingClientRect()
        out.push({ el: null, ch, x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, fs })
      })
      return out
    }
    const bare = (n: HTMLElement) => { n.style.transform = ""; n.style.opacity = "" }
    const type = () => {
      dressed = ""
      for (const k of Object.keys(pairs)) delete pairs[Number(k)]
      sects = parts.map((n) => {
        const all = Array.from(n.querySelectorAll(".ip-ch,[data-m]")) as HTMLElement[]
        all.forEach(bare)
        return { chars: Array.from(n.querySelectorAll("[data-big]")).flatMap(glyphs), rest: all.filter((e) => e.dataset.m) }
      })
    }
    const put = (n: HTMLElement | null, x: number, y: number, k: number, o: number) => {
      if (!n) return
      n.style.transform = o <= 0 ? "" : "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px) scale(" + k.toFixed(4) + ")"
      n.style.opacity = o >= 1 ? "" : o.toFixed(3)
    }
    const veil = (c: Sect, o: number) => { c.chars.forEach((g) => put(g.el, 0, 0, 1, o)); c.rest.forEach((e) => put(e, 0, 0, 1, o)) }
    /** Copy between two stops: letters both headings share fly across, the others shrink away and grow in. */
    const dress = (f: number) => {
      const i = Math.floor(f + 1e-4)
      const k = calm ? Math.round(f - i) : passage(f - i)
      const sig = i + ":" + k.toFixed(4)
      if (sig === dressed || !sects.length) return
      dressed = sig
      el.setAttribute("data-set", "")
      sects.forEach((c, j) => { if (j !== i && j !== i + 1) veil(c, 0) })
      const a = sects[i], b = sects[i + 1]
      if (!a) return
      if (!b || k <= 0) { veil(a, 1); if (b) veil(b, 0); return }
      if (k >= 1) { veil(a, 0); veil(b, 1); return }
      const two = pairs[i] || (pairs[i] = pair(a.chars.map((g) => g.ch).join(""), b.chars.map((g) => g.ch).join("")))
      a.rest.forEach((e, j) => { const o = 1 - smooth(0.02 + j * 0.03, 0.26 + j * 0.03, k); put(e, 0, -24 * (1 - o), 1, o) })
      b.rest.forEach((e, j) => { const o = smooth(0.66 + j * 0.03, 0.9 + j * 0.03, k); put(e, 0, 24 * (1 - o), 1, o) })
      a.chars.forEach((g, j) => { const o = 1 - smooth(j * 0.008, 0.3 + j * 0.008, k); put(g.el, 0, -g.fs * 0.3 * (1 - o), 0.35 + 0.65 * o, o) })
      b.chars.forEach((g, j) => { const o = smooth(0.6 + j * 0.007, 0.84 + j * 0.007, k); put(g.el, 0, g.fs * 0.3 * (1 - o), 0.35 + 0.65 * o, o) })
      two.forEach(([m, n], j) => {
        const p = a.chars[m], g = b.chars[n]
        const h = clamp((k - j * 0.012) / (1 - two.length * 0.012))
        const fs = mix(p.fs, g.fs, h), x = mix(p.x, g.x, h), y = mix(p.y, g.y, h)
        put(p.el, x - p.x, y - p.y, fs / p.fs, h < 0.5 ? 1 : 0)
        put(g.el, x - g.x, y - g.y, fs / g.fs, h < 0.5 ? 0 : 1)
      })
    }
    const measure = () => {
      const r = el.getBoundingClientRect()
      W = Math.max(1, r.width)
      H = Math.max(1, r.height)
      setTall(W / H < 0.8)
      nav = (el.querySelector(".ip-nav") as HTMLElement).offsetHeight
      if (gl && boot > 0) gl.resize(W, H, q)
      fit()
      type()
      dress(s)
      drawn = ""
      // a new size empties the canvas after this frame was drawn, so fill it again before anyone sees it
      if (gl && boot === 2 && stops.length) {
        const z = trip && shot ? shot : compose(0)
        if (z !== shot && !calm) hands(z, 0)
        gl.frame(z, 0, t)
      }
    }
    const first = () => { q = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2.6e6 / (W * H))) }

    const read = (i: number): Stop => {
      const n = stops[i]
      const r = n.getBoundingClientRect()
      const o = el.getBoundingClientRect()
      const kind = Number(n.dataset.film)
      const x = r.left - o.left, y = r.top - o.top
      const d = n.dataset.drop || "br"
      const st = { kind, key: "", cx: x + r.width / 2, cy: y + r.height / 2, hx: r.width / 2, hy: r.height / 2, u: 1, v: 1, r: Math.min(28, r.width * 0.06), q: [0, 0, 1, 1], pic: n.dataset.pic || "", sx: d[1] === "r" ? 1 : -1, sy: d[0] === "b" ? 1 : -1, room: n.dataset.room ? 1e3 : 8 } as Stop
      if (kind === 1) {
        // a plate that touches the side of the view runs on past it
        if (r.right > o.right - 2) { st.cx += 20; st.hx += 20 }
        if (mode === "stations" && r.bottom > o.bottom - 2) { st.cy += 20; st.hy += 20 }
        return st
      }
      const pad = Number(n.dataset.pad) || 0
      const id = n.dataset.word + (W / H < 0.8 ? "|" : "-") + kind
      const g = shapes[id] || (shapes[id] = ((rows: string[]) => { const b = strokes(rows); return { key: rows.join("/"), w: b.w, h: b.h } })(rowsOf(n.dataset.word || "", W / H < 0.8, kind === 2)))
      st.key = g.key
      st.u = Math.min((r.width * (1 - 2 * pad)) / g.w, (r.height * (1 - 2 * pad)) / g.h)
      st.v = st.u
      st.hx = (g.w * st.u) / 2
      st.hy = (g.h * st.u) / 2
      if (n.dataset.left) { st.cx = x + st.hx; if (W / H >= 0.8) st.cy = y + st.hy }
      if (kind === 2) {
        const a = x < 2 ? -90 : x, b = x + r.width > W - 2 ? W + 90 : x + r.width, c = y + r.height > H - 2 ? H + 90 : y + r.height
        st.q = [(a + b) / 2, (y + c) / 2, (b - a) / 2, (c - y) / 2]
      }
      return st
    }

    /** The line and the button under the name line up with the outer edges of its letters. */
    const fit = () => {
      if (mode !== "stations" || now.current.route !== "home" || !stops.length) return
      const a = read(0)
      el.style.setProperty("--lk", Math.round(a.hx * 2) + "px")
      el.style.setProperty("--lh", Math.round(a.hy * 2) + "px")
    }

    /** How much film still lies over a picture: only while it is on its way from the network. */
    const cover = (pic: string) => {
      if (!gl || !pic) return 1.3
      const p = gl.pic(pic)
      if (!p.t) return 1.3
      return calm ? -0.1 : mix(1.3, -0.1, smooth(0, 1, p.k))
    }
    const size = (a: Stop) => (a.kind === 1 ? Math.min(a.hx, a.hy, 330) * 0.085 : Math.min(a.hy * 2, a.hx * 1.5) * 0.075)
    /** The liquid slides from its place on one stop to its place on the next. */
    const pour = (z: Shot, a: Stop, b: Stop, k: number) => {
      balls.fill(0)
      lay(a, t, balls, 0, 1, nav)
      if (k > 0) {
        spare.fill(0)
        lay(b, t, spare, 0, 1, nav)
        for (let i = 0; i < 72; i += 4) {
          const p = balls[i + 3], g = spare[i + 3]
          for (let j = 0; j < 4; j++) balls[i + j] = j < 3 && p < 0.8 ? spare[i + j] : j < 3 && g < 0.8 ? balls[i + j] : mix(balls[i + j], spare[i + j], k)
        }
      }
      z.ks = mix(size(a), size(b), k)
    }
    /** What the film should be doing right now, from the page and its scroll alone. */
    const compose = (dt: number): Shot => {
      const z = { A: null as unknown as Stop, B: null, mix: 0, uni: false, turn: -0.1, sweep: [1, 0], covA: 1.3, covB: 1.3, balls, ks: 1, off: 0, wob: 0, rim: 0, lit: 1, edge, clip: nav, pops: new Float32Array(16), push } as unknown as Shot
      balls.fill(0)
      if (mode === "stations" && stops.length) {
        const i = Math.min(stops.length - 1, Math.floor(s + 1e-4))
        const a = read(i)
        const b = i + 1 < stops.length ? read(i + 1) : a
        const k = b === a ? 0 : passage(s - i)
        z.goal = k < 0.5 ? a : b
        z.A = z.goal
        if (k > 0 && k < 1) blend(z, a, b, k)
        pour(z, a, b, k)
        // a word that changed under the reader's hand pours into the new one
        if (!z.B && z.A.kind === 0) {
          const at = k < 0.5 ? i : i + 1
          const v = (words[at] = words[at] || { key: z.A.key, old: "", k: 1 })
          if (v.key !== z.A.key) { v.old = v.key; v.key = z.A.key; v.k = calm ? 1 : 0 }
          v.k = Math.min(1, v.k + dt / 0.6)
          if (v.k < 1 && v.old) {
            const g = strokes(v.old.split("/"))
            const n = stops[at].getBoundingClientRect()
            const u = Math.min(n.width / g.w, n.height / g.h)
            blend(z, { ...z.A, key: v.old, u, v: u, hx: (g.w * u) / 2, hy: (g.h * u) / 2 }, z.A, easeIO(v.k))
          }
        }
        z.covA = cover(z.A.pic)
        z.covB = cover(z.B?.pic || "")
        return z
      }
      if (mode === "flow") {
        const seen = stops.map((_, i) => read(i)).filter((a) => a.cy + a.hy > nav - 20 && a.cy - a.hy < H + 60).sort((a, b) => Math.abs(a.cy - H / 2) - Math.abs(b.cy - H / 2)).slice(0, 2)
        if (seen.length) {
          // a picture coming up from below is a narrow drop first, and spreads to its full width as it rises
          const rise = (a: Stop) => {
            if (calm || a === main) return a
            const k = mix(0.45, 1, smooth(H * 1.02, H * 0.5, a.cy - a.hy)) * mix(0.3, 1, smooth(0, 0.5, arr))
            const side = a.cx + a.hx >= W ? 1 : a.cx - a.hx < W * 0.1 && a.cx + a.hx < W * 0.8 ? -1 : 0
            return { ...a, cx: a.cx + side * a.hx * (1 - k), hx: a.hx * k, r: a.r + 40 * (1 - k) }
          }
          const main = seen.find((a) => a.cy - a.hy < H * 0.45) || seen[0]
          z.A = z.goal = rise(main)
          z.covA = cover(main.pic)
          lay(z.A, t, balls, 0, 1, nav)
          const other = seen.find((a) => a !== main)
          if (other) {
            z.B = rise(other)
            z.uni = true
            z.covB = cover(other.pic)
            lay(z.B, t, balls, 9, 1, nav)
          }
          z.ks = size(main)
          return z
        }
        z.A = z.goal = { ...read(0), cy: -4000, pic: "" }
        return z
      }
      z.A = z.goal = read(0)
      if (mode === "index") {
        const goal = z.A.pic
        if (!wall.cur || calm) { wall.cur = goal; wall.next = "" }
        if (!wall.next && goal !== wall.cur) { wall.next = goal; wall.k = 0 }
        if (wall.next) {
          wall.k += dt / (goal !== wall.next ? 0.3 : 0.65)
          const k = easeIO(clamp(wall.k))
          z.A = { ...z.goal, pic: wall.cur }
          z.B = { ...z.goal, pic: wall.next }
          z.turn = mix(-0.1, 1.3, k)
          z.sweep = [0.3, wall.way]
          z.wob = 9 * Math.sin(Math.PI * k)
          z.covB = cover(wall.next)
          z.covA = cover(wall.cur)
          if (wall.k >= 1) { wall.cur = wall.next; wall.next = "" }
        } else z.covA = cover(wall.cur)
      }
      lay(z.goal, t, balls, 0, 1, nav)
      z.ks = size(z.goal)
      return z
    }

    /** Swap the page the visitor asked for in behind the film. */
    const commit = () => {
      const old = now.current
      const to = { ...want }
      if (!old.menu) tops[old.route] = sc.scrollTop
      const moved = to.route !== old.route
      if (moved) wall.cur = wall.next = ""
      flushSync(() => { setView(to); if (moved && to.route === "work" && !back) setActive(0) })
      now.current = to
      if (moved) sc.scrollTop = back ? tops[to.route] || 0 : 0
      back = false
      roll.on = false
      was = sc.scrollTop
      collect()
      s = aim()
      if (mode === "stations") { s = Math.round(s); sc.scrollTop = was = s * H }
      fit()
      type()
      dress(s)
      parts.forEach((n, i) => n.toggleAttribute("data-live", i === Math.round(s)))
      const f = to.menu ? menuEl.current?.querySelector("button") : old.menu && !moved ? el.querySelector(".ip-menu-b") : pg.querySelector("h1")
      ;(f as HTMLElement | null)?.focus({ preventScroll: true })
      drawn = ""
    }
    const aim = () => (mode === "stations" ? clamp(sc.scrollTop / H, 0, Math.max(0, stops.length - 1)) : 0)
    const shows = (g: Glyph[]) => g.length > 0 && g[0].y > nav && g[0].y < H && (!g[0].el || getComputedStyle(g[0].el).opacity !== "0")

    /** Change the page now. The old copy stays a moment as a fading print; letters the new heading needs leave it and fly over. */
    const cross = (link: Element | null) => {
      const scene = now.current.menu ? (menuEl.current as HTMLElement) : sc
      const bigs = Array.from(scene.querySelectorAll("[data-big]"))
      const had = bigs.map((n, i) => ({ i, text: n.firstElementChild?.textContent || "", g: glyphs(n) })).filter((x) => shows(x.g))
      const from = link ? { i: -1, text: (link.querySelector("[data-big]")?.firstElementChild || link).textContent || "", g: glyphs(link.querySelector("[data-big]") || link) } : null
      ghost?.remove()
      ghost = scene.cloneNode(true) as HTMLElement
      ghost.classList.add("ip-ghost")
      ghost.setAttribute("aria-hidden", "true")
      ghost.inert = true
      if (now.current.menu) ghost.style.background = "none"
      const typed = Array.from(scene.querySelectorAll("input,textarea")) as HTMLInputElement[]
      ghost.querySelectorAll("input,textarea").forEach((n, i) => { (n as HTMLInputElement).value = typed[i].value })
      const top = scene.scrollTop
      const old = ghost
      el.appendChild(old)
      old.scrollTop = top
      commit()
      const next = now.current.menu ? (menuEl.current as HTMLElement) : parts.length ? parts[Math.round(s)] : pg
      const head = Array.from(next.querySelectorAll("[data-big]")).find((n) => shows(glyphs(n)))
      const text = head?.firstElementChild?.textContent || ""
      const src = had.find((x) => x.text === text) || (from && from.text.includes(text) ? from : null) || had[0] || null
      const list = Array.from(next.querySelectorAll("[data-big]")).filter((n) => n !== head).flatMap(glyphs).filter((g) => g.y > 0 && g.y < H).map((g, i) => ({ g, from: null as Glyph | null, i }))
      if (head) {
        const g = glyphs(head)
        const two = src ? pair(src.g.map((x) => x.ch).join(""), g.map((x) => x.ch).join("")) : []
        g.forEach((x, i) => { const m = two.find((p) => p[1] === i); list.push({ g: x, from: m && src ? src.g[m[0]] : null, i }) })
        if (src && src.i >= 0) { const chars = old.querySelectorAll("[data-big]")[src.i].querySelectorAll(".ip-ch"); two.forEach((p) => { (chars[p[0]] as HTMLElement).style.visibility = "hidden" }) }
      }
      // the contact sheet has the whole width to clear before there is room for the form
      flip = { t: now.current.route === "contact" ? -0.16 : 0, go: list, rest: (Array.from(next.querySelectorAll("[data-m]")) as HTMLElement[]).filter((n) => n.getBoundingClientRect().top < el.getBoundingClientRect().bottom) }
      turnCopy(0)
      window.setTimeout(() => { old.remove(); if (ghost === old) ghost = null }, 260)
    }
    const turnCopy = (dt: number) => {
      if (!flip) return
      flip.t += dt * (trip ? trip.rate : 1)
      const now = flip.t
      let done = true
      for (const { g, from, i } of flip.go) {
        if (from) {
          const k = easeIO(clamp((now - i * 0.012) / 0.72))
          if (k < 1) done = false
          put(g.el, (from.x - g.x) * (1 - k), (from.y - g.y) * (1 - k), mix(from.fs / g.fs, 1, k), 1)
        } else {
          const o = smooth(0, 1, (now - 0.24 - Math.min(i, 20) * 0.016) / 0.4)
          if (o < 1) done = false
          put(g.el, 0, g.fs * 0.3 * (1 - o), 0.35 + 0.65 * o, o)
        }
      }
      flip.rest.forEach((e, i) => {
        const o = smooth(0, 1, (now - 0.34 - Math.min(i, 8) * 0.045) / 0.4)
        if (o < 1) done = false
        put(e, 0, 24 * (1 - o), 1, o)
      })
      if (done) { flip = null; dressed = "" }
    }
    const depart = (pic: string, link: Element | null) => { trip = { t: 0, rate: 1, from: null, s0: s, pic, link, seed: false }; roll.on = false }

    api.current.go = (to, pushIt, from) => {
      const same = to.route === want.route && to.menu === want.menu
      if (same) {
        if (pushIt && to.route === now.current.route) api.current.top()
        return
      }
      if (pushIt && to.route !== want.route) {
        tops[now.current.route] = sc.scrollTop
        try {
          const state = { ...window.history.state, [ROUTE_KEY]: to.route }
          const address = new URL(window.location.href)
          if (to.route === "home") address.searchParams.delete("page")
          else address.searchParams.set("page", to.route)
          // a sandboxed frame may not change its address, but Back still works there
          try { window.history.pushState(state, "", address) } catch { window.history.pushState(state, "") }
        } catch { /* some embeds refuse history; the pages still change without it */ }
      }
      back = !pushIt
      want = { ...to }
      if (calm) return commit()
      if (!gl) return void fold()
      if (boot < 2) return
      if (trip) { trip.rate = 2.6; return }
      const a = document.activeElement
      depart(from instanceof HTMLElement ? from.dataset.pic || "" : "", pushIt && a && sc.contains(a) && a.tagName === "A" ? a : null)
    }
    // without WebGL a painted sheet does the film's job
    let folding = false
    const fold = async () => {
      if (folding) return
      folding = true
      const sh = sheet.current as HTMLDivElement
      await sh.animate([{ translate: "0 101%" }, { translate: "0 0" }], { duration: 460, easing: "cubic-bezier(.6,0,.3,1)", fill: "forwards" }).finished
      commit()
      await sh.animate([{ translate: "0 0" }, { translate: "0 -101%" }], { duration: 560, delay: 60, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" }).finished
      sh.getAnimations().forEach((a) => a.cancel())
      folding = false
      if (want.route !== now.current.route || want.menu !== now.current.menu) void fold()
    }
    const send = (to: number, w: number) => {
      const most = sc.scrollHeight - sc.clientHeight
      if (!roll.on) { roll.x = sc.scrollTop; roll.v = 0 }
      roll.on = true
      roll.to = clamp(to, 0, most)
      roll.w = w
    }
    const glide = (to: number) => { if (calm) sc.scrollTop = to; else send(to, 5) }
    api.current.top = () => glide(0)
    api.current.relay = () => { if (parts.length) type(); else collect(); dress(s) }
    api.current.stir = () => {
      const a = shot?.A
      if (!a || calm) return
      const an = Math.random() * 6.28
      const x = a.cx + a.hx * (Math.random() * 2 - 1), y = a.cy + a.hy * (Math.random() * 2 - 1)
      push.splice(0, 6, x, y, x + 30 * Math.cos(an), y + 30 * Math.sin(an), Math.cos(an) * 0.7, Math.sin(an) * 0.7)
    }
    api.current.pop = (e) => {
      const a = shot?.A
      if (!a || !gl || calm || pull.far > 6) return
      const o = el.getBoundingClientRect()
      let x = e.clientX - o.left, y = e.clientY - o.top
      if (e.detail === 0) {
        const g = strokes(a.key.split("/"))
        const p = g.prims[Math.floor(Math.random() * g.prims.length)]
        const mx = p[3] >= 0 ? (p[0] + p[2]) / 2 : p[0] + (p[3] === -2 || p[3] === -3 ? 0.7 : -0.7) * (p[2] - 0.6), my = p[3] >= 0 ? (p[1] + p[3]) / 2 : p[1] + (p[3] <= -3 ? 0.7 : -0.7) * (p[2] - 0.6)
        x = a.cx + (mx - g.w / 2) * a.u
        y = a.cy + (my - g.h / 2) * a.u
      }
      const p = pops.reduce((m, v) => (v.t > m.t ? v : m), pops[0])
      Object.assign(p, { x, y, r: a.u * 1.5, t: 0, seed: Math.random() * 6 })
    }

    Object.assign(mold, { was: 0, now: 0, t: 9, from: 0 })
    // --- the liquid: every ball has its own weight, tied to its neighbours and to its place on the page
    const drops = Array.from({ length: 18 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, w: 0, gx: 0, gy: 0, free: false, tied: true, host: -1, rx: 0, ry: 0, hot: 0, calm: 0 }))
    const press = { hit: -1, x: 0, y: 0, t: 0, wait: false }
    let chain = 11, sWas = 0
    const z0 = () => (shot ? shot.ks / (chain === 9 ? 0.085 : 0.075) : 400)
    /** Is ball i still joined to the one after it? */
    const joined = (i: number) => i >= 0 && i < 17 && drops[i].tied && mold.now !== 4 && (chain === 9 ? i !== 8 : i < 10)
    /** Every ball in the same piece as ball i. */
    const body = (i: number) => {
      const out = [i]
      for (let j = i; joined(j - 1); j--) out.push(j - 1)
      for (let j = i; joined(j); j++) out.push(j + 1)
      return out
    }
    const mend = (list: number[]) => list.forEach((i) => { drops[i].free = false; drops[i].host = -1; drops[i].tied = true; if (i) drops[i - 1].tied = true })
    const ALL = drops.map((_, i) => i)
    /** The next shape, starting from where it was touched. */
    const reshape = (from: number) => {
      mend(ALL)
      Object.assign(mold, { was: mold.now, now: (mold.now + 1) % FORMS, t: calm ? 9 : 0, from: from < chain ? from : chain >> 1 })
      drawn = ""
      if (calm) return
      const cx = balls[from * 4], cy = balls[from * 4 + 1]
      drops.forEach((m, i) => {
        const dx = balls[i * 4] - cx, dy = balls[i * 4 + 1] - cy, d = Math.hypot(dx, dy) + 30
        m.vx += (dx / d) * 420
        m.vy += (dy / d) * 420
      })
    }
    api.current.reshape = () => reshape(chain >> 1)
    const hands = (z: Shot, dt: number) => {
      chain = z.goal.kind === 1 ? 9 : 11
      // on the way to another stop everything gathers again, so the whole liquid makes the trip
      if (trip || Math.abs(s - sWas) > 0.002) {
        mend(ALL)
        if (pull.on) { pull.on = false; el.removeAttribute("data-wet") }
      }
      sWas = s
      const n = Math.ceil(dt / 0.008), h = dt / n
      const X = (i: number) => balls[i * 4] + drops[i].x, Y = (i: number) => balls[i * 4 + 1] + drops[i].y, R = (i: number) => balls[i * 4 + 3]
      for (let q0 = 0; q0 < n; q0++) {
        for (let i = 0; i < 18; i++) {
          const m = drops[i]
          if (R(i) < 0.8) { Object.assign(m, { x: 0, y: 0, vx: 0, vy: 0, free: false, host: -1, tied: true }); continue }
          let fx = 0, fy = 0, damp = 1.3
          const tug = (x: number, y: number, k: number, d: number) => { fx += (x - m.x) * k; fy += (y - m.y) * k; damp = Math.max(damp, d) }
          if (m.host >= 0 && R(m.host) >= 0.8) tug(X(m.host) + m.rx - balls[i * 4], Y(m.host) + m.ry - balls[i * 4 + 1], 140, 11)
          else if (!m.free) tug(0, 0, 62, 5)
          if (joined(i)) tug(drops[i + 1].x, drops[i + 1].y, 170, 0)
          if (joined(i - 1)) tug(drops[i - 1].x, drops[i - 1].y, 170, 0)
          if (pull.on && m.w > 0.04) tug(m.gx + pull.px * m.w, m.gy + pull.py * m.w, 1500 * m.w, 46 * m.w)
          const k = Math.exp(-damp * h)
          m.vx = clamp((m.vx + fx * h) * k, -3200, 3200)
          m.vy = clamp((m.vy + fy * h) * k, -3200, 3200)
          m.x += m.vx * h
          m.y += m.vy * h
        }
      }
      for (let i = 0; i < 18; i++) {
        const m = drops[i]
        if (R(i) < 0.8) continue
        const j = i + 1
        // pulled too thin, it snaps, and the piece in the hand is the one that comes away
        if (pull.on && joined(i) && Math.hypot(X(i) - X(j), Y(i) - Y(j)) > Math.hypot(balls[i * 4] - balls[j * 4], balls[i * 4 + 1] - balls[j * 4 + 1]) + (R(i) + R(j)) * 1.2) {
          m.tied = false
          const a = body(i), b = body(j)
          const grip = (x: number[]) => x.reduce((n, c) => Math.max(n, drops[c].w), 0)
          for (const c of grip(a) > grip(b) ? a : b) drops[c].free = true
        }
        if (!m.free || (pull.on && m.w > 0.04)) continue
        // loose pieces bounce off the edges of the view
        const r = R(i), x = X(i), y = Y(i)
        if (x < r || x > W - r) { m.x += clamp(x, r, W - r) - x; m.vx = Math.abs(m.vx) * (x < r ? 0.6 : -0.6) }
        if (y < nav + r || y > H - r) { m.y += clamp(y, nav + r, H - r) - y; m.vy = Math.abs(m.vy) * (y < nav + r ? 0.6 : -0.6) }
        if (m.host >= 0) continue
        const mine = body(i), speed = Math.hypot(m.vx, m.vy)
        // two that touch become one
        for (let c = 0; c < 18 && speed < 420; c++) {
          if (R(c) < 0.8 || mine.includes(c) || (pull.on && drops[c].w > 0.04) || Math.hypot(X(c) - x, Y(c) - y) > (R(c) + r) * 0.82) continue
          if (mine.length > 1 || i < (chain === 9 ? 18 : 11) && mold.now !== 4) mend(mine)
          else if (drops[c].host < 0 && (R(c) >= r || c < 11)) { m.host = c; m.rx = (x - X(c)) * 0.55; m.ry = (y - Y(c)) * 0.55 }
          break
        }
        // nothing comes to rest on top of the copy
        m.calm = speed < 24 ? m.calm + dt : 0
        if (m.calm > 0.5) {
          m.calm = 0
          const o = el.getBoundingClientRect()
          if (document.elementFromPoint(o.left + x, o.top + y)?.closest("a,p,h1,h2,h3,li,form,dl")) mend(mine)
        }
      }
      for (let i = 0; i < 18; i++) {
        const m = drops[i]
        const near0 = pull.on ? m.w : ptr.in && Math.hypot(balls[i * 4] + m.x - ptr.x, balls[i * 4 + 1] + m.y - ptr.y) < R(i) * 1.3 + 8 ? 1 : 0
        m.hot += (near0 - m.hot) * (1 - Math.exp(-dt * 9))
        balls[i * 4] += m.x
        balls[i * 4 + 1] += m.y
        balls[i * 4 + 3] *= 1 + 0.12 * m.hot
      }
    }

    const step = (stamp: number) => {
      raf = requestAnimationFrame(step)
      const real = (stamp - last) / 1000
      const dt = clamp(real, 0.001, 0.05)
      last = stamp
      if (document.hidden) return
      if (gl && gl.lost()) {
        gl = null
        trip = null
        if (now.current.route !== want.route || now.current.menu !== want.menu) commit()
        setFlat(true)
        setSeeded(false)
        setReady(true)
      }
      if (!gl && boot < 2) {
        boot = 2
        setSeeded(false)
        setReady(true)
      }
      // --- loading: the drop grows with what has really arrived
      if (boot === 0 && gl) {
        const k = gl.poll()
        if (k < 0) { gl.close(); gl = null; setFlat(true); return }
        bootT += dt
        const part = k * 0.75 + (fonts || bootT > 3 ? 0.25 : 0)
        prog += (part - prog) * (1 - Math.exp(-dt * 7))
        const g = seed.current?.querySelector("g")
        if (g) g.style.transform = "scale(" + (0.3 + 0.7 * smooth(0, 0.985, prog)) + ")"
        if (prog > 0.6) seed.current?.setAttribute("data-set", "")
        if (part < 1 || (!calm && (prog < 0.985 || bootT < 0.7))) return
        boot = 1
        bootT = 0
        first()
        measure()
        collect()
        fit()
        s = aim()
        gl.pic(stops[0]?.dataset.pic || "")
        // draw the opening shot a few times out of sight and settle on a sharpness this machine can keep up with
        gl.cv.style.visibility = "hidden"
        const dry = compose(0)
        const ms = gl.cost(dry)
        if (ms > 10) { q = Math.max(0.8, q * Math.sqrt(10 / ms)); gl.resize(W, H, q); gl.cost(dry) }
        if (calm) gl.cv.style.visibility = ""
        if (calm) { boot = 2; setSeeded(false); setReady(true) }
        return
      }
      if (boot === 1 && gl) {
        bootT += dt
        const A = { kind: 1, key: "", cx: W / 2, cy: H / 2, hx: SEED, hy: SEED, u: 1, v: 1, r: SEED, q: [0, 0, 1, 1], pic: "", sx: 1, sy: 1, room: 0 } as Stop
        const k = clamp((bootT - 0.05) / 0.5)
        balls.fill(0)
        t += dt
        gl.frame({ A, B: null, goal: A, mix: 0, uni: false, turn: -0.1, sweep: [1, 0], covA: 1.3, covB: 1.3, balls, ks: 1, off: mix(-SEED - 6, 0, easeIO(k)), wob: 5 * Math.sin(k * Math.PI), rim: 1, lit: k, edge: 9, clip: -999, pops: new Float32Array(16), push }, dt, t)
        gl.cv.style.visibility = ""
        if (k >= 1) {
          boot = 2
          setSeeded(false)
          setReady(true)
          trip = { t: 0, rate: 1, from: A, s0: s, pic: "", link: null, seed: true }
          const scene = parts.length ? parts[Math.round(s)] : pg
          flip = { t: -0.25, go: Array.from(scene.querySelectorAll("[data-big]")).flatMap(glyphs).map((g, i) => ({ g, from: null, i })), rest: Array.from(scene.querySelectorAll("[data-m]")) as HTMLElement[] }
          dress(s)
          turnCopy(0)
        }
        return
      }

      // --- scroll
      if (roll.on) {
        // critically damped: it can change its mind at any speed without a jolt
        const a = roll.w * roll.w * (roll.to - roll.x) - 2 * roll.w * roll.v
        roll.v += a * dt
        roll.x += roll.v * dt
        if (Math.abs(roll.to - roll.x) < 0.4 && Math.abs(roll.v) < 8) { roll.x = roll.to; roll.on = false }
        sc.scrollTop = roll.x
      }
      const top = roll.on ? roll.x : sc.scrollTop
      if (Math.abs(top - was) > 0.5) { way = top > was ? 1 : -1; was = top; if (!roll.on) idle = 0 }
      const goal = mode === "stations" ? clamp(top / H, 0, Math.max(0, stops.length - 1)) : 0
      if (trip && !trip.from) s = mix(trip.s0, Math.round(trip.s0), smooth(0, 0.16, trip.t))
      else s = calm ? Math.round(goal) : Math.abs(goal - s) < 0.0004 ? goal : s + (goal - s) * (1 - Math.exp(-dt * 22))
      idle += dt
      if (mode === "stations" && !calm && !trip && idle > 0.1 && !ptr.on && !(roll.on && roll.w < 8)) {
        const to = rest(roll.on ? roll.to / H : goal, way) * H
        if (Math.abs(to - top) > 1) send(to, 7)
      }
      dress(s)
      parts.forEach((n, i) => { const on = Math.abs(s - i) < 0.3; if (on !== n.hasAttribute("data-live")) n.toggleAttribute("data-live", on) })
      turnCopy(dt)
      if (mode === "index") {
        const rows = pg.querySelectorAll("[data-row]")
        const mid = W / H < 1 && W <= 760 ? (nav + H * 0.4 + H) / 2 : H / 2
        let best = 0, gap = 1e9
        rows.forEach((n, i) => {
          const r = n.getBoundingClientRect()
          const d = Math.abs(r.top + r.height / 2 - el.getBoundingClientRect().top - mid)
          if (d < gap) { gap = d; best = i }
        })
        if (best !== near) { if (near >= 0 || sc.scrollTop > 4) setActive(best); wall.way = best < near ? -1 : 1; near = best }
      }
      if (!gl || !stops.length) return

      // --- the film
      if (!calm) t += dt
      arr += dt / 1.5
      // pictures arrive one at a time while nothing is moving: this page's first, then the rest of the work
      if (!trip && nextPic <= 0) {
        const u = stops.map((n) => n.dataset.pic || "").concat(api.current.pics).find((x) => x && !gone.has(x))
        if (u) { gone.add(u); gl.pic(u); nextPic = 0.12 }
      }
      nextPic -= dt
      edge += ((over ? 26 : 9) - edge) * (1 - Math.exp(-dt * 8))
      let z = compose(dt)
      gl.age(calm ? 1 : dt / 0.6)

      if (trip && !trip.from) {
        // half a breath for the old shape to come to rest and a second picture to draw in
        trip.t += dt
        const two = z.uni && z.B
        const keep = two && z.B && z.B.pic === trip.pic ? z.B : z.A
        if (two && z.B) {
          const gone = keep === z.B ? z.A : z.B
          const k = 1 - smooth(0, 0.16, trip.t)
          gone.hx *= k; gone.hy *= k; gone.r *= k
          for (let i = keep === z.B ? 0 : 36; i < (keep === z.B ? 36 : 72); i += 4) balls[i + 3] *= k
        }
        if (trip.t >= 0.16 || (!two && Math.abs(trip.s0 - Math.round(trip.s0)) < 0.01)) {
          trip.from = two ? { ...keep } : { ...z.goal, pic: z.goal.pic && wall.cur ? wall.cur : z.goal.pic }
          trip.t = 0
          cross(trip.link)
          z = compose(0)
        }
      }
      if (trip && trip.from) {
        const from = trip.from
        trip.t += (dt * trip.rate) / (trip.seed ? 1.15 : 0.95)
        const x = clamp(trip.t)
        const k = smooth(0, 1, 1 - Math.pow(1 - x, 1.5))
        const goal = z.goal
        blend(z, from, goal, k)
        z.covA = from.pic ? cover(from.pic) : 1.3
        z.covB = goal.pic ? cover(goal.pic) : 1.3
        pour(z, from, goal, k)
        z.clip = trip.seed ? mix(-90, nav, k) : nav - 70 * Math.sin(Math.PI * k)
        if (trip.seed) z.rim = 1 - smooth(0, 0.5, k)
        if (x >= 1) {
          trip = null
          arr = 0
          if (want.route !== now.current.route || want.menu !== now.current.menu) depart("", null)
        }
      }
      // --- hands
      if (calm) mold.t = 9
      else { mold.t += dt; hands(z, dt) }
      pops.forEach((p, i) => {
        p.t += dt
        // it bursts open, overshoots, stays a moment, then the film closes over it
        const k = p.t < 0.55 ? 1 - Math.exp(-p.t * 13) * Math.cos(p.t * 20) : 1 - easeIO(clamp((p.t - 0.55) / 0.95))
        z.pops.set([p.x, p.y, trip ? 0 : p.r * k, p.seed], i * 4)
      })
      z.edge = edge
      z.lit = z.A.kind === 1 && !z.B ? 0.6 : 1
      const sig = calm ? [s, W, H, q, z.A.key, z.A.pic, z.A.cy, z.covA, z.B?.cy, z.covB, now.current.route, now.current.menu, mold.now].join() : ""
      if (!calm || sig !== drawn) gl.frame(z, calm ? 0 : dt, t)
      drawn = sig
      push[4] = push[5] = 0
      shot = z
      if (!trip && real < 0.25 && ++slow.n > 20) {
        slow.sum += real
        if (slow.n === 65) {
          if (slow.sum / 45 > 0.021 && q > 0.6) { q = Math.max(0.6, q * 0.8); gl.resize(W, H, q); gl.frame(z, 0, t) }
          slow.n = 0
          slow.sum = 0
        }
      }
    }

    // --- the visitor
    const at = (e: PointerEvent) => { const o = el.getBoundingClientRect(); return [e.clientX - o.left, e.clientY - o.top] }
    let lastMove = 0
    const move = (e: PointerEvent) => {
      const [x, y] = at(e)
      const dt = clamp((e.timeStamp - lastMove) / 1000, 0.006, 0.1)
      if (!calm && e.timeStamp - lastMove < 200) push.splice(0, 6, ptr.x, ptr.y, x, y, clamp(((x - ptr.x) / H / dt) * 0.42, -1.4, 1.4), clamp(((y - ptr.y) / H / dt) * 0.42, -1.4, 1.4))
      // passing by leaves a wake: whatever liquid is close gets carried along a little
      if (!calm && !pull.on && !trip && e.pointerType !== "touch" && e.timeStamp - lastMove < 200) {
        const vx = clamp((x - ptr.x) / dt, -1600, 1600), vy = clamp((y - ptr.y) / dt, -1600, 1600)
        drops.forEach((m, i) => {
          const r = balls[i * 4 + 3] + 34
          const g = Math.exp(-((balls[i * 4] - x) ** 2 + (balls[i * 4 + 1] - y) ** 2) / (r * r))
          m.vx += vx * g * 0.09
          m.vy += vy * g * 0.09
        })
      }
      lastMove = e.timeStamp
      ptr.in = e.pointerType !== "touch"
      ptr.x = x
      ptr.y = y
      if (pull.on) { pull.px = x - pull.ax; pull.py = y - pull.ay; pull.far = Math.max(pull.far, Math.hypot(pull.px, pull.py)) }
      if (!pull.on && e.pointerType !== "touch") {
        if (shot && !trip && under(x, y, e.target as Element, 12) >= 0) el.setAttribute("data-wet", "")
        else el.removeAttribute("data-wet")
      }
      over = !!(e.target as Element).closest?.("[data-open],.ip-pj-next")
    }
    /** The ball under a point, or -1. A link or a field under it always wins. */
    const under = (x: number, y: number, on: Element, reach: number) => {
      if (on.closest?.("a,input,textarea,label,li button,.ip-menu,.ip-menu-b,.ip-key")) return -1
      let hit = -1, least = 1e9
      for (let i = 0; i < 18; i++) {
        const r = balls[i * 4 + 3]
        const d = Math.hypot(balls[i * 4] - x, balls[i * 4 + 1] - y) - r
        if (r > 2 && d < Math.max(r * 0.3, reach) && d < least) { least = d; hit = i }
      }
      return hit
    }
    const hold = (i: number, x: number, y: number) => {
      const own = body(i)
      Object.assign(pull, { on: true, ax: x, ay: y, px: 0, py: 0, far: 0 })
      const R = own.length > 1 ? z0() * 0.17 : 1e4
      drops.forEach((m, j) => {
        m.w = own.includes(j) ? Math.exp(-((balls[j * 4] - x) ** 2 + (balls[j * 4 + 1] - y) ** 2) / (R * R)) : 0
        m.gx = m.x
        m.gy = m.y
      })
      if (own.length === 1) { drops[i].free = true; drops[i].host = -1; drops[i].w = 1 }
      el.setAttribute("data-wet", "held")
    }
    const down = (e: PointerEvent) => {
      ptr.on = true
      pull.far = 0
      press.hit = -1
      roll.on = false
      if (e.button || !shot || trip) return
      const [x, y] = at(e)
      ptr.x = x
      ptr.y = y
      const touch = e.pointerType === "touch"
      const i = under(x, y, e.target as Element, touch ? 18 : 12)
      if (i < 0) return
      Object.assign(press, { hit: i, x, y, t: e.timeStamp, wait: touch })
      if (calm || touch) return
      e.preventDefault()
      hold(i, x, y)
    }
    // a finger that starts on the liquid and moves up or down at once means to scroll; anything else takes hold of it
    const finger = (e: TouchEvent) => {
      if (pull.on) { if (e.cancelable) e.preventDefault(); return }
      if (!press.wait || press.hit < 0 || calm || e.touches.length > 1) return
      press.wait = false
      const o = el.getBoundingClientRect()
      const dx = e.touches[0].clientX - o.left - press.x, dy = e.touches[0].clientY - o.top - press.y
      if (!e.cancelable || (body(press.hit).length > 1 && e.timeStamp - press.t < 160 && Math.abs(dy) > Math.abs(dx))) { press.hit = -1; return }
      e.preventDefault()
      hold(press.hit, press.x, press.y)
    }
    const up = () => {
      ptr.on = false
      if (pull.on) { pull.on = false; el.removeAttribute("data-wet") }
      press.wait = false
      idle = 0
    }
    const click = (e: MouseEvent) => {
      const tap = press.hit >= 0 && pull.far <= 6 && e.detail > 0
      if (!tap && pull.far <= 6) return
      e.preventDefault()
      e.stopPropagation()
      if (tap) reshape(press.hit)
      press.hit = -1
      pull.far = 0
    }
    const leave = () => { ptr.in = false }
    const halt = () => { roll.on = false; idle = 0 }
    const wheel = (e: WheelEvent) => {
      if (calm || e.ctrlKey || e.defaultPrevented || now.current.menu || trip || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { if (trip) e.preventDefault(); return }
      const box = (e.target as Element).closest?.("textarea")
      if (box && box.scrollHeight > box.clientHeight) return
      const by = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1)
      const from = roll.on && roll.w > 8 ? roll.to : roll.on ? roll.x : sc.scrollTop
      const most = sc.scrollHeight - sc.clientHeight
      idle = 0
      // at either end the wheel belongs to whatever this page sits in
      if (!roll.on && ((by < 0 && from <= 0.5) || (by > 0 && from >= most - 1))) return
      e.preventDefault()
      send(from + by, 11)
    }
    const focus = (e: FocusEvent) => {
      const st = (e.target as Element).closest?.("[data-st]") as HTMLElement | null
      if (!st || mode !== "stations" || !(e.target as Element).matches(":focus-visible")) return
      const i = Number(st.dataset.st)
      if (Math.abs(i - aim()) > 0.06 && (e.target as Element).tagName !== "H1") glide(i * H)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && want.menu) return api.current.go({ route: want.route, menu: false }, true, null)
      if (e.key !== "Tab" || !now.current.menu) { if (/^(Arrow|Page|Home|End| )/.test(e.key)) halt(); return }
      const f = Array.from((menuEl.current as HTMLElement).querySelectorAll("a,button")) as HTMLElement[]
      const i = f.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus() }
    }
    const here = () => routeFrom((window.history.state || {})[ROUTE_KEY] || new URLSearchParams(window.location.search).get("page"), api.current.ids)
    const popped = () => {
      const route = here()
      if (route === want.route && !want.menu) return
      api.current.go({ route, menu: false }, false, null)
    }
    const calmer = () => { calm = calmQ.matches; drawn = "" }

    const asked = here()
    if (asked !== now.current.route) {
      want = { route: asked, menu: false }
      now.current = want
      setView(want)
    }
    const oldWay = window.history.scrollRestoration
    try { window.history.scrollRestoration = "manual" } catch { /* not ours to set here */ }
    const giveBack = () => { try { window.history.scrollRestoration = oldWay } catch { /* same */ } }
    Promise.race([document.fonts.load('40px "Marcellus"').then(() => document.fonts.load('18px "Hanken Grotesk"')), new Promise((ok) => window.setTimeout(ok, 2600))]).finally(() => { fonts = true })

    const ro = new ResizeObserver(measure)
    ro.observe(el)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerdown", down)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    el.addEventListener("click", click, true)
    el.addEventListener("wheel", wheel, { passive: false })
    el.addEventListener("touchstart", halt, { passive: true })
    el.addEventListener("touchmove", finger, { passive: false })
    el.addEventListener("pointerleave", leave)
    el.addEventListener("focusin", focus)
    el.addEventListener("keydown", key)
    window.addEventListener("popstate", popped)
    window.addEventListener("pagehide", giveBack)
    calmQ.addEventListener("change", calmer)
    raf = requestAnimationFrame((n) => {
      gl = openFilm(film.current as HTMLDivElement)
      if (!gl) setFlat(true)
      last = n
      measure()
      collect()
      step(n)
    })
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerdown", down)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
      el.removeEventListener("click", click, true)
      el.removeEventListener("wheel", wheel)
      el.removeEventListener("touchstart", halt)
      el.removeEventListener("touchmove", finger)
      el.removeEventListener("pointerleave", leave)
      el.removeEventListener("focusin", focus)
      el.removeEventListener("keydown", key)
      window.removeEventListener("popstate", popped)
      window.removeEventListener("pagehide", giveBack)
      calmQ.removeEventListener("change", calmer)
      giveBack()
      ghost?.remove()
      gl?.close()
    }
  }, [])

  const goTo: Go = (to, from) => api.current.go({ route: to, menu: false }, true, from || null)
  const kit: Kit = {
    go: goTo,
    href: (to) => (to === "home" ? "?" : "?page=" + to) + tail,
    flat, tall, email, fullName, links,
    top: () => api.current.top(),
    find: (x) => root.current?.querySelector(x) || null,
  }
  const at = projects.findIndex((p) => p.id === view.route)
  const nav = [["work", "Work"], ["about", "About"], ["contact", "Contact"]]
  const here = (r: string) => view.route === r || (r === "work" && at >= 0)
  const wait = ready ? undefined : ""

  return (
    <div ref={root} className={"ip " + className} style={{ height }} data-flat={flat ? "" : undefined}>
      <style>{CSS}</style>
      <header className={"ip-nav" + (view.menu ? " ip-hush" : "")} data-wait={wait}>
        <To kit={kit} to="home" className="ip-brand">{fullName}</To>
        <nav aria-label="Pages">{nav.map(([r, l]) => <To key={r} kit={kit} to={r} current={here(r)}><span className="ip-t" data-on={here(r) ? "" : undefined}>{l}</span></To>)}</nav>
        <button type="button" className="ip-menu-b" aria-expanded={view.menu} onClick={() => api.current.go({ route: view.route, menu: true }, true, null)}>Menu</button>
        {flat ? null : <button type="button" className="ip-key" aria-label="Reshape the liquid" onClick={() => api.current.reshape()}>Reshape</button>}
      </header>
      <div ref={scroller} className={"ip-scroll" + (view.menu ? " ip-hush" : "")} data-wait={wait}>
        <div ref={page} className="ip-page">
          {at >= 0 ? <Project key={projects[at].id} kit={kit} p={projects[at]} next={projects[(at + 1) % projects.length]} />
            : view.route === "work" ? <Work kit={kit} projects={projects} active={Math.min(active, projects.length - 1)} setActive={setActive} />
            : view.route === "about" ? <About kit={kit} about={about} />
            : view.route === "contact" ? <Contact kit={kit} stir={() => api.current.stir()} />
            : <Home kit={kit} name={name} line={line} cta={cta} projects={projects} services={services} onPop={(e) => api.current.pop(e)} />}
        </div>
      </div>
      {view.menu ? (
        <div ref={menuEl} className="ip-menu" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="ip-menu-x"><button type="button" onClick={() => api.current.go({ route: view.route, menu: false }, true, null)}>Close</button></div>
          <ul>{[["home", "Home"], ...nav].map(([r, l]) => <li key={r}><To kit={kit} to={r} current={here(r)} move="1">{l}</To></li>)}</ul>
          <Pour kind={2} word="GO" pad=".18" flat={flat} tall={false} />
        </div>
      ) : null}
      <div ref={film} className="ip-film" aria-hidden="true" />
      <div ref={sheet} className="ip-sheet" aria-hidden="true" style={{ visibility: flat ? "visible" : "hidden" }} />
      {seeded ? (
        <svg ref={seed} className="ip-seed" viewBox="0 0 120 120" role="img" aria-label="Loading"><defs><linearGradient id={ring} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#28e0f0" /><stop offset=".4" stopColor="#3a3df0" /><stop offset=".7" stopColor="#c79bff" /><stop offset="1" stopColor="#ffe9a6" /></linearGradient></defs><g style={{ transform: "scale(.3)" }}><circle cx="60" cy="60" r={SEED} stroke={"url(#" + ring + ")"} /></g></svg>
      ) : null}
    </div>
  )
}
