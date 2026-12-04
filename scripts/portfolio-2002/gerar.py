"""Gera public/portfolio-2002/: imagens, páginas .htm, CSS e JS.

Uso (na raiz do projeto):  python3 scripts/portfolio-2002/gerar.py

Cada página é uma cópia da mascara.htm com o título, a faixa, o botão aceso e o
conteúdo trocados (sem includes, como em 2002). Tudo é gravado em ISO-8859-1 com CRLF.
"""

from __future__ import annotations

import shutil
from pathlib import Path

from imagens import gerar_imagens

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
DESTINO = RAIZ / "public" / "portfolio-2002"
FONTE = AQUI / "fonte"

# Projetos (nome, endereço): os mesmos de fonte/js/data.js, na mesma ordem (proj0, proj1...).
# Dados tirados de https://ceci-alpha.vercel.app/
PROJETOS = [
    ("Natura Brasil", "https://natura.com.br"),
    ("RXMAQ", "https://rxmaq.com/"),
    ("TudoPraCondo", "https://tudopracondo.com/"),
    ("ceci. Techwear", "https://ceci-tech.vercel.app/"),
    ("Ana Julia Studio", "https://anajuliastudio.vercel.app"),
    ("Universal Roofing", "https://www.universalroofingsolutions.com/"),
    ("Boston Epoxy", "https://bostonepoxyinc.com/"),
    ("A+ Epoxy Floors", "https://www.aplusepoxy.com/"),
    ("ALUX", "https://aluxagencia.com/"),
    ("Medicync", "https://www.medicync.com/"),
    ("KAI Marketing", "https://kaimktgroup.com/"),
]
NOMES_PROJETOS = [n for n, _ in PROJETOS]

RESUMO = ("Desenvolvedor full stack apaixonado por interfaces, construo websites de alta performance "
          "e produtos digitais para clientes no Brasil, nos EUA e no mundo - unindo React, Next.js e "
          "TypeScript a um design com intenção.")
FRASE = "Como desenvolvedor criativo, construo experiências web sob medida, unindo precisão técnica e emoção."

EMAIL = "evertoncecilianosouza@gmail.com"
LINKEDIN = "https://www.linkedin.com/in/evertonceciliano"
GITHUB = "https://github.com/EvertonCeciliano"
INSTAGRAM = "https://www.instagram.com/everton.ceciliano"


def links_contato(sep: str) -> str:
    return sep.join([
        f'<b>E-mail:</b> <a href="mailto:{EMAIL}">{EMAIL}</a>',
        f'<b>LinkedIn:</b> <a href="{LINKEDIN}" target="_blank">linkedin.com/in/evertonceciliano</a>',
        f'<b>GitHub:</b> <a href="{GITHUB}" target="_blank">github.com/EvertonCeciliano</a>',
        f'<b>Instagram:</b> <a href="{INSTAGRAM}" target="_blank">@everton.ceciliano</a>',
    ])


def gravar(caminho: Path, texto: str):
    """ISO-8859-1 + CRLF. Dá erro se aparecer caractere fora do Latin-1 (ex.: travessão, aspas curvas)."""
    texto = texto.replace("\r\n", "\n").replace("\n", "\r\n")
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_bytes(texto.encode("iso-8859-1"))


# ------------------------------------------------------------------ menus

LATERAL = [
    ("inicio", "index.htm", "Início", 22),
    ("sobre", "sobre.htm", "Sobre Mim", 22),
    ("projetos", "projetos.htm", "Projetos", 22),
    ("inst", "institucionais.htm", "Sites Institucionais", 18),
    ("ecom", "ecommerce.htm", "E-commerce", 18),
    ("sist", "sistemas.htm", "Sistemas Web", 18),
    ("auto", "automacoes.htm", "Automações", 18),
    ("exp", "experimentos.htm", "Experimentos", 18),
    ("habilidades", "habilidades.htm", "Habilidades", 22),
    ("curriculo", "curriculo.htm", "Currículo", 22),
    ("livro", "livro.htm", "Livro de Visitas", 22),
    ("contato", "contato.htm", "Contato", 22),
]

TOPO = [
    ("index.htm", "Início"),
    ("sobre.htm", "Sobre"),
    ("projetos.htm", "Projetos"),
    ("habilidades.htm", "Habilidades"),
    ("curriculo.htm", "Currículo"),
    ("livro.htm", "Livro de Visitas"),
    ("contato.htm", "Contato"),
]


