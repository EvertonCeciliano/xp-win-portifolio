// Visualizações do Windows Media Player, recriadas em canvas 2D no estilo das originais
// (Alquimia, Bateria, Ambiência, Barras e ondas, Picos, Plenóptico, Cores musicais).
// Várias usam "realimentação": o quadro anterior é redesenhado girado e ampliado por baixo do
// novo, o que dá o rastro psicodélico típico do WMP.

export interface Quadro {
  g: CanvasRenderingContext2D;
  W: number;
  H: number;
  /** Espectro (0–255), 256 faixas. */
  freqs: Uint8Array;
  /** Forma de onda (128 = silêncio), 512 amostras. */
  onda: Uint8Array;
  /** Tempo em segundos (avança sempre). */
  t: number;
  /** Cópia do quadro anterior (para realimentação). */
  anterior: HTMLCanvasElement;
  /** Memória da visualização (picos, partículas...). */
  mem: Record<string, unknown>;
}

export interface Visualizacao {
  nome: string;
  desenhar: (q: Quadro) => void;
}

// ------------------------------------------------------------------ ajudas

function media(f: Uint8Array, de: number, ate: number) {
  let s = 0;
  for (let i = de; i < ate; i++) s += f[i];
  return s / ((ate - de) * 255);
}

const grave = (q: Quadro) => media(q.freqs, 1, 10);
const medio = (q: Quadro) => media(q.freqs, 10, 60);
const agudo = (q: Quadro) => media(q.freqs, 60, 180);

/** Redesenha o quadro anterior girado, ampliado e mais escuro (rastro). */
function realimentar(q: Quadro, escala: number, giro: number, alfa: number, dx = 0, dy = 0) {
  const { g, W, H, anterior } = q;
  g.save();
  g.globalAlpha = alfa;
  g.translate(W / 2 + dx, H / 2 + dy);
  g.rotate(giro);
  g.scale(escala, escala);
  g.drawImage(anterior, -W / 2, -H / 2, W, H);
  g.restore();
  g.globalAlpha = 1;
}

function escurecer(q: Quadro, cor: string) {
  q.g.fillStyle = cor;
  q.g.fillRect(0, 0, q.W, q.H);
}

