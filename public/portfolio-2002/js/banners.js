/* =====================================================
   banners.js - Banner 468x60 do rodape e projetos em
   destaque da pagina inicial (trocam sozinhos)
   ===================================================== */

function Banner(imagem, link, texto) {
	this.imagem = imagem;
	this.link = link;
	this.texto = texto;
}

var banners = new Array();
banners[0] = new Banner("imagens/banner1.gif", "contato.htm", "Precisa de um site? Fale comigo!");
banners[1] = new Banner("imagens/banner2.gif", "projetos.htm", "Conheça meus projetos");
banners[2] = new Banner("imagens/banner3.gif", "livro.htm", "Assine o Livro de Visitas");

var bannerAtual = 0;
var imgBanners = new Array();

function trocarBannerDepois() {
	var i;
	for (i = 0; i < banners.length; i++) {
		imgBanners[i] = new Image();
		imgBanners[i].src = banners[i].imagem;
	}
	setTimeout("trocarBanner()", 8000);
}

function trocarBanner() {
	bannerAtual++;
	if (bannerAtual >= banners.length) bannerAtual = 0;
	if (document.images && document.images["banner"]) {
		document.images["banner"].src = banners[bannerAtual].imagem;
		document.images["banner"].alt = banners[bannerAtual].texto;
	}
	setTimeout("trocarBanner()", 8000);
}

function irBanner() {
	location.href = banners[bannerAtual].link;
	return false;
}

/* ---------- Projetos em destaque (pagina inicial) ----------
   Os textos vem do data.js (dados fixos do site). */
var destaqueAtual = 0;
var imgDestaques = new Array();

function mostrarDestaque(n) {
	var p = projetos[n];
	if (document.images && document.images["destaque"]) {
		document.images["destaque"].src = "imagens/" + p.imagem + ".jpg";
		document.images["destaque"].alt = p.nome;
	}
	var nome = pegar("destaqueNome");
	var texto = pegar("destaqueTexto");
	var numero = pegar("destaqueNumero");
	if (nome) nome.innerHTML = p.nome;
	if (texto) texto.innerHTML = '<b>Categoria:</b> ' + categorias[p.categoria] + '<br><b>Tecnologias:</b> ' + p.tecnologias;
	if (numero) numero.innerHTML = (n + 1) + ' de ' + projetos.length;
}

function iniciarDestaques() {
	var i;
	for (i = 0; i < projetos.length; i++) {
		imgDestaques[i] = new Image();
		imgDestaques[i].src = "imagens/" + projetos[i].imagem + ".jpg";
	}
	mostrarDestaque(0);
	setTimeout("trocarDestaque()", 5000);
}

function trocarDestaque() {
	destaqueAtual++;
	if (destaqueAtual >= projetos.length) destaqueAtual = 0;
	mostrarDestaque(destaqueAtual);
	setTimeout("trocarDestaque()", 5000);
}

function verDestaque() {
	abrirProjeto(destaqueAtual);
}
