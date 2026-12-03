# Computador CRT em Next.js

O monitor do template **Nostalgia Computer** (Framer) portado para Next.js: a foto do quarto à tarde
com o monitor bege, o vidro curvo, varredura, brilho, reflexos, cantos escuros, cintilação, o zoom de
câmera (perto / quarto inteiro), o zoom de introdução, o aquecimento do tubo e o botão de ligar.

A tela em si ainda é provisória (um `C:\>` piscando). O que for colocado dentro de
`<main data-framer-name="Main">` em `app/page.tsx` aparece no monitor, curvado pelo vidro.

## Rodar

```bash
npm install
npm run dev
```

Abra http://localhost:3000 numa janela larga (1000 px ou mais, mais larga que alta) para ver o quarto.
Em janelas estreitas ou em pé (celular), a página ocupa a janela inteira dentro de uma moldura preta,
igual ao template.

- `+` e `-` no teclado (ou os botões de lupa no canto) alternam entre perto e o quarto inteiro.
- O botão de ligar do monitor (na foto) desliga e liga a tela; qualquer tecla também religa.
- O zoom de introdução roda só na primeira página de cada visita (sessionStorage).

## Fotos

Por padrão as duas fotos (quarto e reflexo do vidro, 5504 × 3072) vêm do CDN do Framer.
Para não depender dele:

```bash
npm run baixar-fotos
```

Depois troque `FOTOS_LOCAIS` para `true` em `lib/crt-config.ts`.

## Ajustes

Tudo fica em `lib/crt-config.ts`, com os mesmos valores do template:

- `COR_DA_TELA`: âmbar `#FFB648`; verde `#7DFFAF`, azul `#8FD6FF` ou branco `#E8F1F2`.
- Efeitos de 0 a 10: `curve` 3, `scanlines` 4, `glow` 6, `screenGlow` 1, `reflection` 3, `flicker` 10, `vignette` 6.
- `screenSize` (90) e `roomView` (58): tamanho do vidro nas duas vistas.
- `introZoom`, `warmUp`, `settle`, `powerButton`: liga e desliga cada animação.
- `layoutWidth` (1120): a página dentro do vidro é montada com essa largura e escalada para caber.

A curva do vidro funciona no Chrome, Edge e Opera. Safari e Firefox mostram a página reta dentro do
mesmo monitor, com varredura e brilho (comportamento do original).

## Estrutura

```
app/layout.tsx          script do zoom de introdução no <head>
app/page.tsx            camada do monitor + a tela (provisória)
app/globals.css         base da página e da tela provisória
components/CRTScreen.tsx  o monitor (código do template, sem dependências do Framer)
lib/crt-config.ts       fotos, cor e efeitos
lib/crt-intro.ts        zoom de introdução
scripts/baixar-fotos.mjs
```

## Licença

O código do monitor e as fotos vêm do template Nostalgia Computer, remixado na conta do dono deste
projeto. A licença do template é limitada (termos da comunidade do Framer): uso no seu próprio site,
sem revender nem redistribuir.

# xp-win-portifolio
