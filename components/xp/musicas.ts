// Faixas de demonstração do Windows Media Player, compostas aqui mesmo e sintetizadas no
// navegador (OfflineAudioContext → WAV). Nenhum arquivo de áudio é baixado.

export interface Faixa {
  id: string;
  titulo: string;
  artista: string;
  /** Endereço pronto (arquivo aberto pelo usuário). */
  url?: string;
  /** Vídeo: aparece na tela no lugar da visualização. */
  video?: boolean;
  /** Faixa sintetizada: gera o WAV na primeira vez que tocar. */
  gerar?: () => Promise<Blob>;
  /** Duração conhecida antes de tocar (as sintetizadas). */
  duracao?: number;
}

const TAXA = 22050;

const freq = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

/** Gerador pseudoaleatório com semente: a mesma faixa sai igual toda vez. */
function sorteio(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = OfflineAudioContext;

/** Nota com ataque curto e queda exponencial (dedilhado, sino, baixo). */
function pluck(ctx: Ctx, destino: AudioNode, tipo: OscillatorType, nota: number, t: number, dur: number, vol: number) {
  const o = ctx.createOscillator();
  o.type = tipo;
  o.frequency.value = freq(nota);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(destino);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Nota sustentada com ataque e saída suaves (pad). */
function pad(ctx: Ctx, destino: AudioNode, tipo: OscillatorType, nota: number, t: number, dur: number, vol: number, ataque: number, desafinar = 0) {
  const o = ctx.createOscillator();
  o.type = tipo;
  o.frequency.value = freq(nota);
  o.detune.value = desafinar;
  const g = ctx.createGain();
  const fimAtaque = t + Math.min(ataque, dur * 0.5);
  const inicioSaida = Math.max(fimAtaque, t + dur - Math.min(0.4, dur * 0.3));
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, fimAtaque);
  g.gain.setValueAtTime(vol, inicioSaida);
  g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g).connect(destino);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function ruido(ctx: Ctx): AudioBuffer {
  const b = ctx.createBuffer(1, Math.floor(TAXA * 0.5), TAXA);
  const d = b.getChannelData(0);
  const r = sorteio(7);
  for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  return b;
}

function bumbo(ctx: Ctx, destino: AudioNode, t: number, vol: number) {
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  o.connect(g).connect(destino);
  o.start(t);
  o.stop(t + 0.35);
}

function chimbal(ctx: Ctx, destino: AudioNode, buf: AudioBuffer, t: number, vol: number, dur = 0.05) {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "highpass";
  f.frequency.value = 6000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(destino);
  s.start(t);
  s.stop(t + dur + 0.02);
}

function caixa(ctx: Ctx, destino: AudioNode, buf: AudioBuffer, t: number, vol: number) {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 1800;
  f.Q.value = 0.7;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  s.connect(f).connect(g).connect(destino);
  s.start(t);
  s.stop(t + 0.2);
  pluck(ctx, destino, "triangle", 55, t, 0.08, vol * 0.5);
}

/** Saída comum: compressor + entrada e saída em fade. */
function mestre(ctx: Ctx, duracao: number) {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, 0);
  g.gain.linearRampToValueAtTime(0.9, 0.4);
  g.gain.setValueAtTime(0.9, duracao - 2.5);
  g.gain.linearRampToValueAtTime(0, duracao - 0.1);
  g.connect(comp).connect(ctx.destination);
  return g;
}

/** Eco (usado na faixa 3). */
function eco(ctx: Ctx, destino: AudioNode, tempo: number, volta: number) {
  const entrada = ctx.createGain();
  const atraso = ctx.createDelay(2);
  atraso.delayTime.value = tempo;
  const fb = ctx.createGain();
  fb.gain.value = volta;
  entrada.connect(destino);
  entrada.connect(atraso);
  atraso.connect(fb).connect(atraso);
  atraso.connect(destino);
  return entrada;
}

/** Sorteia uma melodia: notas da escala, com pausas (null). */
function melodia(r: () => number, escala: number[], passos: number, pausa: number) {
  const notas: (number | null)[] = [];
  let i = Math.floor(escala.length / 2);
  for (let k = 0; k < passos; k++) {
    if (r() < pausa) {
      notas.push(null);
      continue;
    }
    i = Math.max(0, Math.min(escala.length - 1, i + Math.floor(r() * 5) - 2));
    notas.push(escala[i]);
  }
  return notas;
}

