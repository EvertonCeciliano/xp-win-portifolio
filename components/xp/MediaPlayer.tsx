"use client";

// Windows Media Player com o skin do WMP do Windows XP (modo completo): barra de recursos azul,
// moldura prateada, tela preta com a visualização, lista de reprodução e a cápsula de controles.
// Toca as faixas de demonstração sintetizadas em musicas.ts e qualquer áudio ou vídeo que o
// usuário abrir do próprio computador (fica só no navegador, nada é enviado).

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { FAIXAS_DEMO, formatarTempo, type Faixa } from "./musicas";
import type { ControlesJanela } from "./Janela";
import { posicaoReal } from "./vidro";
import { VISUALIZACOES } from "./visualizacoes";

const TAREFAS = [
  "Tocando agora",
  "Guia de mídia",
  "Copiar de CD",
  "Biblioteca de mídia",
  "Sintonizador de rádio",
  "Copiar para CD ou dispositivo",
  "Seleção de capa",
];

/** Barra de arrastar (posição da faixa e volume). Corrige o ponto pelo vidro curvo do monitor. */
function Barra({ valor, aoMudar, rotulo, classe }: { valor: number; aoMudar: (v: number) => void; rotulo: string; classe: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const arrastando = useRef(false);

  function calcular(e: ReactPointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return valor;
    const r = el.getBoundingClientRect();
    const p = posicaoReal(e.nativeEvent);
    return r.width > 0 ? Math.min(1, Math.max(0, (p.x - r.left) / r.width)) : valor;
  }

  function tecla(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") aoMudar(Math.max(0, valor - 0.05));
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") aoMudar(Math.min(1, valor + 0.05));
    else return;
    e.preventDefault();
  }

  const pct = `${(valor * 100).toFixed(2)}%`;
  return (
    <div
      ref={ref}
      className={`wmp-barra ${classe}`}
      role="slider"
      tabIndex={0}
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(valor * 100)}
      onKeyDown={tecla}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        arrastando.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        aoMudar(calcular(e));
      }}
      onPointerMove={(e) => {
        if (arrastando.current) aoMudar(calcular(e));
      }}
      onPointerUp={(e) => {
        arrastando.current = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onPointerCancel={() => {
        arrastando.current = false;
      }}
    >
      <div className="wmp-trilho">
        <div className="wmp-preenchido" style={{ width: pct }} />
      </div>
      <div className="wmp-pegador" style={{ left: pct }} />
    </div>
  );
}

