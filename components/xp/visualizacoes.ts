// Visualizações do Windows Media Player 9 (Windows XP), refeitas em canvas 2D.
//
// A lista de visualizações e o nome de cada preset vêm do Windows Media Player Visualization Wiki
// (wmpvis.fandom.com): Alquimia, Ambiência, Barras e ondas, Bateria, Partícula, Picos e Plenóptico.
// As originais são DLLs do Windows (não rodam no navegador e não são nossas), então nada delas é
// usado aqui: cada preset foi recriado pelo tipo de efeito que o wiki documenta.
//
// A família Ambiência (Alquimia, Ambiência, Bateria) e o Plenóptico usam o mesmo truque do original:
// realimentação. O quadro anterior é redesenhado deslocado (zoom, giro, redemoinho, ondas, blocos...)
// e um pouco mais apagado, e por cima entra a "tinta" nova (a onda do som, círculos, raios, bordas).
// O deslocamento é uma tabela calculada de tempos em tempos (por pixel, com interpolação bilinear),
// como nos plug-ins de software da época.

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
  /** Cópia do quadro anterior (para os efeitos que não usam o motor de realimentação). */
  anterior: HTMLCanvasElement;
  /** Memória da visualização (motor, picos, partículas...). */
  mem: Record<string, unknown>;
}

export interface Visualizacao {
  familia: string;
  preset: string;
  /** Como o WMP mostra embaixo da tela: "Bateria : Aleatório". */
  nome: string;
  desenhar: (q: Quadro) => void;
}

// ------------------------------------------------------------------ som

function media(f: Uint8Array, de: number, ate: number) {
  let s = 0;
  for (let i = de; i < ate; i++) s += f[i];
  return s / ((ate - de) * 255);
}
const grave = (q: Quadro) => media(q.freqs, 1, 6);
const medio = (q: Quadro) => media(q.freqs, 6, 40);
const agudo = (q: Quadro) => media(q.freqs, 40, 140);

/** Volume pela forma de onda (0–1). */
function volume(q: Quadro) {
  let s = 0;
  const o = q.onda;
  for (let i = 0; i < o.length; i += 4) {
    const v = (o[i] - 128) / 128;
    s += v * v;
  }
  return Math.min(1, Math.sqrt(s / (o.length / 4)) * 2.6);
}

/** Valor da onda (−1 a 1) na posição u (0–1). */
const ondaEm = (q: Quadro, u: number) => (q.onda[Math.min(q.onda.length - 1, Math.max(0, Math.round(u * (q.onda.length - 1))))] - 128) / 128;

/** Espectro (0–1) na posição u (0–1), com escala quase logarítmica (mais graves à esquerda). */
function espectroEm(q: Quadro, u: number) {
  const bin = 1 + Math.pow(Math.min(1, Math.max(0, u)), 1.7) * 150;
  const i = Math.floor(bin);
  const k = bin - i;
  return (q.freqs[i] * (1 - k) + q.freqs[i + 1] * k) / 255;
}

// ------------------------------------------------------------------ cores

type Cor = [number, number, number];
const PRETO: Cor = [0, 0, 0];
const BRANCO: Cor = [255, 255, 255];
const hex = (h: string): Cor => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const paleta = (...hs: string[]) => hs.map(hex);

