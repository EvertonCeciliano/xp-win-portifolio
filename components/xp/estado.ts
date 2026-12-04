// Estado das janelas da área de trabalho (useReducer em XPDesktop).

export type JanelaId = "computador" | "documentos" | "ie" | "lixeira" | "wmp" | "jogo";

export interface Janela {
  id: JanelaId;
  titulo: string;
  aberta: boolean;
  minimizada: boolean;
  maximizada: boolean;
  x: number;
  y: number;
  largura: number;
  altura: number;
  z: number;
}

export interface Estado {
  janelas: Record<JanelaId, Janela>;
  /** Ordem em que as janelas foram abertas (botões da barra de tarefas). */
  ordem: JanelaId[];
  proximoZ: number;
}

export type Acao =
  | { tipo: "abrir"; id: JanelaId }
  | { tipo: "fechar"; id: JanelaId }
  | { tipo: "minimizar"; id: JanelaId }
  | { tipo: "alternarMaximizar"; id: JanelaId }
  | { tipo: "focar"; id: JanelaId }
  | { tipo: "mover"; id: JanelaId; x: number; y: number }
  | { tipo: "alternarTarefa"; id: JanelaId }
  | { tipo: "fecharTodas" };

function janela(id: JanelaId, titulo: string, x: number, y: number, largura: number, altura: number): Janela {
  return { id, titulo, aberta: false, minimizada: false, maximizada: false, x, y, largura, altura, z: 0 };
}

export const estadoInicial: Estado = {
  janelas: {
    computador: janela("computador", "Meu Computador", 150, 40, 520, 380),
    documentos: janela("documentos", "Meus Documentos", 190, 80, 520, 380),
    ie: janela("ie", "Internet Explorer", 150, 20, 800, 600),
    lixeira: janela("lixeira", "Lixeira", 240, 120, 460, 320),
    // skin de 534 × 331 ampliado 1,6× (zoom em .wmp, xp-desktop.css)
    wmp: janela("wmp", "Windows Media Player", 132, 56, 855, 530),
    jogo: janela("jogo", "3D Pinball - Space Cadet", 230, 60, 640, 500),
  },
  ordem: [],
  proximoZ: 1,
};

/** Janela ativa: a aberta, não minimizada, com o maior z. */
export function janelaAtiva(estado: Estado): JanelaId | null {
  let ativa: Janela | null = null;
  for (const id of estado.ordem) {
    const j = estado.janelas[id];
    if (j.aberta && !j.minimizada && (!ativa || j.z > ativa.z)) ativa = j;
  }
  return ativa ? ativa.id : null;
}

function alterar(estado: Estado, id: JanelaId, mudancas: Partial<Janela>): Estado {
  return { ...estado, janelas: { ...estado.janelas, [id]: { ...estado.janelas[id], ...mudancas } } };
}

function trazerParaFrente(estado: Estado, id: JanelaId, mudancas: Partial<Janela> = {}): Estado {
  const proximo = alterar(estado, id, { ...mudancas, z: estado.proximoZ });
  return { ...proximo, proximoZ: estado.proximoZ + 1 };
}

export function reducer(estado: Estado, acao: Acao): Estado {
  switch (acao.tipo) {
    case "abrir": {
      const ordem = estado.ordem.includes(acao.id) ? estado.ordem : [...estado.ordem, acao.id];
      return trazerParaFrente({ ...estado, ordem }, acao.id, { aberta: true, minimizada: false });
    }
    case "fechar":
      return {
        ...alterar(estado, acao.id, { aberta: false, minimizada: false, maximizada: false }),
        ordem: estado.ordem.filter((id) => id !== acao.id),
      };
    case "minimizar":
      return alterar(estado, acao.id, { minimizada: true });
    case "alternarMaximizar":
      if (acao.id === "wmp") return estado; // o skin do Media Player tem tamanho fixo
      return trazerParaFrente(estado, acao.id, { maximizada: !estado.janelas[acao.id].maximizada });
    case "focar":
      if (janelaAtiva(estado) === acao.id) return estado;
      return trazerParaFrente(estado, acao.id, { minimizada: false });
    case "mover":
      return alterar(estado, acao.id, { x: acao.x, y: acao.y });
    case "alternarTarefa": {
      const j = estado.janelas[acao.id];
      if (j.minimizada) return trazerParaFrente(estado, acao.id, { minimizada: false });
      if (janelaAtiva(estado) === acao.id) return alterar(estado, acao.id, { minimizada: true });
      return trazerParaFrente(estado, acao.id);
    }
    case "fecharTodas": {
      const janelas = { ...estado.janelas };
      for (const id of estado.ordem) {
        janelas[id] = { ...janelas[id], aberta: false, minimizada: false, maximizada: false };
      }
      return { ...estado, janelas, ordem: [] };
    }
  }
}
