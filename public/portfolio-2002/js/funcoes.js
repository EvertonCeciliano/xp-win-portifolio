/* =====================================================
   funcoes.js - Funcoes gerais do site
   Homepage do Ceci - Copyright (c) 2002
   Obs.: document.write so escreve dados fixos (data.js),
   nunca o que o visitante digita.
   ===================================================== */

var diasSemana = new Array("domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado");
var meses = new Array("janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro");

/* Pega um elemento pelo id (IE 5+ e Netscape 6 usam getElementById; IE 4 usa document.all) */
function pegar(id) {
	if (document.getElementById) return document.getElementById(id);
	if (document.all) return document.all[id];
	return null;
}

/* Saudacao conforme o horario + data por extenso */
function escreverSaudacao() {
	var agora = new Date();
	var hora = agora.getHours();
	var saudacao;
	if (hora < 5) saudacao = "Boa noite";
	else if (hora < 12) saudacao = "Bom dia";
	else if (hora < 18) saudacao = "Boa tarde";
	else saudacao = "Boa noite";
	document.write('<b>' + saudacao + ', visitante!</b><br>');
	document.write('Hoje é ' + diasSemana[agora.getDay()] + ', ' + agora.getDate() + ' de ' + meses[agora.getMonth()] + ' de ' + agora.getFullYear() + '.');
}

/* Mensagem rolando na barra de status */
var msgStatus = "     *** Bem-vindo à homepage do Ceci! ***   Everton Ceciliano - Desenvolvedor Full-Stack - Botucatu - SP   ***   Não esqueça de assinar o Livro de Visitas!   ***     ";
var posStatus = 0;
var statusParado = false;

function rolarStatus() {
	if (!statusParado) {
		window.status = msgStatus.substring(posStatus, msgStatus.length) + msgStatus.substring(0, posStatus);
		posStatus++;
		if (posStatus >= msgStatus.length) posStatus = 0;
	}
	setTimeout("rolarStatus()", 120);
}

/* Usado no onmouseover dos links: mostra um texto fixo na barra de status */
function mostrarStatus(texto) {
	statusParado = true;
	window.status = texto;
	return true;
}

function liberarStatus() {
	statusParado = false;
	return true;
}

/* Pop-up com os detalhes do projeto */
function abrirProjeto(n) {
	var janela = window.open("projeto.htm?p=" + n, "detalhes", "width=540,height=520,scrollbars=yes,resizable=yes,toolbar=no,location=no,status=yes,menubar=no");
	if (janela) {
		janela.focus();
	} else {
		alert("Seu navegador bloqueou a janela de detalhes.\nVamos abrir os detalhes nesta mesma janela.");
		location.href = "projeto.htm?p=" + n;
	}
}

/* Adicionar aos Favoritos (so funciona no Internet Explorer) */
function adicionarFavoritos() {
	var ok = false;
	if (window.external && document.all) {
		try {
			window.external.AddFavorite(location.href, document.title);
			ok = true;
		} catch (erro) {
			ok = false;
		}
	}
	if (!ok) {
		alert("Para adicionar esta página aos seus Favoritos,\npressione CTRL+D no seu navegador.");
	}
}

/* Imprimir (versao para impressao do curriculo) */
function imprimir() {
	if (window.print) {
		window.print();
	} else {
		alert("Seu navegador não imprime por aqui.\nUse o menu Arquivo > Imprimir.");
	}
}

/* ---------- Contador de visitas DEMONSTRATIVO ----------
   Nao existe servidor contando: o numero fica num cookie
   do seu navegador e conta so as SUAS visitas. */
function lerCookie(nome) {
	var partes = document.cookie.split("; ");
	var i;
	for (i = 0; i < partes.length; i++) {
		var par = partes[i].split("=");
		if (par[0] == nome) return unescape(par[1]);
	}
	return "";
}

function gravarCookie(nome, valor, dias) {
	var expira = new Date();
	expira.setTime(expira.getTime() + dias * 24 * 60 * 60 * 1000);
	document.cookie = nome + "=" + escape(valor) + "; expires=" + expira.toGMTString() + "; path=/";
}

function escreverContador() {
	var n = parseInt(lerCookie("visitasCeci"), 10);
	if (isNaN(n)) n = 0;
	n++;
	gravarCookie("visitasCeci", "" + n, 365);
	var texto = "" + n;
	while (texto.length < 6) texto = "0" + texto;
	var i;
	for (i = 0; i < texto.length; i++) {
		document.write('<img src="imagens/dig' + texto.charAt(i) + '.gif" width="13" height="20" border="0" alt="' + texto.charAt(i) + '">');
	}
}