function misturar(a: Cor, b: Cor, f: number): Cor {
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** Cor na posição contínua `pos` da paleta (passa suave de uma cor para a próxima, em ciclo). */
function corNaPaleta(p: Cor[], pos: number): Cor {
  const n = p.length;
  const f = ((pos % n) + n) % n;
  const i = Math.floor(f);
  const k = (1 - Math.cos((f - i) * Math.PI)) / 2;
  return misturar(p[i], p[(i + 1) % n], k);
}

/** Gira o matiz (a mesma conta do filtro hue-rotate do CSS). */
function girarMatiz(c: Cor, graus: number): Cor {
  const a = (graus * Math.PI) / 180;
  const co = Math.cos(a);
  const si = Math.sin(a);
  const [r, g, b] = c;
  const lim = (v: number) => Math.max(0, Math.min(255, v));
  return [
    lim(r * (0.213 + co * 0.787 - si * 0.213) + g * (0.715 - co * 0.715 - si * 0.715) + b * (0.072 - co * 0.072 + si * 0.928)),
    lim(r * (0.213 - co * 0.213 + si * 0.143) + g * (0.715 + co * 0.285 + si * 0.14) + b * (0.072 - co * 0.072 - si * 0.283)),
    lim(r * (0.213 - co * 0.213 - si * 0.787) + g * (0.715 - co * 0.715 + si * 0.715) + b * (0.072 + co * 0.928 + si * 0.072)),
  ];
}

// ------------------------------------------------------------------ motor de realimentação

/** O que o deslocamento e as tintas sabem do momento (valores suavizados). */
interface Estado {
  t: number;
  /** Grave, médio, agudo e volume (0–1). */
  g: number;
  m: number;
  a: number;
  vol: number;
  /** Batida neste quadro. */
  batida: boolean;
  /** −1 ou 1: alguns presets da Ambiência mudam de lado quando o som fica alto. */
  lado: number;
}

interface Saida {
  x: number;
  y: number;
}
/** Para cada ponto (x, y) da tela, de onde vem o pixel do quadro anterior. Coordenadas: y de −1 a 1. */
type Mapa = (x: number, y: number, s: Saida) => void;
type Desvio = (e: Estado) => Mapa;

/** Quanto da resolução do canvas o motor usa (os originais eram borrados mesmo). */
const ESCALA_MOTOR = 0.56;

class Motor {
  readonly w: number;
  readonly h: number;
  readonly cx: number;
  readonly cy: number;
  /** Meia altura: 1 unidade de coordenada em pixels. */
  readonly u: number;
  /** Meia largura em coordenadas (proporção da tela). */
  readonly asp: number;
  private readonly n: number;
  private readonly tela: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private A: ImageData;
  private B: ImageData;
  private readonly idx: Int32Array;
  private readonly fx: Uint16Array;
  private readonly fy: Uint16Array;
  private readonly saida: Saida = { x: 0, y: 0 };

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.n = w * h;
    this.cx = w / 2;
    this.cy = h / 2;
    this.u = h / 2;
    this.asp = w / h;
    this.tela = document.createElement("canvas");
    this.tela.width = w;
    this.tela.height = h;
    this.ctx = this.tela.getContext("2d") as CanvasRenderingContext2D;
    this.A = this.ctx.createImageData(w, h);
    this.B = this.ctx.createImageData(w, h);
    for (let o = 3; o < this.n * 4; o += 4) {
      this.A.data[o] = 255;
      this.B.data[o] = 255;
    }
    this.idx = new Int32Array(this.n);
    this.fx = new Uint16Array(this.n);
    this.fy = new Uint16Array(this.n);
  }

  /** Recalcula a tabela de deslocamento. */
  mapear(d: Desvio, e: Estado) {
    const mapa = d(e);
    const { w, h, cx, cy, u, idx, fx, fy, saida } = this;
    let p = 0;
    for (let j = 0; j < h; j++) {
      const y = (j + 0.5 - cy) / u;
      for (let i = 0; i < w; i++, p++) {
        mapa((i + 0.5 - cx) / u, y, saida);
        const sx = cx + saida.x * u - 0.5;
        const sy = cy + saida.y * u - 0.5;
        if (!(sx >= 0 && sy >= 0 && sx <= w - 1 && sy <= h - 1)) {
          idx[p] = -1;
          continue;
        }
        let ix = sx | 0;
        let iy = sy | 0;
        let ax = sx - ix;
        let ay = sy - iy;
        if (ix >= w - 1) {
          ix = w - 2;
          ax = 1;
        }
        if (iy >= h - 1) {
          iy = h - 2;
          ay = 1;
        }
        idx[p] = iy * w + ix;
        fx[p] = (ax * 256) | 0;
        fy[p] = (ay * 256) | 0;
      }
    }
  }

  /** Redesenha o quadro anterior deslocado; `reter` (0–256) é quanto sobra da cor, indo para `fundo`. */
  deslocar(reter: number, fundo: Cor) {
    const s = this.A.data;
    const d = this.B.data;
    const { idx, fx, fy, n } = this;
    const w4 = this.w * 4;
    const fr = fundo[0] | 0;
    const fg = fundo[1] | 0;
    const fb = fundo[2] | 0;
    const k = reter | 0;
    for (let p = 0, o = 0; p < n; p++, o += 4) {
      const id = idx[p];
      if (id < 0) {
        d[o] = fr;
        d[o + 1] = fg;
        d[o + 2] = fb;
        continue;
      }
      const i = id << 2;
      const j = i + w4;
      const a = fx[p];
      const b = fy[p];
      const ia = 256 - a;
      const ib = 256 - b;
      const w00 = ia * ib;
      const w10 = a * ib;
      const w01 = ia * b;
      const w11 = a * b;
      const r = (s[i] * w00 + s[i + 4] * w10 + s[j] * w01 + s[j + 4] * w11) >> 16;
      const g = (s[i + 1] * w00 + s[i + 5] * w10 + s[j + 1] * w01 + s[j + 5] * w11) >> 16;
      const bb = (s[i + 2] * w00 + s[i + 6] * w10 + s[j + 2] * w01 + s[j + 6] * w11) >> 16;
      d[o] = fr + (((r - fr) * k) >> 8);
      d[o + 1] = fg + (((g - fg) * k) >> 8);
      d[o + 2] = fb + (((bb - fb) * k) >> 8);
    }
    const tmp = this.A;
    this.A = this.B;
    this.B = tmp;
  }

  encher(c: Cor) {
    const d = this.A.data;
    for (let o = 0; o < d.length; o += 4) {
      d[o] = c[0];
      d[o + 1] = c[1];
      d[o + 2] = c[2];
    }
  }

  /** Coordenada → pixel. */
  X(x: number) {
    return this.cx + x * this.u;
  }
  Y(y: number) {
    return this.cy + y * this.u;
  }

  /** Mistura a cor num pixel (alfa 0–1); `somar` soma a luz em vez de cobrir. */
  pixel(xi: number, yi: number, c: Cor, a: number, somar = false) {
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return;
    const d = this.A.data;
    const o = (yi * this.w + xi) * 4;
    if (somar) {
      d[o] += c[0] * a;
      d[o + 1] += c[1] * a;
      d[o + 2] += c[2] * a;
    } else {
      d[o] += (c[0] - d[o]) * a;
      d[o + 1] += (c[1] - d[o + 1]) * a;
      d[o + 2] += (c[2] - d[o + 2]) * a;
    }
  }

  /** Pincel redondo e macio (raio em pixels do motor). */
  ponto(x: number, y: number, c: Cor, a: number, raio = 1, somar = false) {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (raio <= 0) {
      this.pixel(xi, yi, c, a, somar);
      return;
    }
    const r = Math.ceil(raio);
    const r2 = (raio + 0.8) * (raio + 0.8);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const q = 1 - (dx * dx + dy * dy) / r2;
        if (q > 0) this.pixel(xi + dx, yi + dy, c, a * Math.min(1, q * 1.6), somar);
      }
    }
  }

  linha(x0: number, y0: number, x1: number, y1: number, c: Cor, a: number, raio = 1, somar = false) {
    const passo = raio > 0 ? Math.max(0.6, raio * 0.75) : 0.7;
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / passo));
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      this.ponto(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, c, a, raio, somar);
    }
  }

  /** Disco cheio de borda macia (coordenadas normais). */
  disco(x: number, y: number, raio: number, c: Cor, a: number) {
    const px = this.X(x);
    const py = this.Y(y);
    const r = raio * this.u;
    const x0 = Math.max(0, Math.floor(px - r - 1));
    const x1 = Math.min(this.w - 1, Math.ceil(px + r + 1));
    const y0 = Math.max(0, Math.floor(py - r - 1));
    const y1 = Math.min(this.h - 1, Math.ceil(py + r + 1));
    for (let yi = y0; yi <= y1; yi++) {
      for (let xi = x0; xi <= x1; xi++) {
        const dd = Math.hypot(xi - px, yi - py);
        const q = Math.min(1, Math.max(0, (r - dd) / Math.max(1.5, r * 0.35)));
        if (q > 0) this.pixel(xi, yi, c, a * q);
      }
    }
  }

  /** Faixa colorida na borda (que o deslocamento puxa para dentro ou empurra para fora). */
  borda(esp: number, c: Cor, a: number) {
    const { w, h } = this;
    for (let yi = 0; yi < h; yi++) {
      const dentro = yi >= esp && yi < h - esp;
      for (let xi = 0; xi < w; xi++) {
        if (dentro && xi >= esp && xi < w - esp) {
          xi = w - esp - 1;
          continue;
        }
        this.pixel(xi, yi, c, a);
      }
    }
  }

  apresentar(g: CanvasRenderingContext2D, W: number, H: number) {
    this.ctx.putImageData(this.A, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.tela, 0, 0, W, H);
  }
}

// ------------------------------------------------------------------ deslocamentos (CurrentShift)

const polar = (x: number, y: number) => [Math.hypot(x, y), Math.atan2(y, x)] as const;
function dePolar(s: Saida, r: number, th: number) {
  s.x = r * Math.cos(th);
  s.y = r * Math.sin(th);
}

/** Vários deslocamentos em sequência. */
function compor(...ds: Desvio[]): Desvio {
  return (e) => {
    const ms = ds.map((d) => d(e));
    const tmp: Saida = { x: 0, y: 0 };
    return (x, y, s) => {
      let px = x;
      let py = y;
      for (const m of ms) {
        m(px, py, tmp);
        px = tmp.x;
        py = tmp.y;
      }
      s.x = px;
      s.y = py;
    };
  };
}