// ------------------------------------------------------------------ faixas

/** Faixa 1: pop tranquilo em Dó, 92 bpm. */
function tardeDeDomingo(ctx: Ctx, duracao: number) {
  const m = mestre(ctx, duracao);
  const ru = ruido(ctx);
  const r = sorteio(11);
  const b = 60 / 92;
  const acordes = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
  const baixos = [36, 33, 41, 43];
  const escala = [60, 62, 64, 67, 69, 72, 74, 76, 79];
  const frase = melodia(r, escala, 16, 0.3);
  for (let c = 0; c < 16; c++) {
    const t0 = c * 4 * b;
    const ac = acordes[c % 4];
    for (const n of ac) pad(ctx, m, "triangle", n, t0, 4 * b, 0.05, 0.25);
    for (let k = 0; k < 4; k++) pluck(ctx, m, "sine", baixos[c % 4], t0 + k * b, b * 0.9, 0.28);
    for (let k = 0; k < 8; k++) {
      const n = ac[[0, 1, 2, 1][k % 4]] + 12;
      pluck(ctx, m, "square", n, t0 + k * (b / 2), 0.22, 0.025);
    }
    if (c >= 4 && c < 14) {
      for (let k = 0; k < 4; k++) {
        const n = frase[(c % 4) * 4 + k];
        if (n !== null) pluck(ctx, m, "triangle", n + 12, t0 + k * b, b * 1.1, 0.12);
      }
    }
    if (c >= 2) {
      bumbo(ctx, m, t0, 0.55);
      bumbo(ctx, m, t0 + 2 * b, 0.55);
      caixa(ctx, m, ru, t0 + b, 0.18);
      caixa(ctx, m, ru, t0 + 3 * b, 0.18);
    }
    if (c >= 4) for (let k = 0; k < 8; k++) chimbal(ctx, m, ru, t0 + k * (b / 2), k % 2 ? 0.05 : 0.08);
  }
}

/** Faixa 2: eletrônica em Lá menor, 128 bpm. */
function discagem56k(ctx: Ctx, duracao: number) {
  const m = mestre(ctx, duracao);
  const ru = ruido(ctx);
  const r = sorteio(56);
  const b = 60 / 128;
  const acordes = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const raiz = [45, 41, 36, 43];
  const escala = [69, 72, 74, 76, 79, 81, 84];
  const frase = melodia(r, escala, 32, 0.35);
  const filtro = ctx.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.frequency.value = 700;
  filtro.Q.value = 6;
  filtro.connect(m);
  for (let c = 0; c < 24; c++) {
    const t0 = c * 4 * b;
    const ac = acordes[c % 4];
    const pausa = c >= 16 && c < 20;
    for (let k = 0; k < 16; k++) {
      const n = raiz[c % 4] + (k % 4 === 2 ? 12 : 0);
      pluck(ctx, filtro, "sawtooth", n, t0 + k * (b / 4), b / 4, pausa ? 0.08 : 0.16);
    }
    for (const n of ac) pad(ctx, m, "sawtooth", n, t0, 4 * b, pausa ? 0.03 : 0.018, 0.05, 7);
    if (c >= 8) {
      for (let k = 0; k < 8; k++) {
        const n = frase[(c % 4) * 8 + k];
        if (n !== null) pluck(ctx, m, "square", n, t0 + k * (b / 2), b * 0.45, 0.05);
      }
    }
    if (!pausa) {
      for (let k = 0; k < 4; k++) bumbo(ctx, m, t0 + k * b, 0.7);
      for (let k = 0; k < 4; k++) chimbal(ctx, m, ru, t0 + k * b + b / 2, 0.09, 0.07);
      if (c >= 4) {
        caixa(ctx, m, ru, t0 + b, 0.22);
        caixa(ctx, m, ru, t0 + 3 * b, 0.22);
      }
    }
  }
}

