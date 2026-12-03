// Prepara a foto do quarto para o site. Uso:
//   npm run preparar-foto -- "caminho/da/foto.png"
//
// Lê as medidas do vidro em lib/foto-quarto.json e grava em public/room/:
//   quarto.webp          a foto com o vidro do monitor recortado (transparente): o site mostra a
//                        tela por baixo da foto, então o vidro precisa estar vazado
//   quarto-reflexo.webp  só os reflexos que estavam no vidro (janela, luz), por cima da tela
//   e versões menores das duas (1024, 2048, 4096 px, só as menores que a original).
// No fim atualiza em lib/foto-quarto.json: `largura`, `altura`, `vidro` (o retângulo que envolve o
// vidro achado) e `tela` (o retângulo onde o Windows aparece, inteiro dentro do vidro, com uma
// margem escura de `margem` × largura do vidro em volta; padrão 0.012).
// Foto nova: o `vidro` (ou `tela`) que já está lá só precisa ser aproximado, é onde o script procura.
//
// O contorno do vidro é achado varrendo da moldura (clara) para dentro até a borda escura do vidro,
// linha por linha e coluna por coluna; assim reflexos claros dentro do vidro não atrapalham.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const origem = process.argv[2];
if (!origem) {
  console.error('Uso: npm run preparar-foto -- "caminho/da/foto.png"');
  process.exit(1);
}

const arquivoMedidas = new URL("../lib/foto-quarto.json", import.meta.url);
const medidas = JSON.parse(await readFile(arquivoMedidas, "utf8"));
const destino = new URL("../public/room/", import.meta.url);
await mkdir(destino, { recursive: true });
const caminho = (nome) => fileURLToPath(new URL(nome, destino));

const { data, info } = await sharp(origem).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const esc = W / medidas.base;
const luz = (x, y) => {
  const i = (y * W + x) * 3;
  return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
};

// caixa de busca: o retângulo do vidro (ou da tela) com folga, e o limiar entre moldura (clara) e vidro (escuro)
const t = medidas.vidro || medidas.tela;
const folga = Math.round(14 * esc);
const x0 = Math.max(0, Math.round(t.x * esc) - folga), x1 = Math.min(W - 1, Math.round((t.x + t.largura) * esc) + folga);
const y0 = Math.max(0, Math.round(t.y * esc) - folga), y1 = Math.min(H - 1, Math.round((t.y + t.altura) * esc) + folga);
const cx = Math.round((x0 + x1) / 2), cy = Math.round((y0 + y1) / 2);
const LIMIAR = 72;

// para cada linha, de onde a onde vai o vidro (vindo de fora); idem por coluna
const linhas = new Map(), colunas = new Map();
for (let y = y0; y <= y1; y++) {
  let a = -1, b = -1;
  for (let x = x0; x < cx; x++) if (luz(x, y) < LIMIAR) { a = x; break; }
  for (let x = x1; x > cx; x--) if (luz(x, y) < LIMIAR) { b = x; break; }
  if (a >= 0 && b >= 0) linhas.set(y, [a, b]);
}
for (let x = x0; x <= x1; x++) {
  let a = -1, b = -1;
  for (let y = y0; y < cy; y++) if (luz(x, y) < LIMIAR) { a = y; break; }
  for (let y = y1; y > cy; y--) if (luz(x, y) < LIMIAR) { b = y; break; }
  if (a >= 0 && b >= 0) colunas.set(x, [a, b]);
}

// máscara do vidro (255 = vidro); um pixel é vidro se está dentro da faixa da sua linha E da sua coluna
const vidro = Buffer.alloc(W * H);
for (let y = y0; y <= y1; y++) {
  const l = linhas.get(y);
  if (!l) continue;
  for (let x = l[0]; x <= l[1]; x++) {
    const c = colunas.get(x);
    if (c && y >= c[0] && y <= c[1]) vidro[y * W + x] = 255;
  }
}
// borda macia (1 px)
const suave = await sharp(vidro, { raw: { width: W, height: H, channels: 1 } }).blur(0.8).extractChannel(0).raw().toBuffer();

