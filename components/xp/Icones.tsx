// Ícones da área de trabalho. Os PNG ficam em public/xp/icones e vieram do
// "Windows XP UI Kit (Community)" no Figma, em 16, 24, 32 e 48 px.
import type { JanelaId } from "./estado";

type P = { tamanho?: number };

/** Tamanhos exportados de cada ícone (o mais próximo acima do pedido é usado). */
const TAMANHOS: Record<string, number[]> = {
  computador: [16, 24, 32, 48],
  documentos: [16, 24, 32, 48],
  pasta: [16, 24, 32, 48],
  ie: [16, 32, 48],
  lixeira: [16, 32, 48],
  disco: [16, 32, 48],
  cd: [16, 32, 48],
  texto: [16, 32, 48],
  wordpad: [16, 32, 48],
  logoff: [16, 24, 32, 48],
  desligar: [16, 24, 32, 48],
  jogo: [16, 32, 48],
};

function Png({ nome, tamanho }: { nome: string; tamanho: number }) {
  const lista = TAMANHOS[nome];
  const arquivo = lista.find((t) => t >= tamanho) ?? lista[lista.length - 1];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/xp/icones/${nome}-${arquivo}.png`} width={tamanho} height={tamanho} alt="" draggable={false} className="xp-png" />
  );
}

export const IconeComputador = ({ tamanho = 32 }: P) => <Png nome="computador" tamanho={tamanho} />;
export const IconeDocumentos = ({ tamanho = 32 }: P) => <Png nome="documentos" tamanho={tamanho} />;
export const IconePasta = ({ tamanho = 32 }: P) => <Png nome="pasta" tamanho={tamanho} />;
export const IconeIE = ({ tamanho = 32 }: P) => <Png nome="ie" tamanho={tamanho} />;
export const IconeLixeira = ({ tamanho = 32 }: P) => <Png nome="lixeira" tamanho={tamanho} />;
export const IconeDisco = ({ tamanho = 32 }: P) => <Png nome="disco" tamanho={tamanho} />;
export const IconeCD = ({ tamanho = 32 }: P) => <Png nome="cd" tamanho={tamanho} />;
export const IconeTexto = ({ tamanho = 32 }: P) => <Png nome="texto" tamanho={tamanho} />;
export const IconeDocumentoTexto = ({ tamanho = 32 }: P) => <Png nome="wordpad" tamanho={tamanho} />;
export const IconeSair = ({ tamanho = 22 }: P) => <Png nome="logoff" tamanho={tamanho} />;
export const IconeDesligar = ({ tamanho = 22 }: P) => <Png nome="desligar" tamanho={tamanho} />;

/** Bandeira do botão Iniciar (20 × 16). */
export function IconeIniciar() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/xp/icones/windows-20x16.png" width={20} height={16} alt="" draggable={false} className="xp-png" />;
}

/** Avatar do menu Iniciar (o kit deixa esse espaço vazio para uma foto). */
export function IconeUsuario({ tamanho = 48 }: P) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="4" fill="#f2a23a" stroke="#fff" strokeWidth="2" />
      <circle cx="20" cy="15" r="7" fill="#fff4e0" />
      <path d="M7 36c1-8 6-12 13-12s12 4 13 12z" fill="#fff4e0" />
    </svg>
  );
}

/** Ícone "i" da página de erro do Internet Explorer. */
export function IconeAviso({ tamanho = 32 }: P) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="#2f6fd6" stroke="#174f9e" />
      <rect x="14.5" y="13" width="3" height="11" rx="1" fill="#fff" />
      <circle cx="16" cy="9" r="2" fill="#fff" />
    </svg>
  );
}

/** Windows Media Player: disco azul com o botão laranja de tocar. */
export function IconeMediaPlayer({ tamanho = 32 }: P) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true" className="xp-png">
      <defs>
        <radialGradient id="xp-wmp-ic-azul" cx="38%" cy="30%" r="80%">
          <stop offset="0" stopColor="#bfe0ff" />
          <stop offset=".45" stopColor="#3f86e0" />
          <stop offset="1" stopColor="#123d8a" />
        </radialGradient>
        <radialGradient id="xp-wmp-ic-laranja" cx="38%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ffe2a0" />
          <stop offset=".5" stopColor="#f39219" />
          <stop offset="1" stopColor="#b0480a" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="14.5" fill="url(#xp-wmp-ic-azul)" stroke="#0e2f6e" />
      <circle cx="16" cy="16" r="9.5" fill="url(#xp-wmp-ic-laranja)" stroke="#8a3a08" strokeWidth=".8" />
      <path d="M13.2 10.8v10.4l8.6-5.2z" fill="#fff" />
      <path d="M6 11a11 11 0 0 1 8-6" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Jogo (teste local): imagem do usuário, em public/xp/icones/jogo-*.png (fora do git). */
export const IconeJogo = ({ tamanho = 32 }: P) => <Png nome="jogo" tamanho={tamanho} />;

/** Ícone de cada janela (área de trabalho, barra de título e barra de tarefas). */
export function IconeJanela({ id, tamanho = 32 }: { id: JanelaId; tamanho?: number }) {
  switch (id) {
    case "computador":
      return <IconeComputador tamanho={tamanho} />;
    case "documentos":
      return <IconeDocumentos tamanho={tamanho} />;
    case "ie":
      return <IconeIE tamanho={tamanho} />;
    case "lixeira":
      return <IconeLixeira tamanho={tamanho} />;
    case "wmp":
      return <IconeMediaPlayer tamanho={tamanho} />;
    case "jogo":
      return <IconeJogo tamanho={tamanho} />;
  }
}
