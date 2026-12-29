"use client"

import * as React from "react"

/**
 * Glowing Feature Cards: tall black cards, each holding one large shape made of light.
 * The shape turns into the next picture of its feature:
 *   motion   ribbon, loader ring, spring
 *   answers  open book, the lines that answer, a reply
 *   search   three sources into one list, the ranked list, a lens
 *   data     bars, ring chart, landscape
 * Open a card and it grows while the others make room.
 *
 * One WebGL2 canvas behind the cards. No images, fonts or packages.
 */

export interface GlowingFeature {
  title: string
  line: string
  detail: string
  /** Shown under the detail when `href` is set. */
  linkLabel?: string
  href?: string
  /** Which family of shapes the card shows. Left out, it follows the card's position. */
  art?: "motion" | "answers" | "search" | "data"
}

export interface GlowingFeatureCardsProps {
  /** One to eight cards. Without `art`, the four shapes repeat after the fourth. */
  items?: GlowingFeature[]
  /** Any CSS length. */
  height?: string | number
  /** Accessible name of the group. */
  label?: string
  className?: string
}

const ITEMS: GlowingFeature[] = [
  {
    title: "Motion interfaces",
    art: "motion",
    line: "Eased, never snappy",
    detail: "Kedhareswer builds React components that answer the hand: heroes, loaders and cards with some weight to them.",
    linkLabel: "See Project 01",
    href: "#project-01",
  },
  {
    title: "Document answers",
    art: "answers",
    line: "Replies cite the page",
    detail: "Ask a PDF a question. The sentence that answers it comes back with the page it was found on.",
    linkLabel: "See Project 02",
    href: "#project-02",
  },
  {
    title: "Paper search",
    art: "search",
    line: "Three libraries, one list",
    detail: "One question goes out to three research libraries and comes home as a single ranked reading list.",
    linkLabel: "See Project 03",
    href: "#project-03",
  },
  {
    title: "Data notebooks",
    art: "data",
    line: "From raw file to chart",
    detail: "Drop in a file, fill the gaps, draw the chart and fit a line through it, all on one page.",
    linkLabel: "See Project 04",
    href: "#project-04",
  },
]

const CSS = `
.gfc-root{position:relative;width:100%;box-sizing:border-box;overflow:hidden;container-type:size;background:#141416;color:#fff;font-family:Geist,Inter,"Helvetica Neue",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.gfc-grid{--gfc-pad:clamp(14px,3.1cqw,26px);position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);height:min(100cqh,calc(var(--gfc-rt)*62cqw + 72px));box-sizing:border-box;display:grid;grid-template-columns:var(--gfc-ct);grid-template-rows:var(--gfc-lt);gap:clamp(10px,1.5cqw,22px);padding:max(36px,4cqh) max(16px,3cqw);margin:0;list-style:none;transition:grid-template-columns .85s cubic-bezier(.6,0,.12,1),grid-template-rows .85s cubic-bezier(.6,0,.12,1)}
.gfc-canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;pointer-events:none;display:block}
.gfc-card{position:relative;box-sizing:border-box;min-width:0;min-height:0;overflow:clip;border-radius:clamp(14px,1.5cqw,20px);background:#000;touch-action:pan-y}
.gfc-card:has(.gfc-hit:focus-visible){outline:2px solid #7fb0ff;outline-offset:3px}
.gfc-in{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;padding:var(--gfc-pad);pointer-events:none}
.gfc-title{margin:0;font-size:clamp(17px,3.85cqw,30px);line-height:1.08;font-weight:400;letter-spacing:-.035em;max-width:4.8em}
.gfc-line{margin:.62em 0 0;font-size:clamp(12.5px,2.1cqw,16px);line-height:1.3;letter-spacing:-.01em;color:#b3b4bd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .4s ease .35s}
.gfc-hit{position:absolute;inset:0;z-index:1;width:100%;border:0;padding:0;margin:0;background:none;border-radius:inherit;cursor:pointer;touch-action:pan-y;outline:none;-webkit-tap-highlight-color:transparent}
.gfc-num{position:absolute;z-index:2;right:var(--gfc-pad);top:var(--gfc-pad);font-size:clamp(12.5px,2.1cqw,15px);line-height:1.5;letter-spacing:.01em;color:#9c9da7;font-variant-numeric:tabular-nums;pointer-events:none;transition:opacity .4s ease .35s}
.gfc-mark{position:absolute;z-index:2;right:var(--gfc-pad);bottom:var(--gfc-pad);width:15px;height:15px;pointer-events:none;color:#c9cad2;transition:transform .7s cubic-bezier(.3,0,.1,1),color .3s}
.gfc-mark::before,.gfc-mark::after{content:"";position:absolute;left:0;top:7px;width:15px;height:1.5px;background:currentColor}
.gfc-mark::after{transform:rotate(90deg)}
.gfc-card:hover .gfc-mark{color:#fff}
.gfc-card[data-open="true"] .gfc-mark{transform:rotate(45deg);color:#fff}
.gfc-foot{position:absolute;left:var(--gfc-pad);right:calc(var(--gfc-pad) + 26px);bottom:calc(var(--gfc-pad) - 6px)}
.gfc-more{opacity:0;visibility:hidden;transform:translateY(12px);transition:opacity .14s ease-out,transform .2s ease,visibility 0s linear .2s}
.gfc-card[data-open="true"] .gfc-more{opacity:1;visibility:visible;transform:none;transition:opacity .6s ease .55s,transform .8s cubic-bezier(.2,.7,.1,1) .55s,visibility 0s linear .4s}
.gfc-detail{margin:0;font-size:clamp(13px,2.4cqw,17px);line-height:1.42;letter-spacing:-.012em;color:#e4e5ea;max-width:16.5em;text-wrap:pretty}
.gfc-link{display:inline-block;margin-top:.7em;padding:4px 0;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom;font-size:clamp(13px,2.25cqw,16px);letter-spacing:-.012em;color:#e4e5ea;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px;text-decoration-color:rgba(228,229,234,.4);pointer-events:auto;transition:opacity .4s ease .35s,color .25s,text-decoration-color .25s}
.gfc-link:hover{color:#fff;text-decoration-color:#fff}
.gfc-link:focus-visible{outline:2px solid #7fb0ff;outline-offset:3px;border-radius:2px}
.gfc-flat{position:absolute;inset:26% 0 4%;pointer-events:none;transition:inset .85s cubic-bezier(.6,0,.12,1)}
.gfc-flat svg{position:absolute;inset:0;width:100%;height:100%;max-width:none}
.gfc-card[data-open="true"] .gfc-flat{inset:4% 0 34% 24%}
@container (max-width:1100px){.gfc-grid[data-any="true"] .gfc-card[data-open="false"] :is(.gfc-line,.gfc-link,.gfc-num){opacity:0;visibility:hidden;transition:opacity .15s ease,visibility 0s linear .15s}}
@container (min-aspect-ratio:9/10) and (max-aspect-ratio:1.4999){.gfc-flat{inset:14% 0 12% 46%}}
@container (min-aspect-ratio:3/2){
.gfc-grid{--gfc-pad:clamp(14px,1.5cqw,26px);grid-template-columns:var(--gfc-cw);grid-template-rows:var(--gfc-lw);height:min(100cqh,calc(var(--gfc-rw)*34cqw + 72px))}
.gfc-title{font-size:clamp(17px,1.85cqw,30px)}
.gfc-line,.gfc-num{font-size:clamp(12.5px,1.05cqw,16px)}
.gfc-detail{font-size:clamp(13px,1.15cqw,17px)}
.gfc-link{font-size:clamp(13px,1.08cqw,16px)}
}
@media (prefers-reduced-motion:reduce){.gfc-root .gfc-grid,.gfc-root .gfc-line,.gfc-root .gfc-num,.gfc-root .gfc-mark,.gfc-root .gfc-more,.gfc-root .gfc-flat,.gfc-root .gfc-link,.gfc-root .gfc-card[data-open="true"] .gfc-more{transition:none}}
`

