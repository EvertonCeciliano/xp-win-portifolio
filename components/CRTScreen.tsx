"use client"
// CRT Screen — portado do componente de código "Codes/CRTScreen.tsx" do template Nostalgia Computer (Framer).
// Mudanças para rodar no Next.js: sem os imports do pacote "framer" (useIsStaticRenderer vira sempre false,
// addPropertyControls saiu) e as propriedades vêm de lib/crt-config.ts. O resto é o código original.
//
// Uso: um <CRTScreen /> fixo na janela (left 0, top 0, width 100%, height 100vh, pointer-events none, z-index 10)
// e o conteúdo da página num elemento com data-framer-name="Main". Uma seção com um filho
// data-framer-name="Fill Screen (Don’t change layer name)" ocupa exatamente uma tela.

import * as React from "react"
import { CRT_PADRAO } from "@/lib/crt-config"

const useIsStaticRenderer = () => false

type Img = { src?: string; srcSet?: string; alt?: string } | undefined
type Props = {
    mode: string
    roomPhoto: Img
    roomLight: Img
    photoW: number
    photoH: number
    scrX: number
    scrY: number
    scrW: number
    scrH: number
    pwrX: number
    pwrY: number
    // power button hit area and LED, in photo pixels (defaults: the template's photo)
    pwrW?: number
    pwrH?: number
    pwrR?: number
    ledX?: number
    ledY?: number
    ledSize?: number
    // Room mode only: a CSS filter laid over the page so it sits in the photo's light (e.g. "brightness(.85)"),
    // and how deep the glass looks set into the bezel (0 to 10, an inner shadow round the edges)
    roomMatch?: string
    recess?: number
    // a small copy of the room photo, shown stretched while the full photo loads
    roomPreview?: string
    // what shows through the photo's cut-out glass round the page (the dark tube past the picture's edge)
    glassColor?: string
    screenSize: number
    roomFrom: number
    layoutWidth: number
    curve: number
    scanlines: number
    glow: number
    screenGlow: number
    bloom: number
    reflection: number
    pixelGrid: number
    flicker: number
    vignette: number
    fringe: boolean
    bezel: number
    bezelPhone: number
    bezelColor: string
    screenColor: string
    lineColor: string
    tintColor: string
    matchColours: boolean
    warmUp: boolean
    settle: boolean
    powerButton: boolean
    ledOn: string
    ledStandby: string
    wakeText: string
    showInEditor: boolean
    startView: string
    roomView: number
    zoomButtons: boolean
    zoomFill: string
    introZoom: boolean
    introDelay: number
    introLength: number
    style?: React.CSSProperties
}

const POWER_LAYER = "Power Button (Don’t change layer name)"
const FILL_LAYER = "Fill Screen (Don’t change layer name)"
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="

const warp = (x: number, y: number, k: number, fx: number, fy: number) => [x * (1 + k * fx * y * y), y * (1 + k * fy * x * x)]

function mapURL(w: number, h: number, k: number, S: number) {
    // a small map, stretched by the filter: Chrome decodes it again on every redraw of the glass, and a large one
    // kept the GPU busy (the bend is smooth, so 1/16 size looks the same)
    const mw = Math.max(2, Math.round(w / 16)), mh = Math.max(2, Math.round(h / 16))
    const c = document.createElement("canvas")
    c.width = mw
    c.height = mh
    const g = c.getContext("2d")
    if (!g) return ""
    const img = g.createImageData(mw, mh), d = img.data
    const m = Math.min(w, h), fx = m / w, fy = m / h
    for (let j = 0; j < mh; j++) {
        for (let i = 0; i < mw; i++) {
            const nx = ((i + 0.5) / mw) * 2 - 1, ny = ((j + 0.5) / mh) * 2 - 1
            const [sx, sy] = warp(nx, ny, k, fx, fy)
            const dx = (sx - nx) * (w / 2), dy = (sy - ny) * (h / 2)
            const o = (j * mw + i) * 4
            d[o] = Math.max(0, Math.min(255, Math.round(128 + (dx / S) * 255)))
            d[o + 1] = Math.max(0, Math.min(255, Math.round(128 + (dy / S) * 255)))
            d[o + 2] = 128
            d[o + 3] = 255
        }
    }
    g.putImageData(img, 0, 0)
    return c.toDataURL("image/png")
}

// the visible picture: a rounded rectangle inset from the glass, mapped through the inverse of the warp
function openingPath(w: number, h: number, k: number, inset: number, radius: number, ox = 0, oy = 0) {
    const hw = w / 2, hh = h / 2, ax = (hw - inset) / hw, ay = (hh - inset) / hh
    const r = Math.min(ax, ay) * radius * 2, rx = r * (hh / hw)
    const pts: number[][] = []
    const N = 22
    const corner = (cx: number, cy: number, a0: number) => {
        for (let i = 0; i <= N; i++) {
            const a = a0 + (i / N) * (Math.PI / 2)
            pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * r])
        }
    }
    corner(ax - rx, ay - r, 0)
    corner(-ax + rx, ay - r, Math.PI / 2)
    corner(-ax + rx, -ay + r, Math.PI)
    corner(ax - rx, -ay + r, Math.PI * 1.5)
    const m = Math.min(w, h), fx = m / w, fy = m / h
    const out = pts.map(([sx, sy]) => {
        let x = sx, y = sy
        for (let i = 0; i < 6; i++) {
            x = sx / (1 + k * fx * y * y)
            y = sy / (1 + k * fy * x * x)
        }
        return [ox + hw + x * hw, oy + hh + y * hh]
    })
    return "M" + out.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z"
}

const bf = (b: number, blur: number, sat: number, con: number) => `brightness(${b}) blur(${blur}px) saturate(${sat}) contrast(${con})`
const WARM = [bf(0, 16, 0.2, 0.8), bf(0.22, 10, 0.45, 0.9), bf(1.22, 2.5, 1.15, 1.05), bf(1, 0, 1, 1)]
const kf = (v: string) => ({ backdropFilter: v, WebkitBackdropFilter: v } as any)
const n = (v: number, d = 3) => Number(v.toFixed(d))
const roomQuery = (from: number) => `(min-width: ${from}px) and (min-aspect-ratio: 6/5)`

// Intro Zoom: o script que roda antes da pintura fica em lib/crt-intro.ts (injetado no <head> pelo layout).

// a 16 x 16 pixel magnifier with a plus or a minus in the lens
function magnifier(plus: boolean) {
    const px: number[][] = []
    for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
        const d = Math.hypot(x - 5, y - 5)
        if (d > 3.9 && d < 5.3) px.push([x, y])
    }
    for (let i = 0; i < 5; i++) px.push([9 + i, 9 + i], [10 + i, 9 + i])
    for (let i = 3; i <= 7; i++) px.push([i, 5])
    if (plus) for (let i = 3; i <= 7; i++) if (i !== 5) px.push([5, i])
    return (
        <svg viewBox="0 0 16 16" aria-hidden="true">
            {px.map(([x, y], i) => (
                <rect key={i} x={x + 0.5} y={y + 0.5} width="1.02" height="1.02" fill="currentColor" />
            ))}
        </svg>
    )
}

