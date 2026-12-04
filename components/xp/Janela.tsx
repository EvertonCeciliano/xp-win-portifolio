"use client";

import { useRef, type Dispatch, type ReactNode, type RefObject, type PointerEvent as ReactPointerEvent } from "react";
import type { Acao, Janela as JanelaEstado } from "./estado";
import { IconeJanela } from "./Icones";
import { posicaoReal } from "./vidro";

export const ALTURA_BARRA_TAREFAS = 30;

/** O que uma janela com moldura própria (skin) recebe para se mover, minimizar e fechar. */
export interface ControlesJanela {
  /** Espalhe em cada área que arrasta a janela (as barras da moldura). */
  arrastar: {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => void;
  };
  minimizar: () => void;
  fechar: () => void;
  ativa: boolean;
}

interface Props {
  janela: JanelaEstado;
  ativa: boolean;
  dispatch: Dispatch<Acao>;
  /** A área de trabalho: limita o arrasto e dá a escala da tela. */
  area: RefObject<HTMLDivElement | null>;
  /** Janela sem a moldura do XP: o conteúdo desenha a própria (ex.: Windows Media Player). */
  skin?: (c: ControlesJanela) => ReactNode;
  children?: ReactNode;
}

/**
 * Medidas da área de trabalho em pixels de layout. A tela é escalada pelo CRTScreen (zoom e,
 * na intro, transform), então a escala sai da razão entre o tamanho na tela e o tamanho de layout.
 */
function medirArea(el: HTMLElement) {
  const estilo = getComputedStyle(el);
  const largura = parseFloat(estilo.width) || el.offsetWidth;
  const altura = parseFloat(estilo.height) || el.offsetHeight;
  const ret = el.getBoundingClientRect();
  const escala = ret.width > 0 && largura > 0 ? ret.width / largura : 1;
  return { largura, altura, escala };
}

export default function Janela({ janela, ativa, dispatch, area, skin, children }: Props) {
  const arrasto = useRef<{ px: number; py: number; x: number; y: number; escala: number; maxX: number; maxY: number } | null>(null);
  const { id, titulo, maximizada } = janela;

  function iniciarArrasto(e: ReactPointerEvent<HTMLElement>) {
    if (e.button !== 0 || maximizada) return;
    if ((e.target as HTMLElement).closest(".title-bar-controls, button, input, select, [role=slider]")) return;
    const el = area.current;
    if (!el) return;
    const { largura, altura, escala } = medirArea(el);
    const p = posicaoReal(e.nativeEvent);
    arrasto.current = {
      px: p.x,
      py: p.y,
      x: janela.x,
      y: janela.y,
      escala,
      maxX: Math.max(0, largura - janela.largura),
      maxY: Math.max(0, altura - ALTURA_BARRA_TAREFAS - janela.altura),
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  function arrastar(e: ReactPointerEvent<HTMLElement>) {
    const a = arrasto.current;
    if (!a) return;
    const p = posicaoReal(e.nativeEvent);
    const x = Math.round(Math.min(a.maxX, Math.max(0, a.x + (p.x - a.px) / a.escala)));
    const y = Math.round(Math.min(a.maxY, Math.max(0, a.y + (p.y - a.py) / a.escala)));
    dispatch({ tipo: "mover", id, x, y });
  }

  function soltar(e: ReactPointerEvent<HTMLElement>) {
    if (!arrasto.current) return;
    arrasto.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  }

  const posicao = maximizada
    ? { left: 0, top: 0, width: "100%", height: `calc(100% - ${ALTURA_BARRA_TAREFAS}px)` }
    : { left: janela.x, top: janela.y, width: janela.largura, height: janela.altura };

  if (skin) {
    return (
      <div
        className={`xp-janela-skin${ativa ? "" : " xp-janela-inativa"}`}
        role="dialog"
        aria-label={titulo}
        style={{ left: janela.x, top: janela.y, width: janela.largura, height: janela.altura, zIndex: janela.z, display: janela.minimizada ? "none" : undefined }}
        onPointerDown={() => dispatch({ tipo: "focar", id })}
      >
        {skin({
          arrastar: { onPointerDown: iniciarArrasto, onPointerMove: arrastar, onPointerUp: soltar, onPointerCancel: soltar },
          minimizar: () => dispatch({ tipo: "minimizar", id }),
          fechar: () => dispatch({ tipo: "fechar", id }),
          ativa,
        })}
      </div>
    );
  }

  return (
    <div
      className={`window xp-janela${ativa ? "" : " xp-janela-inativa"}${maximizada ? " xp-janela-max" : ""}`}
      role="dialog"
      aria-label={titulo}
      style={{ ...posicao, zIndex: janela.z, display: janela.minimizada ? "none" : undefined }}
      onPointerDown={() => dispatch({ tipo: "focar", id })}
    >
      <div
        className="title-bar"
        onPointerDown={iniciarArrasto}
        onPointerMove={arrastar}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest(".title-bar-controls")) dispatch({ tipo: "alternarMaximizar", id });
        }}
      >
        <div className="title-bar-text">
          <IconeJanela id={id} tamanho={16} />
          <span>{titulo}</span>
        </div>
        {/* O XP.css desenha os botões pelo aria-label em inglês (Minimize, Maximize, Restore, Close). */}
        <div className="title-bar-controls">
          <button type="button" aria-label="Minimize" title="Minimizar" onClick={() => dispatch({ tipo: "minimizar", id })} />
          <button
            type="button"
            aria-label={maximizada ? "Restore" : "Maximize"}
            title={maximizada ? "Restaurar" : "Maximizar"}
            onClick={() => dispatch({ tipo: "alternarMaximizar", id })}
          />
          <button type="button" aria-label="Close" title="Fechar" onClick={() => dispatch({ tipo: "fechar", id })} />
        </div>
      </div>
      <div className="window-body xp-janela-corpo">{children}</div>
    </div>
  );
}
