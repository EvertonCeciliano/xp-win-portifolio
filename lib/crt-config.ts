// Configuração do monitor (valores do template Nostalgia Computer, como estavam no Framer).
//
// FOTOS: por padrão as fotos do quarto vêm do CDN do Framer (framerusercontent.com).
// Para hospedar com o próprio site, rode `npm run baixar-fotos` (salva em public/room/)
// e troque FOTOS_LOCAIS para true.
export const FOTOS_LOCAIS = false;

const CDN = "https://framerusercontent.com/images/";
const FOTO_QUARTO = "U3De1zTwfNrJRGsxGyoZmE2ExE0.webp";
const FOTO_REFLEXO = "xw4hpjguEI0mWyEfmQkBn5truA.webp";

function imagem(arquivo: string, local: string) {
  if (FOTOS_LOCAIS) {
    return {
      src: `/room/${local}.webp`,
      srcSet: [1024, 2048, 4096].map((w) => `/room/${local}-${w}.webp ${w}w`).join(", ") + `, /room/${local}.webp 5504w`,
    };
  }
  const base = CDN + arquivo;
  return {
    src: base,
    srcSet: [512, 1024, 2048, 4096].map((w) => `${base}?scale-down-to=${w} ${w}w`).join(", ") + `, ${base} 5504w`,
  };
}

export const FOTOS = {
  quarto: { remoto: CDN + FOTO_QUARTO, local: "room-afternoon" },
  reflexo: { remoto: CDN + FOTO_REFLEXO, local: "room-afternoon-glass-light" },
};

// Cor da tela (Brand Color do template). Troque aqui para verde (#7DFFAF), azul (#8FD6FF) ou branco (#E8F1F2).
export const COR_DA_TELA = "#FFB648";

export const CRT_PADRAO = {
  mode: "Room",
  roomPhoto: imagem(FOTO_QUARTO, FOTOS.quarto.local),
  roomLight: imagem(FOTO_REFLEXO, FOTOS.reflexo.local),
  photoW: 5504,
  photoH: 3072,
  scrX: 1983,
  scrY: 812,
  scrW: 1545,
  scrH: 1087,
  pwrX: 3544,
  pwrY: 2069,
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
  screenGlow: 1,
  bloom: 0,
  reflection: 3,
  pixelGrid: 0,
  flicker: 10,
  vignette: 6,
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