def menu_lateral(atual: str) -> str:
    linhas = []
    for nome, arquivo, rotulo, altura in LATERAL:
        sufixo = "_on" if nome == atual else ""
        linhas.append(
            f'<a href="{arquivo}" onmouseover="acender(\'{nome}\'); return mostrarStatus(\'{rotulo}\')" '
            f'onmouseout="apagar(\'{nome}\'); return liberarStatus()">'
            f'<img name="btn_{nome}" src="imagens/btn_{nome}{sufixo}.gif" width="150" height="{altura}" border="0" alt="{rotulo}"></a><br>'
        )
    return "\n".join(linhas)


def menu_topo() -> str:
    return "&nbsp;|&nbsp;\n".join(f'<a href="{a}">{r}</a>' for a, r in TOPO)


# ------------------------------------------------------------------ máscara

MASCARA = """<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">
<html>
<head>
<title>Ceci :: Everton Ceciliano - Desenvolvedor Full-Stack :: %%TITULO%%</title>
<meta http-equiv="Content-Type" content="text/html; charset=iso-8859-1">
<meta name="description" content="Homepage pessoal de Everton Ceciliano (Ceci), Desenvolvedor Full-Stack em Botucatu - SP.">
<meta name="keywords" content="Ceci, Everton Ceciliano, desenvolvedor, full-stack, portfolio, sites, Botucatu">
<meta name="author" content="Everton Ceciliano">
<meta name="generator" content="Bloco de Notas">
<link rel="stylesheet" type="text/css" href="css/estilo.css">
<script language="JavaScript" type="text/javascript" src="js/data.js"></script>
<script language="JavaScript" type="text/javascript" src="js/funcoes.js"></script>
<script language="JavaScript" type="text/javascript" src="js/rollover.js"></script>
<script language="JavaScript" type="text/javascript" src="js/banners.js"></script>
<script language="JavaScript" type="text/javascript" src="js/formulario.js"></script>
<script language="JavaScript" type="text/javascript">
<!--
// botao do menu lateral que fica aceso nesta pagina
var paginaAtual = "%%PAGINA%%";
//-->
</script>
</head>

<body bgcolor="#4A587A" background="imagens/fundo.gif" text="#000000" link="#000080" vlink="#4B2D8C" alink="#FF0000" leftmargin="0" topmargin="0" marginwidth="0" marginheight="0" onload="%%ONLOAD%%">
<a name="topo"></a>

<!-- ========== TOPO ========== -->
<table width="750" border="0" cellspacing="0" cellpadding="0" align="center">
<tr>
<td width="450" height="74" bgcolor="#000040" background="imagens/topo_fundo.gif"><a href="index.htm" onmouseover="return mostrarStatus('Página inicial')" onmouseout="return liberarStatus()"><img src="imagens/logo.gif" width="450" height="74" border="0" alt="Ceci - Everton Ceciliano"></a></td>
<td width="300" height="74" bgcolor="#000040" background="imagens/topo_fundo.gif" align="right" valign="middle" class="saudacao">
<table border="0" cellspacing="0" cellpadding="8"><tr><td align="right" class="saudacao">
<script language="JavaScript" type="text/javascript">
<!--
escreverSaudacao();
//-->
</script>
<br><a href="javascript:adicionarFavoritos()" class="naoimprimir">Adicionar aos Favoritos</a>
</td></tr></table>
</td>
</tr>
<tr>
<td colspan="2" height="20" bgcolor="#C0C0C0" background="imagens/menu_fundo.gif" align="center" class="menutopo">
%%MENUTOPO%%
</td>
</tr>
<tr><td colspan="2" height="1" bgcolor="#000040"><img src="imagens/spacer.gif" width="1" height="1" border="0" alt=""></td></tr>
</table>

<!-- ========== MEIO ========== -->
<table width="750" border="0" cellspacing="0" cellpadding="0" align="center" bgcolor="#FFFFFF">
<tr valign="top">

<!-- menu lateral -->
<td width="150" bgcolor="#D0D0D8" background="imagens/lateral_fundo.gif" class="naoimprimir">
%%MENULATERAL%%
<br>
<table width="150" border="0" cellspacing="0" cellpadding="4">
<tr><td align="center" class="lateral">
<img src="imagens/estrela.gif" width="13" height="13" border="0" alt=""> <a href="javascript:adicionarFavoritos()">Adicionar aos<br>Favoritos</a>
<br><br>
<b>Você é o visitante nº</b><br>
<script language="JavaScript" type="text/javascript">
<!--
escreverContador();
//-->
</script>
<br><font size="1" color="#555555">(contador demonstrativo:<br>conta só as suas visitas)</font>
<br><br>
<img src="imagens/selo_bloco.gif" width="88" height="31" border="0" alt="Feito no Bloco de Notas"><br><br>
<img src="imagens/selo_800.gif" width="88" height="31" border="0" alt="Melhor visualizado em 800 x 600"><br><br>
<img src="imagens/selo_html.gif" width="88" height="31" border="0" alt="HTML 4.01"><br>
</td></tr>
</table>
</td>

<!-- divisoria -->
<td width="1" bgcolor="#808080"><img src="imagens/spacer.gif" width="1" height="1" border="0" alt=""></td>

<!-- conteudo -->
<td width="599">
<table width="599" border="0" cellspacing="0" cellpadding="10">
<tr><td>
<img src="imagens/tit_%%FAIXA%%.gif" width="579" height="24" border="0" alt="%%TITULO%%"><br><br>
<!-- ===== INICIO DO CONTEUDO ===== -->
%%CONTEUDO%%
<!-- ===== FIM DO CONTEUDO ===== -->
<br>
<div align="right" class="pequeno naoimprimir"><a href="#topo">^ Voltar ao topo</a></div>
</td></tr>
</table>
</td>

</tr>
</table>

<!-- ========== RODAPE ========== -->
<table width="750" border="0" cellspacing="0" cellpadding="0" align="center" bgcolor="#C8C8D0" background="imagens/rodape_fundo.gif">
<tr><td height="1" bgcolor="#000040"><img src="imagens/spacer.gif" width="1" height="1" border="0" alt=""></td></tr>
<tr><td align="center" class="rodape">
<div class="naoimprimir">
<br>
<a href="contato.htm" onclick="return irBanner()" onmouseover="return mostrarStatus('Clique aqui!')" onmouseout="return liberarStatus()"><img name="banner" src="imagens/banner1.gif" width="468" height="60" border="0" alt="Precisa de um site? Fale comigo!"></a>
<br><br>
<table border="1" cellspacing="0" cellpadding="3" bordercolor="#808080" bgcolor="#E8E8EC">
<tr><td align="center" class="rodape">
<b>WebRing: Anel dos Webmasters do Interior</b> <font color="#666666">(fictício)</font><br>
<a href="#" onclick="return webring('anterior')">&laquo; anterior</a> |
<a href="#" onclick="return webring('aleatório')">aleatório</a> |
<a href="#" onclick="return webring('próximo')">próximo &raquo;</a>
</td></tr>
</table>
<br>
%%MENUTOPO%%
<br><br>
</div>
Copyright &copy; 2002 Everton Ceciliano (Ceci) - Botucatu - SP. Todos os direitos reservados.<br>
<font color="#555555">Melhor visualizado em 800 x 600 com Internet Explorer 5 ou superior.</font>
<br><br>
</td></tr>
</table>
<br>

</body>
</html>
"""