type Box = { x: number; y: number; w: number; h: number }

// #region logic
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => { const x = clamp(t, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10) }

const glide = (t: number) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x) }

/** One step of a damped spring: `x` is how hard a card has been stirred, `v` its speed. */
function spring(x: number, v: number, dt: number) {
  const n = Math.max(1, Math.ceil(dt / 0.008)), d = dt / n
  for (let i = 0; i < n; i++) { v += (-70 * x - 7.5 * v) * d; x += v * d }
  return [x, v]
}

/** The pictures each family goes through, as numbers the shader knows. */
const FORMS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]]
/** Run number `run` turns the first of these into the second. */
const pair = (kind: number, run: number) => [FORMS[kind][run % 3], FORMS[kind][(run + 1) % 3]]

/** Grid tracks for `n` cards in `cols` columns: the open card's column and row take more room. */
function tracks(n: number, cols: number, open: number) {
  const rows = Math.ceil(n / cols), size = (count: number, at: number, big: number, small: number) => Array.from({ length: count }, (_, i) => (open < 0 || count < 2 ? 1 : i === at ? big : small) + "fr").join(" ")
  return [size(cols, open % cols, cols > 2 ? 2.2 : 1.34, cols > 2 ? 0.85 : 0.66), size(rows, Math.floor(open / cols), 1.28, 0.72)]
}
// #endregion

const HEAD = `#version 300 es
precision highp float;
`
const NOISE = `
float h2(vec2 p){p=fract(p*vec2(.1031,.1030)+.17);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`
const PRISM = `
vec3 prism(float s){
 vec3 c=mix(vec3(.10,.10,.95),vec3(.42,.27,.86),smoothstep(0.,.16,s));
 c=mix(c,vec3(.78,.30,.62),smoothstep(.14,.32,s));c=mix(c,vec3(.98,.30,.16),smoothstep(.28,.44,s));
 c=mix(c,vec3(1.,.60,.14),smoothstep(.42,.58,s));c=mix(c,vec3(1.,.86,.46),smoothstep(.56,.72,s));
 c=mix(c,vec3(1.,.97,.90),smoothstep(.68,.78,s));return mix(c,vec3(.42,.84,1.),smoothstep(.78,.92,s));}
`
const QUAD = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0,1);}`


// One set of blades makes every picture. A form says where each blade lies, so any
// form can turn into any other. `k` is how far a point is from the white heart (0) to the blue tip (1).
const BLADES = 72, SEG = 80
const ART_V = `#version 300 es
in vec2 a;uniform vec4 at;uniform vec2 res;uniform float t,stir,act;uniform int fa,fb;out vec4 q;out float g;out vec2 veil;
const float PI=3.14159;` + NOISE + `
float h(float n){return fract(sin(n*91.345)*47453.545);}
mat3 turn(float p,float y,float r){float a=cos(p),b=sin(p),c=cos(y),d=sin(y),e=cos(r),f=sin(r);return mat3(e,f,0,-f,e,0,0,0,1)*mat3(1,0,0,0,a,b,0,-b,a)*mat3(c,0,-d,0,1,0,d,0,c);}
float eio(float x){return x<.5?8.*x*x*x*x:1.-8.*pow(1.-x,4.);}
vec2 bez(vec2 p,vec2 q,vec2 r,vec2 s,float u){float n=1.-u;return n*n*n*p+3.*n*n*u*q+3.*n*u*u*r+u*u*u*s;}
struct F{vec3 p;float k,g;};
float curveY(float u){return (eio(clamp(u,0.,1.))*2.-1.)*.86+.05*sin(u*6.5-t*.9);}
vec2 strand(float u,float i){float gr=mod(i,3.),r1=h(i+1.),r2=h(i+7.),r3=h(i+13.),rk=floor(i/12.);
 vec2 s=(gr<.5?vec2(-.95,.80):gr<1.5?vec2(.06,1.0):vec2(1.0,.78));float an=r1*6.283+t*.25;s+=vec2(cos(an),sin(an)*.6)*(.08+.34*sqrt(r2));
 vec2 w=vec2(.12+(r3-.5)*.05,.16);
 if(u<.46){float x=u/.46;return bez(s,s+vec2(-s.x*.2,-.38),w+vec2((s.x-w.x)*.14,.40),w,x);}
 float y=-.20-rk*.135+(r3-.5)*.05;vec2 m=vec2(-.80,y);
 if(u<.66)return bez(w,w-vec2(0.,.16+rk*.03),vec2(-1.30,y+.03),m,(u-.46)/.20);
 return m+vec2((1.70-rk*.20-.10*r2)*(u-.66)/.34,0.);}
