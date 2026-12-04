"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { IconeAviso, IconeCD, IconeDisco, IconeDocumentoTexto, IconePasta, IconeTexto } from "./Icones";

const MENU_PASTA = ["Arquivo", "Editar", "Exibir", "Favoritos", "Ferramentas", "Ajuda"];

function BarraMenu() {
  return (
    <div className="xp-barra-menu">
      {MENU_PASTA.map((item) => (
        <span key={item}>{item}</span>
      ))}
    </div>
  );
}

function Explorador({ status, children }: { status: string; children: ReactNode }) {
  return (
    <>
      <BarraMenu />
      <div className="xp-explorador">{children}</div>
      <div className="status-bar">
        <p className="status-bar-field">{status}</p>
      </div>
    </>
  );
}

function Item({ icone, nome, detalhe }: { icone: ReactNode; nome: string; detalhe?: string }) {
  return (
    <div className="xp-item" tabIndex={0}>
      {icone}
      <span>
        {nome}
        {detalhe ? <small>{detalhe}</small> : null}
      </span>
    </div>
  );
}

export function MeuComputador() {
  return (
    <Explorador status="2 objeto(s)">
      <h3 className="xp-grupo">Unidades de disco rígido</h3>
      <div className="xp-itens">
        <Item icone={<IconeDisco />} nome="Disco local (C:)" detalhe="Espaço livre: 12,4 GB" />
      </div>
      <h3 className="xp-grupo">Dispositivos com armazenamento removível</h3>
      <div className="xp-itens">
        <Item icone={<IconeCD />} nome="Unidade de CD (D:)" />
      </div>
    </Explorador>
  );
}

export function MeusDocumentos() {
  return (
    <Explorador status="5 objeto(s)">
      <div className="xp-itens">
        <Item icone={<IconePasta />} nome="Minhas imagens" />
        <Item icone={<IconePasta />} nome="Minhas músicas" />
        <Item icone={<IconeDocumentoTexto />} nome="currículo.doc" detalhe="Documento · 24 KB" />
        <Item icone={<IconeTexto />} nome="orçamento.xls" detalhe="Planilha · 18 KB" />
        <Item icone={<IconeTexto />} nome="notas.txt" detalhe="Texto · 2 KB" />
      </div>
    </Explorador>
  );
}

export function Lixeira() {
  return (
    <Explorador status="0 objeto(s)">
      <p className="xp-vazio">A Lixeira está vazia.</p>
    </Explorador>
  );
}

const SITE = "http://www.ceci.com.br";
const PASTA_SITE = "/portfolio-2002/";

/** "http://www.ceci.com.br/sobre.htm" -> "/portfolio-2002/sobre.htm"; outro endereço -> null (página de erro). */
function enderecoParaCaminho(endereco: string): string | null {
  const m = endereco.trim().match(/^(?:https?:\/\/)?(?:www\.)?ceci\.com\.br(?:\/(.*))?$/i);
  if (!m) return null;
  return PASTA_SITE + (m[1] || "index.htm");
}

/** "/portfolio-2002/index.htm" -> "http://www.ceci.com.br"; ".../sobre.htm?x" -> "http://www.ceci.com.br/sobre.htm?x" */
function caminhoParaEndereco(caminho: string, busca: string): string {
  const arquivo = caminho.slice(PASTA_SITE.length);
  if (!arquivo || (arquivo === "index.htm" && !busca)) return SITE;
  return `${SITE}/${arquivo}${busca}`;
}

function PaginaNaoEncontrada() {
  return (
    <div className="xp-ie-pagina">
      <div className="xp-ie-erro">
        <div className="xp-ie-titulo">
          <IconeAviso />
          <h1>A página não pode ser exibida</h1>
        </div>
        <p>
          A página que você está procurando não está disponível no momento. O site pode estar com problemas técnicos
          ou talvez seja necessário ajustar as configurações do navegador.
        </p>
        <hr />
        <p>Tente o seguinte:</p>
        <ul>
          <li>Clique no botão Atualizar ou tente novamente mais tarde.</li>
          <li>Se você digitou o endereço da página na barra de endereços, verifique se ele foi digitado corretamente.</li>
          <li>Clique no botão Voltar para tentar outro link.</li>
        </ul>
        <p className="xp-ie-codigo">
          HTTP 404 - Arquivo não encontrado
          <br />
          Internet Explorer
        </p>
      </div>
    </div>
  );
}

/**
 * Jogo num iframe (só para teste local). O endereço vem de NEXT_PUBLIC_GAME_URL, lido em XPDesktop;
 * sem a variável, o ícone nem aparece.
 */
export function Jogo({ url }: { url: string }) {
  return (
    <div className="xp-jogo">
      <iframe src={url} title="Vice City" allow="fullscreen; gamepad; autoplay" allowFullScreen />
    </div>
  );
}

export function InternetExplorer() {
  const [endereco, setEndereco] = useState(SITE);
  /** Caminho carregado no iframe; null mostra a página de erro do IE. */
  const [caminho, setCaminho] = useState<string | null>(PASTA_SITE + "index.htm");
  const [carregando, setCarregando] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  function ir(e: FormEvent) {
    e.preventDefault();
    const destino = enderecoParaCaminho(endereco);
    setCaminho(destino);
    if (destino) {
      setCarregando(true);
      // mesmo endereço: recarrega
      if (destino === caminho && iframeRef.current) iframeRef.current.src = destino;
    }
  }

  // Ao navegar dentro do site, a barra de endereço acompanha (mesma origem).
  function aoCarregar() {
    setCarregando(false);
    try {
      const loc = iframeRef.current?.contentWindow?.location;
      if (loc && loc.pathname.startsWith(PASTA_SITE)) setEndereco(caminhoParaEndereco(loc.pathname, loc.search));
    } catch {
      // outra origem: deixa o endereço como está
    }
  }

  return (
    <>
      <BarraMenu />
      <form className="xp-endereco" onSubmit={ir}>
        <label htmlFor="xp-ie-endereco">Endereço</label>
        <input id="xp-ie-endereco" type="text" value={endereco} onChange={(e) => setEndereco(e.target.value)} spellCheck={false} />
        <button type="submit">Ir</button>
      </form>
      {caminho ? (
        <div className="xp-ie-pagina xp-ie-site">
          <iframe ref={iframeRef} src={caminho} title="Internet Explorer - página" onLoad={aoCarregar} />
        </div>
      ) : (
        <PaginaNaoEncontrada />
      )}
      <div className="status-bar">
        <p className="status-bar-field">{caminho ? (carregando ? "Abrindo página..." : "Concluído") : "Concluído"}</p>
        <p className="status-bar-field xp-ie-zona">Internet</p>
      </div>
    </>
  );
}