// quarto: alfa = 255 - vidro
const quarto = Buffer.alloc(W * H * 4);
// reflexo: só dentro do vidro, alfa pelo quanto o pixel é mais claro que o vidro em volta
const reflexo = Buffer.alloc(W * H * 4);
const fundoVidro = (() => {
  const v = [];
  for (let y = y0; y <= y1; y += 2) for (let x = x0; x <= x1; x += 2) if (vidro[y * W + x]) v.push(luz(x, y));
  v.sort((p, q) => p - q);
  return v.length ? v[Math.floor(v.length * 0.4)] : 50;
})();
for (let i = 0, p = 0; i < W * H; i++, p += 3) {
  const o = i * 4, m = suave[i];
  quarto[o] = data[p]; quarto[o + 1] = data[p + 1]; quarto[o + 2] = data[p + 2];
  quarto[o + 3] = 255 - m;
  if (m) {
    const l = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    const a = Math.max(0, Math.min(1, (l - fundoVidro - 8) / 130));
    reflexo[o] = data[p]; reflexo[o + 1] = data[p + 1]; reflexo[o + 2] = data[p + 2];
    reflexo[o + 3] = Math.round(a * m);
  }
}

const raw = { raw: { width: W, height: H, channels: 4 } };
const salvar = async (buf, nome, qualidade) => {
  const webp = { quality: qualidade, alphaQuality: 90, effort: 5 };
  await sharp(buf, raw).webp(webp).toFile(caminho(`${nome}.webp`));
  for (const largura of [1024, 2048, 4096].filter((w) => w < W)) {
    await sharp(buf, raw).resize({ width: largura }).webp(webp).toFile(caminho(`${nome}-${largura}.webp`));
  }
};
await salvar(quarto, "quarto", 80);
await salvar(reflexo, "quarto-reflexo", 80);

// o retângulo da tela passa a ser exatamente o do vidro recortado (em pixels da foto `base`)
let area = 0, ax = W, bx = -1, ay = H, by = -1;
for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
  if (!vidro[y * W + x]) continue;
  area++;
  if (x < ax) ax = x; if (x > bx) bx = x; if (y < ay) ay = y; if (y > by) by = y;
}
if (area < 0.3 * (x1 - x0) * (y1 - y0)) {
  console.error("O vidro achado é pequeno demais: confira tela em lib/foto-quarto.json (posição aproximada do vidro).");
  process.exit(1);
}
// vidro = o retângulo que envolve o vidro inteiro (onde o script procura da próxima vez)
const emBase = (x, y, w, h) => ({ x: Math.round(x / esc), y: Math.round(y / esc), largura: Math.round(w / esc), altura: Math.round(h / esc) });
medidas.vidro = emBase(ax, ay, bx - ax + 1, by - ay + 1);

// tela = onde o Windows aparece: o maior retângulo que cabe INTEIRO dentro do vidro (o vidro é abaulado
// e tem cantos redondos, então os cantos do retângulo de fora ficam atrás da moldura), menos uma margem
// escura, como num monitor CRT de verdade, em que a imagem não encosta na borda do vidro
const topo = [], base = [];
for (let x = ax; x <= bx; x++) {
  let a = -1, b = -1;
  for (let y = ay; y <= by; y++) if (vidro[y * W + x]) { if (a < 0) a = y; b = y; }
  topo.push(a < 0 ? Infinity : a);
  base.push(b < 0 ? -Infinity : b);
}
let melhor = null;
for (let dx = 0; dx < (bx - ax) / 3; dx++) {
  let cima = -Infinity, baixo = Infinity;
  for (let i = dx; i <= bx - ax - dx; i++) { cima = Math.max(cima, topo[i]); baixo = Math.min(baixo, base[i]); }
  const a = (bx - ax - 2 * dx) * (baixo - cima);
  if (baixo > cima && (!melhor || a > melhor.a)) melhor = { a, x: ax + dx, y: cima, w: bx - ax - 2 * dx, h: baixo - cima };
}
const margem = Math.round((medidas.margem ?? 0.012) * (bx - ax));
medidas.tela = emBase(melhor.x + margem, melhor.y + margem, melhor.w - 2 * margem, melhor.h - 2 * margem);
medidas.largura = W;
medidas.altura = H;
await writeFile(arquivoMedidas, JSON.stringify(medidas, null, 2) + "\n");
console.log(`ok: ${W} × ${H}, vidro recortado com ${area} px (luz média do vidro ${Math.round(fundoVidro)})`);
console.log("vidro:", JSON.stringify(medidas.vidro));
console.log("tela: ", JSON.stringify(medidas.tela), "(confira botao e led em lib/foto-quarto.json)");
console.log("arquivos em public/room/, medidas em lib/foto-quarto.json");
