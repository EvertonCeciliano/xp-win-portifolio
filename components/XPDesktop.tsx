"use client";

// XP.css (npm xp.css). Cópia de xp.css/dist/XP.css com 4 seletores inválidos corrigidos,
// gerada por scripts/xp-css.mjs (roda sozinho antes de npm run dev e npm run build):
// o arquivo original não passa pelo parser de CSS do Next 16.
import "./xp/vendor/XP.css";
import "./xp/xp-desktop.css";

import { useCallback, useEffect, useReducer, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import BarraTarefas from "./xp/BarraTarefas";
import { InternetExplorer, Jogo, Lixeira, MeuComputador, MeusDocumentos } from "./xp/Conteudos";
import { estadoInicial, janelaAtiva, reducer, type JanelaId } from "./xp/estado";
import { IconeJanela } from "./xp/Icones";
import Janela from "./xp/Janela";
import MediaPlayer from "./xp/MediaPlayer";
import MenuIniciar from "./xp/MenuIniciar";
import { corrigirCliques } from "./xp/vidro";

const PAPEL_DE_PAREDE = "/xp/bliss.jpg";

// Jogo: 3D Pinball Space Cadet (port web de lrusso, hospedado no GitHub Pages dele), num iframe.
// NEXT_PUBLIC_GAME_URL (.env.local) troca o endereço, se quiser.
const URL_JOGO = (process.env.NEXT_PUBLIC_GAME_URL ?? "").trim() || "https://lrusso.github.io/3DPinballSpaceCadet/3DPinballSpaceCadet.htm";

const ICONES: { id: JanelaId; rotulo: string }[] = [
  { id: "computador", rotulo: "Meu Computador" },
  { id: "documentos", rotulo: "Meus Documentos" },
  { id: "ie", rotulo: "Internet Explorer" },
  { id: "wmp", rotulo: "Windows Media Player" },
  ...(URL_JOGO ? [{ id: "jogo" as const, rotulo: "3D Pinball" }] : []),
  { id: "lixeira", rotulo: "Lixeira" },
];

const CONTEUDO: Record<Exclude<JanelaId, "wmp">, () => React.ReactNode> = {
  computador: () => <MeuComputador />,
  documentos: () => <MeusDocumentos />,
  ie: () => <InternetExplorer />,
  lixeira: () => <Lixeira />,
  jogo: () => <Jogo url={URL_JOGO} />,
};

/** Área de trabalho no estilo Windows XP. Ocupa a seção inteira da tela do monitor (1120 × ~788). */
export default function XPDesktop() {
  const [estado, dispatch] = useReducer(reducer, estadoInicial);
  const [selecionado, setSelecionado] = useState<JanelaId | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const [desligando, setDesligando] = useState(false);

  const areaRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const botaoIniciarRef = useRef<HTMLButtonElement>(null);
  const desligarTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ativa = janelaAtiva(estado);

  // Papel de parede em imagem: se existir public/xp/bliss.jpg (coloque a sua cópia), ele cobre o
  // papel de parede desenhado em CSS. Sem o arquivo, fica o desenho.
  const [papelImagem, setPapelImagem] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setPapelImagem(true);
    img.src = PAPEL_DE_PAREDE;
  }, []);

  // Clicar fora do menu Iniciar (e fora do botão Iniciar) fecha o menu.
  useEffect(() => {
    if (!menuAberto) return;
    function fora(e: PointerEvent) {
      const alvo = e.target as Node;
      if (menuRef.current?.contains(alvo) || botaoIniciarRef.current?.contains(alvo)) return;
      setMenuAberto(false);
    }
    function esc(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") setMenuAberto(false);
    }
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [menuAberto]);

  useEffect(() => () => {
    if (desligarTimer.current) clearTimeout(desligarTimer.current);
  }, []);

  // O vidro curvo desloca a imagem perto das bordas: leva cada clique para onde ele aparece.
  useEffect(() => {
    if (!areaRef.current) return;
    return corrigirCliques(areaRef.current);
  }, []);

  const abrir = useCallback((id: JanelaId) => {
    dispatch({ tipo: "abrir", id });
    setMenuAberto(false);
  }, []);

  function desligar() {
    setMenuAberto(false);
    setDesligando(true);
    if (desligarTimer.current) clearTimeout(desligarTimer.current);
    desligarTimer.current = setTimeout(() => setDesligando(false), 2000);
  }

  function fazerLogoff() {
    setMenuAberto(false);
    dispatch({ tipo: "fecharTodas" });
  }

  // Clique no papel de parede (fora de ícones e janelas) tira a seleção.
  function cliqueNoFundo(e: ReactPointerEvent<HTMLDivElement>) {
    const alvo = e.target as HTMLElement;
    if (alvo === e.currentTarget || alvo.classList.contains("xp-papel") || alvo.classList.contains("xp-icones")) setSelecionado(null);
  }

  function teclaNoIcone(e: KeyboardEvent<HTMLButtonElement>, id: JanelaId) {
    if (e.key === "Enter") {
      e.preventDefault();
      abrir(id);
    }
  }

  return (
    <div ref={areaRef} className="xp-desktop" onPointerDown={cliqueNoFundo}>
      <div
        className={`xp-papel${papelImagem ? " xp-papel-imagem" : ""}`}
        style={papelImagem ? { backgroundImage: `url(${PAPEL_DE_PAREDE})` } : undefined}
        aria-hidden="true"
      />

      <div className="xp-icones">
        {ICONES.map(({ id, rotulo }) => (
          <button
            key={id}
            type="button"
            className={`xp-icone${selecionado === id ? " xp-selecionado" : ""}`}
            onClick={() => setSelecionado(id)}
            onDoubleClick={() => abrir(id)}
            onKeyDown={(e) => teclaNoIcone(e, id)}
            onFocus={() => setSelecionado(id)}
          >
            <IconeJanela id={id} tamanho={48} />
            <span>{rotulo}</span>
          </button>
        ))}
      </div>

      {estado.ordem.map((id) => (
        id === "wmp" ? (
          // o Media Player tem moldura própria (o skin do WMP do XP)
          <Janela key={id} janela={estado.janelas[id]} ativa={ativa === id} dispatch={dispatch} area={areaRef} skin={(c) => <MediaPlayer controles={c} />} />
        ) : (
          <Janela key={id} janela={estado.janelas[id]} ativa={ativa === id} dispatch={dispatch} area={areaRef}>
            {CONTEUDO[id]()}
          </Janela>
        )
      ))}

      {menuAberto ? <MenuIniciar menuRef={menuRef} abrir={abrir} fazerLogoff={fazerLogoff} desligar={desligar} /> : null}

      <BarraTarefas
        estado={estado}
        ativa={ativa}
        dispatch={dispatch}
        menuAberto={menuAberto}
        alternarMenu={() => setMenuAberto((v) => !v)}
        botaoIniciar={botaoIniciarRef}
      />

      {desligando ? (
        <div className="xp-desligando" role="status">
          <p>O Windows está sendo desligado...</p>
        </div>
      ) : null}
    </div>
  );
}