const D = {
  /** k < 1 abre para fora (aproxima), k > 1 fecha para o centro. `pulso` acompanha o grave. */
  zoom:
    (k: number, pulso = 0): Desvio =>
    (e) => {
      const z = k - pulso * e.g;
      return (x, y, s) => {
        s.x = x * z;
        s.y = y * z;
      };
    },
  rodar:
    (a: number, pulso = 0, comLado = false): Desvio =>
    (e) => {
      const ang = (a + pulso * e.g) * (comLado ? e.lado : 1);
      const c = Math.cos(ang);
      const n = Math.sin(ang);
      return (x, y, s) => {
        s.x = x * c - y * n;
        s.y = x * n + y * c;
      };
    },
  /** Redemoinho: gira mais perto do centro. */
  redemoinho:
    (a: number, k = 1, comLado = false): Desvio =>
    (e) => {
      const ang = a * (1 + e.g * 0.6) * (comLado ? e.lado : 1);
      return (x, y, s) => {
        const [r, th] = polar(x, y);
        dePolar(s, r * k, th + ang * Math.max(0, 1 - r / 1.9));
      };
    },
  /** Túnel: o que está longe do centro corre mais para fora. */
  tunel:
    (c: number): Desvio =>
    (e) => {
      const cc = c * (1 + e.g * 0.8);
      return (x, y, s) => {
        const f = Math.max(0, 1 - cc * Math.hypot(x, y));
        s.x = x * f;
        s.y = y * f;
      };
    },
  /** Estrela: o raio pulsa conforme o ângulo. */
  explosao:
    (n: number, amp: number, k: number): Desvio =>
    (e) => {
      const fase = e.t * 0.7;
      return (x, y, s) => {
        const [r, th] = polar(x, y);
        dePolar(s, r * (k + amp * Math.sin(n * th + fase)), th);
      };
    },
  /** Caleidoscópio de anéis: anéis vizinhos giram para lados opostos. */
  aneis:
    (n: number, a: number, k = 1): Desvio =>
    () =>
    (x, y, s) => {
      const [r, th] = polar(x, y);
      dePolar(s, r * k, th + ((Math.floor(r * n) & 1) === 1 ? a : -a));
    },
  liquidificador:
    (f: number, a: number, comLado = false): Desvio =>
    (e) => {
      const fase = e.t * 1.5;
      const lado = comLado ? e.lado : 1;
      return (x, y, s) => {
        const [r, th] = polar(x, y);
        dePolar(s, r * 0.995, th + lado * a * Math.sin(r * f - fase));
      };
    },
  /** Espelho em n fatias (caleidoscópio). */
  espelho:
    (n: number, giro = 0): Desvio =>
    (e) => {
      const fatia = (Math.PI * 2) / n;
      const g0 = e.t * giro;
      return (x, y, s) => {
        const [r, th] = polar(x, y);
        let a = (((th + g0) % fatia) + fatia) % fatia;
        if (a > fatia / 2) a = fatia - a;
        dePolar(s, r, a - g0);
      };
    },
  /** Blocos: cada célula aproxima o próprio miolo. */
  blocos:
    (n: number, k: number): Desvio =>
    () => {
      const c = 2 / n;
      return (x, y, s) => {
        const bx = Math.floor((x + 50) / c);
        const by = Math.floor((y + 50) / c);
        const mx = bx * c - 50 + c / 2;
        const my = by * c - 50 + c / 2;
        s.x = mx + (x - mx) * k;
        s.y = my + (y - my) * k;
      };
    },
  /** Desliza tudo (dx > 0 para a direita, dy > 0 para baixo). */
  linear:
    (dx: number, dy: number, comLado = false): Desvio =>
    (e) => {
      const l = comLado ? e.lado : 1;
      return (x, y, s) => {
        s.x = x - dx * l;
        s.y = y - dy;
      };
    },
  /** Queda: tudo escorre para as bordas, mais rápido perto delas. */
  queda:
    (c: number): Desvio =>
    () =>
    (x, y, s) => {
      s.x = x * (1 - c * Math.abs(x));
      s.y = y * (1 - c * Math.abs(y));
    },
  tremor:
    (f: number, amp: number): Desvio =>
    (e) => {
      const fase = e.t * 3;
      return (x, y, s) => {
        s.x = x + amp * Math.sin(y * f + fase);
        s.y = y;
      };
    },
  trig:
    (f: number, amp: number): Desvio =>
    (e) => {
      const t = e.t;
      return (x, y, s) => {
        s.x = x + amp * Math.sin(y * f + t);
        s.y = y + amp * Math.cos(x * f - t * 1.1);
      };
    },
  /** Água: ondulação que corre do centro para fora. */
  agua:
    (f: number, amp: number): Desvio =>
    (e) => {
      const fase = e.t * 2.4;
      const am = amp * (1 + e.g);
      return (x, y, s) => {
        const [r, th] = polar(x, y);
        dePolar(s, r * 0.996 + am * Math.sin(r * f - fase), th);
      };
    },
  /** Bolha: lente que amplia o miolo. */
  bolha:
    (f: number): Desvio =>
    (e) => {
      const ff = f * (1 + e.g * 0.7);
      return (x, y, s) => {
        const r2 = x * x + y * y;
        const k = 1 - ff * Math.exp(-r2 * 2.2);
        s.x = x * k;
        s.y = y * k;
      };
    },
  moinho:
    (n: number, a: number): Desvio =>
    (e) => {
      const fase = e.t;
      return (x, y, s) => {
        const [r, th] = polar(x, y);
        dePolar(s, r * 0.99, th + a + a * 0.9 * Math.sin(n * th - fase));
      };
    },
  /** X marca o lugar: o fluxo corre pelas diagonais. */
  xis:
    (c: number, comLado = false): Desvio =>
    (e) => {
      const l = comLado ? e.lado : 1;
      return (x, y, s) => {
        const [r, th] = polar(x, y);
        dePolar(s, r * (1 - c * Math.abs(Math.sin(2 * th))), th + 0.01 * l);
      };
    },
  /** Ralo: gira e puxa para o centro. */
  ralo:
    (a: number, k: number): Desvio =>
    (e) => {
      const ang = a * (1 + e.g * 0.5);
      return (x, y, s) => {
        const [r, th] = polar(x, y);
        dePolar(s, r * k, th + ang * (1 + 0.35 / (r + 0.25)));
      };
    },
  coisinha:
    (amp: number): Desvio =>
    (e) => {
      const t = e.t;
      return (x, y, s) => {
        s.x = (x + amp * Math.sin(y * 5 + t * 1.7)) * 0.99;
        s.y = (y + amp * Math.sin(x * 4 - t * 1.3)) * 0.99;
      };
    },
  /** Redemoinhos naturais: o giro muda com a distância. */
  torcao:
    (a: number): Desvio =>
    (e) => {
      const fase = e.t * 0.8;
      return (x, y, s) => {
        const [r, th] = polar(x, y);
        dePolar(s, r * 0.993, th + a * Math.sin(r * 3.2 - fase));
      };
    },
  /** O mundo: dentro do globo a imagem corre de lado; fora, encolhe. */
  globo:
    (raio: number): Desvio =>
    () =>
    (x, y, s) => {
      const r = Math.hypot(x, y);
      if (r < raio) {
        const lat = Math.sqrt(Math.max(0.02, 1 - (y * y) / (raio * raio)));
        s.x = x - 0.012 / lat;
        s.y = y;
        if (Math.hypot(s.x, s.y) > raio) s.x += 2 * raio * lat * 0.98;
      } else {
        s.x = x * 1.02;
        s.y = y * 1.02;
      }
    },
};

// ------------------------------------------------------------------ tintas (PreShift / PostShift)

type Tinta = (m: Motor, q: Quadro, e: Estado, cor: Cor, mem: Record<string, unknown>) => void;

