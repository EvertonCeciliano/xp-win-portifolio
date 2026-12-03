// Intro Zoom do CRT Screen (código original do template), separado para poder ir no <head> pelo layout do Next.
import { CRT_PADRAO } from "./crt-config"

const roomQuery = (from: number) => `(min-width: ${from}px) and (min-aspect-ratio: 6/5)`
type P = typeof CRT_PADRAO

// Intro Zoom: runs while the page is still loading, before anything is drawn. Everything is laid out in the close
// view from the start; a visitor's first page in a session is drawn as the whole room by one transform (a scale and
// an offset, the same for the photo, the glass and the page, computed here), which then eases away. Moving by a
// transform means no layout shift and no layout work per frame. Later pages open close up at once.
const INTRO_BOOT =
    'function(c){var h=document.documentElement;try{if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches){h.classList.add("crt-view-close");return}' +
    'if(sessionStorage.getItem("crt-intro-seen")){h.classList.add("crt-view-close");return}sessionStorage.setItem("crt-intro-seen","1");' +
    'if(!matchMedia(c.q).matches){h.classList.add("crt-view-close");return}var vw=innerWidth,vh=innerHeight;' +
    'function cam(f,fw){var iw=Math.max(vw,vh*c.IW/c.IH,Math.min(f*vh/100*c.IW/c.SH,fw*vw/100*c.IW/c.SW)),k=iw/c.IW;' +
    'return[k,Math.min(0,Math.max(vw-iw,vw/2-k*(c.SX+c.SW/2))),Math.min(0,Math.max(vh-k*c.IH,vh/2-k*(c.SY+c.SH/2)))]}' +
    'var r=cam(c.RV,50),z=cam(c.F,78),a=r[0]/z[0];h.style.setProperty("--crt-ia",String(a));h.style.setProperty("--crt-ibx",(r[1]-a*z[1])+"px");' +
    'h.style.setProperty("--crt-iby",(r[2]-a*z[2])+"px");h.classList.add("crt-intro")}catch(e){h.classList.add("crt-view-close")}}'
export const introBoot = (p: P = CRT_PADRAO) => {
    const F = Math.max(30, Math.min(98, p.screenSize))
    const cfg = { q: roomQuery(p.roomFrom), IW: p.photoW, IH: p.photoH, SX: p.scrX, SY: p.scrY, SW: p.scrW, SH: p.scrH, F, RV: Math.max(25, Math.min(F, p.roomView || 58)) }
    return "(" + INTRO_BOOT + ")(" + JSON.stringify(cfg) + ")"
}