export default function MediaPlayer({ controles: c }: { controles: ControlesJanela }) {
  const [lista, setLista] = useState<Faixa[]>(FAIXAS_DEMO);
  const [atual, setAtual] = useState(0);
  const [selecionada, setSelecionada] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [tempo, setTempo] = useState(0);
  const [duracao, setDuracao] = useState(FAIXAS_DEMO[0].duracao ?? 0);
  const [volume, setVolume] = useState(0.8);
  const [mudo, setMudo] = useState(false);
  const [visual, setVisual] = useState(0);
  const [aleatorio, setAleatorio] = useState(false);
  const [giro, setGiro] = useState(0);

  const midiaRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const audio = useRef<{ ctx: AudioContext; analisador: AnalyserNode | null } | null>(null);
  const geradas = useRef(new Map<string, Promise<string>>());
  const pedido = useRef(0);
  const desenho = useRef({ tocando: false, visual: 0 });
  const listaRef = useRef(lista);

  useEffect(() => {
    desenho.current = { tocando, visual };
    listaRef.current = lista;
  });

  useEffect(() => {
    const v = midiaRef.current;
    if (!v) return;
    v.volume = volume;
    v.muted = mudo;
  }, [volume, mudo]);

  // Ao fechar a janela: para o som e libera a memória das faixas.
  useEffect(() => {
    const urls = geradas.current;
    const midia = midiaRef.current;
    return () => {
      midia?.pause();
      if (audio.current) void audio.current.ctx.close();
      audio.current = null;
      urls.forEach((u) => void u.then((x) => URL.revokeObjectURL(x), () => {}));
      urls.clear();
      listaRef.current.forEach((f) => f.url && URL.revokeObjectURL(f.url));
    };
  }, []);

  /** O som passa por um AudioContext (criado no primeiro clique) para alimentar a visualização. */
  function ligarAudio() {
    const v = midiaRef.current;
    if (!v) return;
    if (!audio.current) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      let analisador: AnalyserNode | null = null;
      try {
        const fonte = ctx.createMediaElementSource(v);
        analisador = ctx.createAnalyser();
        analisador.fftSize = 512;
        analisador.smoothingTimeConstant = 0.78;
        fonte.connect(analisador);
        analisador.connect(ctx.destination);
      } catch {
        analisador = null; // sem visualização, mas o som sai direto do elemento
      }
      audio.current = { ctx, analisador };
    }
    if (audio.current.ctx.state === "suspended") void audio.current.ctx.resume();
  }

  /** Endereço da faixa. As sintetizadas são geradas uma vez só (a promessa fica guardada). */
  function obterUrl(f: Faixa): Promise<string | undefined> {
    if (f.url) return Promise.resolve(f.url);
    let p = geradas.current.get(f.id);
    if (!p && f.gerar) {
      p = f.gerar().then((b) => URL.createObjectURL(b));
      geradas.current.set(f.id, p);
      p.catch(() => geradas.current.delete(f.id));
    }
    return p ?? Promise.resolve(undefined);
  }

  // Prepara as faixas de demonstração em segundo plano, uma de cada vez, assim que a janela abre.
  useEffect(() => {
    let cancelado = false;
    const t = setTimeout(async () => {
      for (const f of FAIXAS_DEMO) {
        if (cancelado) return;
        await obterUrl(f).catch(() => {});
      }
    }, 250);
    return () => {
      cancelado = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function tocar(i: number, faixa?: Faixa) {
    const f = faixa ?? lista[i];
    const v = midiaRef.current;
    if (!f || !v) return;
    ligarAudio();
    const n = ++pedido.current;
    setAtual(i);
    setSelecionada(i);
    setTempo(0);
    setDuracao(f.duracao ?? 0);
    let url = f.url;
    if (!url) {
      v.pause();
      setCarregando(true);
      try {
        url = await obterUrl(f);
      } catch {
        url = undefined;
      } finally {
        if (n === pedido.current) setCarregando(false);
      }
    }
    if (n !== pedido.current || !url) return;
    if (v.getAttribute("src") !== url) v.src = url;
    else v.currentTime = 0;
    try {
      await v.play();
    } catch {
      /* o navegador recusou tocar: fica parado */
    }
  }

  function reproduzirPausar() {
    const v = midiaRef.current;
    if (!v || carregando) return;
    if (!v.getAttribute("src")) {
      void tocar(atual);
      return;
    }
    if (v.paused) {
      ligarAudio();
      void v.play().catch(() => {});
    } else v.pause();
  }

  function parar() {
    const v = midiaRef.current;
    if (!v) return;
    pedido.current++;
    setCarregando(false);
    v.pause();
    if (v.getAttribute("src")) v.currentTime = 0;
    setTempo(0);
  }

  function anterior() {
    const v = midiaRef.current;
    if (v && v.currentTime > 3) {
      v.currentTime = 0;
      return;
    }
    void tocar((atual - 1 + lista.length) % lista.length);
  }

  function proxima() {
    if (aleatorio && lista.length > 1) {
      let i = atual;
      while (i === atual) i = Math.floor(Math.random() * lista.length);
      void tocar(i);
    } else void tocar((atual + 1) % lista.length);
  }

  // a linha de status verde alterna as informações da faixa, como no WMP
  useEffect(() => {
    const t = setInterval(() => setGiro((g) => g + 1), 4000);
    return () => clearInterval(t);
  }, []);

  function buscar(p: number) {
    const v = midiaRef.current;
    if (!v || carregando || !v.getAttribute("src") || !isFinite(v.duration)) return;
    v.currentTime = p * v.duration;
    setTempo(v.currentTime);
  }

  function abrirArquivos(e: ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!arquivos.length) return;
    const novas: Faixa[] = arquivos.map((a, k) => ({
      id: `arq-${Date.now()}-${k}`,
      titulo: a.name.replace(/\.[^.]+$/, ""),
      artista: "Arquivo do computador",
      url: URL.createObjectURL(a),
      video: a.type.startsWith("video/"),
    }));
    const inicio = lista.length;
    setLista((l) => [...l, ...novas]);
    void tocar(inicio, novas[0]);
  }

  // Visualização: desenha sempre; sem som, fica no modo de espera.
  useEffect(() => {
    let raf = 0;
    const freqs = new Uint8Array(256);
    const onda = new Uint8Array(512);
    const anterior = document.createElement("canvas");
    const memorias = new Map<number, Record<string, unknown>>();
    const inicio = performance.now();
    let ultimoModo = -1;
    const desenhar = () => {
      raf = requestAnimationFrame(desenhar);
      const c = canvasRef.current;
      const g = c?.getContext("2d");
      if (!c || !g) return;
      const W = c.width;
      const H = c.height;
      if (anterior.width !== W || anterior.height !== H) {
        anterior.width = W;
        anterior.height = H;
      }
      const an = audio.current?.analisador;
      const ativo = !!an && desenho.current.tocando;
      if (ativo && an) {
        an.getByteFrequencyData(freqs);
        an.getByteTimeDomainData(onda);
      } else {
        freqs.fill(0);
        onda.fill(128);
      }
      const modo = desenho.current.visual;
      if (modo !== ultimoModo) {
        // troca de efeito: começa do preto
        g.fillStyle = "#000";
        g.fillRect(0, 0, W, H);
        anterior.getContext("2d")?.clearRect(0, 0, W, H);
        ultimoModo = modo;
      }
      let mem = memorias.get(modo);
      if (!mem) memorias.set(modo, (mem = {}));
      const ga = anterior.getContext("2d");
      if (ga) {
        ga.clearRect(0, 0, W, H);
        ga.drawImage(c, 0, 0);
      }
      VISUALIZACOES[modo].desenhar({ g, W, H, freqs, onda, t: (performance.now() - inicio) / 1000, anterior, mem });

      if (!ativo) {
        g.fillStyle = "rgba(170,190,230,0.55)";
        g.font = "bold 13px Tahoma, Verdana, sans-serif";
        g.textAlign = "center";
        g.fillText("Windows Media Player", W / 2, H / 2 - 4);
        g.font = "11px Tahoma, Verdana, sans-serif";
        g.fillText("Clique em Reproduzir", W / 2, H / 2 + 14);
      }
    };
    desenhar();
    return () => cancelAnimationFrame(raf);
  }, []);

  const faixa = lista[atual];
  const ehVideo = !!faixa?.video;
  const album = faixa?.url ? "Álbum: Meus arquivos" : "Álbum: Demos do Ceci";
  const infos = [tocando ? "Tocando" : "Pausado", `Faixa: ${faixa?.titulo ?? ""}`, `Artista: ${faixa?.artista ?? ""}`, album];
  const status = carregando
    ? "Preparando a faixa..."
    : tocando
      ? infos[giro % infos.length]
      : tempo > 0
        ? "Pausado"
        : "Pronto";
  const total = lista.reduce((s, f) => s + (f.duracao ?? 0), 0);
  const trocarVisual = (passo: number) => setVisual((v) => (v + passo + VISUALIZACOES.length) % VISUALIZACOES.length);

  return (
    <div className="wmp">
      <div className="wmp-corpo" />

      <div className="wmp-cabeca-lista" {...c.arrastar}>
        <div className="wmp-combo">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <rect x="1.5" y="1.5" width="11" height="11" fill="#fff" stroke="#5a6f9c" />
            <path d="M4 4.5h6M4 7h6M4 9.5h6" stroke="#3a64c8" />
          </svg>
          <span>Lista de reprodução</span>
          <i aria-hidden="true" />
        </div>
        <button type="button" className="wmp-janela-bt" aria-label="Minimizar" title="Minimizar" onClick={c.minimizar}>
          <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
            <path d="M1 6.5h7" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
        <button type="button" className="wmp-janela-bt" aria-label="Fechar" title="Fechar" onClick={c.fechar}>
          <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
            <path d="M1.5 1.5l6 6M7.5 1.5l-6 6" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
      </div>

      <div className="wmp-topo" {...c.arrastar}>
        <button type="button" className="wmp-redondo wmp-azul" aria-label="Mostrar barra de menus" title="Mostrar barra de menus">
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M5 .5L8.5 4h-7zM5 9.5L1.5 6h7z" fill="#fff" />
          </svg>
        </button>
        <span className="wmp-topo-espaco" />
        <button
          type="button"
          className={`wmp-redondo${aleatorio ? " wmp-ligado" : ""}`}
          aria-label="Ordem aleatória"
          aria-pressed={aleatorio}
          title={aleatorio ? "Desativar ordem aleatória" : "Ativar ordem aleatória"}
          onClick={() => setAleatorio((v) => !v)}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2 8.5L4.5 1.5M4.5 8.5L7 1.5M7 8.5L9.5 1.5" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
        <button type="button" className="wmp-redondo" aria-label="Equalizador" title="Mostrar equalizador e configurações">
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2 1v8M5 1v8M8 1v8" stroke="currentColor" strokeWidth="1.2" />
            <path d="M.8 6h2.4M3.8 3h2.4M6.8 5h2.4" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
        <button type="button" className="wmp-redondo wmp-ligado" aria-label="Lista de reprodução" title="Ocultar lista de reprodução">
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <rect x="1.5" y=".8" width="7" height="8.4" fill="none" stroke="currentColor" />
            <path d="M3 3h4M3 5h4M3 7h4" stroke="currentColor" />
          </svg>
        </button>
      </div>

      <div className="wmp-tela">
        <div className="wmp-cabecalho">
          <span>{faixa?.artista}</span>
          <b>{faixa?.titulo}</b>
        </div>
        <div className="wmp-visual" onDoubleClick={reproduzirPausar}>
          <canvas ref={canvasRef} width={336} height={196} style={{ display: ehVideo ? "none" : undefined }} />
          <video
            ref={midiaRef}
            playsInline
            preload="auto"
            style={{ display: ehVideo ? undefined : "none" }}
            onPlay={() => setTocando(true)}
            onPlaying={() => void obterUrl(lista[(atual + 1) % lista.length]).catch(() => {})}
            onPause={() => setTocando(false)}
            onTimeUpdate={(e) => setTempo(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => {
              if (isFinite(e.currentTarget.duration)) setDuracao(e.currentTarget.duration);
            }}
            onEnded={proxima}
          />
        </div>
        <div className="wmp-tela-base">
          <button type="button" className="wmp-mini" aria-label="Próxima visualização" title="Selecionar visualização" onClick={() => trocarVisual(1)}>
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M5 1v8M1 5h8M2.2 2.2l5.6 5.6M7.8 2.2L2.2 7.8" stroke="#fff" strokeWidth="1.2" />
            </svg>
          </button>
          <button type="button" className="wmp-mini" aria-label="Visualização anterior" title="Visualização anterior" onClick={() => trocarVisual(-1)}>
            <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
              <path d="M6 1v6L1.5 4z" fill="#fff" />
            </svg>
          </button>
          <button type="button" className="wmp-mini" aria-label="Próxima" title="Próxima visualização" onClick={() => trocarVisual(1)}>
            <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
              <path d="M2 1v6L6.5 4z" fill="#fff" />
            </svg>
          </button>
          <b>{ehVideo ? "Vídeo" : VISUALIZACOES[visual].nome}</b>
          <span className="wmp-tela-cheia" title="Modo de tela inteira" aria-hidden="true">
            <svg width="14" height="12" viewBox="0 0 14 12">
              <rect x="1" y="1" width="12" height="8" rx="1.5" fill="none" stroke="#c9d3e8" />
              <path d="M5 11h4" stroke="#c9d3e8" />
            </svg>
          </span>
        </div>
      </div>

      <div className="wmp-lista">
        <ol role="listbox" aria-label="Lista de reprodução">
          {lista.map((f, i) => (
            <li
              key={f.id}
              role="option"
              tabIndex={0}
              aria-selected={i === selecionada}
              className={`${i === selecionada ? "wmp-sel" : ""}${i === atual ? " wmp-atual" : ""}`}
              onClick={() => setSelecionada(i)}
              onDoubleClick={() => void tocar(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void tocar(i);
              }}
              title={f.titulo}
            >
              <span className="wmp-faixa">{f.titulo}</span>
              <span>{f.duracao ? formatarTempo(f.duracao).replace(/^0/, "") : ""}</span>
            </li>
          ))}
        </ol>
        <div className="wmp-lista-base">
          <button type="button" className="wmp-abrir" onClick={() => arquivoRef.current?.click()}>
            Abrir arquivo...
          </button>
          <span>Tempo total: {formatarTempo(total).replace(/^0/, "")}</span>
        </div>
        <input ref={arquivoRef} type="file" accept="audio/*,video/*" multiple hidden onChange={abrirArquivos} />
      </div>

      <div className="wmp-status">
        <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden="true">
          <path d="M1 0l10 5-10 5z" fill="#8f9bb4" />
        </svg>
        <b>{status}</b>
        <span>{formatarTempo(tempo)}</span>
      </div>

      <div className="wmp-base-dir" {...c.arrastar}>
        <span className="wmp-quadrado" title="Alternar para o modo de capa" aria-hidden="true">
          <svg width="12" height="10" viewBox="0 0 12 10">
            <rect x=".5" y=".5" width="7" height="5" fill="none" stroke="#5d6f96" />
            <rect x="4.5" y="4.5" width="7" height="5" fill="#dfe7f6" stroke="#5d6f96" />
          </svg>
        </span>
        <span className="wmp-redimensionar" aria-hidden="true" />
      </div>

      <div className="wmp-pod" {...c.arrastar}>
        <button
          type="button"
          className={`wmp-play${tocando ? " wmp-pausa" : ""}`}
          aria-label={tocando ? "Pausar" : "Reproduzir"}
          title={tocando ? "Pausar" : "Reproduzir"}
          onClick={reproduzirPausar}
        >
          <i />
        </button>
        <button type="button" className="wmp-parar" aria-label="Parar" title="Parar" onClick={parar}>
          <i />
        </button>
        <svg className="wmp-seta-busca wmp-esq" width="14" height="8" viewBox="0 0 14 8" aria-hidden="true">
          <path d="M7 0v8L1 4zM13 0v8L7 4z" fill="#9fb2d8" />
        </svg>
        <Barra classe="wmp-busca" rotulo="Posição" valor={duracao > 0 ? Math.min(1, tempo / duracao) : 0} aoMudar={buscar} />
        <svg className="wmp-seta-busca wmp-dir" width="14" height="8" viewBox="0 0 14 8" aria-hidden="true">
          <path d="M1 0v8l6-4zM7 0v8l6-4z" fill="#9fb2d8" />
        </svg>
        <button type="button" className="wmp-pilula wmp-ant" aria-label="Anterior" title="Anterior" onClick={anterior}>
          <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true">
            <rect x="1" y="0" width="1.6" height="8" fill="currentColor" />
            <path d="M10 0v8L3.5 4z" fill="currentColor" />
          </svg>
        </button>
        <button type="button" className="wmp-pilula wmp-prox" aria-label="Próxima" title="Próxima" onClick={proxima}>
          <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true">
            <path d="M2 0v8l6.5-4z" fill="currentColor" />
            <rect x="9.4" y="0" width="1.6" height="8" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          className={`wmp-pilula wmp-som${mudo ? " wmp-mudo" : ""}`}
          aria-label={mudo ? "Ativar som" : "Sem áudio"}
          title={mudo ? "Ativar som" : "Sem áudio"}
          onClick={() => setMudo((m) => !m)}
        >
          <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true">
            <path d="M1 3h3l4-3v10L4 7H1z" fill="currentColor" />
            {mudo ? (
              <path d="M9.5 3l3.5 4M13 3l-3.5 4" stroke="currentColor" strokeWidth="1.4" />
            ) : (
              <path d="M10 2.5a3 3 0 0 1 0 5M11.5 1a5 5 0 0 1 0 8" stroke="currentColor" strokeWidth="1.1" fill="none" />
            )}
          </svg>
        </button>
        <Barra
          classe="wmp-volume"
          rotulo="Volume"
          valor={volume}
          aoMudar={(v) => {
            setVolume(v);
            setMudo(false);
          }}
        />
      </div>

      <nav className="wmp-tarefas" aria-label="Recursos" {...c.arrastar}>
        {TAREFAS.map((t, i) => (
          <span key={t} className={i === 0 ? "wmp-tarefa-ativa" : undefined}>
            {t}
          </span>
        ))}
        <span className="wmp-pegador-tarefas" aria-hidden="true">
          <svg width="6" height="8" viewBox="0 0 6 8">
            <path d="M1 0l4 4-4 4z" fill="#fff" />
          </svg>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="wmp-bandeira" src="/xp/icones/windows-20x16.png" width={20} height={16} alt="" draggable={false} />
      </nav>
    </div>
  );
}