const T = {
  /** A onda do som atravessando a tela. */
  onda:
    (amp = 0.35, y0 = 0, raio = 1, alfa = 0.9, deitada = true): Tinta =>
    (m, q, _e, cor) => {
      const N = 110;
      let px = 0;
      let py = 0;
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const v = ondaEm(q, u) * amp;
        const x = deitada ? m.X(-m.asp + u * 2 * m.asp) : m.X(y0 + v);
        const y = deitada ? m.Y(y0 + v) : m.Y(-1 + u * 2);
        if (i) m.linha(px, py, x, y, cor, alfa, raio);
        px = x;
        py = y;
      }
    },
  /** Círculo cuja borda é a onda do som. */
  circulo:
    (r0 = 0.35, amp = 0.22, raio = 1, alfa = 0.9, onde?: (e: Estado) => [number, number]): Tinta =>
    (m, q, e, cor) => {
      const [cx, cy] = onde ? onde(e) : [0, 0];
      const N = 90;
      const rr = r0 * (1 + e.g * 0.35);
      let px = 0;
      let py = 0;
      for (let i = 0; i <= N; i++) {
        const th = (i / N) * Math.PI * 2;
        const v = ondaEm(q, (i % N) / N) * Math.sin(Math.PI * ((i % N) / N));
        const r = rr + v * amp;
        const x = m.X(cx + Math.cos(th) * r);
        const y = m.Y(cy + Math.sin(th) * r);
        if (i) m.linha(px, py, x, y, cor, alfa, raio);
        px = x;
        py = y;
      }
    },
  /** Radar: linhas girando a partir do centro. */
  radar:
    (n = 1, comp = 0.9, vel = 1.2, raio = 1): Tinta =>
    (m, _q, e, cor) => {
      for (let k = 0; k < n; k++) {
        const a = e.t * vel + (k * Math.PI * 2) / n;
        const len = comp * (0.4 + e.g * 0.9);
        m.linha(m.X(0), m.Y(0), m.X(Math.cos(a) * len), m.Y(Math.sin(a) * len), cor, 0.9, raio);
      }
    },
  /** Estrela: raios do centro com o comprimento de cada faixa do espectro. */
  estrela:
    (n = 16, r0 = 0.08, amp = 0.9, raio = 1, giro = 0.25): Tinta =>
    (m, q, e, cor) => {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + e.t * giro;
        const f = espectroEm(q, ((k % (n / 2)) / (n / 2)) * 0.8);
        const r1 = r0 + (0.05 + f) * amp;
        m.linha(m.X(Math.cos(a) * r0), m.Y(Math.sin(a) * r0), m.X(Math.cos(a) * r1), m.Y(Math.sin(a) * r1), cor, 0.85, raio);
      }
    },
  /** Pontos do espectro espalhados pela largura (DotPlane). */
  pontos:
    (n = 48, base = 0.75, alt = 1.3, raio = 1): Tinta =>
    (m, q, _e, cor) => {
      for (let k = 0; k < n; k++) {
        const u = k / (n - 1);
        const f = espectroEm(q, u);
        m.ponto(m.X(-m.asp * 0.95 + u * 1.9 * m.asp), m.Y(base - f * alt), cor, 0.95, raio);
      }
    },
  /** Borda colorida que o deslocamento leva para dentro. */
  bordas:
    (esp = 2, alfa = 0.8): Tinta =>
    (m, _q, e, cor) => {
      m.borda(esp, cor, alfa * (0.5 + e.vol * 0.5));
    },
  /** Espectro em pé ao longo da borda de baixo (e de cima, espelhado). */
  espectroBorda:
    (alt = 0.35): Tinta =>
    (m, q, _e, cor) => {
      const n = 60;
      for (let k = 0; k < n; k++) {
        const u = k / (n - 1);
        const f = espectroEm(q, u);
        const x = m.X(-m.asp + u * 2 * m.asp);
        m.linha(x, m.Y(1), x, m.Y(1 - f * alt), cor, 0.8, 0.6);
        m.linha(x, m.Y(-1), x, m.Y(-1 + f * alt), cor, 0.8, 0.6);
      }
    },
  /** Fogos: rabiscos que nascem na batida e andam tremendo. */
  fogos:
    (qtd = 8): Tinta =>
    (m, _q, e, cor, mem) => {
      type Faisca = { x: number; y: number; vx: number; vy: number; vida: number };
      const fs = (mem.faiscas as Faisca[]) ?? (mem.faiscas = []);
      if (e.batida || Math.random() < 0.02 + e.vol * 0.04) {
        const ox = (Math.random() - 0.5) * m.asp;
        const oy = (Math.random() - 0.5) * 0.8;
        for (let i = 0; i < qtd; i++) {
          const a = Math.random() * Math.PI * 2;
          const v = 0.01 + Math.random() * 0.025;
          fs.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1 });
        }
      }
      for (let i = fs.length - 1; i >= 0; i--) {
        const f = fs[i];
        const nx = f.x + f.vx + (Math.random() - 0.5) * 0.02;
        const ny = f.y + f.vy + (Math.random() - 0.5) * 0.02;
        m.linha(m.X(f.x), m.Y(f.y), m.X(nx), m.Y(ny), misturar(cor, BRANCO, 0.4), f.vida, 0.8);
        f.x = nx;
        f.y = ny;
        f.vida -= 0.03;
        if (f.vida <= 0 || fs.length > 220) fs.splice(i, 1);
      }
    },
  /** Galáxia: braços de pontos girando. */
  galaxia:
    (bracos = 3, n = 150): Tinta =>
    (m, q, e, cor) => {
      for (let k = 0; k < n; k++) {
        const d = k / n;
        const a = e.t * 0.7 + ((k % bracos) * Math.PI * 2) / bracos + d * 4.5;
        const r = d * (0.85 + e.g * 0.3);
        const f = espectroEm(q, d * 0.7);
        m.ponto(m.X(Math.cos(a) * r), m.Y(Math.sin(a) * r), misturar(cor, BRANCO, f * 0.6), 0.5 + f * 0.5, 0.6);
      }
    },
  /** Círculos dançando pela tela (dance of the freaky circles). */
  circulosDanca:
    (n = 4, r0 = 0.12): Tinta =>
    (m, q, e, cor, mem) => {
      for (let k = 0; k < n; k++) {
        const onde = (ee: Estado): [number, number] => [
          Math.sin(ee.t * 0.6 * (1 + k * 0.37) + k * 2.1) * 0.62 * m.asp,
          Math.cos(ee.t * 0.8 * (1 + k * 0.23) + k) * 0.55,
        ];
        T.circulo(r0, 0.12, 1, 0.9, onde)(m, q, e, girarMatiz(cor, k * 50), mem);
      }
    },
  /** Esfera clara no centro, do tamanho do grave. */
  esfera:
    (rmax = 0.35): Tinta =>
    (m, _q, e, cor) => {
      m.disco(0, 0, 0.04 + e.g * rmax, misturar(cor, BRANCO, 0.55), 0.85);
    },
  /** Flor: curva de pétalas que abre com o som. */
  flor:
    (petalas = 6, r0 = 0.3): Tinta =>
    (m, q, e, cor) => {
      const N = 160;
      let px = 0;
      let py = 0;
      for (let i = 0; i <= N; i++) {
        const th = (i / N) * Math.PI * 2;
        const r = (r0 + e.g * 0.35) * (0.35 + 0.65 * Math.abs(Math.cos((petalas / 2) * th + e.t * 0.3))) + ondaEm(q, (i % N) / N) * 0.06;
        const x = m.X(Math.cos(th) * r);
        const y = m.Y(Math.sin(th) * r);
        if (i) m.linha(px, py, x, y, cor, 0.9, 1);
        px = x;
        py = y;
      }
    },
  /** Teia: raios fixos e anéis que tremem com a onda. */
  teia:
    (n = 10): Tinta =>
    (m, q, e, cor) => {
      const g0 = e.t * 0.1;
      for (let k = 0; k < n; k++) {
        const a = g0 + (k / n) * Math.PI * 2;
        m.linha(m.X(0), m.Y(0), m.X(Math.cos(a) * 1.2), m.Y(Math.sin(a) * 1.2), cor, 0.35, 0);
      }
      for (let anel = 1; anel <= 4; anel++) {
        const r = anel * 0.2 * (1 + e.g * 0.2);
        let px = 0;
        let py = 0;
        for (let k = 0; k <= n; k++) {
          const a = g0 + ((k % n) / n) * Math.PI * 2;
          const rr = r + ondaEm(q, (k % n) / n) * 0.05;
          const x = m.X(Math.cos(a) * rr);
          const y = m.Y(Math.sin(a) * rr);
          if (k) m.linha(px, py, x, y, cor, 0.7, 0.6);
          px = x;
          py = y;
        }
      }
    },
  /** Braços em espiral feitos de fios (o Battery : Randomization do print). */
  espiral:
    (bracos = 9, cor2?: Cor): Tinta =>
    (m, _q, e, cor) => {
      const curva = 1.9 + Math.sin(e.t * 0.37) * 0.6 + e.g * 0.9;
      const R = Math.hypot(m.asp, 1) * 1.1;
      for (let b = 0; b < bracos; b++) {
        const base = (b / bracos) * Math.PI * 2 + e.t * (0.3 + e.m * 0.4);
        const fios = 2 + (b % 3);
        for (let f = 0; f < fios; f++) {
          const desvio = (f - (fios - 1) / 2) * (0.05 + e.g * 0.03);
          const alcance = R * (0.55 + ((b * 7 + f * 3) % 5) * 0.09 + e.m * 0.25);
          const c = f % 2 && cor2 ? cor2 : cor;
          let px = m.X(0);
          let py = m.Y(0);
          for (let i = 1; i <= 40; i++) {
            const s = i / 40;
            const a = base + desvio + curva * s * s;
            const x = m.X(Math.cos(a) * s * alcance);
            const y = m.Y(Math.sin(a) * s * alcance * 0.9);
            // a ponta de fora vira traço
            if (!(f && i > 14 && (i + Math.floor(e.t * 8)) % 4 === 0)) m.linha(px, py, x, y, c, 0.9, f ? 0.6 : 1);
            px = x;
            py = y;
          }
        }
      }
    },
  /** Espirógrafo (hipotrocoide) girando. */
  espirografo: (): Tinta => (m, _q, e, cor) => {
    const R = 0.55;
    const r = 0.21 + e.m * 0.08;
    const d = 0.3 + e.g * 0.25;
    const N = 220;
    let px = 0;
    let py = 0;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2 * 3 + e.t * 0.4;
      const x = (R - r) * Math.cos(th) + d * Math.cos(((R - r) / r) * th);
      const y = (R - r) * Math.sin(th) - d * Math.sin(((R - r) / r) * th);
      if (i) m.linha(px, py, m.X(x), m.Y(y), cor, 0.8, 0.8);
      px = m.X(x);
      py = m.Y(y);
    }
  },
  /** Fonte: gotas que sobem do centro de baixo e caem. */
  fonte:
    (qtd = 6): Tinta =>
    (m, _q, e, cor, mem) => {
      type Gota = { x: number; y: number; vx: number; vy: number };
      const gs = (mem.gotas as Gota[]) ?? (mem.gotas = []);
      const n = Math.round(qtd * (0.4 + e.vol * 1.6));
      for (let i = 0; i < n; i++) gs.push({ x: (Math.random() - 0.5) * 0.08, y: 0.95, vx: (Math.random() - 0.5) * 0.035, vy: -(0.04 + Math.random() * 0.035) * (0.7 + e.g) });
      for (let i = gs.length - 1; i >= 0; i--) {
        const g = gs[i];
        const nx = g.x + g.vx;
        const ny = g.y + g.vy;
        m.linha(m.X(g.x), m.Y(g.y), m.X(nx), m.Y(ny), cor, 0.8, 1);
        g.x = nx;
        g.y = ny;
        g.vy += 0.0018;
        if (g.y > 1.1 || gs.length > 400) gs.splice(i, 1);
      }
    },
  /** Chama: espectro saindo de baixo, que o deslocamento faz subir. */
  chama: (): Tinta => (m, q, _e, cor) => {
    const n = 70;
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1);
      const f = espectroEm(q, Math.abs(u - 0.5) * 1.6);
      const x = m.X(-m.asp + u * 2 * m.asp);
      m.linha(x, m.Y(1), x, m.Y(1 - f * 0.9), misturar(cor, BRANCO, f * 0.5), 0.9, 0.8);
    }
  },
  /** Círculos esfumaçados: anéis que nascem em lugares sorteados. */
  aneisFumaca:
    (qtd = 2): Tinta =>
    (m, q, e, cor, mem) => {
      const ultimo = (mem.ultimoAnel as number) ?? -9;
      if (e.batida || e.t - ultimo > 0.45) {
        mem.ultimoAnel = e.t;
        for (let i = 0; i < qtd; i++) {
          const onde: [number, number] = [(Math.random() - 0.5) * 1.6 * m.asp, (Math.random() - 0.5) * 1.4];
          T.circulo(0.06 + e.g * 0.22, 0.05, 1.6, 0.7, () => onde)(m, q, e, cor, mem);
        }
      }
    },
};