// One colour for the whole site: Framer colour styles can't refer to each other, so the line and tint styles
// (Brand Color 28% and 10%) are redefined here from the style Screen Light is bound to, keeping each one's own
// strength. Change Brand Color and every border, field and tint follows.
function matchedColours(p: Props) {
    if (!p.matchColours) return ""
    const token = (v: string) => (String(v || "").match(/var\(\s*(--token-[\w-]+)/) || [])[1]
    const strength = (v: string, fallback: number) => {
        const m = String(v || "").match(/rgba?\(([^)]*)\)/)
        if (!m) return fallback
        const parts = m[1].split(/[\s,\/]+/).filter(Boolean)
        return parts.length >= 4 ? Number(parts[3]) : 1
    }
    const base = token(p.screenColor)
    if (!base) return ""
    const out: string[] = []
    for (const [v, d] of [[p.lineColor, 0.28], [p.tintColor, 0.1]] as [string, number][]) {
        const name = token(v)
        if (!name || name === base) continue
        const pct = Math.round(Math.min(1, Math.max(0, strength(v, d))) * 1000) / 10
        out.push(`${name}:color-mix(in srgb,var(${base}) ${pct}%,transparent)!important`)
    }
    return out.length ? `html body{${out.join(";")}}` : ""
}

function css(p: Props) {
    const g = Math.max(0, p.glow) / 6
    const IW = p.photoW, IH = p.photoH, SX = p.scrX, SY = p.scrY, SW = p.scrW, SH = p.scrH, F = Math.max(30, Math.min(98, p.screenSize))
    const RV = Math.max(25, Math.min(F, p.roomView || 58))
    const room = p.mode === "Room"
    // the intro is drawn by a transform over the close view, so only Start View: Room starts laid out as the room
    const startRoom = p.startView === "Room"
    const mix = (c: string, a: number) => `color-mix(in srgb,${c} ${a}%,transparent)`
    const soft = `0 0 ${n(3 * g, 2)}px ${mix("currentColor", 60)},0 0 ${n(14 * g, 2)}px ${mix("currentColor", 40)}`
    const head = `0 0 ${n(2 * g, 2)}px color-mix(in srgb,currentColor 90%,white),0 0 ${n(16 * g, 2)}px ${mix("currentColor", 72)},0 0 ${n(52 * g, 2)}px ${mix("currentColor", 38)}`
    const sg = Math.max(0, p.screenGlow)
    const PW = p.pwrW ?? 76, PH = p.pwrH ?? 36, PR = p.pwrR ?? 6
    const LX = p.ledX ?? p.pwrX + 68, LY = p.ledY ?? p.pwrY, LS = p.ledSize ?? 10
    const RC = Math.max(0, Math.min(10, p.recess ?? 0)) / 10
    // a small copy of the room photo from Framer's image server, shown while the full photo loads
    const src = p.roomPhoto && p.roomPhoto.src ? p.roomPhoto.src : ""
    const small = p.roomPreview || (/^https:\/\/framerusercontent\.com\/images\//.test(src) ? src.split("?")[0] + "?scale-down-to=512" : "")
    return `
@property --crt-f{syntax:"<number>";inherits:true;initial-value:${startRoom ? RV : F}}
@property --crt-fw{syntax:"<number>";inherits:true;initial-value:${startRoom ? 50 : 78}}
.crt-zoom{display:none}
li.framer-text::marker{color:${p.screenColor}}
${g > 0 ? `html body .framer-text{text-shadow:${soft}}
html body :is(h1,h2).framer-text,html body :is(h1,h2).framer-text .framer-text{text-shadow:${head}}` : ""}
:root{--crt-h:100vh;--crt-bz:${p.bezel}px}
@supports (height: 100dvh){:root{--crt-h:100dvh}}
#main > div:has([data-framer-name="Main"]){min-height:var(--crt-h)!important}
[data-framer-name="Body"]{overscroll-behavior:contain}
input,textarea,select{touch-action:pan-x pan-y}
@media (max-width:809.98px){:root{--crt-bz:${p.bezelPhone}px}${p.bezelPhone < 22 ? ".crt-pw{display:none!important}" : ""}}
[data-framer-name]:has(> [data-framer-name="${FILL_LAYER}"]){height:auto!important;min-height:var(--crt-h)!important}
${room ? `@media not all and ${roomQuery(p.roomFrom)}` : "@media all"}{
:root{--crt-safe:calc(var(--crt-bz) + 6px)}
[data-framer-name="Main"]{margin:var(--crt-safe)!important;width:calc(100% - 2 * var(--crt-safe))!important;max-width:none!important;min-width:0!important;flex:none!important;align-self:flex-start!important}
[data-framer-name]:has(> [data-framer-name="${FILL_LAYER}"]){min-height:calc(var(--crt-h) - 2 * var(--crt-safe))!important}
}
.crt-root,.crt-root *{pointer-events:none}
:where(.crt-root)>div,:where(.crt-sc)>div{position:absolute;inset:0}
.crt-sc,.crt-bloom{position:absolute;inset:var(--crt-bz)}
.crt-room{display:none}
.crt-sc>:is(.crt-match,.crt-recess,.crt-edge){display:none}
@keyframes crt-warm{0%{-webkit-backdrop-filter:${WARM[0]};backdrop-filter:${WARM[0]}}28%{-webkit-backdrop-filter:${WARM[1]};backdrop-filter:${WARM[1]}}62%{-webkit-backdrop-filter:${WARM[2]};backdrop-filter:${WARM[2]}}100%{-webkit-backdrop-filter:${WARM[3]};backdrop-filter:${WARM[3]}}}
.crt-tube.warm{animation:crt-warm 1.9s cubic-bezier(.33,0,.2,1) backwards}
@keyframes crt-core{0%{opacity:0;transform:scale(.35)}30%{opacity:.55;transform:scale(.8)}100%{opacity:0;transform:scale(1.6)}}
.crt-sc>.crt-core{inset:0;margin:auto;width:auto;height:60%;aspect-ratio:1;border-radius:50%;opacity:0;filter:blur(10px)}
.crt-core.warm{animation:crt-core 1.7s cubic-bezier(.22,1,.36,1) backwards}
.crt-sc>.crt-ghost{inset:0;margin:auto;width:10px;height:10px;border-radius:50%;opacity:0;filter:blur(1px)}
@keyframes crt-jit{0%{opacity:.6}17%{opacity:.15}33%{opacity:.9}50%{opacity:.3}67%{opacity:1}83%{opacity:.45}100%{opacity:.7}}
@keyframes crt-breath{0%{opacity:.15}100%{opacity:1}}
.crt-fl1{animation:crt-jit .23s steps(1) infinite}
.crt-fl2{animation:crt-breath 2.7s steps(10) infinite alternate}
.crt-cover{background:#010306;opacity:0;transition:opacity .2s}
.crt-cover.off{opacity:1}
.crt-sc>.crt-wake{display:grid;place-items:center;text-align:center;font:500 14px/1.4 system-ui,-apple-system,sans-serif;color:rgba(255,255,255,.32);opacity:0;transition:opacity .6s}
.crt-wake.off{opacity:1;transition-delay:1s}
.crt-pw{position:absolute;inset:auto;right:64px;bottom:max(2px,calc((var(--crt-bz) - 18px) / 2));display:flex;align-items:center;gap:10px;--crt-pw-fundo:radial-gradient(circle at 40% 35%,#3a3b40,#121216 70%);--crt-pw-sombra:inset 0 1px 0 rgba(255,255,255,.18),inset 0 -1px 2px rgba(0,0,0,.6),0 1px 1px rgba(0,0,0,.5)}
.crt-pw button{pointer-events:auto;width:18px;height:18px;border-radius:50%;border:0;padding:0;cursor:pointer;background:var(--crt-pw-fundo);box-shadow:var(--crt-pw-sombra);transition:transform .12s,background-color .2s}
.crt-pw button:active{transform:translateY(1px) scale(.96)}
.crt-pw button:focus-visible{outline:2px solid ${p.screenColor};outline-offset:3px}
.crt-pw i{width:5px;height:5px;border-radius:50%;transition:background .5s,box-shadow .5s}
.crt-fb{position:absolute;inset:0;display:block;width:100%;height:100%}
${room ? `@media ${roomQuery(p.roomFrom)}{
:root{--crt-f:${startRoom ? RV : F};--crt-fw:${startRoom ? 50 : 78}}
html.crt-view-room{--crt-f:${RV};--crt-fw:50}
html.crt-view-close{--crt-f:${F};--crt-fw:78}
html.crt-anim{transition:--crt-f var(--crt-dur,.95s) cubic-bezier(.65,0,.35,1),--crt-fw var(--crt-dur,.95s) cubic-bezier(.65,0,.35,1)}
html.crt-intro .crt-room{transform-origin:0 0;transform:translate(var(--crt-ibx,0px),var(--crt-iby,0px)) scale(var(--crt-ia,1))}
html.crt-intro :is(.crt-sc,.crt-bloom,[data-framer-name="Main"]){transform-origin:calc(-1 * var(--crt-x)) calc(-1 * var(--crt-y))!important;transform:translate(var(--crt-ibx,0px),var(--crt-iby,0px)) scale(var(--crt-ia,1))!important}
html.crt-intro.crt-intro-go :is(.crt-room,.crt-sc,.crt-bloom,[data-framer-name="Main"]){transform:translate(0px,0px) scale(1)!important;transition:transform var(--crt-dur,2.4s) cubic-bezier(.65,0,.35,1)!important}
html.crt-cam .crt-room{transform-origin:0 0;transform:translate(var(--crt-ibx,0px),var(--crt-iby,0px)) scale(var(--crt-ia,1));will-change:transform}
html.crt-cam :is(.crt-sc,.crt-bloom){transform-origin:calc(-1 * var(--crt-x)) calc(-1 * var(--crt-y))!important;transform:translate(var(--crt-ibx,0px),var(--crt-iby,0px)) scale(var(--crt-ia,1))!important;will-change:transform}
html.crt-cam [data-framer-name="Main"]{transform-origin:calc(-1 * var(--crt-x)) calc(var(--crt-is,0px) - var(--crt-y))!important;transform:translate(var(--crt-ibx,0px),var(--crt-iby,0px)) scale(var(--crt-ia,1))!important;will-change:transform}
html.crt-cam.crt-cam-go :is(.crt-room,.crt-sc,.crt-bloom,[data-framer-name="Main"]){transition:transform var(--crt-dur,.95s) cubic-bezier(.65,0,.35,1)!important}
html:is(.crt-intro,.crt-cam) .crt-pw{visibility:hidden}
.crt-root>.crt-zoom{display:flex;inset:auto;left:24px;bottom:24px;flex-direction:column;gap:2px;padding:4px;border-radius:12px;background:${p.zoomFill || "rgba(2, 11, 20, 0.72)"};box-shadow:0 8px 28px rgba(0,0,0,.35)}
.crt-zoom button{pointer-events:auto;display:grid;place-items:center;width:36px;height:36px;border:0;padding:0;border-radius:8px;background:transparent;color:${p.screenColor};cursor:pointer;transition:background-color .2s,opacity .2s}
.crt-zoom button:hover{background-color:${mix(p.screenColor, 16)}}
.crt-zoom button:focus-visible{outline:2px solid ${p.screenColor};outline-offset:1px}
.crt-zoom svg{width:20px;height:20px;display:block;shape-rendering:crispEdges;filter:drop-shadow(0 0 4px ${mix("currentColor", 55)})}
.crt-zoom button[aria-disabled="true"]{opacity:.32;cursor:default;background-color:transparent}
:root{--crt-iw:max(100vw,calc(100vh * ${n(IW / IH, 5)}),min(calc(var(--crt-f) * 1vh * ${n(IW / SH, 5)}),calc(var(--crt-fw) * 1vw * ${n(IW / SW, 5)})));--crt-k:calc(var(--crt-iw) / ${IW});--crt-ix:clamp(calc(100vw - var(--crt-iw)),calc(50vw - var(--crt-k) * ${n(SX + SW / 2, 1)}),0px);--crt-iy:clamp(calc(100vh - var(--crt-k) * ${IH}),calc(50vh - var(--crt-k) * ${n(SY + SH / 2, 1)}),0px);--crt-x:calc(var(--crt-ix) + var(--crt-k) * ${SX});--crt-y:calc(var(--crt-iy) + var(--crt-k) * ${SY});--crt-w:calc(var(--crt-k) * ${SW});--crt-h:calc(var(--crt-k) * ${SH})}
html{scrollbar-width:none}html::-webkit-scrollbar{display:none}
[data-framer-name="Main"]{width:var(--crt-w)!important;max-width:var(--crt-w)!important;min-width:0!important;flex:none!important;align-self:flex-start!important;margin:var(--crt-y) 0 calc(100vh - var(--crt-y) - var(--crt-h)) var(--crt-x)!important}
.crt-sc,.crt-bloom{inset:auto;left:var(--crt-x);top:var(--crt-y);width:var(--crt-w);height:var(--crt-h)}
.crt-room{display:block}
${p.roomMatch ? `.crt-sc>.crt-match{display:block;-webkit-backdrop-filter:${p.roomMatch};backdrop-filter:${p.roomMatch}}` : ""}
${p.glassColor ? `.crt-sc>.crt-edge{display:block;inset:calc(var(--crt-w) * .005);border-radius:calc(var(--crt-w) * .04);box-shadow:0 0 0 calc(var(--crt-w) * .12) ${p.glassColor},0 0 calc(var(--crt-w) * .012) calc(var(--crt-w) * .004) ${p.glassColor},inset 0 0 calc(var(--crt-w) * .01) calc(var(--crt-w) * .002) ${p.glassColor}}` : ""}
${RC > 0 ? `.crt-sc>.crt-recess{display:block;box-shadow:inset 0 0 calc(var(--crt-w) * ${n(0.05 * RC, 3)}) calc(var(--crt-w) * ${n(0.008 * RC, 4)}) rgba(0,0,0,${n(0.42 * RC, 2)}),inset 0 0 calc(var(--crt-w) * ${n(0.012 * RC, 4)}) rgba(0,0,0,${n(0.5 * RC, 2)})}` : ""}
.crt-room>.crt-block{background:${p.glassColor || "#6b5846"}${small ? ` url("${small}") no-repeat fixed var(--crt-ix) var(--crt-iy) / var(--crt-iw) calc(var(--crt-k) * ${IH})` : ""}}
.crt-fb{display:none}
.crt-room img{position:absolute;left:var(--crt-ix);top:var(--crt-iy);width:var(--crt-iw);height:calc(var(--crt-k) * ${IH});max-width:none}
.crt-room>div,.crt-room>button{position:absolute}
.crt-room>.crt-spill{inset:0;background:radial-gradient(ellipse calc(var(--crt-w) * .95) calc(var(--crt-h) * .9) at calc(var(--crt-x) + var(--crt-w) / 2) calc(var(--crt-y) + var(--crt-h) / 2),${mix(p.screenColor, n(sg * 3, 1))},transparent 70%)}
.crt-room>.crt-block{pointer-events:auto!important}
.crt-room>.crt-pw2{pointer-events:auto!important;left:calc(var(--crt-ix) + var(--crt-k) * ${p.pwrX});top:calc(var(--crt-iy) + var(--crt-k) * ${p.pwrY});width:calc(var(--crt-k) * ${PW});height:calc(var(--crt-k) * ${PH});transform:translate(-50%,-50%);border:0;padding:0;border-radius:calc(var(--crt-k) * ${PR});background:transparent;cursor:pointer;transition:background-color .2s}
.crt-room>.crt-pw2:hover{background-color:rgba(255,255,255,.12)}
.crt-room>.crt-pw2:focus-visible{outline:2px solid ${p.screenColor};outline-offset:2px}
.crt-pw{right:auto;bottom:auto;left:calc(var(--crt-x) + var(--crt-w) - 70px);top:min(calc(var(--crt-y) + var(--crt-h) + max(10px,calc(var(--crt-h) * .035))),calc(100vh - 26px));display:flex!important}
.crt-pw{left:calc(var(--crt-x) + var(--crt-w) / 2 - 10px);flex-direction:row-reverse;gap:24px;--crt-pw-fundo:radial-gradient(circle at 42% 34%,#ecd6b8,#c9a57f 58%,#a8825a);--crt-pw-sombra:0 0 0 2px #2b2219,0 0 0 3px rgba(255,236,210,.4),inset 0 1px 1px rgba(255,255,255,.55),inset 0 -2px 3px rgba(90,55,20,.35),0 2px 3px rgba(0,0,0,.35)}
.crt-pw button{width:20px;height:20px}
.crt-room>.crt-led2{left:calc(var(--crt-ix) + var(--crt-k) * ${LX});top:calc(var(--crt-iy) + var(--crt-k) * ${LY});width:max(4px,calc(var(--crt-k) * ${LS}));height:max(4px,calc(var(--crt-k) * ${LS}));border-radius:50%;transform:translate(-50%,-50%);background:var(--crt-led,${p.ledOn});box-shadow:0 0 6px var(--crt-led,${p.ledOn}),0 0 14px color-mix(in srgb,var(--crt-led,${p.ledOn}) 45%,transparent);transition:background .5s,box-shadow .5s;opacity:0}
@supports (width: calc(2px / 1px * 1px)){
:root{--crt-pv:clamp(0,calc((100vh - var(--crt-iy) - var(--crt-k) * ${n(p.pwrY + PH * 0.6, 1)}) / 1px),1)}
.crt-pw{opacity:calc(1 - var(--crt-pv));translate:calc(var(--crt-pv) * -300vw) 0}
.crt-room>.crt-led2{opacity:var(--crt-pv)}
}
${p.layoutWidth > 0 ? `@supports (zoom: calc(2px / 1px)){
:root{--crt-z:calc(var(--crt-w) / ${Math.round(p.layoutWidth)}px)}
[data-framer-name="Main"]{zoom:var(--crt-z)!important;width:calc(var(--crt-w) / var(--crt-z))!important;max-width:calc(var(--crt-w) / var(--crt-z))!important;margin:calc(var(--crt-y) / var(--crt-z)) 0 calc((100vh - var(--crt-y) - var(--crt-h)) / var(--crt-z)) calc(var(--crt-x) / var(--crt-z))!important}
[data-framer-name]:has(> [data-framer-name="${FILL_LAYER}"]){min-height:calc(var(--crt-h) / var(--crt-z))!important}
html.crt-intro [data-framer-name="Main"]{transform-origin:calc(-1 * var(--crt-x) / var(--crt-z)) calc(-1 * var(--crt-y) / var(--crt-z))!important;transform:translate(calc(var(--crt-ibx,0px) / var(--crt-z)),calc(var(--crt-iby,0px) / var(--crt-z))) scale(var(--crt-ia,1))!important}
html.crt-intro.crt-intro-go [data-framer-name="Main"]{transform:translate(0px,0px) scale(1)!important}
html.crt-cam [data-framer-name="Main"]{transform-origin:calc(-1 * var(--crt-x) / var(--crt-z)) calc((var(--crt-is,0px) - var(--crt-y)) / var(--crt-z))!important;transform:translate(calc(var(--crt-ibx,0px) / var(--crt-z)),calc(var(--crt-iby,0px) / var(--crt-z))) scale(var(--crt-ia,1))!important}
}` : ""}
}` : ""}
@media (prefers-reduced-motion: reduce){.crt-tube.warm,.crt-core.warm,.crt-fl1,.crt-fl2{animation:none!important}.crt-fl1,.crt-fl2{opacity:0}html.crt-anim{transition:none!important}}
`
}

export default function CRTScreen(props: Partial<Props>) {
    const p = { ...(CRT_PADRAO as unknown as Props), ...props } as Props
    const isStatic = useIsStaticRenderer()
    const rootRef = React.useRef<HTMLDivElement>(null)
    const scRef = React.useRef<HTMLDivElement>(null)
    const tubeRef = React.useRef<HTMLDivElement>(null)
    const coreRef = React.useRef<HTMLDivElement>(null)
    const ghostRef = React.useRef<HTMLDivElement>(null)
    const coverRef = React.useRef<HTMLDivElement>(null)
    const wakeRef = React.useRef<HTMLDivElement>(null)
    const ledRef = React.useRef<HTMLElement>(null)
    const btnRef = React.useRef<HTMLButtonElement>(null)
    const btn2Ref = React.useRef<HTMLButtonElement>(null)
    const zinRef = React.useRef<HTMLButtonElement>(null)
    const zoutRef = React.useRef<HTMLButtonElement>(null)
    const filterRef = React.useRef<SVGFilterElement>(null)
    const measureRef = React.useRef<(() => void) | null>(null)
    const [fid, setFid] = React.useState("")
    const [size, setSize] = React.useState<{ w: number; h: number; t: number; vw: number; vh: number; room: boolean } | null>(null)
    const [map, setMap] = React.useState("")
    const roomOn = p.mode === "Room"

    // measure the screen (the glass in Room mode, the window inside the bezel otherwise)
    React.useEffect(() => {
        setFid("crt" + Math.random().toString(36).slice(2, 9))
        const sc = scRef.current, root = rootRef.current
        if (!sc || !root) return
        const mq = window.matchMedia(roomQuery(p.roomFrom))
        let t = 0
        const measure = () => {
            const w = Math.round(sc.offsetWidth), h = Math.round(sc.offsetHeight), tl = Math.round(sc.offsetLeft)
            const vw = Math.round(root.offsetWidth), vh = Math.round(root.offsetHeight)
            const room = roomOn && mq.matches
            if (w && h) setSize((s) => (s && s.w === w && s.h === h && s.t === tl && s.vw === vw && s.vh === vh && s.room === room ? s : { w, h, t: tl, vw, vh, room }))
        }
        measureRef.current = measure
        measure()
        const onResize = () => {
            window.clearTimeout(t)
            t = window.setTimeout(measure, 120)
        }
        window.addEventListener("resize", onResize)
        mq.addEventListener("change", onResize)
        return () => {
            window.removeEventListener("resize", onResize)
            mq.removeEventListener("change", onResize)
            window.clearTimeout(t)
        }
    }, [roomOn, p.roomFrom, p.bezel, p.bezelPhone])

    const room = !!size && size.room
    const k = Math.max(0, p.curve) * 0.012 * (size && size.vw < 810 ? 0.8 : 1)
    const maxD = size ? Math.max((k * Math.min(size.w, size.h)) / 2, 0.5) : 1
    const S = Math.ceil(maxD * 2.2) + 2

    React.useEffect(() => {
        if (!size || k <= 0) {
            setMap("")
            return
        }
        setMap(mapURL(size.w, size.h, k, S))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [size && size.w, size && size.h, k])

    // settle between pages, and power off / on
    React.useEffect(() => {
        if (isStatic) return
        const tube = tubeRef.current, core = coreRef.current, ghost = ghostRef.current, cover = coverRef.current, wake = wakeRef.current, led = ledRef.current, btn = btnRef.current, btn2 = btn2Ref.current
        if (!tube || !core || !ghost || !cover || !wake) return
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        let off = false
        let dim: Animation | null = null
        let dimTimer = 0
        let path = location.pathname
        const setLed = () => {
            const c = off ? p.ledStandby : p.ledOn
            if (rootRef.current) rootRef.current.style.setProperty("--crt-led", c)
            if (!led) return
            led.style.background = c
            led.style.boxShadow = `0 0 6px ${c}, 0 0 14px color-mix(in srgb, ${c} 45%, transparent)`
        }
        setLed()
        const stopAll = () => {
            tube.getAnimations().forEach((a) => a.cancel())
            core.getAnimations().forEach((a) => a.cancel())
            ghost.getAnimations().forEach((a) => a.cancel())
            tube.classList.remove("warm")
            core.classList.remove("warm")
        }
        const preDim = () => {
            if (!p.settle || reduced || off) return
            window.clearTimeout(dimTimer)
            if (!dim) dim = tube.animate([kf(bf(1, 0, 1, 1)), kf(bf(0.28, 6, 0.6, 1))], { duration: 90, easing: "ease-in", fill: "forwards" })
            dimTimer = window.setTimeout(() => {
                if (dim) {
                    dim.cancel()
                    dim = null
                }
            }, 1200)
        }
        const settleIn = () => {
            if (!p.settle || reduced || off) return
            window.clearTimeout(dimTimer)
            stopAll()
            dim = null
            tube.animate([kf(bf(0.28, 6, 0.6, 1)), { ...kf(bf(1.07, 0.8, 1.05, 1)), offset: 0.55 }, kf(bf(1, 0, 1, 1))], { duration: 680, easing: "cubic-bezier(.22,1,.36,1)" })
        }
        const powerOff = () => {
            if (off) return
            off = true
            setLed()
            stopAll()
            wake.classList.add("off")
            if (btn) btn.setAttribute("aria-pressed", "false")
            if (reduced) {
                cover.classList.add("off")
                return
            }
            const decay = tube.animate([kf(bf(1, 0, 1, 1)), { ...kf(bf(1.35, 0.5, 1, 1.15)), offset: 0.05 }, { ...kf(bf(0.32, 3, 1, 1.2)), offset: 0.22 }, { ...kf(bf(0.08, 9, 1, 1)), offset: 0.6 }, kf(bf(0, 14, 1, 1))], { duration: 2600, easing: "cubic-bezier(.3,0,.2,1)", fill: "forwards" })
            ghost.animate([{ opacity: 0, transform: "scale(4)" }, { opacity: 0.55, transform: "scale(1.4)", offset: 0.3 }, { opacity: 0.25, transform: "scale(1)", offset: 0.7 }, { opacity: 0, transform: "scale(.6)" }], { duration: 3400, delay: 300, easing: "ease-out", fill: "forwards" })
            decay.onfinish = () => {
                if (!off) return
                cover.classList.add("off")
                decay.cancel()
            }
        }
        const powerOn = () => {
            if (!off) return
            off = false
            setLed()
            stopAll()
            cover.classList.remove("off")
            wake.classList.remove("off")
            if (btn) btn.setAttribute("aria-pressed", "true")
            if (reduced) return
            tube.animate([kf(WARM[0]), { ...kf(WARM[1]), offset: 0.28 }, { ...kf(WARM[2]), offset: 0.62 }, kf(WARM[3])], { duration: 1900, easing: "cubic-bezier(.33,0,.2,1)" })
            core.animate([{ opacity: 0, transform: "scale(.35)" }, { opacity: 0.55, transform: "scale(.8)", offset: 0.3 }, { opacity: 0, transform: "scale(1.6)" }], { duration: 1700, easing: "cubic-bezier(.22,1,.36,1)" })
        }
        const onClick = (e: MouseEvent) => {
            const t = e.target as Element | null
            // desligada, só o botão de ligar religa: o resto do clique na tela apagada é ignorado
            if (off) {
                if (!(t && t.closest && t.closest(".crt-pwr")) && t && t.closest && t.closest('[data-framer-name="Main"]')) {
                    e.preventDefault()
                    e.stopImmediatePropagation()
                }
                return
            }
            if (t && t.closest && t.closest(`[data-framer-name="${POWER_LAYER}"]`)) {
                e.preventDefault()
                powerOff()
                return
            }
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
            const a = t && t.closest ? (t.closest("a[href]") as HTMLAnchorElement | null) : null
            if (!a || (a.target && a.target !== "_self")) return
            const u = new URL(a.href, location.href)
            if (u.origin === location.origin && u.pathname !== location.pathname) preDim()
        }
        const timer = window.setInterval(() => {
            if (location.pathname !== path) {
                path = location.pathname
                settleIn()
            }
        }, 30)
        const onPop = () => preDim()
        // tecla não religa a tela: só o botão de ligar
        // com a tela apagada, nada dentro dela responde (arrastar, selecionar, duplo clique)
        const onDown = (e: Event) => {
            if (!off) return
            const t = e.target as Element | null
            if (t && t.closest && t.closest('[data-framer-name="Main"]')) {
                e.preventDefault()
                e.stopImmediatePropagation()
            }
        }
        const onBtn = (e: MouseEvent) => {
            e.stopPropagation()
            off ? powerOn() : powerOff()
        }
        window.addEventListener("click", onClick, true)
        for (const tipo of ["pointerdown", "mousedown", "dblclick", "contextmenu"]) window.addEventListener(tipo, onDown, true)
        window.addEventListener("popstate", onPop)
        if (btn) btn.addEventListener("click", onBtn)
        if (btn2) btn2.addEventListener("click", onBtn)
        return () => {
            window.clearInterval(timer)
            window.clearTimeout(dimTimer)
            window.removeEventListener("click", onClick, true)
            for (const tipo of ["pointerdown", "mousedown", "dblclick", "contextmenu"]) window.removeEventListener(tipo, onDown, true)
            window.removeEventListener("popstate", onPop)
            if (btn) btn.removeEventListener("click", onBtn)
            if (btn2) btn2.removeEventListener("click", onBtn)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isStatic, p.settle, p.ledOn, p.ledStandby, p.powerButton, roomOn])

    // camera: zoom between the close view and the whole room (buttons and the + / - keys)
    React.useEffect(() => {
        if (isStatic || !roomOn) return
        const html = document.documentElement
        const mq = window.matchMedia(roomQuery(p.roomFrom))
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        const zoomed = p.layoutWidth > 0 && typeof CSS !== "undefined" && CSS.supports("zoom", "calc(2px / 1px)")
        const current = () => (html.classList.contains("crt-intro") || html.classList.contains("crt-view-room") ? "Room" : html.classList.contains("crt-view-close") ? "Close" : p.startView === "Room" ? "Room" : "Close")
        // the intro's transform ends: the page is in the close view it was laid out in all along
        let introEnd = 0
        const endIntro = () => {
            window.clearTimeout(introEnd)
            html.classList.remove("crt-intro", "crt-intro-go")
            for (const k of ["--crt-ia", "--crt-ibx", "--crt-iby", "--crt-dur"]) html.style.removeProperty(k)
            html.classList.add("crt-view-close")
            if (measureRef.current) measureRef.current()
        }
        const sync = () => {
            const v = current()
            if (zinRef.current) zinRef.current.setAttribute("aria-disabled", String(v === "Close"))
            if (zoutRef.current) zoutRef.current.setAttribute("aria-disabled", String(v === "Room"))
        }
        sync()
        let raf = 0
        // a câmera anda por transform (como o Intro Zoom): o layout troca de uma vez só, no começo ou no fim,
        // e no meio só a GPU trabalha — nada de recalcular a página a cada quadro
        const F = Math.max(30, Math.min(98, p.screenSize)), RV = Math.max(25, Math.min(F, p.roomView || 58))
        const cam = (f: number, fw: number) => {
            const vw = window.innerWidth, vh = window.innerHeight
            const iw = Math.max(vw, (vh * p.photoW) / p.photoH, Math.min(((f * vh) / 100) * (p.photoW / p.scrH), ((fw * vw) / 100) * (p.photoW / p.scrW)))
            const k = iw / p.photoW
            return [k, Math.min(0, Math.max(vw - iw, vw / 2 - k * (p.scrX + p.scrW / 2))), Math.min(0, Math.max(vh - k * p.photoH, vh / 2 - k * (p.scrY + p.scrH / 2)))]
        }
        const setCam = (a: number, bx: number, by: number) => {
            html.style.setProperty("--crt-ia", String(a))
            html.style.setProperty("--crt-ibx", bx + "px")
            html.style.setProperty("--crt-iby", by + "px")
        }
        const clearCam = () => {
            html.classList.remove("crt-cam", "crt-cam-go")
            for (const k of ["--crt-ia", "--crt-ibx", "--crt-iby", "--crt-is", "--crt-dur"]) html.style.removeProperty(k)
        }
        let camEnd = 0
        let camFinish: (() => void) | null = null
        const finishCam = () => {
            window.clearTimeout(camEnd)
            const f = camFinish
            camFinish = null
            if (f) f()
        }
        const glide = (v: string, dur: number) => {
            const r = cam(RV, 50), z = cam(F, 78), a = r[0] / z[0], bx = r[1] - a * z[1], by = r[2] - a * z[2]
            const s = window.scrollY
            html.style.setProperty("--crt-dur", dur + "ms")
            if (v === "Room") {
                // sai do perto: anima o transform até parecer o quarto e só no fim troca o layout
                html.style.setProperty("--crt-is", s + "px")
                setCam(1, 0, 0)
                html.classList.add("crt-cam", "crt-cam-go")
                void html.offsetWidth
                setCam(a, bx, by)
                camFinish = () => {
                    clearCam()
                    html.classList.add("crt-view-room")
                    html.classList.remove("crt-view-close")
                    window.scrollTo(0, s * a)
                    if (measureRef.current) measureRef.current()
                    sync()
                }
            } else {
                // entra no perto: troca o layout já, desenha como o quarto por transform e deixa o transform sumir
                const sc = s / a
                setCam(a, bx, by)
                html.classList.add("crt-cam")
                html.classList.add("crt-view-close")
                html.classList.remove("crt-view-room")
                html.style.setProperty("--crt-is", sc + "px")
                window.scrollTo(0, sc)
                void html.offsetWidth
                html.classList.add("crt-cam-go")
                setCam(1, 0, 0)
                camFinish = () => {
                    clearCam()
                    if (measureRef.current) measureRef.current()
                    sync()
                }
            }
            if (zinRef.current) zinRef.current.setAttribute("aria-disabled", String(v === "Close"))
            if (zoutRef.current) zoutRef.current.setAttribute("aria-disabled", String(v === "Room"))
            camEnd = window.setTimeout(finishCam, dur + 60)
        }
        const go = (v: string, dur = 950) => {
            if (html.classList.contains("crt-intro")) {
                endIntro()
                sync()
            }
            finishCam()
            if (!mq.matches || current() === v) return
            if (zoomed && !reduced) {
                glide(v, dur)
                return
            }
            html.style.setProperty("--crt-dur", dur + "ms")
            const main = document.querySelector('[data-framer-name="Main"]') as HTMLElement | null
            const zoomOf = () => (main ? parseFloat(getComputedStyle(main).zoom) || 1 : 1)
            const anchor = window.scrollY / zoomOf()
            const max0 = html.scrollHeight - window.innerHeight
            const frac = max0 > 0 ? window.scrollY / max0 : 0
            const sc = scRef.current, f = filterRef.current
            const w0 = sc ? sc.offsetWidth : 0
            const img = f ? f.querySelector("feImage") : null
            const disps = f ? Array.from(f.querySelectorAll("feDisplacementMap")) : []
            const base = disps.map((d) => parseFloat(d.getAttribute("scale") || "0"))
            if (!reduced) html.classList.add("crt-anim")
            html.classList.toggle("crt-view-room", v === "Room")
            html.classList.toggle("crt-view-close", v === "Close")
            sync()
            const t0 = performance.now()
            window.cancelAnimationFrame(raf)
            const step = () => {
                // keep the bend sized to the glass while it grows or shrinks
                if (sc && f && w0) {
                    const w = sc.offsetWidth, h = sc.offsetHeight
                    f.setAttribute("width", String(w))
                    f.setAttribute("height", String(h))
                    if (img) {
                        img.setAttribute("width", String(w))
                        img.setAttribute("height", String(h))
                    }
                    disps.forEach((d, i) => d.setAttribute("scale", String((base[i] * w) / w0)))
                }
                // keep the same part of the page at the top of the glass
                if (zoomed) window.scrollTo(0, anchor * zoomOf())
                else window.scrollTo(0, frac * Math.max(0, html.scrollHeight - window.innerHeight))
                if (performance.now() - t0 < (reduced ? 30 : dur + 100)) raf = window.requestAnimationFrame(step)
                else {
                    html.classList.remove("crt-anim")
                    html.style.removeProperty("--crt-dur")
                    if (measureRef.current) measureRef.current()
                }
            }
            raf = window.requestAnimationFrame(step)
        }
        const zin = zinRef.current, zout = zoutRef.current
        const onIn = () => go("Close")
        const onOut = () => go("Room")
        const onKey = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return
            const t = e.target as HTMLElement | null
            if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
            if (e.key === "+" || e.key === "=") go("Close")
            else if (e.key === "-" || e.key === "_") go("Room")
        }
        if (zin) zin.addEventListener("click", onIn)
        if (zout) zout.addEventListener("click", onOut)
        window.addEventListener("keydown", onKey)
        // Intro Zoom: the first page of a visit glides in from the whole room once the screen has warmed up
        let introTimer = 0
        if (html.classList.contains("crt-intro")) {
            if (!p.introZoom || reduced || !mq.matches) {
                endIntro()
                sync()
            } else {
                const wait = Math.max(150, p.introDelay * 1000 - performance.now())
                introTimer = window.setTimeout(() => {
                    const dur = Math.max(300, p.introLength * 1000)
                    html.style.setProperty("--crt-dur", dur + "ms")
                    html.classList.add("crt-intro-go")
                    introEnd = window.setTimeout(() => {
                        endIntro()
                        sync()
                    }, dur + 120)
                }, wait)
            }
        }
        return () => {
            window.clearTimeout(introTimer)
            window.clearTimeout(introEnd)
            window.cancelAnimationFrame(raf)
            finishCam()
            if (zin) zin.removeEventListener("click", onIn)
            if (zout) zout.removeEventListener("click", onOut)
            window.removeEventListener("keydown", onKey)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isStatic, roomOn, p.roomFrom, p.layoutWidth, p.startView, p.zoomButtons, p.introZoom, p.introDelay, p.introLength])

    if (isStatic && !p.showInEditor) {
        const match = matchedColours(p)
        return (
            <div style={{ ...p.style, width: "100%", height: "100%", pointerEvents: "none" }}>
                {match ? <style dangerouslySetInnerHTML={{ __html: match }} /> : null}
            </div>
        )
    }

    const w = size ? size.w : 1200, h = size ? size.h : 800
    const radius = room ? 0.09 : 0.06
    const inner = room ? 0 : 6
    const open = size ? openingPath(w, h, k, inner, radius) : ""
    // in Room mode the photo already hides everything outside its own glass, so nothing is clipped
    const clip = room ? "none" : open ? `path("${open}")` : `inset(${inner}px round 34px)`
    const fr = p.fringe && maxD > 0 ? 1.4 / maxD : 0
    const glassOn = !!(map && fid && !isStatic)
    const lit = p.screenColor
    const warm = p.warmUp && !isStatic ? " warm" : ""
    const showBtn = p.powerButton && !isStatic
    const r = Math.max(0, p.reflection) / 10
    const sg = Math.max(0, p.screenGlow)
    const grid = Math.max(0, p.pixelGrid)
    const fl = Math.max(0, p.flicker)
    const bez = p.bezelColor || "#121215"
    const high: any = { fetchPriority: "high" }
    const IW = p.photoW, IH = p.photoH, F = Math.max(30, Math.min(98, p.screenSize))
    const sizes = `max(100vw, ${n((100 * IW) / IH, 2)}vh, min(${n((F * IW) / p.scrH, 2)}vh, ${n((78 * IW) / p.scrW, 2)}vw))`
    const notRoom = `not all and ${roomQuery(p.roomFrom)}`

    // the moulded black bezel round the full-window screen
    let bezelSVG: React.ReactNode = null
    if (size && !room) {
        const T = size.t, VW = size.vw, VH = size.vh, rr = Math.min(w, h) * 0.07
        const G = { x: T, y: T, w, h }
        const gasket = `M${G.x + rr} ${G.y}H${G.x + G.w - rr}Q${G.x + G.w} ${G.y} ${G.x + G.w} ${G.y + rr}V${G.y + G.h - rr}Q${G.x + G.w} ${G.y + G.h} ${G.x + G.w - rr} ${G.y + G.h}H${G.x + rr}Q${G.x} ${G.y + G.h} ${G.x} ${G.y + G.h - rr}V${G.y + rr}Q${G.x} ${G.y} ${G.x + rr} ${G.y}Z`
        const img = openingPath(w, h, k, inner, radius, T, T)
        const body = `M0 0H${VW}V${VH}H0Z ${gasket}`
        bezelSVG = (
            <svg className="crt-fb" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" aria-hidden="true">
                <defs>
                    <linearGradient id={`${fid}V`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor={`color-mix(in srgb, ${bez} 78%, white)`} />
                        <stop offset=".05" stopColor={bez} />
                        <stop offset=".92" stopColor={`color-mix(in srgb, ${bez} 72%, black)`} />
                        <stop offset="1" stopColor={`color-mix(in srgb, ${bez} 88%, white)`} />
                    </linearGradient>
                    <radialGradient id={`${fid}TL`} cx="0.04" cy="0.04" r="0.35">
                        <stop offset="0" stopColor="#fff" stopOpacity=".28" />
                        <stop offset=".35" stopColor="#fff" stopOpacity=".06" />
                        <stop offset="1" stopColor="#fff" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id={`${fid}TR`} cx="0.96" cy="0.04" r="0.28">
                        <stop offset="0" stopColor="#fff" stopOpacity=".16" />
                        <stop offset="1" stopColor="#fff" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id={`${fid}L`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#fff" stopOpacity=".3" />
                        <stop offset=".5" stopColor="#fff" stopOpacity=".05" />
                        <stop offset="1" stopColor="#fff" stopOpacity=".12" />
                    </linearGradient>
                    <filter id={`${fid}B`} x="-5%" y="-5%" width="110%" height="110%">
                        <feGaussianBlur stdDeviation="10" />
                    </filter>
                    <filter id={`${fid}S`} x="-5%" y="-5%" width="110%" height="110%">
                        <feGaussianBlur stdDeviation="6" />
                    </filter>
                </defs>
                <path d={body} fillRule="evenodd" fill={`url(#${fid}V)`} />
                <path d={body} fillRule="evenodd" fill={`url(#${fid}TL)`} />
                <path d={body} fillRule="evenodd" fill={`url(#${fid}TR)`} />
                <path d={`${gasket} ${img}`} fillRule="evenodd" fill="#030304" />
                <path d={gasket} fill="none" stroke={lit} strokeOpacity=".22" strokeWidth="10" filter={`url(#${fid}S)`} />
                <path d={gasket} fill="none" stroke={`url(#${fid}L)`} strokeWidth="1.4" />
                <path d={img} fill="none" stroke="#000" strokeOpacity=".9" strokeWidth="14" filter={`url(#${fid}B)`} />
            </svg>
        )
    }

    return (
        <div ref={rootRef} className="crt-root" style={{ ...p.style, position: "relative", width: "100%", height: "100%", overflow: "hidden", pointerEvents: "none" }}>
            <style dangerouslySetInnerHTML={{ __html: css(p) + matchedColours(p) }} />
            {glassOn ? (
                <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute", width: 0, height: 0 }}>
                    <filter ref={filterRef} id={fid} x="0" y="0" width={w} height={h} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                        <feImage href={map} x="0" y="0" width={w} height={h} preserveAspectRatio="none" result="map" />
                        {fr > 0 ? (
                            <>
                                <feDisplacementMap in="SourceGraphic" in2="map" scale={S * (1 + fr)} xChannelSelector="R" yChannelSelector="G" result="dr" />
                                <feDisplacementMap in="SourceGraphic" in2="map" scale={S} xChannelSelector="R" yChannelSelector="G" result="dg" />
                                <feDisplacementMap in="SourceGraphic" in2="map" scale={S * (1 - fr)} xChannelSelector="R" yChannelSelector="G" result="db" />
                                <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r" />
                                <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g" />
                                <feColorMatrix in="db" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b" />
                                <feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg" />
                                <feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1" />
                            </>
                        ) : (
                            <feDisplacementMap in="SourceGraphic" in2="map" scale={S} xChannelSelector="R" yChannelSelector="G" />
                        )}
                    </filter>
                </svg>
            ) : null}
            {/* the tube: light and focus of the whole page (warm-up, settle, decay); no backdrop filter at rest */}
            <div ref={tubeRef} className={"crt-tube" + warm} />
            {p.bloom > 0 ? <div className="crt-bloom" style={{ backdropFilter: `blur(${10 + p.bloom}px) brightness(1.8) saturate(1.2)`, WebkitBackdropFilter: `blur(${10 + p.bloom}px) brightness(1.8) saturate(1.2)`, opacity: n(p.bloom * 0.045) }} /> : null}
            {/* the screen: the glass that bends the page and everything that sits on it */}
            <div ref={scRef} className="crt-sc">
                <div style={{ backdropFilter: glassOn ? `url(#${fid})` : "none", WebkitBackdropFilter: glassOn ? `url(#${fid})` : "none" }} />
                <div className="crt-match" />
                {sg > 0 ? <div style={{ clipPath: clip, background: `radial-gradient(ellipse 78% 74% at 50% 46%, color-mix(in srgb, ${lit} ${n(sg * 3.2, 1)}%, transparent), color-mix(in srgb, ${lit} ${n(sg * 1.2, 1)}%, transparent) 62%, color-mix(in srgb, ${lit} ${n(sg * 0.5, 1)}%, transparent) 100%)` }} /> : null}
                <div style={{ clipPath: clip, background: `repeating-linear-gradient(to bottom, rgba(0,0,0,${n(Math.max(0, p.scanlines) * 0.04)}) 0 1px, transparent 1px 3px)` }} />
                {grid > 0 ? <div style={{ clipPath: clip, background: `repeating-linear-gradient(90deg, rgba(255,70,70,${n(grid * 0.014)}) 0 1px, rgba(70,255,120,${n(grid * 0.014)}) 1px 2px, rgba(70,120,255,${n(grid * 0.014)}) 2px 3px), repeating-linear-gradient(0deg, rgba(0,0,0,${n(grid * 0.03)}) 0 1px, transparent 1px 3px)` }} /> : null}
                <div style={{ clipPath: clip, background: `radial-gradient(ellipse 72% 70% at 50% 48%, transparent 55%, rgba(0,0,0,${n(Math.max(0, p.vignette) * 0.1, 2)}) 100%)` }} />
                <div className="crt-recess" />
                <div className="crt-edge" />
                {fl > 0 ? <div className="crt-fl1" style={{ clipPath: clip, background: `rgba(0,0,0,${n(fl * 0.006)})` }} /> : null}
                {fl > 0 ? <div className="crt-fl2" style={{ clipPath: clip, background: `rgba(0,0,0,${n(fl * 0.01)})` }} /> : null}
                {r > 0 && size ? (
                    <div style={{ clipPath: clip }}>
                        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
                            <defs>
                                <filter id={`${fid}rb`} x="-20%" y="-20%" width="140%" height="140%">
                                    <feGaussianBlur stdDeviation={Math.max(14, w * 0.018)} />
                                </filter>
                                <radialGradient id={`${fid}rt`} cx=".5" cy="-.05" r=".62">
                                    <stop offset="0" stopColor="#fff" stopOpacity={n(0.2 * r)} />
                                    <stop offset=".45" stopColor="#fff" stopOpacity={n(0.05 * r)} />
                                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                                </radialGradient>
                                <linearGradient id={`${fid}rs`} x1="0" y1="0" x2="1" y2="1">
                                    <stop offset=".22" stopColor="#fff" stopOpacity="0" />
                                    <stop offset=".34" stopColor="#fff" stopOpacity={n(0.07 * r)} />
                                    <stop offset=".44" stopColor="#fff" stopOpacity="0" />
                                </linearGradient>
                            </defs>
                            <rect width={w} height={h} fill={`url(#${fid}rt)`} />
                            <rect width={w} height={h} fill={`url(#${fid}rs)`} />
                            <rect x={w * 0.07} y={h * 0.07} width={w * 0.22} height={h * 0.16} rx={h * 0.03} fill="#fff" fillOpacity={n(0.09 * r)} filter={`url(#${fid}rb)`} transform="skewX(-8)" />
                            <path d={open} fill="none" stroke="#fff" strokeOpacity={n(0.12 * r)} strokeWidth={Math.max(10, w * 0.012)} filter={`url(#${fid}rb)`} />
                        </svg>
                    </div>
                ) : null}
                <div ref={coreRef} className={"crt-core" + warm} style={{ background: `radial-gradient(circle, color-mix(in srgb, ${lit} 55%, white 15%) 0%, color-mix(in srgb, ${lit} 32%, transparent) 18%, color-mix(in srgb, ${lit} 10%, transparent) 42%, transparent 70%)` }} />
                <div ref={ghostRef} className="crt-ghost" style={{ background: `radial-gradient(circle, rgba(255,255,255,.9), color-mix(in srgb, ${lit} 60%, transparent) 45%, transparent 75%)` }} />
                <div ref={coverRef} className="crt-cover" style={{ clipPath: clip }} />
                <div ref={wakeRef} className="crt-wake">{p.wakeText}</div>
            </div>
            {/* the room: the photo with the monitor's glass cut out, its own reflections on top, and blocks so the room can't be clicked through */}
            {roomOn ? (
                <div className="crt-room" aria-hidden="true">
                    <div className="crt-block" style={{ left: 0, top: 0, right: 0, bottom: "auto", height: "var(--crt-y)" }} />
                    <div className="crt-block" style={{ left: 0, right: 0, bottom: 0, top: "calc(var(--crt-y) + var(--crt-h))" }} />
                    <div className="crt-block" style={{ left: 0, right: "auto", top: "var(--crt-y)", bottom: "auto", width: "var(--crt-x)", height: "var(--crt-h)" }} />
                    <div className="crt-block" style={{ right: 0, top: "var(--crt-y)", bottom: "auto", left: "calc(var(--crt-x) + var(--crt-w))", height: "var(--crt-h)" }} />
                    {p.roomPhoto && p.roomPhoto.src ? (
                        <picture>
                            <source media={notRoom} srcSet={BLANK} />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.roomPhoto.src} srcSet={p.roomPhoto.srcSet} sizes={sizes} alt="" decoding="async" {...high} />
                        </picture>
                    ) : null}
                    {p.roomLight && p.roomLight.src ? (
                        <picture>
                            <source media={notRoom} srcSet={BLANK} />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.roomLight.src} srcSet={p.roomLight.srcSet} sizes={sizes} alt="" decoding="async" style={{ opacity: n(Math.min(1, 0.2 + r * 1.2), 2) }} />
                        </picture>
                    ) : null}
                    {sg > 0 ? <div className="crt-spill" /> : null}
                    {showBtn ? <button ref={btn2Ref} className="crt-pw2 crt-pwr" type="button" aria-label="Ligar ou desligar a tela" tabIndex={-1} /> : null}
                    {showBtn ? <div className="crt-led2" /> : null}
                </div>
            ) : null}
            {roomOn && p.zoomButtons && !isStatic ? (
                <div className="crt-zoom" role="group" aria-label="Câmera">
                    <button ref={zinRef} type="button" className="crt-zin" aria-label="Aproximar" title="Aproximar (+)" aria-disabled={p.startView !== "Room"}>
                        {magnifier(true)}
                    </button>
                    <button ref={zoutRef} type="button" className="crt-zout" aria-label="Afastar" title="Afastar (-)" aria-disabled={p.startView === "Room"}>
                        {magnifier(false)}
                    </button>
                </div>
            ) : null}
            {bezelSVG || (room ? null : <div className="crt-fb" style={{ boxShadow: `inset 0 0 0 var(--crt-bz) ${bez}` }} />)}
            {showBtn ? (
                <div className="crt-pw crt-pwr">
                    <i ref={ledRef} style={{ background: p.ledOn }} />
                    <button ref={btnRef} type="button" aria-label="Ligar ou desligar a tela" aria-pressed="true" />
                </div>
            ) : null}
        </div>
    )
}