/* ---------- Listas de projetos e habilidades ---------- */
function escreverProjeto(n) {
	var p = projetos[n];
	document.write('<table width="100%" border="0" cellpadding="4" cellspacing="0" class="caixa">');
	document.write('<tr><td width="124" valign="top"><a href="javascript:abrirProjeto(' + n + ')" onmouseover="return mostrarStatus(\'Ver detalhes de ' + p.nome + '\')" onmouseout="return liberarStatus()">');
	document.write('<img src="imagens/' + p.imagem + '.jpg" width="120" height="90" border="1" alt="' + p.nome + '"></a></td>');
	document.write('<td valign="top"><span class="titulo">' + p.nome + '</span><br>');
	document.write('<span class="pequeno">Categoria: <a href="' + paginasCategorias[p.categoria] + '">' + categorias[p.categoria] + '</a></span><br><br>');
	document.write('<b>O que fiz:</b> ' + p.oqueFiz + '<br>');
	document.write('<b>Tecnologias:</b> ' + p.tecnologias + '<br><br>');
	document.write('<img src="imagens/seta.gif" width="7" height="9" border="0" alt=""> <a href="javascript:abrirProjeto(' + n + ')">Ver detalhes</a> &nbsp; ');
	document.write('<img src="imagens/seta.gif" width="7" height="9" border="0" alt=""> <a href="' + p.link + '" target="_blank">Visitar site</a>');
	document.write('</td></tr></table><br>');
}

/* categoria = "" mostra todos */
function listarProjetos(categoria) {
	var i;
	var achou = 0;
	for (i = 0; i < projetos.length; i++) {
		if (categoria == "" || projetos[i].categoria == categoria) {
			escreverProjeto(i);
			achou++;
		}
	}
	if (achou == 0) {
		document.write('<table width="100%" border="0" cellpadding="8" cellspacing="0" class="caixa"><tr>');
		document.write('<td width="140" align="center"><img src="imagens/construcao.gif" width="140" height="70" border="0" alt="Em construção"></td>');
		document.write('<td valign="middle"><b>Seção em construção!</b><br><br>Ainda não há projetos cadastrados nesta categoria. [preencher]<br><br>');
		document.write('Enquanto isso, veja <a href="projetos.htm">todos os projetos</a>.</td>');
		document.write('</tr></table>');
	}
}

function escreverHabilidades() {
	var i;
	document.write('<table border="0" cellpadding="3" cellspacing="0">');
	for (i = 0; i < habilidades.length; i++) {
		var h = habilidades[i];
		document.write('<tr><td width="110"><b>' + h.nome + '</b></td><td>');
		document.write('<table border="0" cellpadding="0" cellspacing="0" width="302" class="barra"><tr><td background="imagens/barra_fundo.gif">');
		if (h.nivel >= 0) {
			document.write('<img src="imagens/barra.gif" width="' + (h.nivel * 3) + '" height="12" border="0" alt="' + h.nivel + '%">');
		} else {
			document.write('<img src="imagens/spacer.gif" width="1" height="12" border="0" alt="">');
		}
		document.write('</td></tr></table></td><td class="pequeno">');
		if (h.nivel >= 0) document.write(h.nivel + '%');
		else document.write('[preencher]');
		document.write('</td></tr>');
	}
	document.write('</table>');
}

/* Inicializacao de todas as paginas (chamada no onload do body) */
function iniciar() {
	preCarregar();
	rolarStatus();
	trocarBannerDepois();
}

/* WebRing FICTICIO do rodape (so demonstracao) */
function webring(direcao) {
	alert("WebRing de mentirinha!\n\nO \"Anel dos Webmasters do Interior\" é fictício: o botão '" + direcao + "' não leva a lugar nenhum.");
	return false;
}

/* ---------- Pop-up de detalhes (projeto.htm?p=N) ---------- */
function numeroDoProjeto() {
	var busca = location.search;
	var pos = busca.indexOf("p=");
	var n = 0;
	if (pos != -1) n = parseInt(busca.substring(pos + 2), 10);
	if (isNaN(n) || n < 0 || n >= projetos.length) n = 0;
	return n;
}

function escreverDetalhes() {
	var n = numeroDoProjeto();
	var p = projetos[n];
	document.title = "Ceci :: " + p.nome;
	document.write('<table width="100%" border="0" cellpadding="0" cellspacing="0"><tr><td align="center">');
	document.write('<img src="imagens/' + p.imagem + '_g.jpg" width="320" height="240" border="1" alt="' + p.nome + '"><br>');
	document.write('<span class="pequeno cinza">(imagem ilustrativa)</span></td></tr></table><br>');
	document.write('<span class="titulo">' + p.nome + '</span><br><br>');
	document.write('<table width="100%" border="0" cellpadding="4" cellspacing="1" bgcolor="#808080">');
	document.write('<tr bgcolor="#F2F2F2"><td width="110"><b>Categoria:</b></td><td bgcolor="#FFFFFF">' + categorias[p.categoria] + '</td></tr>');
	document.write('<tr bgcolor="#F2F2F2"><td><b>O que fiz:</b></td><td bgcolor="#FFFFFF">' + p.oqueFiz + '</td></tr>');
	document.write('<tr bgcolor="#F2F2F2"><td><b>Tecnologias:</b></td><td bgcolor="#FFFFFF">' + p.tecnologias + '</td></tr>');
	document.write('<tr bgcolor="#F2F2F2"><td><b>Endereço:</b></td><td bgcolor="#FFFFFF">' + p.link + '</td></tr>');
	document.write('</table><br>');
	document.write('<div align="center"><img src="imagens/seta.gif" width="7" height="9" border="0" alt=""> <a href="' + p.link + '" target="_blank"><b>Visitar site</b></a> (abre em nova janela)</div>');
}