// ------------------------------------------------------------------ receitas

interface Receita {
  desvio: Desvio;
  tintas: Tinta[];
  /** Quanto da cor sobra a cada quadro (0–256). */
  reter?: number;
  /** Cor para onde tudo desbota (padrão: preto). */
  fundo?: Cor;
  paleta: Cor[];
  /** Cores da paleta percorridas por segundo. */
  vel?: number;
  /** PaletteLocked: com false, o matiz também gira com o tempo. */
  travada?: boolean;
  /** Quadros entre recálculos do deslocamento. */
  remap?: number;
  /** Ambiência: a linha fica branca quando o som estoura. */
  clarao?: boolean;
}

function medirEstado(q: Quadro, mem: Record<string, unknown>): Estado {
  const e = (mem.estado as Estado) ?? (mem.estado = { t: 0, g: 0, m: 0, a: 0, vol: 0, batida: false, lado: -1 });
  const gr = grave(q);
  e.t = q.t;
  e.g += (gr - e.g) * 0.3;
  e.m += (medio(q) - e.m) * 0.25;
  e.a += (agudo(q) - e.a) * 0.3;
  e.vol += (volume(q) - e.vol) * 0.25;
  // batida: o grave passa bem da média recente
  const mediaG = ((mem.mediaG as number) ?? gr) * 0.94 + gr * 0.06;
  mem.mediaG = mediaG;
  const ultima = (mem.ultimaBatida as number) ?? -1;
  e.batida = gr > mediaG * 1.25 + 0.04 && gr > 0.22 && q.t - ultima > 0.25;
  if (e.batida) mem.ultimaBatida = q.t;
  // lado: vira para a direita com som alto, volta com som baixo (com folga para não piscar)
  if (e.vol > 0.62) e.lado = 1;
  else if (e.vol < 0.42) e.lado = -1;
  return e;
}

function obterMotor(q: Quadro, mem: Record<string, unknown>): Motor {
  const w = Math.max(80, Math.round(q.W * ESCALA_MOTOR));
  const h = Math.max(50, Math.round(q.H * ESCALA_MOTOR));
  let m = mem.motor as Motor | undefined;
  if (!m || m.w !== w || m.h !== h) {
    m = new Motor(w, h);
    mem.motor = m;
    mem.mapaDe = null;
  }
  return m;
}

/** Um quadro de uma receita: desloca, desbota, pinta e mostra. */
function rodarReceita(q: Quadro, mem: Record<string, unknown>, r: Receita, e: Estado) {
  const m = obterMotor(q, mem);
  const n = ((mem.quadros as number) ?? 0) + 1;
  mem.quadros = n;
  if (mem.mapaDe !== r || n % (r.remap ?? 3) === 0) {
    if (mem.mapaDe !== r && r.fundo && !mem.mapaDe) m.encher(r.fundo);
    m.mapear(r.desvio, e);
    mem.mapaDe = r;
  }
  m.deslocar(r.reter ?? 242, r.fundo ?? PRETO);
  let cor = corNaPaleta(r.paleta, q.t * (r.vel ?? 0.12));
  if (!r.travada) cor = girarMatiz(cor, q.t * 9);
  if (r.clarao && e.vol > 0.7) cor = misturar(cor, BRANCO, Math.min(1, (e.vol - 0.7) * 3));
  for (const tinta of r.tintas) tinta(m, q, e, cor, mem);
  m.apresentar(q.g, q.W, q.H);
}

function viz(familia: string, preset: string, desenhar: (q: Quadro) => void): Visualizacao {
  return { familia, preset, nome: `${familia} : ${preset}`, desenhar };
}

function realimentada(familia: string, preset: string, r: Receita): Visualizacao {
  return viz(familia, preset, (q) => rodarReceita(q, q.mem, r, medirEstado(q, q.mem)));
}

/** Preset "Aleatório": troca de receita de tempos em tempos, sem limpar a tela (uma se funde na outra). */
function aleatoria(familia: string, preset: string, escolher: (anterior: Receita | null) => Receita, segundos: [number, number], primeira?: Receita): Visualizacao {
  return viz(familia, preset, (q) => {
    const mem = q.mem;
    let r = mem.receita as Receita | undefined;
    if (!r || q.t >= ((mem.trocaEm as number) ?? 0)) {
      r = !r && primeira ? primeira : escolher(r ?? null);
      mem.receita = r;
      mem.trocaEm = q.t + segundos[0] + Math.random() * (segundos[1] - segundos[0]);
    }
    rodarReceita(q, mem, r, medirEstado(q, mem));
  });
}

const sortear = <X,>(lista: X[]) => lista[Math.floor(Math.random() * lista.length)];

// ------------------------------------------------------------------ paletas

