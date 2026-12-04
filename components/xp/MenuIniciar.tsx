"use client";

import type { RefObject } from "react";
import type { JanelaId } from "./estado";
import { IconeComputador, IconeDesligar, IconeDocumentos, IconeIE, IconeLixeira, IconeMediaPlayer, IconeSair, IconeUsuario } from "./Icones";

interface Props {
  menuRef: RefObject<HTMLDivElement | null>;
  abrir: (id: JanelaId) => void;
  fazerLogoff: () => void;
  desligar: () => void;
}

export default function MenuIniciar({ menuRef, abrir, fazerLogoff, desligar }: Props) {
  return (
    <div ref={menuRef} className="xp-menu-iniciar" role="menu" aria-label="Menu Iniciar">
      <div className="xp-menu-topo">
        <IconeUsuario tamanho={48} />
        <strong>Usuário</strong>
      </div>

      <div className="xp-menu-colunas">
        <div className="xp-menu-programas">
          <button type="button" role="menuitem" className="xp-menu-item xp-menu-item-destaque" onClick={() => abrir("ie")}>
            <IconeIE />
            <span>
              <b>Internet</b>
              <small>Internet Explorer</small>
            </span>
          </button>
          <div className="xp-menu-separador" />
          <button type="button" role="menuitem" className="xp-menu-item" onClick={() => abrir("wmp")}>
            <IconeMediaPlayer />
            <b>Windows Media Player</b>
          </button>
          <div className="xp-menu-espaco" />
          <div className="xp-menu-separador" />
          <div className="xp-menu-todos">
            <b>Todos os programas</b>
            <span className="xp-seta" aria-hidden="true">▶</span>
          </div>
        </div>

        <div className="xp-menu-locais">
          <button type="button" role="menuitem" className="xp-menu-item" onClick={() => abrir("documentos")}>
            <IconeDocumentos tamanho={24} />
            <b>Meus Documentos</b>
          </button>
          <button type="button" role="menuitem" className="xp-menu-item" onClick={() => abrir("computador")}>
            <IconeComputador tamanho={24} />
            <b>Meu Computador</b>
          </button>
          <div className="xp-menu-separador" />
          <button type="button" role="menuitem" className="xp-menu-item" onClick={() => abrir("lixeira")}>
            <IconeLixeira tamanho={24} />
            <span>Lixeira</span>
          </button>
        </div>
      </div>

      <div className="xp-menu-rodape">
        <button type="button" role="menuitem" className="xp-rodape-botao" onClick={fazerLogoff}>
          <IconeSair />
          <span>Fazer logoff</span>
        </button>
        <button type="button" role="menuitem" className="xp-rodape-botao" onClick={desligar}>
          <IconeDesligar />
          <span>Desligar</span>
        </button>
      </div>
    </div>
  );
}
