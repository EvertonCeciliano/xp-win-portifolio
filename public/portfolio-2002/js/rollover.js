/* =====================================================
   rollover.js - Botoes do menu lateral
   Pre-carrega as imagens e troca no onmouseover.
   O botao da pagina atual fica aceso (variavel paginaAtual,
   definida no <head> de cada pagina).
   ===================================================== */

var botoes = new Array("inicio", "sobre", "projetos", "inst", "ecom", "sist", "auto", "exp", "habilidades", "curriculo", "livro", "contato");
var imgApagado = new Array();
var imgAceso = new Array();

function preCarregar() {
	if (!document.images) return;
	var i;
	for (i = 0; i < botoes.length; i++) {
		imgApagado[botoes[i]] = new Image();
		imgApagado[botoes[i]].src = "imagens/btn_" + botoes[i] + ".gif";
		imgAceso[botoes[i]] = new Image();
		imgAceso[botoes[i]].src = "imagens/btn_" + botoes[i] + "_on.gif";
	}
}

function acender(nome) {
	if (document.images && imgAceso[nome] && document.images["btn_" + nome]) {
		document.images["btn_" + nome].src = imgAceso[nome].src;
	}
}

function apagar(nome) {
	if (typeof paginaAtual != "undefined" && nome == paginaAtual) return;
	if (document.images && imgApagado[nome] && document.images["btn_" + nome]) {
		document.images["btn_" + nome].src = imgApagado[nome].src;
	}
}