const P = {
  arcoIris: paleta("#ff3030", "#ff9a20", "#ffe030", "#40e040", "#30d0ff", "#4060ff", "#c040ff"),
  // Ambiência: azul-claro, vermelho, laranja, amarelo, verde, ciano, azul-claro, azul, magenta, rosa, roxo, pêssego, cinza
  ambiencia: paleta("#7fc4ff", "#ff4040", "#ff9030", "#ffe040", "#50e050", "#40f0f0", "#80c8ff", "#3050ff", "#ff40ff", "#ff90c0", "#9040e0", "#ffc090", "#b0b0b0"),
  fogo: paleta("#ff2000", "#ff8000", "#ffd040", "#ff5010"),
  oceano: paleta("#1060ff", "#20c0ff", "#a0f0ff", "#2080c0"),
  sepia: paleta("#704214", "#c08a4a", "#f0d8a8", "#9a6a34"),
  verde: paleta("#20ff40", "#80ff60", "#10a030", "#c0ff90"),
  rosa: paleta("#ff5aa0", "#ffd0e8", "#d02a80", "#ff90c8"),
  joias: paleta("#10d070", "#e02050", "#2050ff", "#f0c020"),
  eletrico: paleta("#40a0ff", "#ffffff", "#8040ff", "#40e0ff"),
  quimico: paleta("#80ff20", "#c020ff", "#20ffc0", "#ff20a0"),
  calmo: paleta("#3070c0", "#50a0c0", "#80c0e0", "#4050a0"),
  lavanda: paleta("#b090ff", "#90c0ff", "#e0c0ff", "#7080e0"),
  fumaca: paleta("#c0c8d0", "#7088a0", "#e8f0f8", "#506070"),
  morango: paleta("#ff2040", "#ff80a0", "#40c040", "#ff4060"),
  terra: paleta("#2060ff", "#20b040", "#40a0ff", "#e0e0ff"),
  brilho: paleta("#ffffff", "#fff080", "#ffb040", "#80c0ff"),
  algodao: paleta("#ffffff", "#ffc0e0", "#c0e0ff", "#fff0c0"),
  dente: paleta("#ffffff", "#e0ff80", "#a0ff60", "#ffffa0"),
  horizonte: paleta("#ff8020", "#a020ff", "#ff2080", "#2040ff"),
  groove: paleta("#ff8020", "#20c0b0", "#ffd040", "#d04080"),
  olho: paleta("#2080ff", "#30d080", "#80e0ff", "#205080"),
  tornado: paleta("#a0a0c0", "#6040a0", "#e0e0ff", "#404060"),
  plenoptico: paleta("#2060ff", "#20c080", "#ffd030", "#ff8020"),
};

// ------------------------------------------------------------------ Bateria (26 presets)

const B = "Bateria";
const RECEITAS_BATERIA: [string, Receita][] = [
  ["brightsphere", { desvio: compor(D.zoom(0.965, 0.03), D.rodar(0.01)), tintas: [T.esfera(0.32), T.circulo(0.28, 0.2)], paleta: P.brilho, reter: 236 }],
  ["dance of the freaky circles", { desvio: compor(D.torcao(0.05), D.zoom(0.99)), tintas: [T.circulosDanca(4)], paleta: P.arcoIris, travada: true, reter: 240 }],
  ["cominatcha", { desvio: compor(D.tunel(0.06), D.rodar(0.008)), tintas: [T.circulo(0.12, 0.12), T.onda(0.25, 0, 1)], paleta: P.fogo, travada: true }],
  ["cottonstar", { desvio: D.explosao(5, 0.035, 0.985), tintas: [T.estrela(10, 0.05, 0.8, 1.6)], paleta: P.algodao, reter: 246 }],
  ["dandelionaid", { desvio: compor(D.zoom(0.975), D.rodar(0.004)), tintas: [T.estrela(28, 0.03, 0.9, 0.5, 0.1), T.pontos(28, 0.7, 1.1, 1)], paleta: P.dente, fundo: [6, 30, 10] }],
  ["drinkdeep", { desvio: D.ralo(0.05, 1.03), tintas: [T.flor(6, 0.32)], paleta: P.oceano, travada: true, reter: 244 }],
  ["eletriarnation", { desvio: compor(D.trig(6, 0.012), D.zoom(0.99)), tintas: [T.fogos(10), T.onda(0.2, 0, 0.6, 0.6)], paleta: P.eletrico, travada: true, reter: 236 }],
  ["event horizon", { desvio: D.ralo(0.07, 1.035), tintas: [T.bordas(3), T.circulo(0.5, 0.2)], paleta: P.horizonte, travada: true, reter: 246 }],
  ["hizodge", { desvio: D.blocos(8, 0.97), tintas: [T.onda(0.4, 0, 1.4), T.pontos(32)], paleta: P.verde, travada: true, reter: 238 }],
  ["gemstonematrix", { desvio: compor(D.blocos(4, 0.985), D.aneis(5, 0.03)), tintas: [T.estrela(8, 0.1, 0.8, 1.2)], paleta: P.joias, travada: true }],
  ["sepiaswirl", { desvio: D.redemoinho(0.09, 0.985), tintas: [T.onda(0.3, 0, 1), T.circulo(0.2, 0.15, 0.8)], paleta: P.sepia, travada: true, reter: 246 }],
  ["illuminator", { desvio: compor(D.zoom(0.97), D.explosao(8, 0.02, 1)), tintas: [T.bordas(2), T.onda(0.3, 0, 1)], paleta: P.brilho, reter: 238 }],
  ["i see the truth", { desvio: compor(D.aneis(6, 0.04, 0.99)), tintas: [T.circulo(0.32, 0.18, 1.2), T.esfera(0.12)], paleta: P.olho, travada: true }],
  ["kaleidovision", { desvio: compor(D.espelho(6, 0.1), D.zoom(0.98), D.rodar(0.02)), tintas: [T.onda(0.3, 0.2, 1), T.estrela(12, 0.05, 0.6)], paleta: P.arcoIris, travada: true }],
  ["chemicalnova", { desvio: D.explosao(12, 0.05, 0.96), tintas: [T.esfera(0.2), T.estrela(20, 0.05, 0.7, 0.7)], paleta: P.quimico, travada: true, reter: 238 }],
  ["lotus", { desvio: compor(D.redemoinho(0.03, 0.985)), tintas: [T.flor(8, 0.28)], paleta: P.rosa, travada: true, reter: 244 }],
  ["green is not your enemy", { desvio: compor(D.linear(0, 0.012), D.tremor(9, 0.008)), tintas: [T.espectroBorda(0.5), T.onda(0.3, 0.3, 1)], paleta: P.verde, travada: true, fundo: [0, 24, 6] }],
  ["relatively calm", { desvio: compor(D.zoom(0.995), D.rodar(0.004)), tintas: [T.onda(0.15, 0, 1.2, 0.5)], paleta: P.calmo, travada: true, reter: 250, vel: 0.05 }],
  ["sleepyspray", { desvio: compor(D.linear(0, -0.006), D.tremor(7, 0.006)), tintas: [T.pontos(40, -0.6, -0.9, 1.4)], paleta: P.lavanda, reter: 249 }],
  ["smoke or water?", { desvio: compor(D.agua(10, 0.01), D.linear(0, -0.006)), tintas: [T.onda(0.25, 0.55, 2, 0.5)], paleta: P.fumaca, travada: true, reter: 248 }],
  ["spider's last moment...", { desvio: compor(D.rodar(0.012), D.zoom(1.012)), tintas: [T.teia(10), T.radar(1, 1.2, 0.8, 0.6)], paleta: P.fumaca, travada: true, reter: 240 }],
  ["strawberryaid", { desvio: compor(D.zoom(0.975), D.rodar(-0.01)), tintas: [T.estrela(18, 0.04, 0.9, 0.8, -0.15), T.pontos(24, 0.65, 1)], paleta: P.morango, travada: true }],
  ["the world", { desvio: D.globo(0.62), tintas: [T.circulo(0.62, 0.05, 1), T.onda(0.2, 0, 1), T.galaxia(2, 60)], paleta: P.terra, travada: true, reter: 248, remap: 9999 }],
  ["my tornado is resting", { desvio: compor(D.torcao(0.1), D.linear(0, -0.006)), tintas: [T.onda(0.25, 0, 1.2, 0.9, false)], paleta: P.tornado, reter: 244 }],
  ["back to the groove", { desvio: compor(D.redemoinho(-0.06, 1), D.tunel(0.03)), tintas: [T.bordas(2), T.circulosDanca(2, 0.1)], paleta: P.groove, travada: true }],
];

