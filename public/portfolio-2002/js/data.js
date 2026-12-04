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

/* Construtor de grupo de habilidades (categoria e lista de ferramentas) */
function Habilidade(categoria, ferramentas) {
	this.categoria = categoria;
	this.ferramentas = ferramentas;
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

/* Projetos (todos no ar, em produção) */
var projetos = new Array();
projetos[0]  = new Projeto("Natura Brasil", "https://natura.com.br", "ecom", "E-commerce de perfumaria, maquiagem e cuidados pessoais da Natura - escala real, catálogo denso e performance como requisito.", "[preencher]", "proj0");
projetos[1]  = new Projeto("RXMAQ", "https://rxmaq.com/", "sist", "Marketplace de máquinas e equipamentos para reciclagem - catálogo técnico com filtros e anúncios.", "[preencher]", "proj1");
projetos[2]  = new Projeto("TudoPraCondo", "https://tudopracondo.com/", "sist", "Marketplace de prestadores verificados para condomínios - busca por categoria, perfis de profissionais e planos pagos, tudo em produção.", "Next.js, Supabase, Stripe", "proj2");
projetos[3]  = new Projeto("ceci. Techwear", "https://ceci-tech.vercel.app/", "exp", "Concept store de techwear brutalista - direção de arte escura, tipografia dura e motion pesado do primeiro ao último scroll.", "[preencher]", "proj3");
projetos[4]  = new Projeto("Ana Julia Studio", "https://anajuliastudio.vercel.app", "inst", "Site de apresentação e agendamento para estúdio de manicure e pedicure em Botucatu - leve, direto e fácil de manter.", "[preencher]", "proj4");
projetos[5]  = new Projeto("Universal Roofing", "https://www.universalroofingsolutions.com/", "inst", "Site para empresa de telhados em Burlington, MA - portfólio de obras, prova social e captação de orçamentos.", "[preencher]", "proj5");
projetos[6]  = new Projeto("Boston Epoxy", "https://bostonepoxyinc.com/", "inst", "Site para aplicadora de pisos epóxi em Boston - galeria de acabamentos e estrutura pensada para conversão local.", "[preencher]", "proj6");
projetos[7]  = new Projeto("A+ Epoxy Floors", "https://www.aplusepoxy.com/", "inst", "Site de conversão para empresa de pisos epóxi em Swampscott, MA - headline forte, prova e orçamento em um clique.", "[preencher]", "proj7");
projetos[8]  = new Projeto("ALUX", "https://aluxagencia.com/", "inst", "Site para assessoria de marketing orientada a resultado - posicionamento claro e narrativa comercial.", "[preencher]", "proj8");
projetos[9]  = new Projeto("Medicync", "https://www.medicync.com/", "inst", "Landing page de produto para um laptop clínico com IA - narrativa técnica, waitlist e senso de lançamento.", "[preencher]", "proj9");
projetos[10] = new Projeto("KAI Marketing", "https://kaimktgroup.com/", "inst", "Site para grupo de marketing - desenvolvimento web, tráfego e produção de vídeo em uma vitrine só.", "[preencher]", "proj10");

/* Habilidades: 27 ferramentas em 6 categorias */
var habilidades = new Array();
habilidades[0] = new Habilidade("Front-end", "HTML, CSS, JavaScript, TypeScript, React, Next.js, Tailwind CSS, Bootstrap, Axios, TanStack Query");
habilidades[1] = new Habilidade("Back-end", "Node.js, Supabase, Stripe");
habilidades[2] = new Habilidade("Banco de dados", "MySQL, PostgreSQL, MongoDB");
habilidades[3] = new Habilidade("Mobile", "React Native, Expo, SwiftUI");
habilidades[4] = new Habilidade("Motion e animação", "GSAP, Lenis, WebGL");
habilidades[5] = new Habilidade("DevOps e ferramentas", "Docker, Vercel, Git, GitHub, GitLab");