def montar(pagina: str, titulo: str, faixa: str, conteudo: str, onload: str = "iniciar()") -> str:
    html = MASCARA
    for chave, valor in (
        ("%%MENULATERAL%%", menu_lateral(pagina)),
        ("%%MENUTOPO%%", menu_topo()),
        ("%%TITULO%%", titulo),
        ("%%PAGINA%%", pagina),
        ("%%FAIXA%%", faixa),
        ("%%ONLOAD%%", onload),
        ("%%CONTEUDO%%", conteudo.strip("\n")),
    ):
        html = html.replace(chave, valor)
    assert "%%" not in html
    return html


SETA = '<img src="imagens/seta.gif" width="7" height="9" border="0" alt="">'
NOSCRIPT = '<noscript><p class="destaque">Ative o JavaScript do seu navegador para ver esta lista.</p></noscript>'


def caixa_titulo(titulo: str, corpo: str, largura: str = "100%") -> str:
    return f"""<table width="{largura}" border="0" cellspacing="0" cellpadding="0" class="caixa">
<tr><td class="subtitulo" height="18">&nbsp;:: {titulo}</td></tr>
<tr><td>
{corpo}
</td></tr>
</table>"""


# ------------------------------------------------------------------ páginas

def pagina_mascara() -> str:
    return montar("", "Título da Página", "mascara", """
<p>Este é o arquivo-base (<b>máscara</b>) do site. Todas as páginas são cópias dele.</p>
<p>Para criar uma página nova:</p>
<ol>
<li>copie este arquivo e renomeie (ex.: <i>novidades.htm</i>);</li>
<li>troque o texto do <b>&lt;title&gt;</b>;</li>
<li>troque a variável <b>paginaAtual</b> no &lt;head&gt; e a imagem do botão aceso no menu lateral;</li>
<li>troque a faixa de título (imagens/tit_....gif);</li>
<li>troque este texto pelo conteúdo da página.</li>
</ol>
""")