/** A cara do Battery : Randomization do print: fundo verde e espirais azuis. */
const RANDOMIZACAO_VERDE: Receita = {
  desvio: compor(D.redemoinho(0.02, 0.992)),
  tintas: [T.espiral(9, hex("#3454d6"))],
  paleta: paleta("#243ec4"),
  travada: true,
  fundo: hex("#1cc21a"),
  reter: 200,
};

// sorteio "à la Alquimia": deslocamentos e tintas misturados
const DESVIOS_SORTEIO: Desvio[] = [
  D.redemoinho(0.07, 0.98),
  D.ralo(0.05, 1.03),
  compor(D.zoom(0.97), D.rodar(0.02)),
  D.explosao(6, 0.04, 0.975),
  D.aneis(6, 0.04, 0.99),
  compor(D.espelho(6, 0.1), D.zoom(0.98)),
  D.blocos(6, 0.97),
  compor(D.agua(9, 0.012), D.zoom(0.99)),
  D.torcao(0.09),
  D.tunel(0.05),
  compor(D.trig(5, 0.015), D.zoom(0.985)),
  D.liquidificador(7, 0.08),
  D.moinho(4, 0.03),
];
const TINTAS_SORTEIO: Tinta[] = [
  T.onda(0.3, 0, 1),
  T.circulo(0.3, 0.2),
  T.radar(2, 1, 1.3),
  T.estrela(16, 0.05, 0.8),
  T.pontos(40),
  T.bordas(2),
  T.galaxia(3),
  T.flor(6, 0.3),
  T.fogos(8),
  T.circulosDanca(3),
  T.espiral(7),
];
const PALETAS_SORTEIO = Object.values(P);

function receitaSorteada(fundoColorido: boolean): Receita {
  const tintas = [sortear(TINTAS_SORTEIO)];
  if (Math.random() < 0.55) tintas.push(sortear(TINTAS_SORTEIO));
  const pal = sortear(PALETAS_SORTEIO);
  const comFundo = fundoColorido && Math.random() < 0.3;
  return {
    desvio: sortear(DESVIOS_SORTEIO),
    tintas,
    paleta: pal,
    travada: Math.random() < 0.6,
    fundo: comFundo ? misturar(sortear(pal), PRETO, 0.25) : undefined,
    reter: comFundo ? 215 : 234 + Math.floor(Math.random() * 12),
  };
}

const BATERIA: Visualizacao[] = [
  aleatoria(B, "Aleatório", () => (Math.random() < 0.5 ? sortear(RECEITAS_BATERIA)[1] : receitaSorteada(true)), [12, 20], RANDOMIZACAO_VERDE),
  ...RECEITAS_BATERIA.map(([nome, r]) => realimentada(B, nome, r)),
];

// ------------------------------------------------------------------ Alquimia (só o preset Aleatório)

const ALQUIMIA: Visualizacao[] = [aleatoria("Alquimia", "Aleatório", () => receitaSorteada(false), [7, 12])];

// ------------------------------------------------------------------ Ambiência (14 presets)

const A = "Ambiência";
const amb = (desvio: Desvio, tintas: Tinta[], extra: Partial<Receita> = {}): Receita => ({
  desvio,
  tintas,
  paleta: P.ambiencia,
  vel: 0.08,
  travada: true,
  reter: 246,
  ...extra,
});
const linhaAmb = (y0 = 0, amp = 0.3) => T.onda(amp, y0, 1.6, 0.55);
const RECEITAS_AMBIENCIA: [string, Receita][] = [
  ["Redemoinho", amb(D.redemoinho(0.07, 0.99), [linhaAmb()], { clarao: true })],
  ["Distorção", amb(D.zoom(0.985, 0.04), [linhaAmb()])],
  ["Anon", amb(compor(D.linear(0.012, 0, true), D.zoom(0.995)), [linhaAmb(0, 0.4)])],
  ["Queda", amb(D.queda(0.03), [linhaAmb()])],
  ["Água", amb(D.agua(11, 0.012), [linhaAmb()], { clarao: true })],
  ["Bolha", amb(D.bolha(0.04), [T.circulo(0.3, 0.2, 1.6, 0.55)])],
  ["Tontura", amb(compor(D.rodar(0.03, 0, true), D.linear(0.006, 0, true)), [linhaAmb()])],
  ["Moinho", amb(D.moinho(4, 0.03), [linhaAmb()], { clarao: true })],
  ["Niágara", amb(compor(D.linear(0, 0.014), D.tremor(8, 0.006)), [linhaAmb(-0.75, 0.2)], { clarao: true })],
  ["Liquidificador", amb(D.liquidificador(8, 0.06, true), [linhaAmb()])],
  ["X marca o lugar", amb(D.xis(0.035, true), [linhaAmb()], { clarao: true })],
  [
    "Ralo abaixo",
    amb(D.ralo(0.04, 1.025), [
      (m, q, e, cor, mem) => linhaAmb(e.lado > 0 ? 0.3 : -0.3, 0.22)(m, q, e, cor, mem),
      (m, q, e, cor, mem) => linhaAmb(e.lado > 0 ? -0.3 : 0.3, 0.22)(m, q, e, girarMatiz(cor, 120), mem),
    ]),
  ],
  ["Thingus", amb(D.coisinha(0.025), [linhaAmb()], { clarao: true })],
];
const AMBIENCIA: Visualizacao[] = [
  aleatoria(A, "Aleatório", () => sortear(RECEITAS_AMBIENCIA)[1], [14, 22]),
  ...RECEITAS_AMBIENCIA.map(([nome, r]) => realimentada(A, nome, r)),
];

// ------------------------------------------------------------------ Plenóptico (7 presets, "parece pintura")

const PL = "Plenóptico";
const plen = (desvio: Desvio, tintas: Tinta[], extra: Partial<Receita> = {}): Receita => ({
  desvio,
  tintas,
  paleta: P.plenoptico,
  vel: 0.1,
  travada: true,
  reter: 249,
  ...extra,
});
const RECEITAS_PLENOPTICO: [string, Receita][] = [
  ["Círculos esfumaçados", plen(compor(D.linear(0, -0.006), D.tremor(6, 0.006)), [T.aneisFumaca(2)])],
  ["Linhas esfumaçadas", plen(compor(D.linear(0, -0.008), D.tremor(5, 0.008)), [T.onda(0.25, 0.4, 1.4, 0.6), T.onda(0.2, -0.2, 1, 0.4)])],
  ["Vox", plen(D.zoom(0.985), [T.circulo(0.18, 0.45, 1.6, 0.7)])],
  ["Chama", plen(compor(D.linear(0, -0.018), D.tremor(9, 0.01)), [T.chama()], { paleta: P.fogo, reter: 240 })],
  ["Fonte", plen(D.zoom(0.998), [T.fonte(6)], { reter: 238 })],
  ["Spyro", plen(compor(D.zoom(0.99), D.rodar(0.006)), [T.espirografo()], { reter: 246 })],
];
const PLENOPTICO: Visualizacao[] = [
  aleatoria(PL, "Aleatório", () => sortear(RECEITAS_PLENOPTICO)[1], [12, 20]),
  ...RECEITAS_PLENOPTICO.map(([nome, r]) => realimentada(PL, nome, r)),
];

// ------------------------------------------------------------------ Barras e ondas (4 presets)

const BO = "Barras e ondas";