/** Faixa 3: ambiente em Ré, 70 bpm, sinos com eco. */
function protetorDeTela(ctx: Ctx, duracao: number) {
  const m = mestre(ctx, duracao);
  const r = sorteio(2001);
  const b = 60 / 70;
  const acordes = [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 69]];
  const ecoSaida = eco(ctx, m, b * 0.75, 0.38);
  for (let c = 0; c < 12; c++) {
    const t0 = c * 4 * b;
    const ac = acordes[c % 4];
    for (const n of ac) {
      pad(ctx, m, "sine", n - 12, t0, 4 * b + 0.3, 0.05, 1.2, -6);
      pad(ctx, m, "triangle", n, t0, 4 * b + 0.3, 0.02, 1.2, 6);
    }
    pluck(ctx, m, "sine", ac[0] - 24, t0, 4 * b, 0.25);
    for (let k = 0; k < 8; k++) {
      if (r() < 0.25) continue;
      const n = ac[Math.floor(r() * ac.length)] + 12;
      pluck(ctx, ecoSaida, "sine", n, t0 + k * (b / 2), 1.4, 0.09);
      pluck(ctx, ecoSaida, "sine", n + 12, t0 + k * (b / 2), 0.5, 0.025);
    }
    if (c >= 4 && c < 11) bumbo(ctx, m, t0, 0.35);
  }
}

/** Filtro de banda (um só, compartilhado pelas palmas). */
function bandaPalma(ctx: Ctx, destino: AudioNode) {
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 1300;
  f.Q.value = 1.2;
  f.connect(destino);
  return f;
}