def pagina_index() -> str:
    destaque = caixa_titulo('Projeto em destaque (<span id="destaqueNumero">1 de 11</span>)', f"""<table width="100%" border="0" cellspacing="0" cellpadding="6">
<tr valign="top">
<td width="124"><a href="javascript:verDestaque()" onmouseover="return mostrarStatus('Ver detalhes do projeto')" onmouseout="return liberarStatus()"><img name="destaque" src="imagens/proj0.jpg" width="120" height="90" border="1" alt="Natura Brasil"></a></td>
<td><span class="titulo" id="destaqueNome">Natura Brasil</span><br><br>
<span id="destaqueTexto"><b>Categoria:</b> E-commerce<br><b>Tecnologias:</b> [preencher]</span><br><br>
{SETA} <a href="javascript:verDestaque()">Ver detalhes</a></td>
</tr>
<tr><td colspan="2" align="right" class="pequeno"><font color="#666666">Os destaques trocam sozinhos a cada 5 segundos.</font></td></tr>
</table>""")
    novidades = caixa_titulo("Novidades", f"""<table width="100%" border="0" cellspacing="0" cellpadding="6"><tr><td>
<img src="imagens/novo.gif" width="34" height="13" border="0" alt="Novo!"> Homepage no ar!<br><br>
<img src="imagens/novo.gif" width="34" height="13" border="0" alt="Novo!"> 11 projetos no ar!<br><br>
{SETA} Assine o <a href="livro.htm">Livro de Visitas</a><br><br>
{SETA} Veja todos os <a href="projetos.htm">projetos</a><br><br>
{SETA} Confira as <a href="habilidades.htm">habilidades</a><br><br>
{SETA} <a href="curriculo.htm">Currículo</a> para imprimir
</td></tr></table>""")
    return montar("inicio", "Página Inicial", "inicio", f"""
<p>Olá! Seja bem-vindo(a) à minha homepage pessoal. Eu sou o <b>Everton Ceciliano</b>,
mais conhecido como <b>Ceci</b>, <b>Desenvolvedor Full-Stack</b> em Botucatu - SP.</p>
<p><i>Basicamente, eu crio sites.</i> {RESUMO}</p>
<p>Aqui você encontra os meus <a href="projetos.htm">projetos</a>, as minhas
<a href="habilidades.htm">habilidades</a> e o meu <a href="curriculo.htm">currículo</a>.
Fique à vontade e não deixe de assinar o <a href="livro.htm">Livro de Visitas</a>!</p>

<table width="100%" border="0" cellspacing="0" cellpadding="0">
<tr valign="top">
<td width="370">
{destaque}
</td>
<td width="10"><img src="imagens/spacer.gif" width="10" height="1" border="0" alt=""></td>
<td>
{novidades}
</td>
</tr>
</table>
<br>
<table width="100%" border="0" cellspacing="0" cellpadding="6" class="caixabranca">
<tr><td align="center">
<img src="imagens/estrela.gif" width="13" height="13" border="0" alt="">
Gostou? <a href="javascript:adicionarFavoritos()">Adicione aos Favoritos</a> e volte sempre!
<img src="imagens/estrela.gif" width="13" height="13" border="0" alt="">
</td></tr>
</table>
""", onload="iniciar(); iniciarDestaques()")