F form(int n,float i,float u,float v){
 float f=(i+.5)/72.,o=f*2.-1.;vec3 p=vec3(0);float k=.5,g=1.;
 if(n==0){ // spring
  float an=u*PI*5.6-t*.7,y=(u*2.-1.)*1.05,r=.62+.05*sin(u*9.+t);p=turn(.42,0.,-.22)*vec3(cos(an)*r,y+o*.155+v*.0085,sin(an)*r);
  k=.10+abs(u-.5-.28*sin(t*.5))*1.35+.30*(.5-.5*sin(an))+pow(abs(o),3.)*.55;g=(.66+.24*sin(an))*smoothstep(0.,.06,u)*smoothstep(1.,.94,u);
 }else if(n==1){ // ease-in-out ribbon
  float x=(u*2.-1.)*1.7,e=.01;vec2 d=normalize(vec2(3.4*e*2.,curveY(u+e)-curveY(u-e)));float W=.14+.40*pow(max(0.,sin(clamp(u,0.,1.)*PI)),.8),r=1.05*sin(u*3.6+t*.35)+.25;
  float c=(o+v*.060)*W;p=vec3(vec2(x,curveY(u))+vec2(-d.y,d.x)*c*cos(r),c*sin(r));
  k=.02+abs(u-.60-.10*sin(t*.55))*1.75+pow(abs(o),3.)*.62;g=.56;
 }else if(n==2){ // loader ring
  float an=u*PI*2.,ph=an*.5+t*.35,W=.30;float c=(o+v*.060)*W;p=turn(.55,.35,0.)*vec3(vec2(cos(an),sin(an))*(.80+c*cos(ph)),c*sin(ph));
  float z=fract(u-t*.13);k=(z<.07?z/.07:(1.-z)/.93)*1.02+pow(abs(o),3.)*.50;g=.56;
 }else if(n==3){ // speech bubble
  if(i<48.){float an=u*PI*2.-2.35,c=cos(an),s=sin(an),e=min(u,1.-u);vec2 b=vec2(sign(c)*pow(abs(c),.42)*1.02,sign(s)*pow(abs(s),.42)*.74)*(1.-(i/48.)*.24+v*.0105);
   b+=vec2(-.16,-.42)*exp(-pow(e/.030,2.));p=vec3(b+vec2(0.,.12),0.);k=.02+e*2.3+pow(abs(i/24.-1.),3.)*.45;g=.62;}
  else{float j=i-48.,r=floor(j/8.),m=mod(j,8.);p=vec3(-.62+u*(r>1.5?.72:1.22),.42-r*.29+((m+.5)/8.-.5)*.10+v*.017,.05);k=.10+u*.62+r*.10+abs((m+.5)/4.-1.)*.16;g=.55*smoothstep(0.,.04,u)*smoothstep(1.,.93,u);}
  p=turn(.10,.30+.10*sin(t*.5),-.06)*p;
 }else if(n==4){ // open book
  float sd=mod(i,4.)<1.5?-1.:1.,row=floor(i/4.),l=mod(row,3.),r=1.-(floor(row/3.)*2.+mod(i,2.)+.5)/6.,x=sd<0.?1.-u:u,b=.5+.5*sin(t*.6+sd*.6);
  p=vec3(sd*x*(1.06-l*.05),(r*.70+v*.115)*(1.-.06*x),(.62-l*.24+.10*b)*sin(x*2.3)+.05);p=turn(-.88,.16,-.16)*p;p.y-=.08;
  k=.04+x*.86+l*.16+pow(abs(r),4.)*.30;g=(.50-l*.10)*smoothstep(1.,.95,x);
 }else if(n==5){ // one page, two lines lit
  if(i<56.){float r=floor(i/4.),w=mod(i,4.),hh=h(i+3.);float x0=-.76+w*.385+(w>0.?hh*.04:0.),ln=.365*(.80+.20*h(i+9.));if(mod(r,5.)>3.5&&w>1.5)g=0.;
   p=vec3((x0+u*ln)*.86,.84-r*.123+v*.044,0.);bool lit=r>4.5&&r<6.5;k=lit?.0+(w+u)/4.*.50:.60;g*=(lit?1.25:.85)*smoothstep(0.,.08,u)*smoothstep(1.,.92,u);}
  else{float j=mod(i,4.),l=floor((i-56.)/4.);vec2 A=vec2(.80,.98),c0=j<.5?vec2(-1,1):j<1.5?vec2(1,1):j<2.5?vec2(1,-1):vec2(-1,-1),c1=j<.5?vec2(1,1):j<1.5?vec2(1,-1):j<2.5?vec2(-1,-1):vec2(-1,1);
   vec2 d=c1-c0,z=mix(c0,c1,u)*A;p=vec3(z+normalize(vec2(-d.y,d.x))*v*.016+l*vec2(.055,.045),-l*.12);k=j>2.5?.10+.3*abs(u-.5):.62;g=l>.5&&j>1.5?0.:.95-l*.22;}
  p=turn(.20,-.42+.10*sin(t*.5),-.13)*p;
 }else if(n==6){ // lens
  if(i<52.){float an=u*PI*2.+2.2+.3*sin(t*.5),e=min(u,1.-u);p=vec3(vec2(cos(an),sin(an))*(.66+((i+.5)/52.-.5)*.25+v*.0125)+vec2(-.22,.26),0.);k=.02+e*1.55+pow(abs((i+.5)/26.-1.),3.)*.45;g=.55;}
  else{float j=i-52.;vec2 d=vec2(.7071,-.7071);p=vec3(vec2(-.22,.26)+d*(.80+u*.86)+vec2(.7071)*(((j+.5)/20.-.5)*.22+v*.026),.05);k=.10+u*.85+pow(abs((j+.5)/10.-1.),2.)*.35;g=.55*smoothstep(1.,.9,u);}
  p=turn(.12,.32*sin(t*.4),0.)*p;
 }else if(n==7){ // three sources into one list
  float e=.004;vec2 c=strand(u,i),d=normalize(strand(min(u+e,1.),i)-strand(max(u-e,0.),i)+1e-5);p=vec3(c+vec2(-d.y,d.x)*v*mix(.021,.014,smoothstep(.2,.46,u)),0.);
  float rk=floor(i/12.);k=u<.46?.14+(.46-u)*1.75:mix(.12,.14+rk*.085+max(0.,u-.66)*.9,smoothstep(.46,.62,u));g=.70*smoothstep(1.,.94,u);
 }else if(n==8){ // ranked list
  float r=floor(i/12.),m=mod(i,12.);p=vec3(-.94+u*(1.88-r*.26),.88-r*.36+((m+.5)/12.-.5)*.21+v*.033,0.);p=turn(.16,-.40+.08*sin(t*.5),-.08)*p;k=.02+u*.82+r*.085+pow(abs((m+.5)/6.-1.),2.)*.26;g=.55*smoothstep(0.,.02,u)*smoothstep(1.,.90,u);
 }else if(n==9){ // landscape
  float d=f,x=(u*2.-1.)*1.35,y=.95*exp(-pow((x-.40)/.36,2.)-pow((d-.45)/.26,2.))+.55*exp(-pow((x+.55)/.30,2.)-pow((d-.62)/.20,2.))+.05*sin(x*5.+d*9.+t);
  p=turn(.62,.25,0.)*vec3(x,y-.35+v*.014,(.5-d)*2.1);k=1.0-y*1.0;g=1.15*smoothstep(0.,.12,u)*smoothstep(1.,.88,u);
 }else if(n==10){ // bars
  float b=floor(i/12.),m=mod(i,12.),H=(b<.5?.42:b<1.5?.74:b<2.5?.60:b<3.5?1.04:b<4.5?1.36:2.02)*(1.+.03*sin(t*1.1+b));
  p=vec3((b-2.6)*.325+((m+.5)/12.-.5)*.23+v*.034,-.98+u*H*(1.-.05*pow((m+.5)/6.-1.,2.)),0.);p=turn(.10,-.38,0.)*p;k=1.0-u*(.62+b*.075)+pow(abs((m+.5)/6.-1.),2.)*.24;g=.58*smoothstep(0.,.42,u)*smoothstep(1.,.97,u);
 }else{ // ring chart
  float s=floor(i/18.),m=mod(i,18.),a0=s<.5?0.:s<1.5?.42:s<2.5?.70:.88,a1=s<.5?.42:s<1.5?.70:s<2.5?.88:1.;float an=1.57-(a0+.012+u*(a1-a0-.024))*PI*2.-t*.10,am=1.57-(a0+a1)*PI-t*.10;
  float r=.50+(m+.5)/18.*(s<.5?.56:.44)+v*.054;p=turn(.62,.20,0.)*vec3(vec2(cos(an),sin(an))*r+vec2(cos(am),sin(am))*(s<.5?.10:.03),s<.5?.12:0.);k=.03+u*.74+s*.10+pow(abs((m+.5)/9.-1.),2.)*.28;g=.56*smoothstep(0.,.03,u)*smoothstep(1.,.97,u);
 }
 return F(p,k,g);}