/** 808: seno com o tom caindo no ataque e cauda longa. */
function oitocentosEOito(ctx: Ctx, destino: AudioNode, nota: number, t: number, dur: number, vol: number) {
  const o = ctx.createOscillator();
  o.type = "sine";
  const f = freq(nota);
  o.frequency.setValueAtTime(f * 3.2, t);
  o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.005);
  g.gain.setValueAtTime(vol, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(destino);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Palma: três estalos de ruído bem juntos (destino = o filtro de banda). */
function palma(ctx: Ctx, destino: AudioNode, buf: AudioBuffer, t: number, vol: number) {
  for (const [d, v] of [[0, 0.7], [0.012, 0.8], [0.024, 1]] as const) {
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const g = ctx.createGain();
    const ti = t + d;
    g.gain.setValueAtTime(vol * v, ti);
    g.gain.exponentialRampToValueAtTime(0.0001, ti + (d === 0.024 ? 0.16 : 0.02));
    s.connect(g).connect(destino);
    s.start(ti, d * 3);
    s.stop(ti + 0.2);
  }
}

/** Cowbell afinado (a melodia do funk automotivo / phonk): dois quadrados desafinados entre si. */
function cowbell(ctx: Ctx, destino: AudioNode, nota: number, t: number, dur: number, vol: number) {
  const f = freq(nota);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(vol * 0.3, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(destino);
  for (const mult of [1, 1.48]) {
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.value = f * mult;
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
}

/** "Tuim": seno agudo que cai de tom, o efeito de laser do funk. */
function tuim(ctx: Ctx, destino: AudioNode, nota: number, t: number, vol: number) {
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(freq(nota + 12), t);
  o.frequency.exponentialRampToValueAtTime(freq(nota - 12), t + 0.35);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  o.connect(g).connect(destino);
  o.start(t);
  o.stop(t + 0.42);
}

/** Sirene que sobe antes do drop. */
function sirene(ctx: Ctx, destino: AudioNode, t: number, dur: number, vol: number) {
  const o = ctx.createOscillator();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(300, t);
  o.frequency.exponentialRampToValueAtTime(1800, t + dur);
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 7;
  const prof = ctx.createGain();
  prof.gain.value = 40;
  lfo.connect(prof).connect(o.frequency);
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 2500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + dur * 0.8);
  g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(f).connect(g).connect(destino);
  o.start(t);
  lfo.start(t);
  o.stop(t + dur);
  lfo.stop(t + dur);
}

/** Faixa 4: funk automotivo / mandelão, 130 bpm. Grave estourado, cowbell e "tuim". */
function automotivoDoDisquete(ctx: Ctx, duracao: number) {
  const m = mestre(ctx, duracao);
  const ru = ruido(ctx);
  const b = 60 / 130;
  const s16 = b / 4;

  // grave e bumbo passam por uma saturação pesada (o som "estourado" do automotivo)
  const pesado = ctx.createWaveShaper();
  const curva = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) curva[i] = Math.tanh(((i / 1023) * 2 - 1) * 6) * 0.8;
  pesado.curve = curva;
  const corte = ctx.createBiquadFilter();
  corte.type = "lowpass";
  corte.frequency.value = 3800;
  pesado.connect(corte).connect(m);

  const bp = bandaPalma(ctx, m);
  const ecoTuim = eco(ctx, m, s16 * 3, 0.42);

  // Fá menor, bem grave: Fm, Fm, Db, C
  const baixo = [29, 29, 25, 24];
  // melodia do cowbell (passo, nota): repetitiva, de 2 compassos
  const COW: [number, number][][] = [
    [[0, 77], [3, 80], [6, 77], [8, 84], [11, 82], [14, 80]],
    [[0, 77], [3, 80], [6, 77], [8, 75], [10, 73], [12, 72]],
  ];
  const BUMBO_A = [0, 3, 6, 10, 12];
  const BUMBO_B = [0, 3, 6, 8, 11, 14];

  for (let c = 0; c < 32; c++) {
    const t0 = c * 16 * s16;
    const intro = c < 4;
    const pausa = c >= 16 && c < 20;
    const nota = baixo[c % 4];

    // cowbell o tempo todo (é o tema)
    for (const [k, n] of COW[c % 2]) cowbell(ctx, m, n, t0 + k * s16, s16 * 2.5, intro ? 0.05 : 0.07);

    if (!intro && !pausa) {
      const passos = c % 2 ? BUMBO_B : BUMBO_A;
      passos.forEach((k, i) => {
        const prox = passos[i + 1] ?? 16;
        oitocentosEOito(ctx, pesado, nota + 12, t0 + k * s16, (prox - k) * s16, 0.6);
      });
      for (const k of [4, 12]) palma(ctx, bp, ru, t0 + k * s16, 0.4);
      // chimbal em semicolcheias, com rolo de 32avos no fim de cada 2 compassos
      for (let k = 0; k < 16; k++) chimbal(ctx, m, ru, t0 + k * s16, k % 4 === 2 ? 0.09 : 0.05, 0.025);
      if (c % 2 === 1) for (let k = 0; k < 8; k++) chimbal(ctx, m, ru, t0 + 12 * s16 + k * (s16 / 2), 0.04 + k * 0.008, 0.02);
    }
    if (pausa) {
      oitocentosEOito(ctx, pesado, nota + 12, t0, b * 4, 0.45);
      if (c === 18) sirene(ctx, m, t0, b * 8, 0.12);
    }
    // "tuim" no começo de cada 4 compassos e no drop
    if (c % 4 === 0 || c === 20) tuim(ctx, ecoTuim, 84, t0, 0.18);
    if (c >= 24 && c % 2 === 1) tuim(ctx, ecoTuim, 89, t0 + 8 * s16, 0.12);
  }
}

// ------------------------------------------------------------------ WAV

function paraWav(buf: AudioBuffer): Blob {
  const d = buf.getChannelData(0);
  const n = d.length;
  const ab = new ArrayBuffer(44 + n * 2);
  const v = new DataView(ab);
  const txt = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  txt(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  txt(8, "WAVE");
  txt(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, buf.sampleRate, true);
  v.setUint32(28, buf.sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  txt(36, "data");
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, d[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([ab], { type: "audio/wav" });
}

function sintetizar(duracao: number, compor: (ctx: Ctx, duracao: number) => void) {
  return async () => {
    const ctx = new OfflineAudioContext(1, Math.ceil(TAXA * duracao), TAXA);
    compor(ctx, duracao);
    return paraWav(await ctx.startRendering());
  };
}

const d1 = (16 * 4 * 60) / 92;
const d2 = (24 * 4 * 60) / 128;
const d3 = (12 * 4 * 60) / 70 + 2;
const d4 = (32 * 4 * 60) / 130 + 1;

export const FAIXAS_DEMO: Faixa[] = [
  { id: "demo1", titulo: "Tarde de Domingo", artista: "Ceci (demo)", duracao: d1, gerar: sintetizar(d1, tardeDeDomingo) },
  { id: "demo2", titulo: "Discagem 56k", artista: "Ceci (demo)", duracao: d2, gerar: sintetizar(d2, discagem56k) },
  { id: "demo3", titulo: "Protetor de Tela", artista: "Ceci (demo)", duracao: d3, gerar: sintetizar(d3, protetorDeTela) },
  { id: "demo4", titulo: "Automotivo do Disquete", artista: "MC Ceci (demo)", duracao: d4, gerar: sintetizar(d4, automotivoDoDisquete) },
];

export function formatarTempo(s: number) {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  return `${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}
