"use client";

// Windows Media Player 9 com o skin "Windows XP" (modo completo), refeito a partir de um print do
// original: barra azul curva no topo, aba da lista, barra de recursos clara, bolha com a bandeira,
// tela preta com a visualização, painel da lista e a cápsula de controles prateada.
// Toca a lista de musicas.ts e qualquer áudio ou vídeo que o usuário abrir do próprio computador
// (fica só no navegador, nada é enviado). As visualizações estão em visualizacoes.ts.

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { FAIXAS, formatarTempo, type Faixa } from "./musicas";
import type { ControlesJanela } from "./Janela";
import { posicaoReal } from "./vidro";
import { FAMILIAS, VISUALIZACAO_PADRAO, VISUALIZACOES } from "./visualizacoes";

const TAREFAS = [
  { nome: "Tocando agora", sub: true },
  { nome: "Guia de mídia" },
  { nome: "Copiar de CD" },
  { nome: "Biblioteca de mídia" },
  { nome: "Sintonizador de rádio" },
  { nome: "Copiar para CD ou dispositivo" },
  { nome: "Serviços Premium", sub: true },
  { nome: "Seleção de capa" },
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
    // o pegador anda só por dentro da barra: --meio é metade da largura dele (px do skin)
    const escala = el.offsetWidth > 0 ? r.width / el.offsetWidth : 1;
    const meio = (parseFloat(getComputedStyle(el).getPropertyValue("--meio")) || 0) * escala;
    const util = r.width - 2 * meio;
    return util > 0 ? Math.min(1, Math.max(0, (p.x - r.left - meio) / util)) : valor;
  }

  function tecla(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") aoMudar(Math.max(0, valor - 0.05));
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") aoMudar(Math.min(1, valor + 0.05));
    else return;
    e.preventDefault();
  }

  const pct = `calc(var(--meio, 0px) + ${valor.toFixed(4)} * (100% - 2 * var(--meio, 0px)))`;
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