void main(){float u=a.x,v=a.y,i=float(gl_InstanceID),r=h(i+5.),e=clamp(act*1.45-.36*i/72.-.09*r,0.,1.);e=e*e*e*(e*(e*6.-15.)+10.);
 F A,B;if(e<1.)A=form(fa,i,u,v);if(e>0.)B=form(fb,i,u,v);else B=A;if(e>=1.)A=B;float m=sin(e*PI);vec3 p=mix(A.p,B.p,e);
 float an=m*(.62+.34*sin(i*.0873)+.08*r);p.xy=mat2(cos(an),sin(an),-sin(an),cos(an))*p.xy*(1.+.10*m);p.z+=m*(sin(i*.13)*.4+(r-.5)*.16);
 p+=stir*vec3(sin(i*2.4+u*5.),cos(i*3.1+u*4.),sin(i*1.7))*.16;
 veil=vec2(.6*n2(vec2(i*.42+v*.25,u*2.2))+.4*n2(vec2(i*1.9+v*.8,u*4.5+7.)),n2(vec2(i*.16+3.,u*1.1)));
 q=vec4(u,v,i,mix(A.k,B.k,e)+m*.10);g=mix(A.g,B.g,e)*mix(1.,smoothstep(0.,.10,u)*smoothstep(1.,.90,u),smoothstep(0.,.35,m));
 vec2 c=at.xy+vec2(p.x,-p.y)*at.z/(1.-p.z*.22);gl_Position=vec4(c.x/res.x*2.-1.,1.-c.y/res.y*2.,0,1);}`
const ART_F = HEAD + `in vec4 q;in float g;in vec2 veil;out vec4 o;uniform float gain,px;
` + PRISM + `
void main(){float v=q.y,f=veil.x;
 float k=q.w+(f-.5)*.46,x=clamp((k-.30)/.34,0.,1.);
 float white=1.-smoothstep(.12,.42,k),band=smoothstep(.29,.40,k)*(1.-smoothstep(.54,.66,k))*smoothstep(.46,.62,veil.y);
 float E=mix(mix(.40,.17,smoothstep(.42,1.,k))*(.35+1.3*f),1.02*(.72+.56*f),white)*(1.-band*.94);
 // a sheet seen edge-on, or folded over mid-change, must not add up to a hard white line
 float a=max(0.,1.-v*v),thin=clamp(.62/(max(fwidth(v),1e-4)*px),0.,1.);a*=a*g*gain*thin*sqrt(thin);
 o=vec4(prism(mix(.74,.12,x))*band*.95,E)*a;}`
const BLUR_F = HEAD + `in vec2 v;out vec4 o;uniform sampler2D tex;uniform vec2 d;
void main(){float s=min(texture(tex,v).a,2.)*.1964;
 s+=(min(texture(tex,v+d*1.411).a,2.)+min(texture(tex,v-d*1.411).a,2.))*.2969;
 s+=(min(texture(tex,v+d*3.294).a,2.)+min(texture(tex,v-d*3.294).a,2.))*.0945;
 s+=(min(texture(tex,v+d*5.176).a,2.)+min(texture(tex,v-d*5.176).a,2.))*.0104;o=vec4(0,0,0,s);}`
// Turns light into colour: black, cobalt, azure, white. Dims softly behind the words.
const COMP_V = `#version 300 es
in vec2 a;uniform vec4 at;uniform vec2 res;out vec2 v;void main(){v=a;vec2 p=at.xy+vec2(a.x,1.-a.y)*at.zw;gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0,1);}`
const COMP_F = HEAD + `in vec2 v;out vec4 o;uniform sampler2D tex,b1,b2;uniform vec4 at,keep,mark,num,foot,text,card;uniform float radius,fade,open;
float box(vec2 p,vec4 b,float r){vec2 q=abs(p-(b.xy+b.zw*.5))-b.zw*.5+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 ramp(float e){
 vec3 c=mix(vec3(0),vec3(0,.012,.42),smoothstep(0.,.12,e));
 c=mix(c,vec3(0,.035,.94),smoothstep(.08,.27,e));c=mix(c,vec3(.03,.27,1.),smoothstep(.24,.42,e));
 c=mix(c,vec3(.27,.53,1.),smoothstep(.38,.60,e));c=mix(c,vec3(.62,.79,1.),smoothstep(.56,.78,e));
 return mix(c,vec3(1.),smoothstep(.74,1.02,e));}
void main(){
 vec2 p=at.xy+vec2(v.x,1.-v.y)*at.zw;
 float m=smoothstep(.6,-.6,box(p,card,radius));if(m<=0.)discard;
 vec4 t=texture(tex,v);
 vec3 c=ramp(t.a+.20*texture(b1,v).a+.30*texture(b2,v).a);
 c=1.-(1.-c)*(1.-min(t.rgb,1.));
 float k=keep.z>0.?smoothstep(-.12,1.,box(p,keep,fade*.4)/fade):1.;
 k*=smoothstep(-.1,1.,box(p,num,fade*.2)/(fade*.6));
 if(foot.z>0.)k*=smoothstep(-.1,1.,box(p,foot,fade*.3)/(fade*.7));
 if(mark.z>0.)k*=smoothstep(-.1,1.,box(p,mark,fade*.2)/(fade*.6));
 c=mix(vec3(dot(c,vec3(.3,.5,.2)))*.62,c,smoothstep(0.,.9,k))*mix(.10,1.,k);
 c*=mix(1.,smoothstep(-.1,1.,box(p,text,fade*.5)/(fade*1.1)),smoothstep(.55,1.,open));
 c*=m;o=vec4(c,max(c.r,max(c.g,c.b)));}`


type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }
type Target = { t: WebGLTexture & WebGLRenderbuffer; fb: WebGLFramebuffer; w: number; h: number }
type Layer = { w: number; h: number; acc: Target; ms: Target | null; blur: Target[][] }
type Scene = { kind: number; x: number; y: number; size: number; t: number; open: number; stir: number; act: number; run: number; gain: number }

/** Compiles in the background; `ready` turns true once every program has linked. */
function makeStage(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" })
  if (!ctx) return null
  const gl = ctx
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null
  const par = gl.getExtension("KHR_parallel_shader_compile")
  const progs = [[ART_V, ART_F], [QUAD, BLUR_F], [COMP_V, COMP_F]].map((src) => {
    const p = gl.createProgram()!
    src.forEach((s, i) => { const sh = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!; gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh) })
    gl.bindAttribLocation(p, 0, "a")
    gl.linkProgram(p)
    const seen: { [k: string]: WebGLUniformLocation | null } = {}
    return { p, u: (n: string) => (n in seen ? seen[n] : (seen[n] = gl.getUniformLocation(p, n))) }
  }) as Prog[]
  const [art, blur, comp] = progs

  const buffer = (d: number[]) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b }
  const lines: number[] = []
  for (let i = 0; i <= SEG; i++) lines.push(i / SEG, -1, i / SEG, 1)
  const quad = buffer([0, 0, 1, 0, 0, 1, 1, 1]), blades = buffer(lines)
  gl.enableVertexAttribArray(0)
  const use = (b: WebGLBuffer, n: number) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0) }

  const target = (w: number, h: number) => {
    const t = gl.createTexture()!, fb = gl.createFramebuffer()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    return { t, fb, w, h } as Target
  }
  let L: Layer | null = null
  const smooth = (w: number, h: number) => {
    const n = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array | null
    if (!n || !n.length || n[0] < 2) return null
    const t = gl.createRenderbuffer()!, fb = gl.createFramebuffer()!
    gl.bindRenderbuffer(gl.RENDERBUFFER, t); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, n[0]), gl.RGBA16F, w, h)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, t)
    return { t, fb, w, h } as Target
  }
  const drop = () => { if (L && L.ms) { gl.deleteRenderbuffer(L.ms.t); gl.deleteFramebuffer(L.ms.fb) } if (L) for (const t of [L.acc, ...L.blur.flat()]) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.fb) } L = null }
  const layer = (w: number, h: number) => {
    if (L && L.w >= w && L.h >= h) return L
    w = Math.ceil(Math.max(w, L ? L.w : 0) / 160) * 160; h = Math.ceil(Math.max(h, L ? L.h : 0) / 160) * 160
    drop()
    const part = (k: number) => [0, 1].map(() => target(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))))
    return (L = { w, h, acc: target(w, h), ms: smooth(w, h), blur: [part(2), part(6)] })
  }
  const onto = (t: Target | null) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height) }
  const sample = (p: Prog, n: string, i: number, t: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(n), i) }

  let linked = false, bad = false
  function ready() {
    if (linked) return true
    if (bad || gl.isContextLost()) return false
    if (par && progs.some((p) => !gl.getProgramParameter(p.p, par.COMPLETION_STATUS_KHR))) return false
    if (progs.some((p) => !gl.getProgramParameter(p.p, gl.LINK_STATUS))) { bad = true; return false }
    return (linked = true)
  }

  function draw(s: Scene, l: Layer) {
    const [from, to] = pair(s.kind, s.run)
    gl.useProgram(art.p); use(blades, 2)
    gl.uniform4f(art.u("at"), s.x, s.y, s.size, 0); gl.uniform2f(art.u("res"), l.w, l.h); gl.uniform1f(art.u("t"), s.t); gl.uniform1f(art.u("stir"), s.stir); gl.uniform1f(art.u("act"), s.act); gl.uniform1f(art.u("gain"), s.gain); gl.uniform1f(art.u("px"), s.size / 160)
    gl.uniform1i(art.u("fa"), from); gl.uniform1i(art.u("fb"), to)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, SEG * 2 + 2, BLADES)
  }

  return {
    ready,
    works: () => !bad && !gl.isContextLost(),
    begin() { onto(null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) },
    /** Paints one card, spreads its glow and lays it on the canvas inside the card's rounded box. */
    card(s: Scene, at: Box, w: number, h: number, radius: number, keep: number[], mark: number[], num: number[], foot: number[], text: number[], fade: number) {
      const l = layer(w, h), part = (k: Target) => { const a = k.w / l.w, b = k.h / l.h, y = Math.floor((l.h - at.h) * b); gl.scissor(0, Math.max(0, y), Math.ceil(at.w * a), k.h - Math.max(0, y)) }
      gl.disable(gl.SCISSOR_TEST)
      for (const k of [l.blur[0][0], l.blur[1][0], l.blur[0][1], l.blur[1][1]]) { onto(k); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) }
      onto(l.ms || l.acc); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); part(l.acc); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE)
      draw(s, l)
      if (l.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, l.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, l.acc.fb); gl.blitFramebuffer(0, 0, l.w, l.h, 0, 0, l.w, l.h, gl.COLOR_BUFFER_BIT, gl.NEAREST) }
      gl.disable(gl.BLEND); gl.useProgram(blur.p); use(quad, 2)
      let src = l.acc
      for (const [a, b] of l.blur) {
        part(a)
        for (let k = 0; k < 2; k++) {
          onto(b); sample(blur, "tex", 0, k ? a.t : src.t); gl.uniform2f(blur.u("d"), 1 / a.w, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
          onto(a); sample(blur, "tex", 0, b.t); gl.uniform2f(blur.u("d"), 0, 1 / a.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        }
        src = a
      }
      gl.disable(gl.SCISSOR_TEST); onto(null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(comp.p)
      sample(comp, "tex", 0, l.acc.t); sample(comp, "b1", 1, l.blur[0][0].t); sample(comp, "b2", 2, l.blur[1][0].t)
      gl.uniform4f(comp.u("at"), at.x, at.y, l.w, l.h); gl.uniform2f(comp.u("res"), canvas.width, canvas.height)
      gl.uniform4f(comp.u("card"), at.x, at.y, at.w, at.h); gl.uniform1f(comp.u("radius"), radius)
      gl.uniform4fv(comp.u("keep"), keep); gl.uniform4fv(comp.u("mark"), mark); gl.uniform4fv(comp.u("num"), num); gl.uniform4fv(comp.u("foot"), foot); gl.uniform4fv(comp.u("text"), text); gl.uniform1f(comp.u("open"), s.open); gl.uniform1f(comp.u("fade"), fade)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    end() { drop(); const e = gl.getExtension("WEBGL_lose_context"); if (e && !canvas.isConnected) e.loseContext() },
  }
}

const ART = ["motion", "answers", "search", "data"]
const kindOf = (f: GlowingFeature, i: number) => { const k = f.art ? ART.indexOf(f.art) : -1; return k < 0 ? i % 4 : k }

/** The four features as plain SVG, for browsers without WebGL2. */
function FlatDrawing({ kind, id }: { kind: number; id: string }) {
  const rows = Array.from({ length: 34 }, (_, i) => i), r = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1
  const url = (n: string) => "url(#" + id + n + ")"
  return (
    <div className="gfc-flat" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id={id + "a"} x1="0" x2="1"><stop offset="0" stopColor="#0a2cff" stopOpacity="0" /><stop offset=".3" stopColor="#0a3cff" /><stop offset=".5" stopColor="#ff6a3a" /><stop offset=".64" stopColor="#fff" /><stop offset=".8" stopColor="#4f86ff" /><stop offset="1" stopColor="#0a2cff" stopOpacity="0" /></linearGradient>
          <linearGradient id={id + "b"} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".22" stopColor="#bcd3ff" /><stop offset=".5" stopColor="#1d55ff" /><stop offset="1" stopColor="#0008c8" stopOpacity=".1" /></linearGradient>
          <linearGradient id={id + "c"} x1="0" x2="1"><stop offset="0" stopColor="#d4508f" /><stop offset=".5" stopColor="#ff7a30" /><stop offset="1" stopColor="#ffd98a" /></linearGradient>
          <filter id={id + "g"} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6" /></filter>
        </defs>
        {[true, false].map((soft) => (
          <g key={String(soft)} filter={soft ? url("g") : undefined} opacity={soft ? 0.7 : 1}>
            {kind === 0 && rows.map((i) => { const d = (i - 17) * 0.75, e = Math.sin(i * 0.4) * 5; return <path key={i} d={"M-8 " + (86 + d * 0.3) + "C" + (48 + e) + " " + (88 + d) + " " + (50 - e) + " " + (12 + d) + " 108 " + (14 + d * 0.3)} fill="none" stroke={url("a")} strokeWidth={0.2 + r(i) * 0.6} opacity={0.4 + r(i + 9) * 0.6} /> })}
            {kind === 1 && <g transform="translate(50 52) skewY(-7) translate(-50 -52)">
              {[3, 2, 1, 0].map((k) => <rect key={k} x={24 + k * 3} y={12 - k * 2.5} width="56" height="78" rx="1.5" fill={k ? "none" : "#020730"} fillOpacity=".85" stroke="#2f62ff" strokeWidth=".6" opacity={1 - k * 0.2} />)}
              {Array.from({ length: 11 }, (_, i) => <rect key={i} x="31" y={20 + i * 5.8} width={i % 4 === 3 ? 22 : 38 + r(i) * 5} height="2" rx=".4" fill={i === 4 || i === 5 ? url("c") : "#4f7dff"} opacity={i === 4 || i === 5 ? 1 : 0.7} />)}
            </g>}
            {kind === 2 && rows.map((i) => { const g = [[8, 6], [52, 0], [94, 9]][i % 3], y = 60 + (i % 6) * 6.4 + r(i) * 1.4, w = 80 - (i % 6) * 9; return <path key={i} d={"M" + (g[0] + (r(i) - 0.5) * 26) + " " + (g[1] + r(i + 5) * 12) + "C" + g[0] + " 30 53 24 53 46C53 60 6 " + (y - 4) + " 16 " + y + "L" + w + " " + y} fill="none" stroke={["#3f74ff", "#ff8a4a", "#9a6cff"][i % 3]} strokeWidth=".45" opacity=".9" /> })}
            {kind === 3 && <>{[0.24, 0.42, 0.33, 0.56, 0.47, 0.74, 0.66, 0.95].map((v, i) => <rect key={i} x={7 + i * 11} y={92 - v * 62} width="7.6" height={v * 62} rx=".5" fill={url("b")} />)}</>}
          </g>
        ))}
      </svg>
    </div>
  )
}

export function GlowingFeatureCards({ items = ITEMS, height = "100svh", label = "What Kedhareswer builds", className = "" }: GlowingFeatureCardsProps) {
  const list = items.slice(0, 8), count = Math.max(1, list.length), kinds = list.map(kindOf).join("")
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const root = React.useRef(null as HTMLElement | null)
  const canvas = React.useRef(null as HTMLCanvasElement | null)
  const cards = React.useRef([] as (HTMLLIElement | null)[])
  const [open, setOpen] = React.useState(-1)
  const [flat, setFlat] = React.useState(false)
  const openRef = React.useRef(-1)
  const wake = React.useRef(() => {})
  const play = React.useRef((_i: number) => {})
  const push = React.useRef((_i: number, _d: number) => {})
  const press = React.useRef({ x: 0, y: 0, moved: false })

  React.useEffect(() => { openRef.current = open; if (open >= 0) play.current(open); wake.current() }, [open])

  React.useEffect(() => {
    const el = root.current, cv = canvas.current
    if (!el || !cv || flat) return
    const stage = makeStage(cv)
    if (!stage) { setFlat(true); return }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
    const state = Array.from({ length: count }, (_, i) => ({ go: 0, x: 0, v: 0, act: 0, run: 0, next: 3 + i * 0.9 }))
    let boxes: Box[] = [], keeps: number[][] = [], marks: number[][] = [], texts: number[][] = [], nums: number[][] = [], feet: number[][] = [], radius = 16, dpr = 1
    let raf = 0, last = 0, clock = 0, settle = 0, seen = true, dead = false, started = false

    // Boxes are read from the page, so the light always lands on the real cards.
    function measure() {
      const r = el!.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.max(0.8, Math.sqrt(1.45e6 / Math.max(1, r.width * r.height))))
      const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr))
      if (cv!.width !== w || cv!.height !== h) { cv!.width = w; cv!.height = h }
      const own = cards.current.slice(0, count).filter(Boolean) as HTMLLIElement[]
      const near = (n: Element) => { const b = n.getBoundingClientRect(); return [(b.left - r.left) * dpr, (b.top - r.top) * dpr, b.width * dpr, b.height * dpr] }
      const ink = (n: Element) => { const g = document.createRange(); g.selectNodeContents(n); const b = g.getBoundingClientRect(); return [(b.left - r.left) * dpr, (b.top - r.top) * dpr, b.width * dpr, b.height * dpr] }
      boxes = own.map((c) => { const b = near(c); return { x: b[0], y: b[1], w: b[2], h: b[3] } })
      radius = own[0] ? parseFloat(getComputedStyle(own[0]).borderTopLeftRadius) * dpr : 16
      keeps = own.map((c) => { const a = ink(c.querySelector(".gfc-title")!), b = ink(c.querySelector(".gfc-line")!), x = Math.min(a[0], b[0]); return [x, a[1], Math.max(a[0] + a[2], b[0] + b[2]) - x, b[1] + b[3] - a[1]] })
      marks = own.map((c) => { const m = near(c.querySelector(".gfc-mark")!), a = 8 * dpr; return [m[0] + m[2] / 2 - a, m[1] + m[3] / 2 - a, a * 2, a * 2] })
      feet = own.map((c) => { const a = c.querySelector(".gfc-link"); return a ? ink(a) : [0, 0, 0, 0] })
      nums = own.map((c) => ink(c.querySelector(".gfc-num")!))
      texts = own.map((c, i) => { const m = c.querySelector(".gfc-foot") as HTMLElement, d = ink(m), top = boxes[i].y + m.offsetTop * dpr; return [d[0], top, d[2], m.offsetHeight * dpr] })
    }

    /** Where the shape sits: large and running off a tall card, beside the words in a wide one. */
    function scene(i: number) {
      const b = boxes[i], s = state[i], k = keeps[i], o = ease(s.go), kind = +kinds[i], broad = glide((b.w / b.h - 0.85) / 0.25)
      const under = k[1] + k[3] - b.y, top = texts[i][1] - b.y, gap = Math.max(1, top - under)
      const shut = [mix(b.w * 0.54, b.w * 0.7, broad), mix((under + b.h) / 2, b.h * 0.59, broad), mix(Math.min(b.w * 0.5, (b.h - under) * 0.47), b.h * 0.43, broad)]
      const wide = [b.w * 0.7, b.h * 0.49, Math.min(b.h * 0.41, b.w * 0.36)], tall = [b.w * 0.55, (under + top) / 2, Math.min(b.w * 0.58, gap * 0.56)]
      const room = mix(clamp((gap / dpr - 50) / 30, 0, 1), 1, broad), q = shut.map((v, n) => mix(v, mix(tall[n], wide[n], broad), o)), rise = calm.matches ? 1 : ease((clock - i * 0.12) / 1.1)
      return { kind, x: q[0], y: q[1], size: Math.max(1, q[2]), t: calm.matches ? 2 : clock, open: o, stir: s.x, act: calm.matches ? 1 : s.act, run: s.run, gain: rise * mix(1, room, glide(o * 1.4)) } as Scene
    }

    function frame(now: number) {
      raf = 0
      if (dead) return
      if (!stage!.ready()) { if (stage!.works()) raf = requestAnimationFrame(frame); else setFlat(true); return }
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
      last = now
      if (!started) { started = true; measure() }
      clock += dt
      let moving = !calm.matches
      if (state.some((s, i) => s.go !== (openRef.current === i ? 1 : 0)) || clock < settle) measure()
      state.forEach((s, i) => {
        const goal = openRef.current === i ? 1 : 0
        s.go = calm.matches ? goal : clamp(s.go + Math.sign(goal - s.go) * Math.min(dt / 0.85, Math.abs(goal - s.go)), 0, 1)
        const a = spring(s.x, s.v, dt)
        s.x = a[0]; s.v = a[1]
        if (Math.abs(s.x) + Math.abs(s.v) > 0.004) moving = true
        if (calm.matches) return
        if (s.act < 1) s.act = Math.min(1, s.act + dt / 1.7)
        else if (clock > s.next) begin(i)
      })
      if (boxes.length !== count || !boxes[0].w) measure()
      stage!.begin()
      const bw = Math.ceil(Math.max(...boxes.map((b) => b.w))), bh = Math.ceil(Math.max(...boxes.map((b) => b.h)))
      boxes.forEach((b, i) => stage!.card(scene(i), b, bw, bh, radius, keeps[i], marks[i], nums[i], feet[i], texts[i], 34 * dpr))
      if (moving && seen && !document.hidden) raf = requestAnimationFrame(frame)
    }
    const run = () => { if (!raf && !dead && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(frame) } }
    function begin(i: number) { const s = state[i]; if (s.act < 1) return; s.run++; s.act = 0; s.next = clock + 4.8 }
    wake.current = () => { settle = clock + 1.1; run() }
    play.current = (i) => { if (state[i] && !calm.matches) { begin(i); run() } }
    push.current = (i, d) => { const s = state[i]; if (!s || calm.matches) return; s.v = clamp(s.v + (d / (boxes[i] ? boxes[i].w / dpr : 300)) * 13, -9, 9); run() }
    const resize = new ResizeObserver(() => { measure(); run() })
    resize.observe(el); cards.current.forEach((c) => c && resize.observe(c))
    const watch = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; run() })
    watch.observe(el)
    const lost = (e: Event) => { e.preventDefault(); setFlat(true) }
    cv.addEventListener("webglcontextlost", lost)
    document.addEventListener("visibilitychange", run)
    calm.addEventListener("change", run)
    if (document.fonts) document.fonts.ready.then(() => { if (!dead) { measure(); run() } })
    run()
    return () => {
      dead = true; cancelAnimationFrame(raf); resize.disconnect(); watch.disconnect()
      cv.removeEventListener("webglcontextlost", lost); document.removeEventListener("visibilitychange", run); calm.removeEventListener("change", run)
      stage.end()
    }
  }, [count, kinds, flat])

  const focusCard = (i: number) => { const c = cards.current[(i + count) % count]; if (c) (c.querySelector(".gfc-hit") as HTMLElement).focus() }
  const keys = (e: React.KeyboardEvent, i: number) => {
    if (e.key === "Escape") { setOpen(-1); focusCard(i); return }
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
    if (step) { e.preventDefault(); focusCard(i + step) }
  }

  const two = tracks(count, Math.min(2, count), open), row = tracks(count, Math.min(4, count), open)
  return (
    <section ref={root} className={"gfc-root " + className} style={{ height, "--gfc-ct": two[0], "--gfc-lt": two[1], "--gfc-cw": row[0], "--gfc-lw": row[1], "--gfc-rt": Math.ceil(count / Math.min(2, count)), "--gfc-rw": Math.ceil(count / Math.min(4, count)) } as React.CSSProperties} aria-label={label}>
      <style>{CSS}</style>
      <ul className="gfc-grid" data-any={open >= 0}>
        {list.map((f, i) => (
          <li
            key={i}
            ref={(n) => { cards.current[i] = n }}
            className="gfc-card"
            data-open={open === i}
            onKeyDown={(e) => keys(e, i)}
            onPointerEnter={() => play.current(i)}
            onPointerDown={(e) => { press.current = { x: e.clientX, y: e.clientY, moved: false } }}
            onPointerMove={(e) => {
              const p = press.current
              if (e.buttons && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) p.moved = true
              push.current(i, Math.hypot(e.movementX, e.movementY))
            }}
          >
            {flat && <FlatDrawing kind={kindOf(f, i)} id={id + i} />}
            <button
              type="button"
              className="gfc-hit"
              aria-expanded={open === i}
              aria-controls={id + "d" + i}
              aria-label={f.title + ". " + f.line}
              onFocus={() => play.current(i)}
              onClick={() => { if (press.current.moved) { press.current.moved = false; return } setOpen(open === i ? -1 : i) }}
            />
            <div className="gfc-in">
              <div>
                <h3 className="gfc-title">{f.title}</h3>
                <p className="gfc-line">{f.line}</p>
              </div>
              <div className="gfc-foot">
                <div className="gfc-more" id={id + "d" + i}><p className="gfc-detail">{f.detail}</p></div>
                {f.href && <a className="gfc-link" href={f.href}>{f.linkLabel || "Read more"}</a>}
              </div>
            </div>
            <span className="gfc-num" aria-hidden="true">{String(i + 1).padStart(3, "0")}</span>
            <span className="gfc-mark" aria-hidden="true" />
          </li>
        ))}
      </ul>
      {!flat && <canvas ref={canvas} className="gfc-canvas" aria-hidden="true" />}
    </section>
  )
}

export default GlowingFeatureCards
