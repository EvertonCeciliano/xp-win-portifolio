PORTFÓLIO 2002 - Homepage do Ceci
==================================

Portfólio pessoal de Everton Ceciliano (Ceci) feito como um site de 2002:
HTML 4.01 Transitional, layout em tabelas de 750 px (para 800 x 600),
CSS 1, JavaScript ES3 e imagens GIF/JPEG. Abra o index.htm direto no navegador.

Os .htm, .css e .js estão em ISO-8859-1 com quebras de linha CRLF.
Este README está em UTF-8.


ESTRUTURA
---------

index.htm            Boas-vindas + projetos em destaque (trocam sozinhos)
mascara.htm          Página-base: todas as outras são cópias dela
sobre.htm            Quem sou, foto e linha do tempo
projetos.htm         Todos os projetos
institucionais.htm   Categoria Sites Institucionais
ecommerce.htm        Categoria E-commerce          (em construção)
sistemas.htm         Categoria Sistemas Web        (em construção)
automacoes.htm       Categoria Automações          (em construção)
experimentos.htm     Categoria Experimentos        (em construção)
habilidades.htm      Stack por categoria + formação e certificações
curriculo.htm        Currículo com versão para impressão
livro.htm            Livro de visitas DEMONSTRATIVO
contato.htm          Fale Conosco DEMONSTRATIVO
projeto.htm          Janela pop-up de detalhes (projeto.htm?p=N)

css/estilo.css       Estilos (CSS 1 + barra de rolagem colorida do IE 5.5)
js/data.js           Projetos, categorias e habilidades  <- edite aqui
js/funcoes.js        Saudação, data, barra de status, pop-up, favoritos,
                     contador, listas de projetos e habilidades
js/rollover.js       Botões do menu lateral (pré-carregamento e troca)
js/banners.js        Banner 468x60 e projetos em destaque
js/formulario.js     Validação do livro de visitas e do Fale Conosco
imagens/             Todas as imagens (geradas por script, nada baixado)


COMO EDITAR
-----------

- Projetos e habilidades: js/data.js. Troque cada "[preencher]".
  Habilidades: uma linha por categoria, com as ferramentas separadas por vírgula.
- Textos com "[preencher]" nas páginas: foto, anos da linha do tempo e
  empresas/períodos da experiência profissional.
- As páginas e as imagens são geradas por scripts/portfolio-2002/gerar.py
  (Python + Pillow), fora da pasta public. Rodar de novo APAGA esta pasta
  e gera tudo outra vez: edite os textos no gerar.py, ou edite os .htm
  à mão e não rode mais o gerador.
- Para conferir links, imagens, codificação e construções proibidas:
  python3 scripts/portfolio-2002/verificar.py


O QUE É DEMONSTRATIVO
---------------------

- Livro de visitas: os recados são fictícios e nada é gravado (não há CGI).
- Fale Conosco: valida, mostra o resumo e avisa que nada foi enviado.
- Contador de visitas: fica num cookie do navegador e conta só as suas visitas.
- WebRing do rodapé: é fictício.
- Miniaturas dos projetos: são desenhos de "tela de monitor", não capturas reais.


O QUE NÃO FUNCIONA MAIS NOS NAVEGADORES ATUAIS
----------------------------------------------

- window.status (mensagem rolando na barra de status): Chrome, Firefox,
  Edge e Safari ignoram por segurança. O código roda, mas nada aparece.
- window.external.AddFavorite ("Adicionar aos Favoritos"): só existia no
  Internet Explorer. Nos outros navegadores o site mostra um alert pedindo
  CTRL+D.
- Pop-ups automáticos: os navegadores bloqueiam janelas abertas sem clique.
  Aqui o pop-up de detalhes só abre num clique; se mesmo assim for bloqueado,
  os detalhes abrem na mesma janela.
- Atributos de margem do <body> (leftmargin, topmargin...) e as cores da barra
  de rolagem (scrollbar-face-color...) eram do Internet Explorer: os outros
  navegadores ignoram.
- Codificação: se o servidor mandar "charset=UTF-8" no cabeçalho HTTP, os
  acentos quebram (o cabeçalho vale mais que a <meta>). No projeto Next.js
  o next.config.mjs manda "charset=iso-8859-1" para esta pasta no
  next dev e no next start.
