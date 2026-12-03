"use client";

import { useEffect, useState, type Dispatch, type RefObject } from "react";
import type { Acao, Estado, JanelaId } from "./estado";
import { IconeIniciar, IconeJanela } from "./Icones";

function horaAgora() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** HH:MM, atualizado na virada de cada minuto. Vazio até montar (evita diferença na hidratação). */
function Relogio() {
  const [hora, setHora] = useState("");
  useEffect(() => {
    let intervalo: ReturnType<typeof setInterval> | undefined;
    setHora(horaAgora());
    const espera = setTimeout(() => {
      setHora(horaAgora());
      intervalo = setInterval(() => setHora(horaAgora()), 60_000);
    }, 60_000 - (Date.now() % 60_000));
    return () => {
      clearTimeout(espera);
      if (intervalo) clearInterval(intervalo);
    };
  }, []);
  return <span className="xp-relogio">{hora}</span>;
}

interface Props {
  estado: Estado;
  ativa: JanelaId | null;
  dispatch: Dispatch<Acao>;
  menuAberto: boolean;
  alternarMenu: () => void;
  botaoIniciar: RefObject<HTMLButtonElement | null>;
}

export default function BarraTarefas({ estado, ativa, dispatch, menuAberto, alternarMenu, botaoIniciar }: Props) {
  return (
    <div className="xp-barra-tarefas">
      <button
        ref={botaoIniciar}
        type="button"
        className={`xp-iniciar${menuAberto ? " xp-pressionado" : ""}`}
        aria-expanded={menuAberto}
        aria-haspopup="menu"
        onClick={alternarMenu}
      >
        <IconeIniciar />
        <span>Iniciar</span>
      </button>

      <div className="xp-tarefas">
        {estado.ordem.map((id) => {
          const j = estado.janelas[id];
          const pressionado = ativa === id;
          return (
            <button
              key={id}
              type="button"
              className={`xp-tarefa${pressionado ? " xp-pressionado" : ""}`}
              aria-pressed={pressionado}
              title={j.titulo}
              onClick={() => dispatch({ tipo: "alternarTarefa", id })}
            >
              <IconeJanela id={id} tamanho={16} />
              <span>{j.titulo}</span>
            </button>
          );
        })}
      </div>

      <div className="xp-bandeja">
        <Relogio />
      </div>
    </div>
  );
}