def pagina_sobre() -> str:
    return montar("sobre", "Sobre Mim", "sobre", f"""
<table width="100%" border="0" cellspacing="0" cellpadding="0">
<tr valign="top">
<td width="114"><img src="imagens/foto.jpg" width="100" height="130" border="1" alt="Foto [preencher]"></td>
<td>
<table border="0" cellspacing="0" cellpadding="3">
<tr><td width="90"><b>Nome:</b></td><td>Everton Ceciliano</td></tr>
<tr><td><b>Apelido:</b></td><td>Ceci</td></tr>
<tr><td><b>Profissão:</b></td><td>Desenvolvedor Full-Stack</td></tr>
<tr><td><b>Cidade:</b></td><td>Botucatu - SP</td></tr>
<tr><td><b>Formação:</b></td><td>Análise e Desenvolvimento de Sistemas<br>(FATEC Botucatu)</td></tr>
<tr><td><b>Certificação:</b></td><td>AWS Cloud Practitioner</td></tr>
</table>
</td>
</tr>
</table>
<br>
<span class="titulo">Quem sou</span>
<p>{FRASE}</p>
<p>Meu nome é Everton. {RESUMO}</p>
<p>Disponível para novos projetos: <i>seu próximo site começa com um oi.</i></p>

<span class="titulo">Linha do tempo</span><br><br>
<table width="100%" border="0" cellspacing="1" cellpadding="4" bgcolor="#808080">
<tr><td width="100" class="subtitulo">Quando</td><td class="subtitulo">O quê</td></tr>
<tr bgcolor="#FFFFFF"><td>[preencher]</td><td>Análise e Desenvolvimento de Sistemas - FATEC Botucatu</td></tr>
<tr bgcolor="#F2F2F2"><td>[preencher]</td><td>Certificação AWS Cloud Practitioner</td></tr>
<tr bgcolor="#FFFFFF"><td><b>Hoje</b></td><td>Desenvolvedor Full-Stack, com 11 projetos no ar para clientes no Brasil e nos EUA</td></tr>
</table>
<br>
<p>Quer conversar? Passe na página de <a href="contato.htm">contato</a>.</p>
""")


def lista_categorias() -> str:
    itens = [(a, r) for n, a, r, h in LATERAL if h == 18]
    return "<br>\n".join(f'{SETA} <a href="{a}">{r}</a>' for a, r in itens)


def pagina_projetos() -> str:
    return montar("projetos", "Projetos", "projetos", f"""
<p>Aqui estão os projetos em que trabalhei. Clique na imagem ou em <b>Ver detalhes</b>
para abrir a janela com mais informações.</p>
<table width="100%" border="0" cellspacing="0" cellpadding="6" class="caixa">
<tr><td><b>Categorias:</b><br><br>
{lista_categorias()}
</td></tr>
</table>
<br>
<script language="JavaScript" type="text/javascript">
<!--
listarProjetos("");
//-->
</script>
{NOSCRIPT}
""")


CATEGORIAS = [
    ("inst", "institucionais.htm", "Sites Institucionais"),
    ("ecom", "ecommerce.htm", "E-commerce"),
    ("sist", "sistemas.htm", "Sistemas Web"),
    ("auto", "automacoes.htm", "Automações"),
    ("exp", "experimentos.htm", "Experimentos"),
]


def pagina_categoria(codigo: str, nome: str) -> str:
    return montar(codigo, nome, codigo, f"""
<p>Projetos da categoria <b>{nome}</b>. Clique na imagem para ver os detalhes.</p>
<script language="JavaScript" type="text/javascript">
<!--
listarProjetos("{codigo}");
//-->
</script>
{NOSCRIPT}
<p><a href="projetos.htm">&laquo; Voltar para todos os projetos</a></p>
""")


def pagina_habilidades() -> str:
    return montar("habilidades", "Habilidades", "habilidades", f"""
<p>A stack que eu domino: <b>React, Next.js e TypeScript</b> - do layout ao deploy.</p>
<table width="100%" border="0" cellspacing="0" cellpadding="8" class="caixa">
<tr><td>
<script language="JavaScript" type="text/javascript">
<!--
escreverHabilidades();
//-->
</script>
{NOSCRIPT}
</td></tr>
</table>
<p class="pequeno"><font color="#666666">27 ferramentas em 6 categorias. A base é React, Next.js e TypeScript - do layout ao deploy.</font></p>

<span class="titulo">Formação e certificações</span><br><br>
<table width="100%" border="0" cellspacing="1" cellpadding="4" bgcolor="#808080">
<tr><td class="subtitulo" width="140">Tipo</td><td class="subtitulo">Descrição</td></tr>
<tr bgcolor="#FFFFFF"><td><b>Graduação</b></td><td>Análise e Desenvolvimento de Sistemas - FATEC Botucatu</td></tr>
<tr bgcolor="#F2F2F2"><td><b>Certificação</b></td><td>AWS Cloud Practitioner</td></tr>
</table>
""")


