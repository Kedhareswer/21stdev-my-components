"use client"

import { useEffect, useRef, useState } from "react"
import type { KeyboardEvent as ReactKeyboardEvent } from "react"

/** A drawn wordmark. Every entry of `letters` is SVG path data in one shared coordinate space, painted in order. */
export type Wordmark = {
  /** Read out as the page heading. */
  label: string
  /** Path data, one string per letter. Later letters cut a thin gap into earlier ones. */
  letters: string[]
  /** Ink box of the whole mark: x, y, width, height. */
  box: number[]
  /** Optional two-row version for tall screens: one [dx, dy] per letter, the new ink box, and the y where row two starts. */
  stack?: { moves: number[][]; box: number[]; split: number }
}

export type MetalLetteringHeroProps = {
  /** Your own logo or lettering as path data. Defaults to hand-drawn KEDHAR. */
  wordmark?: Wordmark
  /** The one supporting line. */
  line?: string
  /** The one call to action. An empty label hides it. */
  ctaLabel?: string
  ctaHref?: string
  /** Colour of the tinted metal and the paint (hex). */
  tint?: string
  /** Colour of the sparks and stars (hex). */
  spark?: string
  /** Any CSS length. */
  height?: number | string
  className?: string
}

// Hand-drawn lettering: K, E, D, H, A, R and the bar that runs through H and A.
const KEDHAR: Wordmark = {
  label: "Kedhar",
  box: [-23, -38, 1587, 476],
  stack: { moves: [[0, 0], [0, 0], [0, 0], [-681, 414], [-681, 414], [-681, 414], [-681, 414]], box: [-173, -38, 1056, 874], split: 421 },
  letters: [
    "M11.1 137.3Q8.2 135.1 6.2 133.8Q4.1 132.4 1.7 130.8Q-0.8 129.2 -3.4 127.3Q-6.1 125.4 -8.7 123.1Q-11.3 120.9 -13.7 118.4Q-16.1 115.8 -18 112.9Q-19.9 109.9 -21 106.6Q-22 103.3 -22.4 99.6Q-22.7 95.9 -22.5 91.9Q-22.4 87.9 -21.8 83.6Q-21.3 79.3 -20.3 74.8Q-19.4 70.3 -18.1 65.7Q-16.7 61.2 -15 56.8Q-13.3 52.4 -11.2 48.2Q-9.1 44.1 -6.7 40.3Q-4.2 36.5 -1.3 33.2Q1.6 29.8 5 26.6Q8.4 23.4 12.1 20.5Q15.8 17.6 19.9 14.9Q23.9 12.3 28.1 9.9Q32.4 7.6 36.8 5.6Q41.2 3.6 45.6 2.1Q50.1 0.5 54.6 -0.5Q59.1 -1.6 63.6 -2.2Q68.1 -2.8 72.8 -3Q77.5 -3.2 82.3 -3Q87.1 -2.8 92 -2.2Q96.9 -1.6 101.7 -0.5Q106.5 0.6 111.2 2.2Q115.9 3.9 120.3 6.1Q124.6 8.4 128.7 11.3Q132.8 14.3 136.3 18.3Q139.8 22.3 142.6 27.1Q145.4 31.9 147.6 37.2Q149.8 42.4 151.6 47.9Q153.3 53.3 154.7 58.6Q156.1 63.9 157.1 68.8Q158.2 73.6 159 77.6Q159.8 81.7 161.1 87.6Q157.3 82.8 155 79.3Q152.7 75.9 150 71.7Q147.4 67.6 144.5 63.2Q141.6 58.7 138.6 54.3Q135.6 49.9 132.6 45.8Q129.6 41.8 126.8 38.6Q123.9 35.5 121.4 33.4Q118.8 31.3 116.2 29.9Q113.5 28.4 110.3 27.1Q107.1 25.8 103.7 24.8Q100.2 23.7 96.4 22.9Q92.7 22.1 88.9 21.5Q85 21 81.1 20.8Q77.3 20.5 73.5 20.6Q69.7 20.6 66.3 20.9Q62.8 21.3 59.4 21.9Q56 22.5 52.4 23.5Q48.8 24.5 45.1 25.9Q41.4 27.3 37.8 29Q34.1 30.6 30.6 32.6Q27 34.5 23.7 36.6Q20.4 38.8 17.4 41Q14.5 43.3 12 45.6Q9.4 47.9 7.2 50.6Q5 53.2 2.9 56.4Q0.8 59.6 -1.2 63.2Q-3.1 66.8 -4.9 70.6Q-6.6 74.4 -8 78.3Q-9.4 82.1 -10.5 85.9Q-11.6 89.6 -12.2 93Q-12.9 96.5 -13.1 99.3Q-13.4 102.2 -13 104.6Q-12.7 107.1 -11.6 109.6Q-10.5 112.2 -8.9 114.7Q-7.2 117.3 -5.2 119.7Q-3.1 122.2 -0.9 124.5Q1.2 126.8 3.3 128.9Q5.4 130.9 7.1 132.7Q8.8 134.5 11.1 137.3ZM80.1 70.3Q150.8 59 210.4 12Q122.3 167.2 143.9 331.7Q63.7 328.3 -2.5 385.7Q95.4 236.2 80.1 70.3ZM135.4 236.6C190.1 199.9 236.6 130.8 257.1 53Q343.6 27.1 412.4 -37.7C342.8 33.6 301.9 124.3 223 219.4Q178.9 222.7 135.4 236.6ZM149 228C219 169.7 264.2 206.4 282.8 271.2C301 323 323.8 355.4 379.8 372.7Q300.2 377 226.2 418.1C245.8 331.7 215.3 262.6 149 228Z",
    "M533.4 57.6Q484.3 102 480.5 163.2Q469 136.3 442.6 122.9C389.3 155.5 368.2 272.6 420.6 307.2C450.2 320.6 479.4 307.2 509.6 270.7C491.1 337.9 440.5 380.2 380.7 372.5C305.5 362.9 276.1 288 302 209.3C327.9 130.6 416.7 80.6 533.4 57.6ZM360 215Q434.7 203.9 504.9 170.9Q458.1 211.4 449.1 268.8Q413.1 236.4 360.7 240L360 215Z",
    "M517.3 102Q567.3 94.4 610.3 64Q553.9 190.9 569 320Q504.1 327.1 450.5 370Q528.8 241.4 517.3 102ZM467.5 24C541.8 52 583.4 40 626.1 50C711.5 70 744.4 140 728.5 216C701.2 334 552.2 434 341.7 438C211.7 438 115.3 410 63.6 346C127.1 396 224.8 414 335.8 406C457.1 396 552.6 354 595.1 304C645 274 664.2 234 661.9 190C660.4 140 635.1 104 596.6 92C548.5 78 504.8 60 467.5 24Z",
    "M737.2 92Q796.5 76.3 842.8 33.2Q767.2 180.2 792.4 331.1Q724 330.9 666.9 376.2Q749.6 239.8 737.2 92ZM883.2 99.8Q961.4 61.1 1013.1 -9.9Q928.4 148.1 927.4 317.4Q860.1 337.3 815.6 393.8Q898.7 251.8 883.2 99.8Z",
    "M1070.4 94C1059.3 164 1041.5 224 1008.6 292Q1013.3 326.5 1032.6 354Q939.9 348.9 853.1 396C942.3 310 1015.4 194 1043.9 82L1070.4 94ZM1006.3 64Q1078.5 40.4 1139.6 -8C1121.8 114 1134.2 234 1171.3 318Q1093.7 333.6 1035.6 392C1068.9 290 1072.7 184 1049.6 100Q1032.2 77.2 1006.3 64Z",
    "M1193.4 79Q1247.2 73.4 1294.1 40.1Q1226.7 180.9 1246.6 325.2Q1173.5 328.7 1114.5 381.4Q1202.6 237.1 1193.4 79ZM1141.6 -3.1C1214.7 27.1 1268.1 16.3 1308.6 25C1389.5 42.2 1423.1 87.6 1406 139.4C1388 197.8 1323.8 228 1232.4 243.1L1243.6 204.2C1312.5 187 1339 158.9 1336.7 128.6C1332.6 96.2 1305.4 81.1 1277.1 74.6C1231 61.7 1177.9 37.9 1141.6 -3.1ZM1237.5 219.4C1316.7 202.1 1355 228 1377.1 282C1397.6 331.7 1464 349 1514.7 295C1558.6 245.3 1531.5 197.8 1472.6 219.4C1426.6 236.6 1381.4 264.7 1334.5 305.8C1379.8 245.3 1436 212.9 1481.6 197.8C1555.1 176.2 1589.7 230.2 1543.6 297.1C1492.1 372.7 1423.3 390 1384 372.7Q1336.5 389.1 1296.4 422.4C1340.9 336 1307.7 271.2 1237.5 219.4Z",
    "M508.3 202Q513.3 207 516.2 210.4Q519.1 213.9 522.6 218.1Q526.1 222.2 530.1 226.8Q534.2 231.4 538.9 236.2Q543.5 240.9 549 245.5Q554.4 250.2 560.6 254.4Q566.8 258.6 573.8 262.1Q580.8 265.6 588.7 268.5Q596.6 271.5 605.5 274.2Q614.4 277 624.1 279.5Q633.8 282.1 644.1 284.3Q654.4 286.5 665.2 288.2Q675.9 290 686.8 291.3Q697.8 292.6 708.7 293.3Q719.6 294 730.4 294Q741.1 294 751.9 293.2Q762.7 292.4 773.6 290.7Q784.6 289.1 795.5 286.8Q806.5 284.5 817.4 281.7Q828.3 278.9 838.9 275.8Q849.6 272.8 860 269.5Q870.4 266.3 880.4 263.1Q890.3 259.9 899.9 256.9Q909.5 253.8 918.9 250.7Q928.2 247.5 937.2 244Q946.2 240.5 954.8 236.8Q963.4 233.1 971.6 229.5Q979.9 225.9 987.9 222.4Q995.9 219 1003.7 215.9Q1011.5 212.8 1019.2 210.2Q1026.8 207.7 1034.5 205.7Q1042.2 203.8 1050.3 202.6Q1058.4 201.3 1067.1 200.8Q1075.9 200.2 1084.9 200.1Q1093.9 200 1102.8 200.2Q1111.7 200.5 1120.1 201Q1128.6 201.5 1136.1 202Q1143.7 202.6 1150.1 203Q1156.5 203.5 1166.1 204Q1156.6 202.5 1150.3 201.3Q1144 200.1 1136.6 198.6Q1129.1 197.1 1120.8 195.6Q1112.4 194 1103.5 192.5Q1094.6 191.1 1085.4 190Q1076.2 188.9 1067 188.3Q1057.8 187.8 1048.9 188Q1040.1 188.2 1031.5 189.3Q1022.9 190.4 1014.4 192.2Q1005.8 194.1 997.3 196.4Q988.7 198.7 980.2 201.4Q971.7 204.1 963.1 207Q954.5 209.9 945.8 212.8Q937.1 215.7 928.3 218.4Q919.5 221.2 910.4 223.7Q901.3 226.2 891.6 228.7Q881.9 231.3 871.7 234.2Q861.6 237.1 851.2 240.1Q840.9 243.1 830.5 246.1Q820.1 249.1 809.7 251.9Q799.3 254.6 789 257.1Q778.7 259.5 768.7 261.5Q758.7 263.4 749 264.7Q739.3 266 729.4 266.6Q719.5 267.3 709.3 267.5Q699 267.6 688.5 267.4Q678 267.1 667.6 266.5Q657.2 265.8 647.1 264.8Q637 263.8 627.5 262.5Q617.9 261.2 609.1 259.6Q600.3 258 592.5 256.2Q584.8 254.4 578 252.1Q571.3 249.7 565.1 246.6Q558.9 243.5 553.2 239.8Q547.5 236.1 542.4 232.1Q537.3 228.1 532.8 224.1Q528.3 220.1 524.3 216.4Q520.4 212.7 517.1 209.6Q513.8 206.5 508.3 202Z",
  ],
}

