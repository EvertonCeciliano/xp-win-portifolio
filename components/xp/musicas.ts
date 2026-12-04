// Lista de reprodução do Windows Media Player. O arquivo fica em public/xp/musicas/.

export interface Faixa {
  id: string;
  titulo: string;
  artista: string;
  album?: string;
  /** Endereço do áudio (ou do vídeo). */
  url: string;
  /** Vídeo: aparece na tela no lugar da visualização. */
  video?: boolean;
  /** Duração conhecida antes de tocar (o player corrige pelos metadados do arquivo). */
  duracao?: number;
  /** Endereço criado no navegador para um arquivo aberto pelo usuário (liberado ao fechar). */
  local?: boolean;
}

export const FAIXAS: Faixa[] = [
  {
    id: "lamour-toujours",
    titulo: "L'Amour Toujours",
    artista: "Gigi D'Agostino",
    album: "L'Amour Toujours",
    url: "/xp/musicas/lamour-toujours.mp3",
    duracao: 242,
  },
];

export function formatarTempo(s: number) {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  return `${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}