def secao_cv(titulo: str, corpo: str) -> str:
    return f"""<table width="100%" border="0" cellspacing="0" cellpadding="3">
<tr><td class="subtitulo">&nbsp;{titulo}</td></tr>
<tr><td>
{corpo}
</td></tr>
</table>
<br>"""


def pagina_curriculo() -> str:
    projetos = "<br>\n".join(
        f"{n} - <a href=\"{l}\" target=\"_blank\">{l}</a>"
        for n, l in PROJETOS
    )
    corpo = "\n".join([
        secao_cv("Dados pessoais", """<table border="0" cellspacing="0" cellpadding="2">
<tr><td width="80"><b>Nome:</b></td><td>Everton Ceciliano</td></tr>
<tr><td><b>Cidade:</b></td><td>Botucatu - SP</td></tr>
<tr><td><b>E-mail:</b></td><td>""" + EMAIL + """</td></tr>
<tr><td><b>LinkedIn:</b></td><td>""" + LINKEDIN + """</td></tr>
<tr><td><b>GitHub:</b></td><td>""" + GITHUB + """</td></tr>
</table>"""),
        secao_cv("Objetivo", "Desenvolvedor Full-Stack."),
        secao_cv("Resumo", RESUMO),
        secao_cv("Formação", "Análise e Desenvolvimento de Sistemas - FATEC Botucatu ([preencher ano])"),
        secao_cv("Certificações", "AWS Cloud Practitioner ([preencher ano])"),
        secao_cv("Experiência profissional", "Desenvolvimento de sites institucionais, e-commerce, landing pages e marketplaces para clientes no Brasil e nos EUA (veja os projetos abaixo). [preencher: empresas e períodos]"),
        secao_cv("Habilidades", "<b>Front-end:</b> HTML, CSS, JavaScript, TypeScript, React, Next.js, Tailwind CSS, Bootstrap, Axios, TanStack Query<br><b>Back-end:</b> Node.js, Supabase, Stripe<br><b>Banco de dados:</b> MySQL, PostgreSQL, MongoDB<br><b>Mobile:</b> React Native, Expo, SwiftUI<br><b>Motion:</b> GSAP, Lenis, WebGL<br><b>DevOps:</b> Docker, Vercel, Git, GitHub, GitLab"),
        secao_cv("Projetos", projetos),
    ])
    return montar("curriculo", "Currículo", "curriculo", f"""
<table width="100%" border="0" cellspacing="0" cellpadding="4" class="caixa naoimprimir">
<tr><td>
<a href="javascript:imprimir()"><img src="imagens/impressora.gif" width="16" height="16" border="0" alt="Imprimir" align="absmiddle"></a>
<a href="javascript:imprimir()"><b>Versão para impressão</b></a>
<font color="#666666">- o menu, o banner e o rodapé não saem na impressão.</font>
</td></tr>
</table>
<br>
<div align="center"><span class="titulo">EVERTON CECILIANO</span><br>
Desenvolvedor Full-Stack - Botucatu - SP</div>
<br>
{corpo}
""")


def recado(nome: str, cidade: str, data: str, texto: str, cor: str) -> str:
    return f"""<table width="100%" border="0" cellspacing="1" cellpadding="4" bgcolor="#808080">
<tr><td bgcolor="#1A2A6C" class="subtitulo">&nbsp;{nome} - {cidade} <font color="#FFCC00">(recado fictício)</font></td>
<td bgcolor="#1A2A6C" class="subtitulo" align="right" width="80">{data}&nbsp;</td></tr>
<tr><td colspan="2" bgcolor="{cor}">{texto}</td></tr>
</table>
<br>"""