// Paint that runs in from the frame. [anchor x, anchor y (shares of the frame), path], 1000 units = the longer side of the hero, capped at 1.6 times the shorter (1.42 on tall screens).
const PAINT: [number, number, string][] = [
  [1, 0, "M20 26C-60 96 -170 118 -262 74C-330 42 -396 52 -474 112C-440 22 -352 -12 -262 14C-190 34 -120 30 -84 -20L20 -20Z"],
  [1, 0, "M20 150C-26 180 -52 236 -44 330C-28 286 -6 262 20 254Z"],
  [0, 0, "M-20 -20L214 -20C186 26 132 38 88 40C48 42 28 74 26 138C10 118 -6 112 -20 114Z"],
  [0, 0.72, "M-20 -241C20 -229 44 -187 40 -121C26 -151 4 -163 -20 -163Z"],
  [1, 1, "M20 -236C-44 -216 -92 -150 -176 -132C-270 -112 -340 -66 -372 20L-318 20C-284 -46 -226 -66 -150 -74C-78 -82 -26 -104 20 -150Z"],
  [1, 1, "M20 -92C-40 -72 -104 -50 -136 20L-82 20C-56 -14 -18 -34 20 -40Z"],
]

const GAP = 11 // width of the cut between letters, in wordmark units
const TILE = 512
const CELL = 5 // css px per cell of the strike map

const VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uArt,uDist,uHit,uTile;
uniform vec2 uRes;uniform float uDpr,uSide,uWet,uPour,uGlow,uTemper;uniform vec3 uTint,uSpark;
out vec4 o;
vec4 tile(vec2 p){return texture(uTile,p/512.);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y),uv=p/uRes,c=p/uDpr;
  vec4 g=tile(p),gc=tile(c*3.1+vec2(37.,91.)),big=tile(c*.72+vec2(11.,53.)),lo=tile(c*.11);
  // the lens splits colour a little towards the edges of the frame
  vec2 off=(uv-.5)*uDpr*2.2;
  vec4 art=texture(uArt,uv);
  vec3 mark=vec3(texture(uArt,(p-off)/uRes).r,art.r,texture(uArt,(p+off)/uRes).r);
  vec2 rough=(vec2(big.g,lo.r)-.5)*5.*uDpr;
  vec3 paint=vec3(texture(uArt,(p+rough-off*1.6)/uRes).g,texture(uArt,(p+rough)/uRes).g,texture(uArt,(p+rough+off*1.6)/uRes).g);
  float y=art.b;

  // black plate, worn towards the corners
  float dust=smoothstep(.5,.95,lo.g)*length(uv-.5);
  vec3 col=vec3(.010,.004,.016)+vec3(.050,.012,.058)*dust*(.35+big.g)+vec3(.018,.010,.022)*(g.r-.5);

  if(max(max(mark.r,mark.g),mark.b)+max(paint.r,max(paint.g,paint.b))>.002){
    vec4 hit=texture(uHit,uv);
    float isPaint=step(art.r,.02)*step(.002,max(paint.r,max(paint.g,paint.b)));
    vec2 e=1.5*uDpr/uRes;
    float d=texture(uDist,uv).r;
    vec2 n=vec2(texture(uDist,uv+vec2(e.x,0.)).r-texture(uDist,uv-vec2(e.x,0.)).r,texture(uDist,uv+vec2(0.,e.y)).r-texture(uDist,uv-vec2(0.,e.y)).r);
    n=-n/max(length(n),.05);

    // crinkled surface, lit from the upper left: fine creases over a few shallow dents
    float bump=(gc.g-tile(c*3.1+vec2(39.2,93.6)).g)*1.9+(big.g-tile(c*.72+vec2(12.2,54.5)).g)*.55;
    float grain=g.r-.5;

    // grinding marks follow the direction of the stroke
    float a=atan(hit.w,hit.z)*.5+3.14159;float k=a*8./3.14159;float k0=floor(k),kf=smoothstep(.3,.7,k-k0);
    float a0=k0*.3926991,a1=(k0+1.)*.3926991;
    vec2 u0=vec2(cos(a0)*c.x+sin(a0)*c.y,-sin(a0)*c.x+cos(a0)*c.y),u1=vec2(cos(a1)*c.x+sin(a1)*c.y,-sin(a1)*c.x+cos(a1)*c.y);
    float cut=mix(tile(u0*vec2(.5,1.)).b,tile(u1*vec2(.5,1.)).b,kf)-.5;

    // 0 bare metal, 1 tinted. A strike turns either one into the other.
    float rest=mix(1.-smoothstep(.34,.76,y+(lo.r-.5)*.12),1.,isPaint);
    rest*=max(isPaint,smoothstep(-.25,.15,uTemper-y*.9));
    float struck=smoothstep(.34,.62,hit.y+cut*.62+(gc.g-.5)*.22+grain*.12);
    float v=mix(rest,1.-rest,struck);
    v=clamp(v+(grain*1.15+(gc.g-.5)*.32)*(1.-abs(v*2.-1.)),0.,1.);v=mix(v,smoothstep(.05,.95,v),.6);

    vec3 tint=uTint*(.80+.30*smoothstep(.1,.5,y)+(lo.r-.5)*.35+bump*.17+grain*.30);
    float s=.62+.27*smoothstep(.5,.92,y)+bump*.30+grain*.78+(lo.r-.5)*.34+.15*sin(y*13.+c.x*.021/max(uSide,.5)+1.1*sin(c.x*.009));
    s=mix(s,.70+cut*.95+grain*.22+bump*.12,struck*.75);
    vec3 bare=mix(vec3(.60,.50,.66),vec3(1.02,.945,.985),smoothstep(.15,.8,s))*max(s,.05);
    bare+=vec3(1.,.96,.93)*smoothstep(.84,1.16,s)*.5;
    vec3 violetBrush=uTint*(1.02+cut*1.1*struck);
    vec3 face=mix(bare,mix(tint,violetBrush,struck*.7),v);
    float mid=v*(1.-v)*4.;face=mix(face,vec3(.60,.47,.80)*(1.+grain*.5+bump*.3),mid*.45);

    // paint keeps its brush streaks
    float pd=texture(uDist,uv).g/uSide,wob=.5*sin(c.x*.0052+1.4*sin(c.y*.0071+.6))*sin(c.y*.0063-c.x*.0021+2.);
    vec2 run=vec2((c.x*.8+c.y*.6)*.16,pd*.5+wob*34.);
    float br=mix(tile(run).b,tile(run*vec2(.7,.21)+90.).b,.55);
    float body=smoothstep(0.,26.,pd);
    vec3 wet=uTint*(.34+.52*body+(br-.5)*1.5*(.35+.65*body)+wob*.7)+grain*.06;
    wet+=mix(uTint,uSpark,.18)*smoothstep(.62,.9,br)*body*.22;
    face=mix(face,mix(face,wet,v),isPaint);

    // bevel
    float lit=dot(n,normalize(vec2(-.55,-.83)));
    float rim=smoothstep(3.0,.9,d)*(1.-isPaint),slope=smoothstep(11.,1.,d)*(1.-isPaint);
    face*=1.+slope*lit*.26;
    face=mix(face,mix(vec3(1.,.96,.97),mix(uTint,vec3(.62,.58,1.),.62),v)*(.62+.52*max(lit,0.)+.30*max(-lit,0.)),rim*(.42+.5*abs(lit)));

    // heat: the pour, then every strike
    float level=mix(1.10,-.14,uPour)+(.030*sin(c.x*.017+uPour*9.)+.018*sin(c.x*.041-uPour*13.)+.007*sin(c.x*.11+uPour*21.))*smoothstep(0.,.15,uPour);
    float filled=smoothstep(level-.005,level+.005,y);
    float heat=max(max(uGlow,(1.-smoothstep(0.,.55,y-level))*step(uPour,.999))*(1.-isPaint),hit.x);
    heat=clamp(heat+heat*(grain*.35+cut*.5*struck),0.,1.);
    vec3 hot=mix(mix(uTint*1.5,uSpark,smoothstep(.12,.5,heat)),vec3(1.,.955,.95),smoothstep(.48,.92,heat));
    face=mix(face,hot,smoothstep(.03,.42,heat));

    // before the metal arrives there is only the empty mould
    vec3 mould=vec3(.014,.005,.024)+uTint*smoothstep(2.6,1.,d)*1.15;
    face=mix(mould,face,mix(filled,1.,isPaint));
    col=mix(col,face,mix(mark,paint*smoothstep(0.,.10,length((uv-.5)*vec2(1.,.8))+(big.g-.5)*.035+(lo.r-.5)*.05-mix(.72,.02,uWet)),isPaint));
  }
  o=vec4(col,1.);
}`

const SPARK_VERT = `#version 300 es
in vec2 q;in vec4 s;in vec4 m;uniform vec2 uCss;out vec2 v;out vec4 k;
void main(){v=q;k=m;vec2 p=s.xy+q*s.w;gl_Position=vec4(p.x/uCss.x*2.-1.,1.-p.y/uCss.y*2.,0.,1.);k.y=s.z;}`

// m: alpha, angle (filled in by the vertex shader), streak 0..1, heat 0..1
const SPARK_FRAG = `#version 300 es
precision highp float;in vec2 v;in vec4 k;uniform vec3 uTint,uSpark;out vec4 o;
float arms(vec2 p){p=abs(p);float a=max(0.,1.-p.x),b=max(0.,1.-p.y);return a*a*a*exp(-p.y*(11.+22.*p.x))+b*b*b*exp(-p.x*(11.+22.*p.y));}
void main(){
  vec3 st=vec3(arms(v-vec2(.035,0.)),arms(v),arms(v+vec2(.035,0.)));
  float r=length(v),core=exp(-r*r*70.),halo=exp(-r*r*9.)*max(0.,1.-r);
  vec3 star=st*mix(uTint*2.2,uSpark,.45)*1.1+uSpark*halo*.22+vec3(1.,.93,.98)*core*1.5;
  float c=cos(k.y),s=sin(k.y);vec2 t=vec2(c*v.x+s*v.y,-s*v.x+c*v.y);
  float tail=smoothstep(-1.,.9,t.x)*smoothstep(1.,.86,t.x)*exp(-t.y*t.y*520.);
  vec3 line=mix(uSpark,vec3(1.,.95,.93),k.w)*tail*1.5;
  o=vec4(mix(star,line,k.z)*k.x,0.);
}`

type Spark = {
  x: number; y: number; vx: number; vy: number
  born: number; life: number // life 0 = stays as a star
  size: number; seed: number; glow: number; gone: number
}

// #region layout
/** Fits an ink box into a frame, centred. */
export function fitBox(box: number[], x: number, y: number, w: number, h: number) {
  const s = Math.max(0, Math.min(w / box[2], h / box[3]))
  return { s, x: x + (w - box[2] * s) / 2 - box[0] * s, y: y + (h - box[3] * s) / 2 - box[1] * s }
}
/** Repeatable random numbers, so the sky is the same on every visit. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
/** Stars that keep clear of each other and of every rectangle in `avoid` ([left, top, right, bottom]). */
export function scatter(count: number, w: number, h: number, gap: number, avoid: number[][], next: () => number) {
  const out: number[][] = []
  for (let i = 0; i < count * 30 && out.length < count; i++) {
    const x = next() * w, y = next() * h
    if (avoid.some((r) => x > r[0] && x < r[2] && y > r[1] && y < r[3])) continue
    if (out.some((p) => Math.hypot(p[0] - x, p[1] - y) < gap)) continue
    out.push([x, y])
  }
  return out
}
/** Struck metal holds for a while, then the old colour creeps back. */
export function settle(value: number, dt: number) {
  return Math.max(0, value - dt * (value > 1 ? 0.11 : 0.2))
}
// #endregion

const rgb = (hex: string) => {
  const h = hex.replace("#", "")
  const f = h.length === 3 ? h.replace(/./g, "$&$&") : h
  return [0, 2, 4].map((i) => (parseInt(f.slice(i, i + 2), 16) || 0) / 255)
}

/** One tile of grain (r), hammered dents (g) and long scratches (b), all wrapping. */
function makeTile() {
  const N = TILE, S = N * N, M = N - 1, out = new Uint8Array(S * 4)
  let seed = 11
  const noise = () => {
    const a = new Float32Array(S)
    for (let i = 0; i < S; i++) {
      seed = (seed + 0x6d2b79f5) | 0
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      a[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    return a
  }
  // running-sum box blur, twice each way
  const pass = (src: Float32Array, r: number, step: number, row: number) => {
    if (!r) return src
    const dst = new Float32Array(S)
    for (let i = 0; i < N; i++) {
      const o = i * row
      let sum = 0
      for (let j = -r; j <= r; j++) sum += src[o + (j & M) * step]
      for (let j = 0; j < N; j++) { dst[o + j * step] = sum; sum += src[o + ((j + r + 1) & M) * step] - src[o + ((j - r) & M) * step] }
    }
    return dst
  }
  const blur = (a: Float32Array, rx: number, ry: number) => {
    let b = a
    for (let k = 0; k < 2; k++) b = pass(pass(b, rx, 1, N), ry, N, 1)
    return b
  }
  // same middle, same spread, whatever went in
  const level = (a: Float32Array, spread: number) => {
    let m = 0, v = 0
    for (let i = 0; i < S; i++) m += a[i]
    m /= S
    for (let i = 0; i < S; i++) v += (a[i] - m) * (a[i] - m)
    const k = spread / Math.sqrt(v / S || 1)
    for (let i = 0; i < S; i++) a[i] = 0.5 + (a[i] - m) * k
    return a
  }
  const fine = level(noise(), 0.2), soft = level(blur(noise(), 1, 1), 0.2), scratch = level(blur(noise(), 44, 0), 0.2)
  const a = level(blur(noise(), 3, 3), 1), b = level(blur(noise(), 7, 7), 1), dents = new Float32Array(S)
  // creases: valleys where two soft noises cross their middle
  for (let i = 0; i < S; i++) dents[i] = -Math.exp(-Math.abs(a[i] - 0.5) * 2.2) * 0.8 - Math.exp(-Math.abs(b[i] - 0.5) * 2.6) + (a[i] - 0.5) * 0.18
  level(dents, 0.2)
  const byte = (x: number) => Math.max(0, Math.min(255, Math.round(x * 255)))
  for (let i = 0; i < S; i++) {
    out[i * 4] = byte(fine[i] * 0.55 + soft[i] * 0.45); out[i * 4 + 1] = byte(dents[i]); out[i * 4 + 2] = byte(scratch[i]); out[i * 4 + 3] = 255
  }
  return out
}

/** Exact distance to the edge of the ink, in pixels, for every pixel inside it. */
function distances(ink: Uint8Array, w: number, h: number) {
  const FAR = 1e10, d = new Float32Array(w * h), n = Math.max(w, h)
  for (let i = 0; i < d.length; i++) { const a = ink[i] / 255; d[i] = a >= 1 ? FAR : a <= 0 ? 0 : Math.max(0, a - 0.5) ** 2 }
  const f = new Float64Array(n), v = new Uint16Array(n), z = new Float64Array(n + 1)
  const line = (start: number, step: number, len: number) => {
    v[0] = 0; z[0] = -FAR; z[1] = FAR
    for (let q = 0; q < len; q++) f[q] = d[start + q * step]
    for (let q = 1, k = 0; q < len; q++) {
      let s = 0
      do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2 } while (s <= z[k] && --k > -1)
      k++; v[k] = q; z[k] = s; z[k + 1] = FAR
    }
    for (let q = 0, k = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[start + q * step] = f[r] + (q - r) * (q - r) }
  }
  for (let x = 0; x < w; x++) line(x, w, h)
  for (let y = 0; y < h; y++) line(y * w, 1, w)
  for (let i = 0; i < d.length; i++) d[i] = Math.min(900, Math.sqrt(d[i]))
  return d
}

type Scene = {
  layout: () => void
  draw: (stamp: number) => void
  busy: () => boolean
  wake: (stamp: number) => void
  strike: (x0: number, y0: number, x1: number, y1: number, force: number) => boolean
  blow: (x: number, y: number) => void
  spot: (i: number, count: number) => number[]
}
type Kit = { gl: WebGL2RenderingContext; metal: WebGLProgram; sky: WebGLProgram; ready: () => boolean; works: () => boolean }

/** Starts both programs compiling. `ready` says when asking for the result no longer blocks the page. */
function compile(canvas: HTMLCanvasElement): Kit | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" })
  if (!gl) return null
  const later = gl.getExtension("KHR_parallel_shader_compile")
  const program = (vs: string, fs: string, names: string[]) => {
    const p = gl.createProgram()!
    for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s)
    }
    names.forEach((n, i) => gl.bindAttribLocation(p, i, n))
    gl.linkProgram(p)
    return p
  }
  const metal = program(VERT, FRAG, ["a"]), sky = program(SPARK_VERT, SPARK_FRAG, ["q", "s", "m"]), all = [metal, sky]
  return {
    gl, metal, sky,
    ready: () => !later || gl.isContextLost() || all.every((p) => gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)),
    works: () => all.every((p) => gl.getProgramParameter(p, gl.LINK_STATUS)),
  }
}

function createScene(kit: Kit, root: HTMLElement, canvas: HTMLCanvasElement, slot: HTMLElement, copy: HTMLElement, word: Wordmark, tint: string, spark: string, still: boolean) {
  const { gl, metal, sky } = kit
  if (!kit.works()) return null
  const at = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n)

  const MAX = 420
  const quad = gl.createBuffer(), inst = gl.createBuffer(), data = new Float32Array(MAX * 8)
  const vaoA = gl.createVertexArray(), vaoB = gl.createVertexArray()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  for (const vao of [vaoA, vaoB]) { gl.bindVertexArray(vao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0) }
  gl.bindBuffer(gl.ARRAY_BUFFER, inst)
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW)
  for (const i of [1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1) }

  const texture = (unit: number, wrap: number) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  texture(0, gl.CLAMP_TO_EDGE); texture(1, gl.CLAMP_TO_EDGE); texture(2, gl.CLAMP_TO_EDGE); texture(3, gl.REPEAT)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, TILE, TILE, 0, gl.RGBA, gl.UNSIGNED_BYTE, makeTile())
  gl.useProgram(metal)
  ;["uArt", "uDist", "uHit", "uTile"].forEach((n, i) => gl.uniform1i(at(metal, n), i))
  for (const p of [metal, sky]) { gl.useProgram(p); gl.uniform3fv(at(p, "uTint"), rgb(tint)); gl.uniform3fv(at(p, "uSpark"), rgb(spark)) }
  const u = { res: at(metal, "uRes"), dpr: at(metal, "uDpr"), side: at(metal, "uSide"), wet: at(metal, "uWet"), pour: at(metal, "uPour"), glow: at(metal, "uGlow"), temper: at(metal, "uTemper"), css: at(sky, "uCss") }

  let W = 0, H = 0, side = 1, dpr = 1, gw = 0, gh = 0, unit = 1
  let ink = new Uint8Array(0), hit = new Float32Array(0), dirty = true, live = false
  let mark = { x: 0, y: 0, w: 1, h: 1 }
  let avoid: number[][] = []
  let stars: Spark[] = [], flying: Spark[] = []
  const next = rng(29)

  const layout = () => {
    const box = root.getBoundingClientRect()
    const w = Math.round(box.width), h = Math.round(box.height)
    if (w < 2 || h < 2) return
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.8e6 / (w * h)))
    const pw = Math.max(1, Math.round(w * ratio)), ph = Math.max(1, Math.round(h * ratio))
    const s = slot.getBoundingClientRect()
    const stack = word.stack && slot.dataset.tall === "1" ? word.stack : null
    const inkBox = stack ? stack.box : word.box
    const fit = fitBox(inkBox, s.left - box.left, s.top - box.top, s.width, s.height)
    const resized = pw !== canvas.width || ph !== canvas.height
    W = w; H = h; dpr = ratio; canvas.width = pw; canvas.height = ph
    unit = Math.max(0.35, (inkBox[3] * fit.s) / (stack ? 760 : 378))
    mark = { x: fit.x + inkBox[0] * fit.s, y: fit.y + inkBox[1] * fit.s, w: inkBox[2] * fit.s, h: inkBox[3] * fit.s }

    // ink of the letters, then ink of the paint
    const paper = document.createElement("canvas")
    paper.width = pw; paper.height = ph
    const g = paper.getContext("2d", { willReadFrequently: true })!
    g.setTransform(fit.s * ratio, 0, 0, fit.s * ratio, fit.x * ratio, fit.y * ratio)
    g.fillStyle = "#fff"; g.lineWidth = GAP; g.lineJoin = "miter"; g.miterLimit = 3
    word.letters.forEach((d, i) => {
      const p = new Path2D(d), m = stack ? stack.moves[i] : [0, 0]
      g.save(); g.translate(m[0], m[1])
      g.globalCompositeOperation = "destination-out"; g.stroke(p)
      g.globalCompositeOperation = "source-over"; g.fill(p)
      g.restore()
    })
    const letters = g.getImageData(0, 0, pw, ph).data
    side = (Math.min(Math.max(w, h), Math.min(w, h) * (h > w ? 1.42 : 1.6)) * (h <= 520 || w <= 350 ? 0.64 : 1)) / 1000
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pw, ph)
    for (const [cx, cy, d] of PAINT) { g.setTransform(side * ratio, 0, 0, side * ratio, cx * pw, cy * ph); g.fill(new Path2D(d)) }
    const paint = g.getImageData(0, 0, pw, ph).data

    const art = new Uint8Array(pw * ph * 4), half = [Math.ceil(pw / 2), Math.ceil(ph / 2)], small = new Uint8Array(half[0] * half[1]), wet = new Uint8Array(half[0] * half[1])
    const top = mark.y * ratio, tall = mark.h * ratio, split = stack ? (stack.split - inkBox[1]) / inkBox[3] : 1
    for (let y = 0, i = 0; y < ph; y++) {
      // each row of lettering carries the whole gradient, top to bottom
      let t = (y - top) / tall
      if (stack) t = t < split ? t / split : (t - split) / (1 - split)
      const row = Math.max(0, Math.min(255, Math.round((0.12 + t * 0.76) * 255)))
      for (let x = 0; x < pw; x++, i++) {
        art[i * 4] = letters[i * 4 + 3]; art[i * 4 + 1] = paint[i * 4 + 3]; art[i * 4 + 2] = row; art[i * 4 + 3] = 255
        if (!(x & 1) && !(y & 1)) { const j = (y >> 1) * half[0] + (x >> 1); small[j] = letters[i * 4 + 3]; wet[j] = paint[i * 4 + 3] }
      }
    }
    gl.activeTexture(gl.TEXTURE0)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, pw, ph, 0, gl.RGBA, gl.UNSIGNED_BYTE, art)
    const dl = distances(small, half[0], half[1]), dp = distances(wet, half[0], half[1]), dist = new Float32Array(dl.length * 2)
    for (let i = 0; i < dl.length; i++) { dist[i * 2] = Math.min(80, dl[i] * 2 / ratio); dist[i * 2 + 1] = dp[i] * 2 / ratio }
    gl.activeTexture(gl.TEXTURE1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, half[0], half[1], 0, gl.RG, gl.FLOAT, dist)

    if (resized || !ink.length) {
      gw = Math.ceil(w / CELL); gh = Math.ceil(h / CELL)
      hit = new Float32Array(gw * gh * 4); dirty = true; live = false
    }
    ink = new Uint8Array(gw * gh)
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = Math.min(ph - 1, Math.round((y + 0.5) * CELL * ratio)) * pw + Math.min(pw - 1, Math.round((x + 0.5) * CELL * ratio))
      ink[y * gw + x] = Math.max(letters[i * 4 + 3], paint[i * 4 + 3])
    }

    const pad = 26
    const words = copy.getBoundingClientRect()
    avoid = [[words.left - box.left - pad, words.top - box.top - pad, words.right - box.left + pad, words.bottom - box.top + pad]]
    const random = rng(7), near = Math.sqrt((w * h) / 62) * 0.55
    const over = [mark.x - 8, mark.y - 6, mark.x + mark.w + 8, mark.y + mark.h + 6]
    const field = scatter(56, w, h, near, [...avoid, over], random)
    // a few glints sit on the metal itself
    const glints = scatter(5, mark.w, mark.h, mark.w / 7, [], random).map((p) => [p[0] + mark.x, p[1] + mark.y])
    stars = [...field, ...glints].map((p, i) => {
      const big = i >= field.length || random() < 0.3
      return { x: p[0], y: p[1], vx: 0, vy: 0, born: -9, life: 0, size: (big ? 13 + random() * 9 : 3.5 + random() * 3.5) * Math.max(0.72, Math.min(1.35, w / 1300)), seed: random() * 6.28, glow: 0, gone: 0 }
    })
    flying = []
  }

  let now = 0, start = still ? -99 : 0, begun = still, last = 0, travel = 0, touched = -99
  const throwSpark = (x: number, y: number, ang: number, speed: number, stays: boolean) => {
    if (flying.length > 230) return
    flying.push({ x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, born: now, life: stays ? 0 : 0.35 + next() * 0.5, size: stays ? 9 + next() * 13 : 5 + next() * 5, seed: next() * 6.28, glow: 1, gone: 0 })
  }
  const clear = (x: number, y: number) => x > 6 && y > 6 && x < W - 6 && y < H - 6 && !avoid.some((r) => x > r[0] && x < r[2] && y > r[1] && y < r[3])
    && !(ink[Math.floor(y / CELL) * gw + Math.floor(x / CELL)] > 0)

  /** 0 at the copy, 1 well away from it: sparks burn out before they cross the words. */
  const away = (x: number, y: number) => avoid.reduce((least, r) => {
    const d = Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]))
    return Math.min(least, Math.max(0, Math.min(1, (d - 14) / 70)))
  }, 1)

  /** Drags a tool from one point to another. Only metal under it answers. */
  const strike = (x0: number, y0: number, x1: number, y1: number, force: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0), r = (24 + 20 * force) * Math.max(0.62, Math.min(1.5, unit)), ang = Math.atan2(y1 - y0, x1 - x0)
    const steps = Math.max(1, Math.ceil(len / (r * 0.35))), c2 = Math.cos(ang * 2), s2 = Math.sin(ang * 2)
    let met = 0
    for (let n = 1; n <= steps; n++) {
      const px = x0 + ((x1 - x0) * n) / steps, py = y0 + ((y1 - y0) * n) / steps
      let contact = false
      for (let gy = Math.max(0, Math.floor((py - r) / CELL)); gy <= Math.min(gh - 1, (py + r) / CELL); gy++)
        for (let gx = Math.max(0, Math.floor((px - r) / CELL)); gx <= Math.min(gw - 1, (px + r) / CELL); gx++) {
          const q = Math.hypot((gx + 0.5) * CELL - px, (gy + 0.5) * CELL - py) / r
          if (q >= 1) continue
          const i = gy * gw + gx, k = 1 - q * q
          if (q < 0.55 && ink[i] > 90) contact = true
          const D = k * 1.72
          if (D > hit[i * 4 + 1]) hit[i * 4 + 1] = D
          const T = k * k * (0.62 + 0.5 * force)
          if (T > hit[i * 4]) hit[i * 4] = T
          hit[i * 4 + 2] += (c2 - hit[i * 4 + 2]) * k; hit[i * 4 + 3] += (s2 - hit[i * 4 + 3]) * k
        }
      if (!contact) continue
      met++; travel += len / steps
      while (travel > 13) {
        travel -= 13
        const side = (next() - 0.5) * 1.5, stays = next() < 0.13
        throwSpark(px, py, ang + side - 0.15, (stays ? 420 : 260) + next() * 620, stays)
      }
    }
    dirty = live = true
    return met > 0
  }
  /** One blow in place: a flash and a ring of sparks. */
  const blow = (x: number, y: number) => {
    const r = 46 * Math.max(0.62, Math.min(1.5, unit))
    let met = false
    for (let a = 0; a < 3; a++) { const t = a * 2.1 + next(); met = strike(x - Math.cos(t) * r * 0.5, y - Math.sin(t) * r * 0.5, x + Math.cos(t) * r * 0.5, y + Math.sin(t) * r * 0.5, 1) || met }
    if (met) for (let i = 0; i < 22; i++) throwSpark(x, y, next() * 6.28, 240 + next() * 640, i % 7 === 0)
    return met
  }

  // the mark strikes itself now and then until somebody takes over
  const passes = [[0.05, 0.86, 0.36, 0.1], [0.98, 0.2, 0.66, 0.9], [0.3, 0.3, 0.62, 0.78], [0.86, 0.12, 0.54, 0.72]]
  let pass = 0, passAt = 0, tool: number[] | null = null
  const idle = () => {
    if (still) return
    if (tool) {
      const t = Math.min(1, (now - passAt) / 0.75), e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, p = passes[pass % passes.length]
      const x = mark.x + mark.w * (p[0] + (p[2] - p[0]) * e), y = mark.y + mark.h * (p[1] + (p[3] - p[1]) * e + Math.sin(e * 3.14) * 0.1)
      if (now - touched < 1) { tool = null; passAt = now; return }
      strike(tool[0], tool[1], x, y, 0.3); tool = [x, y]
      if (t >= 1) { tool = null; pass++; passAt = now }
    } else if (now - start > 3.6 && now - passAt > 5.5 && now - touched > 6) {
      const p = passes[pass % passes.length]
      tool = [mark.x + mark.w * p[0], mark.y + mark.h * p[1]]; passAt = now
    }
  }

  const ease = (a: number, b: number, t: number) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x) }
  const draw = (stamp: number) => {
    const dt = Math.max(0, Math.min(0.05, (stamp - last) / 1000)); last = stamp; now += dt
    if (!W) return
    if (!begun) { begun = true; start = now }
    const t = now - start
    idle()
    if (live) {
      live = false
      const cool = Math.exp(-dt / 0.34)
      for (let i = 0; i < hit.length; i += 4) {
        if (hit[i] > 0.004) { hit[i] *= cool; live = true } else hit[i] = 0
        if (hit[i + 1] > 0) { hit[i + 1] = settle(hit[i + 1], dt); live = true }
      }
      dirty = true
    }
    if (dirty) {
      dirty = false
      gl.activeTexture(gl.TEXTURE2)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, gw, gh, 0, gl.RGBA, gl.FLOAT, hit)
    }
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.disable(gl.BLEND); gl.useProgram(metal); gl.bindVertexArray(vaoA)
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.side, side / 1.44)
    gl.uniform1f(u.wet, ease(0.1, 1.9, t)); gl.uniform1f(u.pour, ease(0.1, 1.3, t)); gl.uniform1f(u.glow, (1 - ease(1.0, 2.2, t)) * ease(0.15, 0.5, t) * 0.8); gl.uniform1f(u.temper, ease(1.5, 3.0, t) * 1.2)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // sparks fly, slow down, and either burn out or stay up as stars
    const drag = Math.exp(-dt / 0.3)
    flying = flying.filter((s) => {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= drag; s.vy = s.vy * drag + (s.life ? 420 : 30) * dt
      s.glow = Math.max(0, 1 - (now - s.born) / 0.6)
      if (away(s.x, s.y) === 0) return false
      if (s.life) return now - s.born < s.life
      if (Math.hypot(s.vx, s.vy) > 26) return true
      if (clear(s.x, s.y)) { s.vx = s.vy = 0; s.life = 0; stars.push(s) } else { s.life = now - s.born + 0.3 }
      return s.life > 0
    })
    // the oldest visitor's star makes room for the newest
    const own = stars.filter((s) => s.born > -5 && !s.gone)
    if (own.length > 46) own[0].gone = now
    stars = stars.filter((s) => !s.gone || now - s.gone < 1)
    let n = 0
    const put = (s: Spark, alpha: number, streak: number) => {
      if (n >= MAX || alpha <= 0.003) return
      const v = Math.hypot(s.vx, s.vy)
      data.set([s.x, s.y, Math.atan2(s.vy, s.vx), s.size * (1 + streak * Math.min(2.2, v / 260)), alpha, 0, streak, s.glow], n++ * 8)
    }
    for (const s of stars) {
      const beat = still ? 0.9 : 0.72 + 0.28 * Math.sin(now * (0.5 + (s.seed % 1) * 0.9) + s.seed * 7)
      const up = s.born > -5 ? 1 : ease(1.2 + (s.seed % 1) * 1.1, 1.8 + (s.seed % 1) * 1.1, t)
      put(s, beat * up * (s.gone ? 1 - (now - s.gone) : 1), 0)
    }
    for (const s of flying) {
      const v = Math.hypot(s.vx, s.vy)
      put(s, (s.life ? 1 - ((now - s.born) / s.life) ** 2 : 1) * away(s.x, s.y), s.life ? 1 : ease(60, 220, v))
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE)
    gl.useProgram(sky); gl.bindVertexArray(vaoB); gl.uniform2f(u.css, W, H)
    gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 8)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
  }

  layout()
  const scene: Scene = {
    layout, draw,
    busy: () => live || dirty || flying.length > 0,
    wake: (stamp: number) => { last = stamp },
    strike: (a: number, b: number, c: number, d: number, force: number) => { const met = strike(a, b, c, d, force); if (met) touched = now; return met },
    blow: (x: number, y: number) => { if (blow(x, y)) touched = now },
    spot: (i: number, count: number) => [mark.x + (mark.w * (i + 0.5)) / count, mark.y + mark.h * (0.3 + 0.4 * (i % 2))],
  }
  return scene
}

const CSS = `
.mlh-root{position:relative;isolation:isolate;overflow:hidden;width:100%;box-sizing:border-box;container-type:size;background:#040106;color:#f4ecf2;touch-action:pan-y;font-family:"Avenir Next","Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.mlh-root :where(*){box-sizing:border-box}
.mlh-canvas{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;display:block;pointer-events:none;z-index:0}
.mlh-stage{position:absolute;inset:0;z-index:1;display:grid;grid-template-rows:minmax(0,1fr) auto;--g:max(clamp(20px,6.4cqw,132px),50cqw - 134cqh + 290px);padding:clamp(40px,9cqh,104px) var(--g) clamp(26px,6cqh,64px);gap:clamp(20px,4.4cqh,56px);pointer-events:none}
.mlh-title{grid-area:1/1;position:relative;margin:0;min-height:0;min-width:0;font-size:0;line-height:0}
.mlh-hit{grid-area:1/1;width:100%;height:100%;padding:0;margin:0;border:0;background:none;color:transparent;font-size:0;pointer-events:none;outline:none}
.mlh-hit:focus-visible{outline:2px solid #f4ecf2;outline-offset:12px;border-radius:2px}
.mlh-flat{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;display:block;overflow:visible}
.mlh-paint{position:absolute;--s:min(max(100cqw,100cqh),160cqmin);width:var(--s);height:var(--s);max-width:none;overflow:visible;z-index:0;pointer-events:none}
.mlh-foot{grid-row:2;justify-self:start;display:flex;flex-direction:column;align-items:flex-start;gap:clamp(16px,2.8cqh,26px)}
.mlh-line{margin:0;max-width:19em;font-size:clamp(19px,2.15cqw,34px);line-height:1.2;padding-block:.09em;font-weight:600;letter-spacing:-.022em;text-wrap:balance;color:#f4ecf2}
.mlh-cta{pointer-events:auto;position:relative;isolation:isolate;display:inline-flex;align-items:center;justify-content:center;min-height:58px;margin-left:-6px;padding:0 46px 1px 44px;color:#0c0414;font-size:18px;line-height:1;font-weight:700;letter-spacing:-.015em;text-decoration:none;outline:none;transition:color .3s cubic-bezier(.3,.7,.2,1) .08s}
.mlh-cta svg{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;z-index:-1;overflow:visible}
.mlh-cta .mlh-fill{transform:translate3d(0,64px,0);transition:transform .55s cubic-bezier(.3,.7,.2,1)}
.mlh-cta:focus-visible{outline:2px solid #f4ecf2;outline-offset:6px}
.mlh-cta:active{translate:0 1px}
@media (hover:hover){.mlh-cta:hover{color:#fff}.mlh-cta:hover .mlh-fill{transform:translate3d(0,0,0)}}
.mlh-in>*{animation:mlh-rise .8s cubic-bezier(.2,.7,.2,1) 2.1s backwards}
.mlh-in>:nth-child(2){animation-delay:2.35s}
.mlh-hold>*{animation-play-state:paused}
@keyframes mlh-rise{from{opacity:0;translate:0 14px}}
@container (orientation:portrait){.mlh-paint{--s:min(100cqh,142cqmin)}}
@container (max-height:520px) or (max-width:350px){.mlh-paint{width:calc(var(--s)*.64);height:calc(var(--s)*.64)}}
@container (max-height:520px){.mlh-stage{--g:max(clamp(20px,6.4cqw,132px),50cqw - 158cqh + 262px)}.mlh-foot{flex-direction:row;align-items:center;gap:16px}.mlh-line{max-width:17em;font-size:17px}.mlh-cta{padding:0 30px 1px 29px;font-size:17px;min-height:52px}}
@container (max-width:560px) and (min-height:521px){.mlh-line{font-size:clamp(17px,5.7cqw,22px)}}
@media (prefers-reduced-motion:reduce){.mlh-in>*{animation:none}.mlh-cta,.mlh-cta .mlh-fill{transition:none}}
`

/** The same lettering as plain SVG: the empty mould before the metal is ready, or the finished mark when WebGL2 is missing. */
function Flat({ word, tall, tint, mould }: { word: Wordmark; tall: boolean; tint: string; mould: boolean }) {
  const stack = tall ? word.stack : undefined
  const box = stack ? stack.box : word.box
  const stop = stack ? stack.split : box[1] + box[3]
  const rows = stack ? [[box[1], stop], [stop, box[1] + box[3]]] : [[box[1], stop]]
  const id = "mlh-fill-" + (stack ? "s" : "w")
  return (
    <svg className="mlh-flat" viewBox={box.join(" ")} aria-hidden="true">
      <defs>
        {rows.map((r, i) => (
          <linearGradient key={i} id={id + i} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={r[0]} y2={r[1]}>
            <stop offset=".34" stopColor={tint} />
            <stop offset=".58" stopColor="#8b6ebe" />
            <stop offset=".74" stopColor="#d6c7d2" />
            <stop offset="1" stopColor="#f3e9ee" />
          </linearGradient>
        ))}
      </defs>
      {word.letters.map((d, i) => {
        const m = stack ? stack.moves[i] : [0, 0]
        const row = stack && m[1] !== 0 ? 1 : 0
        // the gradient lives in the space of the moved letter, so move the paint back
        return (
          <g key={i} transform={"translate(" + m[0] + " " + m[1] + ")"}>
            <path d={d} fill="none" stroke="#040106" strokeWidth={GAP} strokeMiterlimit={3} />
            {mould
              ? <path d={d} fill="#040106" stroke={tint} strokeWidth={2} />
              : <path d={d} fill={"url(#" + id + (row ? "r" : "0") + ")"} />}
          </g>
        )
      })}
      {stack && (
        <defs>
          <linearGradient id={id + "r"} href={"#" + id + "1"} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={stop - stack.moves[stack.moves.length - 1][1]} y2={box[1] + box[3] - stack.moves[stack.moves.length - 1][1]} />
        </defs>
      )}
    </svg>
  )
}

const BLADE = "M13 3Q100 9 200 0Q188 27 190 53Q100 48 0 58Q13 31 13 3Z"

/** The button: one more piece of the same silver, cut like a serif. Hover pours the tint up through it. */
function Blade({ tint }: { tint: string }) {
  return (
    <svg viewBox="0 0 200 58" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="mlh-silver" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#cfc0dc" />
          <stop offset=".5" stopColor="#ece2ea" />
          <stop offset="1" stopColor="#fffaf8" />
        </linearGradient>
        <clipPath id="mlh-blade"><path d={BLADE} /></clipPath>
        <filter id="mlh-grain" x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 .12  0 0 0 0 .05  0 0 0 0 .2  1.9 0 0 0 -.82" />
        </filter>
      </defs>
      <g clipPath="url(#mlh-blade)">
        <rect width="200" height="58" fill="url(#mlh-silver)" />
        <path className="mlh-fill" d="M-4 4Q28 -5 62 2T130 1T204 3V64H-4Z" fill={tint} />
        <rect width="200" height="58" filter="url(#mlh-grain)" opacity=".5" />
      </g>
      <path d={BLADE} fill="none" stroke="#fff" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export default function MetalLetteringHero({
  wordmark = KEDHAR,
  line = "I'm Kedhareswer. I design and build interfaces that react to your hand.",
  ctaLabel = "See my work",
  ctaHref = "#work",
  tint = "#4410dc",
  spark = "#ff86e6",
  height = "100svh",
  className = "",
}: MetalLetteringHeroProps) {
  const root = useRef(null as HTMLElement | null)
  const canvas = useRef(null as HTMLCanvasElement | null)
  const slot = useRef(null as HTMLHeadingElement | null)
  const foot = useRef(null as HTMLDivElement | null)
  const scene = useRef(null as Scene | null)
  const spot = useRef(-1)
  const [mode, setMode] = useState("wait" as "wait" | "metal" | "flat")
  const [tall, setTall] = useState(false)
  const [life, setLife] = useState(0)

  useEffect(() => {
    const el = root.current, cv = canvas.current, sl = slot.current, ft = foot.current
    if (!el || !cv || !sl || !ft) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let shape = ""
    const outline = () => [el, sl, ft].map((n) => { const b = n.getBoundingClientRect(); return [b.width, b.height].map(Math.round).join() }).join() + devicePixelRatio
    const measure = () => {
      const r = el.getBoundingClientRect(), t = r.width < r.height * 0.86
      sl.dataset.tall = t ? "1" : "0"
      setTall(t)
    }
    measure()
    const kit = compile(cv)
    let made = null as Scene | null
    let raf = 0, seen = true, timer = 0, wait = 0
    const loop = (stamp: number) => {
      raf = 0
      if (!made) return
      made.draw(stamp)
      if (seen && (!calm.matches || made.busy())) raf = requestAnimationFrame(loop)
    }
    const go = () => { if (made && !raf && seen) { made.wake(performance.now()); raf = requestAnimationFrame(loop) } }
    const begin = () => {
      if (kit && !kit.ready()) { wait = window.setTimeout(begin, 24); return }
      measure()
      shape = outline()
      made = kit && createScene(kit, el, cv, sl, ft, wordmark, tint, spark, calm.matches)
      scene.current = made
      if (made) made.draw(performance.now())
      setMode(made ? "metal" : "flat")
      go()
    }
    begin()
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); else { cancelAnimationFrame(raf); raf = 0 } })
    io.observe(el)
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(() => {
      measure()
      const now = outline()
      if (!made || now === shape) return // observers also report once on start
      shape = now; made.layout(); go()
    }, 60) })
    ro.observe(el); ro.observe(ft)

    let from = null as number[] | null
    const where = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.timeStamp] }
    const move = (e: PointerEvent) => {
      const to = where(e)
      if (from) {
        const d = Math.hypot(to[0] - from[0], to[1] - from[1]), v = d / Math.max(4, to[2] - from[2])
        // resting or creeping does nothing: it takes a stroke
        if (d < 2.5 && !e.buttons) return
        if (v > 0.12 || e.buttons) { made?.strike(from[0], from[1], to[0], to[1], e.buttons ? 1 : Math.min(0.5, v * 0.3)); go() }
      }
      from = to
    }
    const down = (e: PointerEvent) => { from = where(e); if (!(e.target as Element).closest("a")) { made?.blow(from[0], from[1]); go() } }
    const leave = () => { from = null }
    const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); seen = false; setMode("flat") }
    const back = () => setLife((n) => n + 1)
    el.addEventListener("pointermove", move); el.addEventListener("pointerdown", down)
    el.addEventListener("pointerleave", leave); el.addEventListener("pointercancel", leave)
    cv.addEventListener("webglcontextlost", lost); cv.addEventListener("webglcontextrestored", back)
    return () => {
      cancelAnimationFrame(raf); clearTimeout(timer); clearTimeout(wait); io.disconnect(); ro.disconnect()
      el.removeEventListener("pointermove", move); el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointerleave", leave); el.removeEventListener("pointercancel", leave)
      cv.removeEventListener("webglcontextlost", lost); cv.removeEventListener("webglcontextrestored", back)
      scene.current = null
    }
  }, [wordmark, tint, spark, life])

  const keys = (e: ReactKeyboardEvent) => {
    const n = 6, made = scene.current
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Enter: 0, " ": 0 }[e.key]
    if (step === undefined || !made) return
    e.preventDefault()
    spot.current = spot.current < 0 ? 0 : (spot.current + step + n) % n
    const [x, y] = made.spot(spot.current, n)
    made.blow(x, y)
  }

  return (
    <section ref={root} className={"mlh-root " + className} style={{ height, ["--mlh-tint" as string]: tint }}>
      <style>{CSS}</style>
      {mode === "flat" && PAINT.map(([x, y, d], i) => (
        <svg key={i} className="mlh-paint" viewBox="0 0 1000 1000" aria-hidden="true" style={{ left: x * 100 + "%", top: y * 100 + "%" }}>
          <path d={d} fill={tint} />
        </svg>
      ))}
      <canvas key={life} ref={canvas} className="mlh-canvas" aria-hidden="true" style={{ visibility: mode === "metal" ? "visible" : "hidden" }} />
      <div className="mlh-stage">
        <h1 ref={slot} className="mlh-title" aria-label={wordmark.label}>
          {mode !== "metal" && <Flat word={wordmark} tall={tall} tint={tint} mould={mode === "wait"} />}
        </h1>
        {mode === "metal" && <button type="button" className="mlh-hit" onKeyDown={keys} aria-label="Strike the metal lettering. Arrow keys move along it." />}
        <div ref={foot} className={"mlh-foot" + (mode === "flat" ? "" : " mlh-in" + (mode === "wait" ? " mlh-hold" : ""))}>
          <p className="mlh-line">{line}</p>
          {ctaLabel && <a className="mlh-cta" href={ctaHref}><Blade tint={tint} />{ctaLabel}</a>}
        </div>
      </div>
    </section>
  )
}
