// Configuração do monitor.
//
// FOTO DO QUARTO: public/room/quarto.webp (vidro recortado) e quarto-reflexo.webp (só os reflexos
// do vidro), gerados com
//   npm run preparar-foto -- "caminho/da/foto.png"
//
// Medidas em lib/foto-quarto.json, em pixels da foto de largura `base`:
//   tela  = retângulo do vidro do monitor (onde o Windows aparece)
//   botao = centro e tamanho do botão de ligar; led = centro da luz verde
// `largura` e `altura` são o tamanho real da foto (o script atualiza sozinho). Uma versão ampliada
// da MESMA foto não precisa de medidas novas; foto diferente, meça de novo.
import MEDIDAS from "./foto-quarto.json";

const LARGURA = MEDIDAS.largura;
const ALTURA = MEDIDAS.altura;

const e = (v: number) => Math.round((v * LARGURA) / MEDIDAS.base);

function imagem(nome: string) {
  return {
    src: `/room/${nome}.webp`,
    srcSet:
      [1024, 2048, 4096]
        .filter((w) => w < LARGURA)
        .map((w) => `/room/${nome}-${w}.webp ${w}w`)
        .join(", ") + `, /room/${nome}.webp ${LARGURA}w`,
  };
}

// Cor da luz da tela: o brilho que vaza no vidro e na moldura do monitor, e os botões de zoom.
// Azul claro, a luz do Windows XP. Outras: âmbar (#FFB648), verde (#7DFFAF), branco (#E8F1F2).
export const COR_DA_TELA = "#A9C8FF";

// Na vista do quarto, filtro sobre a tela para ela ficar na mesma luz da foto (menos brilho e
// saturação, um pouco quente). Para a tela "pura", troque por "".
const LUZ_DO_QUARTO = "brightness(.84) saturate(.8) sepia(.14) contrast(1.06)";

export const CRT_PADRAO = {
  mode: "Room",
  roomPhoto: imagem("quarto"),
  roomLight: imagem("quarto-reflexo"),
  // versão pequena mostrada enquanto a foto grande carrega
  roomPreview: LARGURA > 1024 ? "/room/quarto-1024.webp" : "",
  // vidro escuro em volta da imagem (a margem entre o Windows e a borda do vidro); também arredonda
  // e esfuma a borda da imagem. Tom do vidro da foto (#323024), mais escuro porque o tubo está ligado
  glassColor: "#1d1c15",
  photoW: LARGURA,
  photoH: ALTURA,
  scrX: e(MEDIDAS.tela.x),
  scrY: e(MEDIDAS.tela.y),
  scrW: e(MEDIDAS.tela.largura),
  scrH: e(MEDIDAS.tela.altura),
  pwrX: e(MEDIDAS.botao.x),
  pwrY: e(MEDIDAS.botao.y),
  pwrW: e(MEDIDAS.botao.largura),
  pwrH: e(MEDIDAS.botao.altura),
  pwrR: e(MEDIDAS.botao.raio),
  ledX: e(MEDIDAS.led.x),
  ledY: e(MEDIDAS.led.y),
  ledSize: e(MEDIDAS.led.tamanho),
  roomMatch: LUZ_DO_QUARTO,
  recess: 6, // 0 a 10: o quanto o vidro parece afundado na moldura
  screenSize: 90,
  roomView: 58,
  startView: "Close",
  zoomButtons: true,
  introZoom: true,
  introDelay: 1.2,
  introLength: 2.4,
  zoomFill: "rgba(2, 11, 20, 0.72)",
  roomFrom: 1000,
  layoutWidth: 1120,
  curve: 3,
  scanlines: 4,
  glow: 6,
  screenGlow: 2,
  bloom: 0,
  reflection: 5,
  pixelGrid: 0,
  flicker: 10,
  vignette: 8,
  fringe: false,
  bezel: 30,
  bezelPhone: 12,
  bezelColor: "#121215",
  screenColor: COR_DA_TELA,
  matchColours: false,
  lineColor: "rgba(255, 182, 72, 0.28)",
  tintColor: "rgba(255, 182, 72, 0.1)",
  warmUp: true,
  settle: true,
  powerButton: true,
  ledOn: "#5DFF9B",
  ledStandby: "#FFAB3D",
  wakeText: "Aperte qualquer tecla ou o botão de ligar",
  showInEditor: false,
};