def pagina_livro() -> str:
    recados = "\n".join([
        recado("Visitante de Exemplo", "Cidade Fictícia - SP", "01/01/2002", "Que site legal! Adorei o contador de visitas e o banner piscando. Volto sempre!", "#FFFFFF"),
        recado("Fulano de Tal", "Exemplópolis - MG", "15/02/2002", "Parabéns pela homepage, ficou show de bola! Já adicionei aos Favoritos.", "#F2F2F2"),
        recado("Beltrana Exemplo", "Vila Imaginária - PR", "20/03/2002", "Passei para deixar um oi. Abraços!", "#FFFFFF"),
    ])
    return montar("livro", "Livro de Visitas", "livro", f"""
<p>Obrigado pela visita! Deixe o seu recado no meu livro de visitas. <img src="imagens/novo.gif" width="34" height="13" border="0" alt="Novo!"></p>
<table width="100%" border="0" cellspacing="0" cellpadding="6" class="caixabranca">
<tr><td class="destaque">
ATENÇÃO: este livro de visitas é DEMONSTRATIVO. Os recados abaixo são exemplos fictícios e
o seu recado NÃO será gravado, porque este site não tem CGI.
</td></tr>
</table>
<br>
<form name="livro" action="#" method="post" onsubmit="return validarLivro(this)">
<table width="100%" border="0" cellspacing="0" cellpadding="4" class="caixa">
<tr><td colspan="2" class="subtitulo">&nbsp;:: Assine o livro</td></tr>
<tr><td width="110" align="right"><b>Nome:</b>*</td><td><input type="text" name="nome" size="35" maxlength="60"></td></tr>
<tr><td align="right">Cidade/UF:</td><td><input type="text" name="cidade" size="35" maxlength="60"></td></tr>
<tr><td align="right">E-mail:</td><td><input type="text" name="email" size="35" maxlength="80"></td></tr>
<tr><td align="right">Homepage:</td><td><input type="text" name="homepage" size="35" maxlength="100" value="http://"></td></tr>
<tr><td align="right" valign="top"><b>Recado:</b>*</td><td><textarea name="recado" rows="5" cols="45" wrap="virtual"></textarea></td></tr>
<tr><td>&nbsp;</td><td><input type="submit" value="Assinar" class="botao"> <input type="reset" value="Limpar" class="botao">
<span class="pequeno">* campos obrigatórios</span></td></tr>
</table>
</form>
<br>
<span class="titulo">Recados</span><br><br>
{recados}
""")


def pagina_contato() -> str:
    return montar("contato", "Fale Conosco", "contato", f"""
<p>Quer falar comigo sobre um site, um sistema ou uma automação? Preencha o formulário
abaixo ou mande um e-mail.</p>
<table width="100%" border="0" cellspacing="0" cellpadding="6" class="caixabranca">
<tr><td>
<img src="imagens/email.gif" width="32" height="22" border="0" alt="E-mail" align="absmiddle">
{links_contato("<br>\n")}
</td></tr>
</table>
<br>
<form name="contato" action="#" method="post" onsubmit="return validarContato(this)">
<table width="100%" border="0" cellspacing="0" cellpadding="4" class="caixa">
<tr><td colspan="2" class="subtitulo">&nbsp;:: Fale Conosco</td></tr>
<tr><td width="120" align="right"><b>Nome:</b>*</td><td><input type="text" name="nome" size="35" maxlength="60"></td></tr>
<tr><td align="right"><b>E-mail:</b>*</td><td><input type="text" name="email" size="35" maxlength="80"></td></tr>
<tr><td align="right"><b>Assunto:</b>*</td><td>
<select name="assunto">
<option value="">-- escolha --</option>
<option value="site">Orçamento de site</option>
<option value="sistema">Sistema web</option>
<option value="automacao">Automação</option>
<option value="duvida">Dúvida</option>
<option value="outro">Outro assunto</option>
</select></td></tr>
<tr><td align="right"><b>Responder por:</b>*</td><td>
<input type="radio" name="tipo" value="e-mail" id="tipo1" class="semborda"><label for="tipo1">E-mail</label>
&nbsp;
<input type="radio" name="tipo" value="LinkedIn" id="tipo2" class="semborda"><label for="tipo2">LinkedIn</label>
</td></tr>
<tr><td align="right" valign="top"><b>Mensagem:</b>*</td><td>
<textarea name="mensagem" rows="7" cols="45" wrap="virtual" onkeyup="contarCaracteres(this, this.form.restantes, 500)" onkeydown="contarCaracteres(this, this.form.restantes, 500)" onchange="contarCaracteres(this, this.form.restantes, 500)"></textarea><br>
<input type="text" name="restantes" value="500" size="3" readonly class="semborda"><span class="pequeno">caracteres restantes</span>
</td></tr>
<tr><td>&nbsp;</td><td>
<input type="checkbox" name="novidades" value="sim" id="novidades" class="semborda"><label for="novidades">Quero receber novidades por e-mail</label>
</td></tr>
<tr><td>&nbsp;</td><td><input type="submit" value="Enviar" class="botao"> <input type="reset" value="Limpar" class="botao">
<span class="pequeno">* campos obrigatórios</span></td></tr>
</table>
</form>
<p class="pequeno"><font color="#666666">Aviso: este formulário é demonstrativo. Como o site não tem CGI,
nada é enviado. Para falar comigo, use o e-mail acima.</font></p>
""")


