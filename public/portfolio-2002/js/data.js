/* =====================================================
   data.js - Dados do site (projetos e habilidades)
   Homepage do Ceci - Copyright (c) 2002
   Para incluir um projeto: copie uma linha "projetos[N]",
   troque o numero e crie as imagens projN.jpg e projN_g.jpg
   ===================================================== */

/* Construtor de projeto */
function Projeto(nome, link, categoria, oqueFiz, tecnologias, imagem) {
	this.nome = nome;
	this.link = link;
	this.categoria = categoria;
	this.oqueFiz = oqueFiz;
	this.tecnologias = tecnologias;
	this.imagem = imagem;
}

/* Construtor de habilidade (nivel de 0 a 100; -1 = ainda nao preenchido) */
function Habilidade(nome, nivel) {
	this.nome = nome;
	this.nivel = nivel;
}

/* Categorias (codigo, nome e pagina) */
var categorias = new Array();
categorias["inst"] = "Sites Institucionais";
categorias["ecom"] = "E-commerce";
categorias["sist"] = "Sistemas Web";
categorias["auto"] = "Automações";
categorias["exp"]  = "Experimentos";

var paginasCategorias = new Array();
paginasCategorias["inst"] = "institucionais.htm";
paginasCategorias["ecom"] = "ecommerce.htm";
paginasCategorias["sist"] = "sistemas.htm";
paginasCategorias["auto"] = "automacoes.htm";
paginasCategorias["exp"]  = "experimentos.htm";

/* Projetos */
var projetos = new Array();
projetos[0] = new Projeto("A Plus Epoxy", "https://aplusepoxy.com", "inst", "[preencher]", "[preencher]", "proj0");
projetos[1] = new Projeto("Boston Epoxy", "https://bostonepoxyinc.com", "inst", "[preencher]", "[preencher]", "proj1");
projetos[2] = new Projeto("Universal Roofing Solutions", "https://universalroofingsolutions.com", "inst", "[preencher]", "[preencher]", "proj2");

/* Habilidades (troque o -1 pelo nivel, de 0 a 100) */
var habilidades = new Array();
habilidades[0] = new Habilidade("React", -1);
habilidades[1] = new Habilidade("Next.js", -1);
habilidades[2] = new Habilidade("Node.js", -1);
habilidades[3] = new Habilidade("TypeScript", -1);
habilidades[4] = new Habilidade("AWS", -1);