function linhaDaOnda(q: Quadro, cx: number, cy: number, larg: number, alt: number) {
  const { g, onda } = q;
  g.beginPath();
  for (let i = 0; i < onda.length; i += 2) {
    const x = cx - larg / 2 + (i / (onda.length - 1)) * larg;
    const y = cy + ((onda[i] - 128) / 128) * alt;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.stroke();
}

// ------------------------------------------------------------------ visualizações

/** Ambiência: nuvens amarelas (plasma em baixa resolução, ampliado e borrado) cortadas por raios na batida. */
const tempestade: Visualizacao = {
  nome: "Ambiência: Tempestade",
  desenhar(q) {
    const { g, W, H, t, mem } = q;
    const PW = 96;
    const PH = 56;
    let tela = mem.tela as HTMLCanvasElement | undefined;
    if (!tela) {
      tela = document.createElement("canvas");
      tela.width = PW;
      tela.height = PH;
      mem.tela = tela;
    }
    const tg = tela.getContext("2d");
    if (!tg) return;
    const img = (mem.img as ImageData | undefined) ?? (mem.img = tg.createImageData(PW, PH));
    const gr = grave(q);
    const md = medio(q);
    const d = img.data;
    const tt = t * (0.6 + md * 1.5);
    for (let y = 0; y < PH; y++) {
      for (let x = 0; x < PW; x++) {
        const dx = x - PW / 2;
        const dy = y - PH / 2;
        let v =
          Math.sin(x * 0.09 + tt) +
          Math.sin(y * 0.13 - tt * 1.2) +
          Math.sin((x + y) * 0.06 + tt * 0.7) +
          Math.sin(Math.sqrt(dx * dx + dy * dy) * 0.16 - tt * 1.4);
        v = (v + 4) / 8; // 0..1
        v = Math.min(1, Math.max(0, v * v * (1.3 + gr * 1.2)));
        const i = (y * PW + x) * 4;
        d[i] = 255 * Math.min(1, v * 1.25);
        d[i + 1] = 205 * v;
        d[i + 2] = 40 * v * v;
        d[i + 3] = 255;
      }
    }
    tg.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(tela, 0, 0, W, H);

    // raios: nascem na batida (ou de vez em quando, sem som) e somem rápido
    type Raio = { pontos: [number, number][]; vida: number };
    const raios = (mem.raios as Raio[]) ?? (mem.raios = []);
    const ultimo = (mem.ultimo as number) ?? 0;
    const batida = gr > 0.55 && t - ultimo > 0.25;
    if (batida || (Math.random() < 0.004 && t - ultimo > 1.5)) {
      mem.ultimo = t;
      const pontos: [number, number][] = [];
      let x = Math.random() * W;
      let y = 0;
      const lado = Math.random() < 0.5 ? 1 : -1;
      while (y < H) {
        pontos.push([x, y]);
        x += (Math.random() - 0.5) * 34 + lado * 6;
        y += 8 + Math.random() * 14;
      }
      pontos.push([x, H]);
      raios.push({ pontos, vida: 1 });
    }
    for (let k = raios.length - 1; k >= 0; k--) {
      const r = raios[k];
      for (const [larg, cor] of [
        [7, `rgba(255,240,170,${0.18 * r.vida})`],
        [3, `rgba(255,250,215,${0.55 * r.vida})`],
        [1.2, `rgba(255,255,255,${r.vida})`],
      ] as const) {
        g.lineWidth = larg;
        g.strokeStyle = cor;
        g.beginPath();
        r.pontos.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
      }
      r.vida -= 0.07;
      if (r.vida <= 0) raios.splice(k, 1);
    }
  },
};

const alquimia: Visualizacao = {
  nome: "Alquimia: Aleatório",
  desenhar(q) {
    const { g, W, H, t } = q;
    escurecer(q, "#000");
    realimentar(q, 1.035 + grave(q) * 0.05, 0.02 + Math.sin(t * 0.3) * 0.015, 0.93);
    // fios coloridos girando, simétricos em 6 braços
    const braços = 6;
    const e = medio(q);
    g.lineWidth = 1.5;
    for (let b = 0; b < braços; b++) {
      g.save();
      g.translate(W / 2, H / 2);
      g.rotate((b / braços) * Math.PI * 2 + t * 0.4);
      g.strokeStyle = `hsl(${(t * 60 + b * 40) % 360},100%,${55 + e * 30}%)`;
      g.beginPath();
      for (let i = 0; i < 40; i++) {
        const r = i * (2 + e * 4);
        const a = Math.sin(i * 0.25 + t * 2) * (0.6 + agudo(q) * 2);
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r * 0.5;
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
      g.restore();
    }
  },
};

const bateria: Visualizacao = {
  nome: "Bateria: Caleidoscópio",
  desenhar(q) {
    const { g, W, H, t } = q;
    escurecer(q, "#000");
    realimentar(q, 0.96, -0.04 - grave(q) * 0.08, 0.95);
    const n = 8;
    const e = grave(q);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + t * 0.7;
      const r = 20 + e * 70;
      const x = W / 2 + Math.cos(a) * r;
      const y = H / 2 + Math.sin(a) * r * 0.8;
      const tam = 3 + medio(q) * 14;
      g.fillStyle = `hsl(${(t * 90 + k * 45) % 360},100%,60%)`;
      g.beginPath();
      g.moveTo(x, y - tam);
      g.lineTo(x + tam, y);
      g.lineTo(x, y + tam);
      g.lineTo(x - tam, y);
      g.closePath();
      g.fill();
    }
  },
};

const ambienciaAgua: Visualizacao = {
  nome: "Ambiência: Água",
  desenhar(q) {
    const { g, W, H, t } = q;
    escurecer(q, "rgba(0,6,24,1)");
    realimentar(q, 1.01, 0.003, 0.9, 0, -1.5);
    const e = medio(q);
    for (let c = 0; c < 4; c++) {
      g.strokeStyle = `hsla(${190 + c * 20 + Math.sin(t) * 20},90%,${50 + e * 30}%,0.8)`;
      g.lineWidth = 2;
      g.beginPath();
      for (let x = 0; x <= W; x += 4) {
        const y = H * (0.35 + c * 0.12) + Math.sin(x * 0.03 + t * (1.2 + c * 0.3)) * (8 + e * 40) + Math.sin(x * 0.011 - t) * 10;
        if (x) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
    }
  },
};

const ambienciaBolhas: Visualizacao = {
  nome: "Ambiência: Bolhas",
  desenhar(q) {
    const { g, W, H, t } = q;
    escurecer(q, "rgba(0,0,16,0.18)");
    const gr = grave(q);
    const ag = agudo(q);
    for (let k = 0; k < 6; k++) {
      const ang = t * (1 + k * 0.17) * 0.7 + (k * Math.PI) / 3;
      const x = W / 2 + Math.cos(ang) * W * (0.12 + ag * 0.6);
      const y = H / 2 + Math.sin(ang * 1.3) * H * (0.12 + ag * 0.5);
      const r = 6 + gr * 50 * (0.6 + 0.4 * Math.sin(t * 3 + k));
      g.strokeStyle = `hsla(${(t * 50 + k * 60) % 360},90%,60%,0.85)`;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.stroke();
    }
  },
};

const barras: Visualizacao = {
  nome: "Barras e ondas: Barras",
  desenhar(q) {
    const { g, W, H, freqs } = q;
    escurecer(q, "#000");
    const n = 32;
    const picos = (q.mem.picos as number[]) ?? (q.mem.picos = new Array<number>(n).fill(0));
    const larg = W / n;
    const grad = g.createLinearGradient(0, H, 0, 0);
    grad.addColorStop(0, "#0a8f2a");
    grad.addColorStop(0.55, "#d8e020");
    grad.addColorStop(1, "#ff3b1f");
    for (let i = 0; i < n; i++) {
      const bin = Math.floor(Math.pow(i / n, 1.7) * 150) + 1;
      const h = (freqs[bin] / 255) * H * 0.92;
      picos[i] = Math.max(h, picos[i] - 1.2);
      g.fillStyle = grad;
      g.fillRect(i * larg + 1, H - h, larg - 2, h);
      g.fillStyle = "#cfe8ff";
      g.fillRect(i * larg + 1, H - picos[i] - 3, larg - 2, 2);
    }
  },
};

const onda: Visualizacao = {
  nome: "Barras e ondas: Onda",
  desenhar(q) {
    const { g, W, H, t } = q;
    escurecer(q, "rgba(0,0,0,0.28)");
    g.lineWidth = 2;
    g.strokeStyle = `hsl(${(t * 40) % 360},100%,60%)`;
    linhaDaOnda(q, W / 2, H / 2, W, H * 0.42);
  },
};

const escopo: Visualizacao = {
  nome: "Barras e ondas: Escopo",
  desenhar(q) {
    const { g, W, H, onda: o } = q;
    escurecer(q, "rgba(0,12,0,0.35)");
    g.fillStyle = "#3dff6a";
    for (let i = 0; i < o.length - 32; i += 2) {
      const x = W / 2 + ((o[i] - 128) / 128) * W * 0.45;
      const y = H / 2 + ((o[i + 32] - 128) / 128) * H * 0.45;
      g.fillRect(x, y, 2, 2);
    }
  },
};

const picosFogo: Visualizacao = {
  nome: "Picos: Fogo",
  desenhar(q) {
    const { g, W, H, freqs, t } = q;
    escurecer(q, "#000");
    realimentar(q, 1.02, 0, 0.8, 0, -2);
    const n = 64;
    g.save();
    g.translate(W / 2, H / 2);
    for (let i = 0; i < n; i++) {
      const v = freqs[Math.floor((i % (n / 2)) * 4) + 2] / 255;
      const a = (i / n) * Math.PI * 2 + t * 0.2;
      const r0 = 18;
      const r1 = r0 + v * Math.min(W, H) * 0.45;
      g.strokeStyle = `hsl(${10 + v * 50},100%,${40 + v * 30}%)`;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      g.stroke();
    }
    g.restore();
  },
};

const plenoptico: Visualizacao = {
  nome: "Plenóptico: Redemoinho",
  desenhar(q) {
    const { g, W, H, t } = q;
    escurecer(q, "#000");
    realimentar(q, 1.05, 0.06 + medio(q) * 0.1, 0.94);
    g.lineWidth = 2.5;
    g.strokeStyle = `hsl(${(t * 120) % 360},100%,60%)`;
    g.save();
    g.translate(W / 2, H / 2);
    g.rotate(t);
    linhaDaOnda({ ...q, g }, 0, 0, W * 0.5, H * 0.35);
    g.restore();
  },
};

const coresMusicais: Visualizacao = {
  nome: "Cores musicais: Cor",
  desenhar(q) {
    const { g, W, H, t } = q;
    const gr = grave(q);
    const md = medio(q);
    const ag = agudo(q);
    const fundo = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
    fundo.addColorStop(0, `hsl(${(t * 20 + ag * 200) % 360},90%,${20 + gr * 50}%)`);
    fundo.addColorStop(0.5, `hsl(${(t * 20 + 120 + md * 200) % 360},80%,${10 + md * 40}%)`);
    fundo.addColorStop(1, "#000");
    g.fillStyle = fundo;
    g.fillRect(0, 0, W, H);
  },
};

export const VISUALIZACOES: Visualizacao[] = [
  tempestade,
  alquimia,
  bateria,
  ambienciaAgua,
  ambienciaBolhas,
  barras,
  onda,
  escopo,
  picosFogo,
  plenoptico,
  coresMusicais,
];