PROJETO = """<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">
<html>
<head>
<title>Ceci :: Detalhes do Projeto</title>
<meta http-equiv="Content-Type" content="text/html; charset=iso-8859-1">
<meta name="author" content="Everton Ceciliano">
<meta name="generator" content="Bloco de Notas">
<link rel="stylesheet" type="text/css" href="css/estilo.css">
<script language="JavaScript" type="text/javascript" src="js/data.js"></script>
<script language="JavaScript" type="text/javascript" src="js/funcoes.js"></script>
</head>

<!-- Janela pop-up aberta por abrirProjeto(n): projeto.htm?p=N -->
<body bgcolor="#FFFFFF" text="#000000" link="#000080" vlink="#4B2D8C" alink="#FF0000" leftmargin="0" topmargin="0" marginwidth="0" marginheight="0" onload="window.focus()">

<table width="100%" border="0" cellspacing="0" cellpadding="0">
<tr><td height="32" bgcolor="#000040" background="imagens/topo_fundo.gif">
&nbsp;<font face="Arial Black, Verdana" size="3" color="#FFFFFF">Ceci</font>
<font face="Verdana" size="1" color="#FFCC00">:: Everton Ceciliano - Desenvolvedor Full-Stack</font>
</td></tr>
<tr><td height="4" bgcolor="#C0C0C0"><img src="imagens/spacer.gif" width="1" height="4" border="0" alt=""></td></tr>
</table>

<table width="500" border="0" cellspacing="0" cellpadding="0" align="center">
<tr><td>
<br>
<img src="imagens/tit_projeto.gif" width="500" height="24" border="0" alt="Detalhes do Projeto"><br><br>
<script language="JavaScript" type="text/javascript">
<!--
escreverDetalhes();
//-->
</script>
<noscript><p class="destaque">Ative o JavaScript do seu navegador para ver os detalhes.</p></noscript>
<br>
<hr size="1" noshade>
<div align="center" class="pequeno">
<a href="javascript:window.close()">Fechar janela</a> |
<a href="javascript:history.back()">Voltar</a>
<br><br>
Copyright &copy; 2002 Everton Ceciliano (Ceci)
</div>
<br>
</td></tr>
</table>

</body>
</html>
"""


def main():
    if DESTINO.exists():
        shutil.rmtree(DESTINO)
    (DESTINO / "imagens").mkdir(parents=True)

    gerar_imagens(DESTINO / "imagens", NOMES_PROJETOS)

    for sub in ("css", "js"):
        for arq in sorted((FONTE / sub).iterdir()):
            gravar(DESTINO / sub / arq.name, arq.read_text(encoding="utf-8"))

    paginas = {
        "mascara.htm": pagina_mascara(),
        "index.htm": pagina_index(),
        "sobre.htm": pagina_sobre(),
        "projetos.htm": pagina_projetos(),
        "habilidades.htm": pagina_habilidades(),
        "curriculo.htm": pagina_curriculo(),
        "livro.htm": pagina_livro(),
        "contato.htm": pagina_contato(),
        "projeto.htm": PROJETO,
    }
    for codigo, arquivo, nome in CATEGORIAS:
        paginas[arquivo] = pagina_categoria(codigo, nome)
    for arquivo, html in paginas.items():
        gravar(DESTINO / arquivo, html)

    leia = FONTE / "README.txt"
    (DESTINO / "README.txt").write_bytes(leia.read_text(encoding="utf-8").replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8"))
    print(f"{len(paginas)} páginas, {len(list((DESTINO / 'imagens').iterdir()))} imagens em {DESTINO.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
