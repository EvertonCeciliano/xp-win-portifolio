// Cliques através do vidro curvo.
//
// O CRTScreen entorta a imagem com um filtro (feDisplacementMap): o que aparece no ponto P do vidro
// vem do ponto warp(P) da página. O navegador, porém, decide o alvo do clique pela página "reta".
// Perto das bordas a diferença passa de 10 px e os botões pequenos (minimizar, fechar, barra de
// tarefas) ficam fora do lugar onde aparecem. Aqui cada clique na área de trabalho é levado para
// warp(P), a mesma conta do CRTScreen (components/CRTScreen.tsx, função warp e mapURL).

import { CRT_PADRAO } from "@/lib/crt-config";

type Ponto = { x: number; y: number };

/** Eventos que nós mesmos despachamos (já com o ponto corrigido). */
const remapeados = new WeakSet<Event>();

export function foiRemapeado(e: Event): boolean {
  return remapeados.has(e);
}

/** Ponto da página que aparece no ponto (x, y) da tela, em coordenadas do viewport. */
export function pontoNaPagina(x: number, y: number): Ponto {
  const sc = document.querySelector<HTMLElement>(".crt-sc");
  if (!sc) return { x, y };
  // o vidro só entorta quando o filtro está ligado (backdrop-filter: url(#...))
  const ligado = Array.from(sc.children).some((filho) => (filho as HTMLElement).style?.backdropFilter?.startsWith("url("));
  if (!ligado) return { x, y };

  const w = sc.offsetWidth;
  const h = sc.offsetHeight;
  const r = sc.getBoundingClientRect();
  if (!w || !h || !r.width || !r.height) return { x, y };

  const nx = ((x - r.left) / r.width) * 2 - 1;
  const ny = ((y - r.top) / r.height) * 2 - 1;
  if (Math.abs(nx) > 1 || Math.abs(ny) > 1) return { x, y };

  const raiz = document.querySelector<HTMLElement>(".crt-root");
  const vw = raiz ? raiz.offsetWidth : window.innerWidth;
  const k = Math.max(0, CRT_PADRAO.curve) * 0.012 * (vw < 810 ? 0.8 : 1);
  const m = Math.min(w, h);
  const fx = m / w;
  const fy = m / h;
  const sx = nx * (1 + k * fx * ny * ny);
  const sy = ny * (1 + k * fy * nx * nx);
  return { x: r.left + ((sx + 1) / 2) * r.width, y: r.top + ((sy + 1) / 2) * r.height };
}

/** Posição do ponteiro na página (corrige o vidro, a não ser que o evento já venha corrigido). */
export function posicaoReal(e: MouseEvent): Ponto {
  return foiRemapeado(e) ? { x: e.clientX, y: e.clientY } : pontoNaPagina(e.clientX, e.clientY);
}

const TIPOS = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "contextmenu"] as const;
const CAMPO = "input, textarea, select, [contenteditable]";

function clonar(e: MouseEvent, p: Ponto): MouseEvent {
  const base: MouseEventInit = {
    bubbles: true,
    cancelable: true,
    composed: true,
    view: window,
    detail: e.detail,
    clientX: p.x,
    clientY: p.y,
    screenX: e.screenX + (p.x - e.clientX),
    screenY: e.screenY + (p.y - e.clientY),
    button: e.button,
    buttons: e.buttons,
    ctrlKey: e.ctrlKey,
    shiftKey: e.shiftKey,
    altKey: e.altKey,
    metaKey: e.metaKey,
  };
  if (e instanceof PointerEvent) {
    return new PointerEvent(e.type, {
      ...base,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      isPrimary: e.isPrimary,
      width: e.width,
      height: e.height,
      pressure: e.pressure,
    });
  }
  return new MouseEvent(e.type, base);
}

/**
 * Liga a correção para os cliques dentro de `area`. Devolve a função que desliga.
 * Campos de texto recebem só o foco no lugar certo; o iframe do IE não passa por aqui
 * (os eventos de dentro dele ficam no documento do iframe).
 */
export function corrigirCliques(area: HTMLElement): () => void {
  function aoEvento(ev: Event) {
    const e = ev as MouseEvent;
    if (!e.isTrusted || remapeados.has(e)) return;
    const alvo = e.target as Element | null;
    if (!alvo || !area.contains(alvo)) return;
    // arrasto em andamento: o elemento com a captura recebe tudo
    if (e instanceof PointerEvent && alvo.hasPointerCapture?.(e.pointerId)) return;
    if (alvo.closest(CAMPO)) return;

    const p = pontoNaPagina(e.clientX, e.clientY);
    if (Math.abs(p.x - e.clientX) < 1 && Math.abs(p.y - e.clientY) < 1) return;
    const certo = document.elementFromPoint(p.x, p.y);
    if (!certo || certo === alvo || !area.contains(certo) || certo.tagName === "IFRAME") return;

    e.stopImmediatePropagation();
    e.preventDefault();
    if (certo.closest(CAMPO)) {
      if (e.type === "pointerdown" || e.type === "mousedown") (certo.closest(CAMPO) as HTMLElement).focus();
      return;
    }
    const copia = clonar(e, p);
    remapeados.add(copia);
    certo.dispatchEvent(copia);
  }

  for (const t of TIPOS) window.addEventListener(t, aoEvento, true);
  return () => {
    for (const t of TIPOS) window.removeEventListener(t, aoEvento, true);
  };
}