/** Barras: o espectro em barras verde-amarelas, com o pico caindo devagar. */
const barras = viz(BO, "Barras", (q) => {
  const { g, W, H, mem } = q;
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  const n = 46;
  const picos = (mem.picos as Float32Array) ?? (mem.picos = new Float32Array(n));
  const larg = W / n;
  const grad = g.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, "#5a9a18");
  grad.addColorStop(0.6, "#a8d838");
  grad.addColorStop(1, "#e4f870");
  g.fillStyle = grad;
  for (let k = 0; k < n; k++) {
    const v = Math.min(1, espectroEm(q, k / (n - 1)) * 1.1);
    const alt = v * H * 0.94;
    g.fillRect(k * larg + 1, H - alt, larg - 2, alt);
    picos[k] = Math.max(picos[k] - H * 0.005, alt);
  }
  g.fillStyle = "#f0ffb0";
  for (let k = 0; k < n; k++) if (picos[k] > 2) g.fillRect(k * larg + 1, H - picos[k] - 3, larg - 2, 2);
});

/** Névoa do oceano e Tempestade de fogo: o espectro em linhas que sobem e somem como névoa. */
function espectroQueSobe(nome: string, cores: string[], subida: number) {
  return viz(BO, nome, (q) => {
    const { g, W, H, anterior } = q;
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.86;
    g.drawImage(anterior, 0, -subida);
    g.globalAlpha = 1;
    const grad = g.createLinearGradient(0, H, 0, H * 0.2);
    cores.forEach((c, i) => grad.addColorStop(i / (cores.length - 1), c));
    g.strokeStyle = grad;
    g.lineWidth = 2;
    g.beginPath();
    const n = Math.floor(W / 3);
    for (let k = 0; k < n; k++) {
      const v = espectroEm(q, k / (n - 1));
      const x = (k / (n - 1)) * W;
      g.moveTo(x, H);
      g.lineTo(x, H - v * H * 0.85);
    }
    g.stroke();
  });
}

/** Escopo: o osciloscópio, uma linha verde-amarela. */
const escopo = viz(BO, "Escopo", (q) => {
  const { g, W, H } = q;
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "#b8e040";
  g.lineWidth = Math.max(1.5, W / 300);
  g.beginPath();
  for (let i = 0; i < 256; i++) {
    const x = (i / 255) * W;
    const y = H / 2 + ondaEm(q, i / 255) * H * 0.45;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.stroke();
});

const BARRAS_E_ONDAS: Visualizacao[] = [
  barras,
  espectroQueSobe("Névoa do oceano", ["#0a3080", "#1a80e0", "#60d0ff", "#e0ffff"], 2),
  espectroQueSobe("Tempestade de fogo", ["#801000", "#ff4000", "#ffa020", "#fff080"], 3),
  escopo,
];

// ------------------------------------------------------------------ Picos (2 presets)

const PI_ = "Picos";
/** Espectro em volta de um círculo (as duas metades espelhadas). */
function raioDoEspectro(q: Quadro, th: number) {
  const u = Math.abs(((th / (Math.PI * 2)) % 1) * 2 - 1); // 0 em cima, 1 embaixo, espelhado
  return espectroEm(q, u * 0.85);
}
const picos: Visualizacao[] = [
  viz(PI_, "Pico", (q) => {
    const { g, W, H, anterior } = q;
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.45;
    g.drawImage(anterior, 0, 0);
    g.globalAlpha = 1;
    const R = Math.min(W, H);
    const r0 = R * (0.12 + grave(q) * 0.06);
    g.strokeStyle = "#ffe23a";
    g.lineWidth = Math.max(1.2, R / 220);
    g.beginPath();
    const n = 96;
    for (let k = 0; k < n; k++) {
      const th = (k / n) * Math.PI * 2 - Math.PI / 2;
      const len = r0 + Math.min(1, raioDoEspectro(q, th + Math.PI / 2) * 1.6) * R * 0.36;
      g.moveTo(W / 2 + Math.cos(th) * r0, H / 2 + Math.sin(th) * r0);
      g.lineTo(W / 2 + Math.cos(th) * len, H / 2 + Math.sin(th) * len);
    }
    g.stroke();
  }),
  viz(PI_, "Ameba", (q) => {
    const { g, W, H, anterior } = q;
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.5;
    g.drawImage(anterior, 0, 0);
    g.globalAlpha = 1;
    const R = Math.min(W, H);
    const r0 = R * 0.12;
    g.beginPath();
    const n = 72;
    for (let k = 0; k <= n; k++) {
      const th = (k / n) * Math.PI * 2 - Math.PI / 2;
      const r = r0 + Math.min(1, raioDoEspectro(q, th + Math.PI / 2) * 1.5) * R * 0.34;
      const x = W / 2 + Math.cos(th) * r;
      const y = H / 2 + Math.sin(th) * r;
      if (k) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.closePath();
    g.fillStyle = "rgba(200,170,20,0.55)";
    g.fill();
    g.strokeStyle = "#ffe84a";
    g.lineWidth = Math.max(1.2, R / 240);
    g.stroke();
  }),
];

// ------------------------------------------------------------------ Partícula (2 presets)

const PA = "Partícula";
/** Plano de pontos em perspectiva: a fileira da frente é o espectro de agora, as de trás são o passado. */
function planoDePontos(girando: boolean) {
  return viz(PA, girando ? "Partícula giratória" : "Partícula", (q) => {
    const { g, W, H, mem } = q;
    const COL = 32;
    const LIN = 24;
    const hist = (mem.hist as Float32Array[]) ?? (mem.hist = Array.from({ length: LIN }, () => new Float32Array(COL)));
    const n = ((mem.n as number) ?? 0) + 1;
    mem.n = n;
    if (n % 2 === 0) {
      const ultima = hist.pop() as Float32Array;
      for (let c = 0; c < COL; c++) ultima[c] = espectroEm(q, c / (COL - 1));
      hist.unshift(ultima);
    }
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
    // câmera acima do plano, olhando para ele de cima e de frente
    const ang = girando ? q.t * 0.35 : 0;
    const co = Math.cos(ang);
    const si = Math.sin(ang);
    const f = H * 1.05;
    const alturaCamera = 1.25;
    const tam = Math.max(1.6, W / 240);
    for (let l = LIN - 1; l >= 0; l--) {
      for (let c = 0; c < COL; c++) {
        const x0 = (c / (COL - 1)) * 2 - 1;
        const z0 = (l / (LIN - 1)) * 2 - 1;
        const x = (x0 * co - z0 * si) * 1.15;
        const z = x0 * si + z0 * co;
        const v = hist[l][c];
        const prof = z + 2.6;
        const sx = W / 2 + (x * f) / prof;
        const sy = H * 0.16 + ((alturaCamera - v * 0.75) * f) / prof;
        // vermelho embaixo, roxo, azul e ciano no alto
        const cor = v < 0.25 ? "#e02838" : v < 0.5 ? "#a030c0" : v < 0.75 ? "#3050ff" : "#30e0ff";
        g.fillStyle = cor;
        const t2 = tam * (2.6 / prof);
        g.fillRect(sx - t2 / 2, sy - t2 / 2, t2, t2);
      }
    }
  });
}
const PARTICULA: Visualizacao[] = [planoDePontos(false), planoDePontos(true)];

// ------------------------------------------------------------------ lista (na ordem do menu do WMP 9)

export const VISUALIZACOES: Visualizacao[] = [...ALQUIMIA, ...AMBIENCIA, ...BARRAS_E_ONDAS, ...BATERIA, ...PARTICULA, ...picos, ...PLENOPTICO];

/** No WMP 9, a visualização padrão era Bateria : Aleatório. */
export const VISUALIZACAO_PADRAO = VISUALIZACOES.findIndex((v) => v.familia === B && v.preset === "Aleatório");

/** Famílias na ordem do menu, com o índice de cada preset em VISUALIZACOES. */
export const FAMILIAS: { nome: string; presets: { nome: string; indice: number }[] }[] = [];
VISUALIZACOES.forEach((v, indice) => {
  let f = FAMILIAS.find((x) => x.nome === v.familia);
  if (!f) FAMILIAS.push((f = { nome: v.familia, presets: [] }));
  f.presets.push({ nome: v.preset, indice });
});