/** Menu Visualizações: as famílias à esquerda e os presets da família apontada à direita. */
function MenuVisualizacoes({ atual, escolher, fechar }: { atual: number; escolher: (i: number) => void; fechar: () => void }) {
  const daAtual = FAMILIAS.findIndex((f) => f.presets.some((p) => p.indice === atual));
  const [aberta, setAberta] = useState(Math.max(0, daAtual));
  useEffect(() => {
    const tecla = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") fechar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [fechar]);
  const familia = FAMILIAS[aberta];
  return (
    <>
      <div className="wmp-menu-fundo" onPointerDown={fechar} />
      <div className="wmp-menu" role="menu" aria-label="Visualizações">
        <ul className="wmp-menu-familias">
          {FAMILIAS.map((f, i) => (
            <li
              key={f.nome}
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={i === aberta}
              className={i === aberta ? "wmp-menu-aberta" : undefined}
              onPointerEnter={() => setAberta(i)}
              onClick={() => setAberta(i)}
            >
              {f.nome}
              <i aria-hidden="true">▸</i>
            </li>
          ))}
        </ul>
        <ul className="wmp-menu-presets" role="menu" aria-label={familia.nome}>
          {familia.presets.map((p) => (
            <li
              key={p.indice}
              role="menuitemradio"
              aria-checked={p.indice === atual}
              tabIndex={0}
              onClick={() => escolher(p.indice)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  escolher(p.indice);
                }
              }}
            >
              {p.indice === atual ? <b aria-hidden="true">•</b> : null}
              {p.nome}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export default function MediaPlayer({ controles: c }: { controles: ControlesJanela }) {
  const [lista, setLista] = useState<Faixa[]>(FAIXAS);
  const [atual, setAtual] = useState(0);
  const [selecionada, setSelecionada] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [tempo, setTempo] = useState(0);
  const [duracao, setDuracao] = useState(FAIXAS[0].duracao ?? 0);
  const [volume, setVolume] = useState(0.8);
  const [mudo, setMudo] = useState(false);
  const [visual, setVisual] = useState(VISUALIZACAO_PADRAO);
  const [menuVis, setMenuVis] = useState(false);
  const [aleatorio, setAleatorio] = useState(false);
  const [giro, setGiro] = useState(0);

  const midiaRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const audio = useRef<{ ctx: AudioContext; analisador: AnalyserNode | null } | null>(null);
  const pedido = useRef(0);
  const desenho = useRef({ tocando: false, visual: VISUALIZACAO_PADRAO });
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

  // Ao fechar a janela: para o som e libera a memória dos arquivos abertos do computador.
  useEffect(() => {
    const midia = midiaRef.current;
    return () => {
      midia?.pause();
      if (audio.current) void audio.current.ctx.close();
      audio.current = null;
      listaRef.current.forEach((f) => f.local && URL.revokeObjectURL(f.url));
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
    if (n !== pedido.current) return;
    if (v.getAttribute("src") !== f.url) v.src = f.url;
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
      album: "Meus arquivos",
      url: URL.createObjectURL(a),
      local: true,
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
        // sem som: um sinal fraquinho e lento, para a tela não ficar parada (nada pisca)
        const t = (performance.now() - inicio) / 1000;
        for (let i = 0; i < onda.length; i++) {
          const u = i / onda.length;
          onda[i] = 128 + 14 * Math.sin(u * 12.6 + t * 1.3) * Math.sin(t * 0.4 + u * 3) + 6 * Math.sin(u * 40 - t * 2.1);
        }
        for (let i = 0; i < freqs.length; i++) {
          freqs[i] = Math.max(0, (70 + 30 * Math.sin(t * 0.9 + i * 0.15)) * Math.exp(-i / 60));
        }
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
    };
    desenhar();
    return () => cancelAnimationFrame(raf);
  }, []);

  const faixa = lista[atual];
  const ehVideo = !!faixa?.video;
  const album = `Álbum: ${faixa?.album ?? ""}`;
  const infos = [`Música: ${faixa?.titulo ?? ""}`, `Artista: ${faixa?.artista ?? ""}`, album];
  const status = carregando
    ? "Preparando a faixa..."
    : tocando
      ? infos[giro % infos.length]
      : tempo > 0
        ? "Pausado"
        : "Pronto";
  const total = lista.reduce((s, f) => s + (f.duracao ?? 0), 0);
  const trocarVisual = (passo: number) => setVisual((v) => (v + passo + VISUALIZACOES.length) % VISUALIZACOES.length);
  const pular = (segundos: number) => {
    const v = midiaRef.current;
    if (!v || carregando || !v.getAttribute("src") || !isFinite(v.duration)) return;
    v.currentTime = Math.min(v.duration, Math.max(0, v.currentTime + segundos));
    setTempo(v.currentTime);
  };
  const telaCheia = () => {
    const el = visualRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void el.requestFullscreen?.().catch(() => {});
  };
  const curto = (s: number) => formatarTempo(s).replace(/^0/, "");

  return (
    <div className="wmp">
      {/* Moldura do skin "Windows XP" do WMP 9 (modo completo), desenhada em cima de um print do original:
          as coordenadas são as do print (534 × 331) e o CSS amplia tudo com zoom. */}
      <svg className="wmp-moldura" width="534" height="331" viewBox="0 0 534 331" aria-hidden="true" {...c.arrastar}>
        <defs>
          <linearGradient id="wmp-g-faixa" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="18">
            <stop offset="0" stopColor="#86b0ff" />
            <stop offset=".14" stopColor="#97b8ff" />
            <stop offset=".27" stopColor="#7a91d4" />
            <stop offset=".4" stopColor="#6273b6" />
            <stop offset=".53" stopColor="#5561a4" />
            <stop offset=".66" stopColor="#4d5a9a" />
            <stop offset=".82" stopColor="#4b5891" />
            <stop offset="1" stopColor="#545f8d" />
          </linearGradient>
          <linearGradient id="wmp-g-faixa-esq" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="46" y2="0">
            <stop offset="0" stopColor="#9fb7f4" stopOpacity=".62" />
            <stop offset=".45" stopColor="#8aa3e6" stopOpacity=".42" />
            <stop offset="1" stopColor="#8aa3e6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="wmp-g-aba" gradientUnits="userSpaceOnUse" x1="0" y1=".5" x2="0" y2="20">
            <stop offset="0" stopColor="#f2fcff" />
            <stop offset=".12" stopColor="#f1f7ff" />
            <stop offset=".25" stopColor="#e6f1ff" />
            <stop offset=".36" stopColor="#dce6fc" />
            <stop offset=".48" stopColor="#d2d9f2" />
            <stop offset=".6" stopColor="#c7cfe5" />
            <stop offset=".72" stopColor="#c1cbe3" />
            <stop offset=".84" stopColor="#becce7" />
            <stop offset=".93" stopColor="#bac9df" />
            <stop offset="1" stopColor="#c4d1e1" />
          </linearGradient>
          <linearGradient id="wmp-g-tarefas" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="50" y2="0">
            <stop offset=".02" stopColor="#f4f9ff" />
            <stop offset=".06" stopColor="#fdfcff" />
            <stop offset=".2" stopColor="#f8fafe" />
            <stop offset=".3" stopColor="#eff4fb" />
            <stop offset=".42" stopColor="#e5ecf7" />
            <stop offset=".54" stopColor="#dce5f4" />
            <stop offset=".64" stopColor="#ced6ec" />
            <stop offset=".72" stopColor="#c8d2ea" />
            <stop offset=".8" stopColor="#becce5" />
            <stop offset=".9" stopColor="#b8cde8" />
            <stop offset="1" stopColor="#bdcce0" />
          </linearGradient>
          <linearGradient id="wmp-g-bolha" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="44" y2="0">
            <stop offset="0" stopColor="#7c95d9" />
            <stop offset=".3" stopColor="#7189c9" />
            <stop offset=".55" stopColor="#5e70b2" />
            <stop offset=".75" stopColor="#5363a6" />
            <stop offset="1" stopColor="#4b5a98" />
          </linearGradient>
          <linearGradient id="wmp-g-base" gradientUnits="userSpaceOnUse" x1="0" y1="295" x2="0" y2="319">
            <stop offset="0" stopColor="#737f8b" />
            <stop offset=".05" stopColor="#b9cadf" />
            <stop offset=".09" stopColor="#7185a1" />
            <stop offset=".13" stopColor="#8a9cba" />
            <stop offset=".17" stopColor="#9fa9c3" />
            <stop offset=".21" stopColor="#b3b7ca" />
            <stop offset=".25" stopColor="#c9c9d7" />
            <stop offset=".29" stopColor="#dedfe8" />
            <stop offset=".34" stopColor="#eff3f4" />
            <stop offset=".38" stopColor="#f0f9ff" />
            <stop offset=".42" stopColor="#d4ddf5" />
            <stop offset=".46" stopColor="#9eacc9" />
            <stop offset=".5" stopColor="#90a0bb" />
            <stop offset=".54" stopColor="#9daec3" />
            <stop offset=".58" stopColor="#a7b6ca" />
            <stop offset=".63" stopColor="#b0bfd3" />
            <stop offset=".67" stopColor="#c2cee5" />
            <stop offset=".71" stopColor="#cddaf1" />
            <stop offset=".75" stopColor="#d3dff7" />
            <stop offset=".88" stopColor="#d4e1f8" />
            <stop offset=".93" stopColor="#d0dded" />
            <stop offset=".97" stopColor="#cddce5" />
            <stop offset="1" stopColor="#a9bad0" />
          </linearGradient>
          <linearGradient id="wmp-g-capsula" gradientUnits="userSpaceOnUse" x1="0" y1="303" x2="0" y2="330">
            <stop offset="0" stopColor="#f2fbf4" />
            <stop offset=".04" stopColor="#fffffc" />
            <stop offset=".11" stopColor="#fff8fe" />
            <stop offset=".15" stopColor="#f8f5fd" />
            <stop offset=".19" stopColor="#eff0fb" />
            <stop offset=".22" stopColor="#e5eaf8" />
            <stop offset=".26" stopColor="#dde3f3" />
            <stop offset=".3" stopColor="#cdd8e8" />
            <stop offset=".33" stopColor="#c3d0e2" />
            <stop offset=".37" stopColor="#b9c7e0" />
            <stop offset=".41" stopColor="#afc0da" />
            <stop offset=".44" stopColor="#a3b6d2" />
            <stop offset=".48" stopColor="#9aaecb" />
            <stop offset=".52" stopColor="#94a8c6" />
            <stop offset=".56" stopColor="#8ba1c1" />
            <stop offset=".59" stopColor="#96accb" />
            <stop offset=".63" stopColor="#acc2e1" />
            <stop offset=".67" stopColor="#bad0f1" />
            <stop offset=".7" stopColor="#c2d8f9" />
            <stop offset=".74" stopColor="#c7dcff" />
            <stop offset=".85" stopColor="#cde0ff" />
            <stop offset=".89" stopColor="#c0d4f2" />
            <stop offset=".93" stopColor="#b8cde6" />
            <stop offset=".97" stopColor="#a2b6c8" />
            <stop offset="1" stopColor="#8d9fb6" />
          </linearGradient>
        </defs>

        {/* corpo prateado (atrás da tela, da lista e da barra de baixo) */}
        <path className="wmp-pega" d="M44 17H533V314Q533 319 528 319H44Z" fill="#c3cfee" />
        <path d="M532.2 12V313.5" stroke="#eef6ff" strokeWidth=".9" />
        <path d="M533.5 9V314Q533.5 319.5 528 319.5" fill="none" stroke="#a9b8d8" strokeWidth=".9" />
        {/* faixas da barra de baixo: o sulco da busca e o friso */}
        <path className="wmp-pega" d="M44 295H533V314Q533 319 528 319H44Z" fill="url(#wmp-g-base)" />

        {/* aba da lista de reprodução: sobe acima da barra azul, e a borda clara da barra continua por ela */}
        <path className="wmp-pega" d="M386 18V10.2H396C403 10.2 407 .5 418 .5H525Q533 .5 533 8.5V22H386Z" fill="url(#wmp-g-aba)" />
        <path d="M396 10.4C403 10.4 407 .5 418 .5H525Q533 .5 533 8.5" fill="none" stroke="#7e9ce4" strokeWidth=".9" />
        <path d="M407.5 4C410 2 413 1.4 418 1.4H524" fill="none" stroke="#fff" strokeWidth=".9" opacity=".9" />

        {/* barra azul de cima, com a curva que desce sobre a barra de recursos; a ponta afina sobre a aba */}
        <path className="wmp-pega" d="M0 13.5Q0 10 3.5 10H403C399 10.6 397.5 14 394 18H47C41 18 39 25.5 33 25.5H0Z" fill="url(#wmp-g-faixa)" />
        <path d="M0 13.5Q0 10 3.5 10H47V25.5H33C39 25.5 41 18 47 18Z" fill="url(#wmp-g-faixa-esq)" />
        <path d="M.6 12.8Q1 10.6 3.6 10.6H398C403 10.6 404.5 8 406 6" fill="none" stroke="#a4c3ff" strokeWidth=".9" />
        <path d="M0 25.4H33C39 25.4 41 17.9 47 17.9" fill="none" stroke="#56658f" strokeWidth=".8" />

        {/* barra de recursos (clara, à esquerda) */}
        <path className="wmp-pega" d="M0 25.5H50V297H44C43 293 39 290.5 31 288.6C20 286 9 282.6 0 280Z" fill="url(#wmp-g-tarefas)" />
        <path d="M.5 26.3H49" stroke="#eaf8ff" strokeWidth=".9" />

        {/* bolha azul com a bandeira do Windows */}
        <path className="wmp-pega" d="M0 280C9 282.6 20 286 31 288.6C39 290.5 43 293 44 299V319C30 318 12 313.5 0 307.5Z" fill="url(#wmp-g-bolha)" />
        <path d="M.3 280.6C9 283.1 20 286.5 31 289.1C38.6 291 42.6 293.4 43.6 299V319" fill="none" stroke="#4a5a99" strokeWidth=".9" />
        <path d="M0 279.4C9 282 20 285.4 31 288C39.4 290 43.6 292.6 44.7 298.8" fill="none" stroke="#fff" strokeWidth=".7" opacity=".85" />

        {/* cápsula dos controles (desce abaixo do resto) */}
        <path className="wmp-pega" d="M44.5 303H199C194 306 188.5 320 182 327Q179 330 174 330H57Q47.5 330 44.5 321Z" fill="url(#wmp-g-capsula)" />
        <path d="M199 303.4C194 306.4 188.5 320 182 327Q179 330 174 330H57Q47.5 330 44.5 321" fill="none" stroke="#8fa2bf" strokeWidth=".8" />

        {/* borda esquerda */}
        <path d="M.4 13V305" stroke="#7888ae" strokeWidth=".8" />

        {/* tela preta (visualização, lista, linha de status) */}
        <rect x="50" y="20" width="478" height="275" rx="1.6" fill="#000" />
        <path d="M50.4 295V20.4H527.6" fill="none" stroke="#606d80" strokeWidth=".8" />
        <path d="M527.6 20.4V294" fill="none" stroke="#404e74" strokeWidth=".8" />

        {/* puxador da barra de recursos */}
        <rect className="wmp-pega" x="46.2" y="136" width="3.4" height="27" rx="1.7" fill="#f6f9ff" stroke="#9aa6bd" strokeWidth=".6" />
        <path d="M48.6 147.8L47.2 149.5L48.6 151.2" fill="none" stroke="#56627c" strokeWidth=".6" />
      </svg>

      <button type="button" className="wmp-menu-bt" aria-label="Mostrar barra de menus" title="Mostrar barra de menus">
        <svg viewBox="0 0 8 8" aria-hidden="true">
          <circle cx="4" cy="4" r="2.1" fill="none" stroke="#3c4560" strokeWidth=".75" />
          <path d="M2.9 4H5.1" stroke="#3c4560" strokeWidth=".7" />
        </svg>
      </button>

      <nav className="wmp-tarefas" aria-label="Recursos" {...c.arrastar}>
        {TAREFAS.map((t, i) => (
          <span key={t.nome} className={i === 0 ? "wmp-tarefa-ativa" : undefined}>
            {t.nome}
            {t.sub ? <i aria-hidden="true">›</i> : null}
          </span>
        ))}
      </nav>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="wmp-bandeira" src="/xp/icones/windows-20x16.png" alt="" draggable={false} />

      <div className="wmp-aba" {...c.arrastar}>
        <div className="wmp-combo" title="Lista de reprodução">
          <svg className="wmp-combo-ic" viewBox="0 0 6 7" aria-hidden="true">
            <path d="M.5.5H4L5.5 2V6.5H.5Z" fill="#fff" stroke="#59627a" strokeWidth=".6" />
            <path d="M2 2.4V5L4 3.7Z" fill="#283048" />
          </svg>
          <span>Tocando agora</span>
          <svg className="wmp-combo-seta" viewBox="0 0 6 4" aria-hidden="true">
            <path d="M.7.7L3 3L5.3.7" fill="none" stroke="#2b3245" strokeWidth="1.3" />
          </svg>
        </div>
        <button type="button" className="wmp-aba-bt wmp-min" aria-label="Minimizar" title="Minimizar" onClick={c.minimizar}>
          <svg viewBox="0 0 7 7" aria-hidden="true">
            <path d="M1.6 5.6H4.4" stroke="currentColor" strokeWidth=".9" />
          </svg>
        </button>
        <span className="wmp-aba-bt wmp-max" title="Maximizar" aria-hidden="true">
          <svg viewBox="0 0 7 7">
            <rect x="1.2" y="1.2" width="4.6" height="4.6" fill="none" stroke="currentColor" strokeWidth=".8" />
            <path d="M1.2 1.7H5.8" stroke="currentColor" strokeWidth="1" />
          </svg>
        </span>
        <button type="button" className="wmp-aba-bt wmp-fechar" aria-label="Fechar" title="Fechar" onClick={c.fechar}>
          <svg viewBox="0 0 7 7" aria-hidden="true">
            <path d="M1.5 1.5L5.5 5.5M5.5 1.5L1.5 5.5" stroke="currentColor" strokeWidth=".9" />
          </svg>
        </button>
      </div>

      <div className="wmp-cabecalho" title={faixa?.artista}>
        <b>{faixa?.titulo}</b>
      </div>

      <div ref={visualRef} className="wmp-visual" onDoubleClick={telaCheia}>
        <canvas ref={canvasRef} width={589} height={362} style={{ display: ehVideo ? "none" : undefined }} />
        <video
          ref={midiaRef}
          playsInline
          preload="auto"
          style={{ display: ehVideo ? undefined : "none" }}
          onPlay={() => setTocando(true)}
          onPause={() => setTocando(false)}
          onTimeUpdate={(e) => setTempo(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            if (isFinite(e.currentTarget.duration)) setDuracao(e.currentTarget.duration);
          }}
          onEnded={proxima}
        />
      </div>

      <div className="wmp-painel">
        <div className="wmp-painel-topo">Informações do álbum</div>
        <div className="wmp-capa" aria-hidden="true">
          <svg viewBox="0 0 60 60">
            <defs>
              <linearGradient id="wmp-g-nota" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#c3c9d8" />
                <stop offset=".45" stopColor="#7b8398" />
                <stop offset="1" stopColor="#3a4157" />
              </linearGradient>
              <radialGradient id="wmp-g-cabeca" cx=".38" cy=".3" r=".75">
                <stop offset="0" stopColor="#e6eaf3" />
                <stop offset=".35" stopColor="#9aa2b6" />
                <stop offset="1" stopColor="#3b4258" />
              </radialGradient>
            </defs>
            <path d="M33.2 8.5H35.6V40.5H33.2Z" fill="url(#wmp-g-nota)" />
            <path d="M35.6 8.5C36.4 13 40.6 14.4 42.4 18.6C43.6 21.4 42.4 24.6 40.8 26.4C41.4 22.6 39.8 19.4 35.6 18Z" fill="url(#wmp-g-nota)" />
            <ellipse cx="27.6" cy="41.6" rx="8.4" ry="6.2" transform="rotate(-22 27.6 41.6)" fill="url(#wmp-g-cabeca)" />
            <ellipse cx="27.6" cy="53.4" rx="7.4" ry="2.2" fill="#3b4258" opacity=".35" />
          </svg>
        </div>
        <ol className="wmp-lista" role="listbox" aria-label="Lista de reprodução">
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
              <span>{f.duracao ? curto(f.duracao) : ""}</span>
            </li>
          ))}
        </ol>
        <input ref={arquivoRef} type="file" accept="audio/*,video/*" multiple hidden onChange={abrirArquivos} />
      </div>

      {/* menu "Visualizações" (como no botão de opções do Tocando agora do WMP) */}
      {menuVis ? <MenuVisualizacoes atual={visual} escolher={(i) => { setVisual(i); setMenuVis(false); }} fechar={() => setMenuVis(false)} /> : null}

      {/* linha de baixo da tela: visualização à esquerda, tempo total à direita */}
      <div className="wmp-tela-base">
        <button
          type="button"
          className="wmp-quadradinho wmp-opcoes"
          aria-label="Selecionar visualização"
          aria-haspopup="menu"
          aria-expanded={menuVis}
          title="Selecionar visualização"
          onClick={() => setMenuVis((v) => !v)}
        >
          <svg viewBox="0 0 8 7" aria-hidden="true">
            <rect x="1.6" y="1.6" width="4.8" height="3.8" fill="none" stroke="#2f3440" strokeWidth=".7" />
            <path d="M2.4 4.6L3.6 3.2L4.6 4.2L5.6 3" fill="none" stroke="#2f3440" strokeWidth=".6" />
          </svg>
        </button>
        <button type="button" className="wmp-redondinho wmp-vis-ant" aria-label="Visualização anterior" title="Visualização anterior" onClick={() => trocarVisual(-1)}>
          <svg viewBox="0 0 8 8" aria-hidden="true">
            <path d="M5 2.4V5.6L2.7 4Z" fill="#fff" />
          </svg>
        </button>
        <button type="button" className="wmp-redondinho wmp-vis-prox" aria-label="Próxima visualização" title="Próxima visualização" onClick={() => trocarVisual(1)}>
          <svg viewBox="0 0 8 8" aria-hidden="true">
            <path d="M3 2.4V5.6L5.3 4Z" fill="#fff" />
          </svg>
        </button>
        <b className="wmp-vis-nome">{ehVideo ? "Vídeo" : VISUALIZACOES[visual].nome}</b>
        <button type="button" className="wmp-quadradinho wmp-cheia" aria-label="Tela inteira" title="Modo de tela inteira" onClick={telaCheia}>
          <svg viewBox="0 0 10 9" aria-hidden="true">
            <rect x="1.8" y="1.8" width="6.4" height="5.4" fill="none" stroke="#2f3440" strokeWidth=".7" />
            <path d="M3 3.2H4.6M3 3.2V4.6M7 5.8H5.4M7 5.8V4.4" fill="none" stroke="#2f3440" strokeWidth=".6" />
          </svg>
        </button>
        <span className="wmp-quadradinho wmp-video" title="Ajustar vídeo à janela" aria-hidden="true">
          <svg viewBox="0 0 10 9">
            <rect x="1.8" y="1.8" width="6.4" height="5.4" fill="none" stroke="#2f3440" strokeWidth=".7" />
            <path d="M2.6 6.4L4.3 4.2L5.6 5.4L7.4 3.4" fill="none" stroke="#2f3440" strokeWidth=".6" />
          </svg>
        </span>
        <button type="button" className="wmp-quadradinho wmp-abrir" aria-label="Abrir arquivo" title="Abrir arquivo..." onClick={() => arquivoRef.current?.click()}>
          <svg viewBox="0 0 10 9" aria-hidden="true">
            <rect x="2.2" y="1.8" width="5.6" height="5.4" fill="none" stroke="#2f3440" strokeWidth=".7" />
            <path d="M3.4 3.4H6.6M3.4 4.6H6.6M3.4 5.8H5.4" stroke="#2f3440" strokeWidth=".5" />
          </svg>
        </button>
        <span className="wmp-total">Tempo total: {curto(total)}</span>
      </div>

      <div className="wmp-status">
        <svg className={tocando ? "wmp-status-play" : undefined} viewBox="0 0 4 5" aria-hidden="true">
          <path d="M.3.2V4.8L3.8 2.5Z" fill="currentColor" />
        </svg>
        <b>{status}</b>
        <span>{formatarTempo(tempo)}</span>
      </div>

      {/* busca: retroceder, posição, avançar */}
      <button type="button" className="wmp-pilula wmp-retroceder" aria-label="Retroceder" title="Retroceder" onClick={() => pular(-10)}>
        <svg viewBox="0 0 8 4" aria-hidden="true">
          <path d="M4 .5V3.5L1.6 2ZM6.6 .5V3.5L4.2 2Z" fill="#3a4152" />
        </svg>
      </button>
      <Barra classe="wmp-busca" rotulo="Posição" valor={duracao > 0 ? Math.min(1, tempo / duracao) : 0} aoMudar={buscar} />
      <button type="button" className="wmp-pilula wmp-avancar" aria-label="Avançar" title="Avançar" onClick={() => pular(10)}>
        <svg viewBox="0 0 8 4" aria-hidden="true">
          <path d="M1.4 .5V3.5L3.8 2ZM4 .5V3.5L6.4 2Z" fill="#3a4152" />
        </svg>
      </button>

      {/* controles */}
      <button
        type="button"
        className={`wmp-bola wmp-play${tocando ? " wmp-pausa" : ""}`}
        aria-label={tocando ? "Pausar" : "Reproduzir"}
        title={tocando ? "Pausar" : "Reproduzir"}
        onClick={reproduzirPausar}
      >
        <svg viewBox="0 0 17 17" aria-hidden="true">
          {tocando ? <path d="M6.2 5.4H7.9V11.6H6.2ZM9.1 5.4H10.8V11.6H9.1Z" fill="#283041" /> : <path d="M6.6 4.9V12.1L12.2 8.5Z" fill="#283041" />}
        </svg>
      </button>
      <button type="button" className="wmp-bola wmp-parar" aria-label="Parar" title="Parar" onClick={parar}>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <rect x="4.4" y="4.4" width="3.2" height="3.2" fill="#283041" />
        </svg>
      </button>
      <button type="button" className="wmp-bola wmp-ant" aria-label="Anterior" title="Anterior" onClick={anterior}>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M4 4.2V7.8" stroke="#9aa2b2" strokeWidth=".8" />
          <path d="M7.8 4.1V7.9L4.9 6Z" fill="#9aa2b2" />
        </svg>
      </button>
      <button type="button" className="wmp-bola wmp-prox" aria-label="Próxima" title="Próxima" onClick={proxima}>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M4.2 4.1V7.9L7.1 6Z" fill="#9aa2b2" />
          <path d="M8 4.2V7.8" stroke="#9aa2b2" strokeWidth=".8" />
        </svg>
      </button>
      <button
        type="button"
        className={`wmp-bola wmp-som${mudo ? " wmp-mudo" : ""}`}
        aria-label={mudo ? "Ativar som" : "Sem áudio"}
        title={mudo ? "Ativar som" : "Sem áudio"}
        onClick={() => setMudo((m) => !m)}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M3.6 5H4.9L6.9 3.6V8.4L4.9 7H3.6Z" fill="#3b4356" />
          {mudo ? <path d="M7.7 4.8L9.3 7.2M9.3 4.8L7.7 7.2" stroke="#b02a2a" strokeWidth=".8" /> : <path d="M7.8 4.7A1.8 1.8 0 0 1 7.8 7.3" fill="none" stroke="#3b4356" strokeWidth=".6" />}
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
      <button
        type="button"
        className={`wmp-bola wmp-aleatorio${aleatorio ? " wmp-ligado" : ""}`}
        aria-label="Ordem aleatória"
        aria-pressed={aleatorio}
        title={aleatorio ? "Desativar ordem aleatória" : "Ativar ordem aleatória"}
        onClick={() => setAleatorio((v) => !v)}
      >
        <svg viewBox="0 0 9 9" aria-hidden="true">
          <circle cx="4.5" cy="4.5" r="2" fill="none" stroke="#4a5367" strokeWidth=".6" />
          <path d="M4.5 3.4V4.6L5.3 5.2" fill="none" stroke="#4a5367" strokeWidth=".5" />
        </svg>
      </button>

      {/* canto de baixo à direita */}
      <span className="wmp-bola wmp-modo wmp-modo-capa" title="Alternar para o modo de capa" aria-hidden="true">
        <svg viewBox="0 0 9 9">
          <path d="M3 6.4L6.2 2.4" stroke="#4a5367" strokeWidth=".9" />
        </svg>
      </span>
      <span className="wmp-bola wmp-modo wmp-modo-compacto" title="Modo compacto" aria-hidden="true">
        <svg viewBox="0 0 9 9">
          <circle cx="4.5" cy="4.5" r="2.1" fill="none" stroke="#4a5367" strokeWidth=".6" />
          <rect x="3.6" y="3.6" width="1.8" height="1.8" fill="#4a5367" />
        </svg>
      </span>
      <span className="wmp-redimensionar" aria-hidden="true" />
    </div>
  );
}
