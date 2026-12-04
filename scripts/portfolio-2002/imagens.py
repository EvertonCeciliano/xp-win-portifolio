"""Gera todas as imagens do portfólio 2002 (GIF e JPEG pequenos) com Pillow.

Nada é baixado da internet: tudo é desenhado aqui. Texto de botões, faixas, selos e
banners sai serrilhado (sem antialiasing), como nos editores de imagem da época.
"""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONTES = Path("/System/Library/Fonts/Supplemental")

AZUL_ESCURO = (0, 0, 64)
AZUL = (26, 42, 108)
AZUL_CLARO = (70, 100, 180)
PRATA = (192, 192, 192)
PRATA_CLARA = (232, 232, 232)
CINZA = (128, 128, 128)
BRANCO = (255, 255, 255)
PRETO = (0, 0, 0)
AMARELO = (255, 204, 0)


def fonte(nome: str, tamanho: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONTES / nome), tamanho)


VERDANA = "Verdana.ttf"
VERDANA_B = "Verdana Bold.ttf"
TAHOMA = "Tahoma.ttf"
TAHOMA_B = "Tahoma Bold.ttf"
ARIAL_BLACK = "Arial Black.ttf"
IMPACT = "Impact.ttf"


def serrilhado(d: ImageDraw.ImageDraw) -> ImageDraw.ImageDraw:
    d.fontmode = "1"  # sem antialiasing
    return d


def misturar(c1, c2, t: float):
    return tuple(int(round(a + (b - a) * t)) for a, b in zip(c1, c2))


def degrade(w: int, h: int, c1, c2, vertical: bool = True) -> Image.Image:
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        for x in range(w):
            t = (y / max(1, h - 1)) if vertical else (x / max(1, w - 1))
            px[x, y] = misturar(c1, c2, t)
    return img


def relevo(d: ImageDraw.ImageDraw, w: int, h: int, claro=BRANCO, escuro=CINZA, afundado: bool = False):
    a, b = (escuro, claro) if afundado else (claro, escuro)
    d.line([(0, 0), (w - 1, 0)], fill=a)
    d.line([(0, 0), (0, h - 1)], fill=a)
    d.line([(0, h - 1), (w - 1, h - 1)], fill=b)
    d.line([(w - 1, 0), (w - 1, h - 1)], fill=b)


def medir(d: ImageDraw.ImageDraw, texto: str, f) -> tuple[int, int]:
    x0, y0, x1, y1 = d.textbbox((0, 0), texto, font=f)
    return x1 - x0, y1 - y0


def texto_centro_y(d, x, h, texto, f, cor, sombra=None):
    _, y0, _, y1 = d.textbbox((0, 0), texto, font=f)
    y = (h - (y1 - y0)) // 2 - y0
    if sombra:
        d.text((x + 1, y + 1), texto, font=f, fill=sombra)
    d.text((x, y), texto, font=f, fill=cor)


def texto_centro(d, w, h, texto, f, cor, sombra=None, dy=0):
    x0, y0, x1, y1 = d.textbbox((0, 0), texto, font=f)
    x = (w - (x1 - x0)) // 2 - x0
    y = (h - (y1 - y0)) // 2 - y0 + dy
    if sombra:
        d.text((x + 1, y + 1), texto, font=f, fill=sombra)
    d.text((x, y), texto, font=f, fill=cor)


def salvar_gif(img: Image.Image, caminho: Path, cores: int = 64):
    img.convert("RGB").quantize(colors=cores, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(caminho)


def salvar_gif_animado(quadros: list[Image.Image], caminho: Path, duracao, cores: int = 64):
    p = [q.convert("RGB").quantize(colors=cores, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE) for q in quadros]
    p[0].save(caminho, save_all=True, append_images=p[1:], duration=duracao, loop=0, disposal=1)


def salvar_jpg(img: Image.Image, caminho: Path, qualidade: int = 72):
    img.convert("RGB").save(caminho, quality=qualidade)


# ---------------------------------------------------------------- básicos

def spacer(pasta: Path):
    img = Image.new("P", (1, 1), 0)
    img.putpalette([255, 255, 255] + [0, 0, 0] * 255)
    img.save(pasta / "spacer.gif", transparency=0)


def fundos(pasta: Path):
    # fundo da página: xadrez discreto azul-acinzentado
    img = Image.new("RGB", (4, 4), (74, 88, 122))
    px = img.load()
    for y in range(4):
        for x in range(4):
            if (x + y) % 2 == 0:
                px[x, y] = (82, 97, 133)
    salvar_gif(img, pasta / "fundo.gif", 4)
    salvar_gif(degrade(1, 74, AZUL_ESCURO, AZUL), pasta / "topo_fundo.gif", 32)
    salvar_gif(degrade(1, 20, (240, 240, 240), (176, 176, 184)), pasta / "menu_fundo.gif", 16)
    salvar_gif(degrade(150, 1, PRATA_CLARA, (168, 168, 176), vertical=False), pasta / "lateral_fundo.gif", 32)
    salvar_gif(degrade(1, 60, (220, 220, 228), (160, 160, 172)), pasta / "rodape_fundo.gif", 32)
    salvar_gif(degrade(1, 12, (120, 160, 255), (0, 30, 120)), pasta / "barra.gif", 16)
    img = degrade(1, 12, (210, 210, 210), (245, 245, 245))
    salvar_gif(img, pasta / "barra_fundo.gif", 8)


def seta(pasta: Path):
    img = Image.new("RGB", (7, 9), BRANCO)
    d = ImageDraw.Draw(img)
    d.polygon([(1, 0), (6, 4), (1, 8)], fill=AZUL)
    salvar_gif(img, pasta / "seta.gif", 4)


def estrela(pasta: Path, fundo=(26, 42, 108)):
    img = Image.new("RGB", (13, 13), fundo)
    d = ImageDraw.Draw(img)
    pts = []
    for i in range(10):
        r = 6 if i % 2 == 0 else 2.6
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((6 + r * math.cos(a), 6.5 + r * math.sin(a)))
    d.polygon(pts, fill=AMARELO, outline=(160, 110, 0))
    salvar_gif(img, pasta / "estrela.gif", 8)


def impressora(pasta: Path):
    img = Image.new("RGB", (16, 16), BRANCO)
    d = ImageDraw.Draw(img)
    d.rectangle([4, 1, 11, 6], fill=BRANCO, outline=PRETO)
    d.rectangle([1, 6, 14, 12], fill=PRATA, outline=PRETO)
    d.rectangle([4, 10, 11, 15], fill=BRANCO, outline=PRETO)
    d.point((12, 8), fill=(0, 160, 0))
    salvar_gif(img, pasta / "impressora.gif", 8)


# ---------------------------------------------------------------- logotipo

def logotipo(pasta: Path):
    """Nome com relevo, preenchimento metálico e um brilho que pisca (GIF animado)."""
    w, h = 450, 74
    base = degrade(w, h, AZUL_ESCURO, AZUL)
    f = fonte(ARIAL_BLACK, 40)
    nome = "Ceci"
    x, y = 16, -2

    # máscara do texto
    mascara = Image.new("L", (w, h), 0)
    dm = ImageDraw.Draw(mascara)
    dm.text((x, y), nome, font=f, fill=255)

    d = ImageDraw.Draw(base)
    d.text((x + 3, y + 3), nome, font=f, fill=(0, 0, 20))  # sombra
    d.text((x - 1, y - 1), nome, font=f, fill=(230, 236, 255))  # luz (relevo)
    d.text((x + 1, y + 1), nome, font=f, fill=(40, 50, 90))

    # preenchimento metálico (prata com faixa clara no meio)
    metal = Image.new("RGB", (w, h))
    pm = metal.load()
    for yy in range(h):
        t = yy / (h - 1)
        if t < 0.42:
            c = misturar((255, 255, 255), (150, 160, 190), t / 0.42)
        elif t < 0.5:
            c = misturar((90, 100, 140), (210, 215, 235), (t - 0.42) / 0.08)
        else:
            c = misturar((230, 232, 245), (140, 150, 180), (t - 0.5) / 0.5)
        for xx in range(w):
            pm[xx, yy] = c
    base.paste(metal, (0, 0), mascara)

    d = serrilhado(ImageDraw.Draw(base))
    d.text((x + 128, y + 20), "Everton Ceciliano", font=fonte(VERDANA_B, 15), fill=(0, 0, 20))
    d.text((x + 127, y + 19), "Everton Ceciliano", font=fonte(VERDANA_B, 15), fill=(220, 226, 245))
    d.text((x + 128, y + 41), "Desenvolvedor Full-Stack :: Botucatu - SP", font=fonte(VERDANA, 10), fill=AMARELO)
    d.line([(x + 127, y + 38), (x + 400, y + 38)], fill=(110, 130, 190))

    # brilho piscando sobre o "C"
    quadros = []
    for raio in (0, 2, 4, 6, 4, 2, 0, 0, 0, 0):
        q = base.copy()
        dq = ImageDraw.Draw(q)
        cx, cy = x + 12, y + 18
        if raio:
            dq.line([(cx - raio * 2, cy), (cx + raio * 2, cy)], fill=BRANCO)
            dq.line([(cx, cy - raio * 2), (cx, cy + raio * 2)], fill=BRANCO)
            dq.line([(cx - raio, cy - raio), (cx + raio, cy + raio)], fill=(200, 210, 255))
            dq.line([(cx - raio, cy + raio), (cx + raio, cy - raio)], fill=(200, 210, 255))
        quadros.append(q)
    salvar_gif_animado(quadros, pasta / "logo.gif", [90] * 9 + [2500], cores=96)


# ---------------------------------------------------------------- menu lateral

BOTOES = [
    ("inicio", "Início", False),
    ("sobre", "Sobre Mim", False),
    ("projetos", "Projetos", False),
    ("inst", "Sites Institucionais", True),
    ("ecom", "E-commerce", True),
    ("sist", "Sistemas Web", True),
    ("auto", "Automações", True),
    ("exp", "Experimentos", True),
    ("habilidades", "Habilidades", False),
    ("curriculo", "Currículo", False),
    ("livro", "Livro de Visitas", False),
    ("contato", "Contato", False),
]


def botoes_laterais(pasta: Path):
    w = 150
    for nome, rotulo, sub in BOTOES:
        h = 18 if sub else 22
        for aceso in (False, True):
            if sub:
                c1, c2 = ((235, 235, 240), (200, 200, 210)) if not aceso else ((90, 120, 200), (26, 42, 108))
                cor = AZUL_ESCURO if not aceso else AMARELO
                f = fonte(VERDANA, 10)
                x = 20
            else:
                c1, c2 = (AZUL_CLARO, AZUL_ESCURO) if not aceso else ((120, 150, 230), AZUL)
                cor = BRANCO if not aceso else AMARELO
                f = fonte(VERDANA_B, 11)
                x = 18
            img = degrade(w, h, c1, c2)
            d = serrilhado(ImageDraw.Draw(img))
            relevo(d, w, h, claro=(255, 255, 255) if sub else (150, 175, 240), escuro=(110, 110, 130) if sub else (0, 0, 20))
            sombra = None if sub else (0, 0, 20)
            texto_centro_y(d, x, h, rotulo, f, cor, sombra=sombra)
            # marcador
            mx = 7 if not sub else 10
            my = h // 2
            if aceso:
                d.polygon([(mx, my - 4), (mx + 5, my), (mx, my + 4)], fill=AMARELO)
            else:
                d.rectangle([mx, my - 2, mx + 3, my + 1], fill=(200, 210, 255) if not sub else AZUL)
            salvar_gif(img, pasta / f"btn_{nome}{'_on' if aceso else ''}.gif", 32)


# ---------------------------------------------------------------- faixas de título

FAIXAS = {
    "mascara": "Título da Página",
    "inicio": "Bem-vindo à minha homepage!",
    "sobre": "Sobre Mim",
    "projetos": "Projetos",
    "inst": "Sites Institucionais",
    "ecom": "E-commerce",
    "sist": "Sistemas Web",
    "auto": "Automações",
    "exp": "Experimentos",
    "habilidades": "Habilidades",
    "curriculo": "Currículo",
    "livro": "Livro de Visitas",
    "contato": "Fale Conosco",
}


def faixa(pasta: Path, nome: str, rotulo: str, w: int = 579):
    h = 24
    img = degrade(w, h, AZUL, (200, 204, 216), vertical=False)
    d = serrilhado(ImageDraw.Draw(img))
    d.line([(0, h - 1), (w - 1, h - 1)], fill=AZUL_ESCURO)
    d.line([(0, 0), (w - 1, 0)], fill=(120, 140, 200))
    d.rectangle([7, 8, 14, 15], fill=AMARELO, outline=AZUL_ESCURO)
    texto_centro_y(d, 22, h, rotulo, fonte(VERDANA_B, 13), BRANCO, sombra=AZUL_ESCURO)
    salvar_gif(img, pasta / f"tit_{nome}.gif", 32)


# ---------------------------------------------------------------- selos 88x31

def selos(pasta: Path):
    w, h = 88, 31
    # Feito no Bloco de Notas
    img = Image.new("RGB", (w, h), (240, 240, 230))
    d = serrilhado(ImageDraw.Draw(img))
    d.rectangle([0, 0, w - 1, h - 1], outline=PRETO)
    d.rectangle([3, 3, 22, 27], fill=BRANCO, outline=(60, 60, 60))
    d.rectangle([3, 3, 22, 7], fill=(0, 0, 128))
    for yy in range(11, 26, 3):
        d.line([(6, yy), (19, yy)], fill=(120, 120, 120))
    d.text((26, 2), "Feito no", font=fonte(TAHOMA, 10), fill=PRETO)
    d.text((26, 11), "Bloco de", font=fonte(TAHOMA_B, 10), fill=(0, 0, 128))
    d.text((26, 20), "Notas", font=fonte(TAHOMA_B, 10), fill=(0, 0, 128))
    salvar_gif(img, pasta / "selo_bloco.gif", 16)

    # Melhor visualizado em 800 x 600
    img = Image.new("RGB", (w, h), PRETO)
    d = serrilhado(ImageDraw.Draw(img))
    d.rectangle([0, 0, w - 1, h - 1], outline=(128, 128, 128))
    texto_centro(d, w, 15, "Melhor visualizado", fonte(TAHOMA, 9), BRANCO, dy=1)
    texto_centro(d, w, 16, "800 x 600", fonte(VERDANA_B, 11), AMARELO, dy=15)
    salvar_gif(img, pasta / "selo_800.gif", 8)

    # HTML 4.01
    img = Image.new("RGB", (w, h), BRANCO)
    d = serrilhado(ImageDraw.Draw(img))
    d.rectangle([0, 0, w - 1, h - 1], outline=PRETO)
    d.rectangle([1, 1, 44, h - 2], fill=(0, 90, 156))
    texto_centro(d, 46, h, "HTML", fonte(VERDANA_B, 11), BRANCO)
    d.rectangle([45, 1, w - 2, h - 2], fill=(255, 204, 0))
    d.text((50, 9), "4.01", font=fonte(VERDANA_B, 12), fill=PRETO)
    salvar_gif(img, pasta / "selo_html.gif", 8)


# ---------------------------------------------------------------- banners 468x60

def banner(pasta: Path, nome: str, frases: list[tuple[str, str]], cores):
    w, h = 468, 60
    quadros = []
    for i, (linha1, linha2) in enumerate(frases):
        img = degrade(w, h, cores[0], cores[1])
        d = serrilhado(ImageDraw.Draw(img))
        d.rectangle([0, 0, w - 1, h - 1], outline=PRETO)
        d.rectangle([1, 1, w - 2, h - 2], outline=(160, 170, 210))
        # "logo" do Ceci à esquerda
        d.rectangle([8, 8, 60, 51], fill=AZUL_ESCURO, outline=PRATA)
        texto_centro(d, 52, 44, "Ceci", fonte(ARIAL_BLACK, 13), BRANCO, sombra=(0, 0, 0))
        d.text((74, 9), linha1, font=fonte(VERDANA_B, 17), fill=BRANCO)
        d.text((74, 33), linha2, font=fonte(VERDANA_B, 13), fill=AMARELO if i % 2 == 0 else BRANCO)
        # "botão" piscante à direita
        bx, by, bw, bh = 362, 18, 96, 24
        d.rectangle([bx, by, bx + bw, by + bh], fill=(255, 204, 0) if i % 2 == 0 else (220, 0, 0))
        dd = serrilhado(ImageDraw.Draw(img))
        dd.rectangle([bx, by, bx + bw, by + bh], outline=BRANCO)
        dd.line([(bx, by + bh), (bx + bw, by + bh)], fill=(60, 60, 60))
        dd.line([(bx + bw, by), (bx + bw, by + bh)], fill=(60, 60, 60))
        bt = "CLIQUE AQUI!"
        tw, th = medir(dd, bt, fonte(VERDANA_B, 10))
        dd.text((bx + (bw - tw) // 2, by + 6), bt, font=fonte(VERDANA_B, 10), fill=PRETO if i % 2 == 0 else BRANCO)
        quadros.append(img)
    salvar_gif_animado(quadros, pasta / f"{nome}.gif", [1200] * len(quadros), cores=64)


def banners(pasta: Path):
    banner(pasta, "banner1", [("Precisa de um site?", "Fale com o Ceci!"), ("Precisa de um site?", "Sites, sistemas e automações")], ((26, 42, 108), (0, 0, 64)))
    banner(pasta, "banner2", [("Conheça meus projetos", "Sites institucionais e mais"), ("Conheça meus projetos", "Veja o portfólio completo!")], ((40, 60, 130), (10, 20, 70)))
    banner(pasta, "banner3", [("Assine o Livro de Visitas!", "Deixe o seu recado"), ("Assine o Livro de Visitas!", "É rapidinho!")], ((60, 40, 120), (20, 10, 70)))


# ---------------------------------------------------------------- contador

def digitos(pasta: Path):
    for n in range(10):
        img = Image.new("RGB", (13, 20), PRETO)
        d = serrilhado(ImageDraw.Draw(img))
        d.rectangle([0, 0, 12, 19], outline=(90, 90, 90))
        texto_centro(d, 13, 20, str(n), fonte(VERDANA_B, 13), (0, 255, 0))
        salvar_gif(img, pasta / f"dig{n}.gif", 8)


# ---------------------------------------------------------------- animados

def construcao(pasta: Path):
    w, h = 140, 70
    quadros = []
    for passo in range(4):
        img = Image.new("RGB", (w, h), (255, 204, 0))
        d = serrilhado(ImageDraw.Draw(img))
        for faixa_y in (0, h - 12):
            for k in range(-2, 20):
                x0 = k * 16 + passo * 4
                d.polygon([(x0, faixa_y + 12), (x0 + 8, faixa_y + 12), (x0 + 20, faixa_y), (x0 + 12, faixa_y)], fill=PRETO)
        d.rectangle([0, 12, w - 1, h - 13], fill=(255, 204, 0))
        texto_centro(d, w, 46, "EM", fonte(VERDANA_B, 12), PRETO, dy=12 - 4)
        texto_centro(d, w, 46, "CONSTRUÇÃO", fonte(VERDANA_B, 13), (200, 0, 0) if passo % 2 == 0 else PRETO, dy=12 + 10)
        d.rectangle([0, 0, w - 1, h - 1], outline=PRETO)
        quadros.append(img)
    salvar_gif_animado(quadros, pasta / "construcao.gif", 180, cores=8)


def novo(pasta: Path):
    quadros = []
    for i in range(2):
        img = Image.new("RGB", (34, 13), (220, 0, 0) if i == 0 else BRANCO)
        d = serrilhado(ImageDraw.Draw(img))
        texto_centro(d, 34, 13, "NOVO!", fonte(VERDANA_B, 9), BRANCO if i == 0 else (220, 0, 0))
        quadros.append(img)
    salvar_gif_animado(quadros, pasta / "novo.gif", 500, cores=4)


def email(pasta: Path):
    quadros = []
    for i in range(2):
        img = Image.new("RGB", (32, 22), BRANCO)
        d = ImageDraw.Draw(img)
        d.rectangle([2, 4, 29, 20], fill=(255, 255, 230) if i == 0 else (255, 240, 150), outline=PRETO)
        d.line([(2, 4), (15, 13), (29, 4)], fill=PRETO)
        if i == 1:
            d.ellipse([22, 0, 30, 8], fill=(220, 0, 0))
        quadros.append(img)
    salvar_gif_animado(quadros, pasta / "email.gif", 600, cores=8)


# ---------------------------------------------------------------- miniaturas e foto

PALETAS = [
    ((40, 40, 40), (230, 120, 20), (245, 245, 245)),
    ((10, 50, 110), (190, 30, 40), (240, 244, 250)),
    ((30, 70, 40), (200, 160, 40), (245, 245, 238)),
    ((70, 30, 90), (230, 90, 150), (248, 242, 248)),
    ((20, 90, 100), (40, 170, 200), (240, 248, 250)),
    ((90, 50, 20), (210, 140, 60), (250, 245, 236)),
]


def tela_monitor(w: int, h: int, nome: str, paleta, escala: float) -> Image.Image:
    """Desenho de um monitor CRT bege com um site esquemático na tela."""
    img = Image.new("RGB", (w, h), (255, 255, 255))
    d = ImageDraw.Draw(img)
    s = escala
    # gabinete
    d.rectangle([int(4 * s), int(2 * s), w - int(4 * s), h - int(14 * s)], fill=(214, 206, 186), outline=(120, 112, 96))
    # pé
    d.rectangle([w // 2 - int(18 * s), h - int(14 * s), w // 2 + int(18 * s), h - int(8 * s)], fill=(196, 188, 168), outline=(120, 112, 96))
    d.rectangle([w // 2 - int(30 * s), h - int(8 * s), w // 2 + int(30 * s), h - int(3 * s)], fill=(204, 196, 176), outline=(120, 112, 96))
    # tela
    tx0, ty0, tx1, ty1 = int(12 * s), int(9 * s), w - int(12 * s), h - int(22 * s)
    d.rectangle([tx0 - 1, ty0 - 1, tx1 + 1, ty1 + 1], fill=(30, 30, 30))
    escuro, destaque, claro = paleta
    d.rectangle([tx0, ty0, tx1, ty1], fill=claro)
    tw = tx1 - tx0
    th = ty1 - ty0
    d.rectangle([tx0, ty0, tx1, ty0 + int(th * 0.16)], fill=escuro)
    dd = serrilhado(ImageDraw.Draw(img))
    tam = max(7, int(9 * s))
    f = fonte(VERDANA_B, tam)
    rot = nome if dd.textlength(nome, font=f) < tw - 6 else nome.split(" ")[0]
    dd.text((tx0 + 3, ty0 + max(1, int(th * 0.16 - tam) // 2)), rot, font=f, fill=BRANCO)
    # faixa de destaque (hero)
    hy0 = ty0 + int(th * 0.2)
    hy1 = ty0 + int(th * 0.52)
    d.rectangle([tx0 + 3, hy0, tx1 - 3, hy1], fill=misturar(destaque, claro, 0.35))
    d.rectangle([tx0 + 6, hy0 + 4, tx0 + int(tw * 0.5), hy0 + 4 + max(2, int(4 * s))], fill=escuro)
    d.rectangle([tx0 + 6, hy0 + 6 + max(2, int(5 * s)), tx0 + int(tw * 0.35), hy0 + 6 + max(4, int(8 * s))], fill=destaque)
    # colunas
    cy0 = hy1 + 4
    colw = (tw - 12) // 3
    for i in range(3):
        cx = tx0 + 3 + i * (colw + 3)
        d.rectangle([cx, cy0, cx + colw, ty1 - 3], fill=misturar(escuro, claro, 0.85))
        for k in range(3):
            ly = cy0 + 3 + k * max(3, int(4 * s))
            if ly < ty1 - 4:
                d.line([(cx + 2, ly), (cx + colw - 3, ly)], fill=misturar(escuro, claro, 0.5))
    # reflexo e LED
    d.line([(tx0 + 2, ty0 + 2), (tx0 + int(tw * 0.25), ty0 + 2)], fill=BRANCO)
    d.rectangle([w - int(20 * s), h - int(19 * s), w - int(17 * s), h - int(17 * s)], fill=(0, 200, 0))
    return img


def miniaturas(pasta: Path, projetos: list[str]):
    for i, nome in enumerate(projetos):
        paleta = PALETAS[i % len(PALETAS)]
        salvar_jpg(tela_monitor(120, 90, nome, paleta, 1.0), pasta / f"proj{i}.jpg")
        salvar_jpg(tela_monitor(320, 240, nome, paleta, 2.66), pasta / f"proj{i}_g.jpg", 78)


def foto(pasta: Path):
    w, h = 100, 130
    img = degrade(w, h, (200, 205, 215), (140, 145, 160))
    d = ImageDraw.Draw(img)
    d.ellipse([30, 22, 70, 66], fill=(110, 115, 130))
    d.pieslice([12, 70, 88, 160], 180, 360, fill=(110, 115, 130))
    dd = serrilhado(ImageDraw.Draw(img))
    texto_centro(dd, w, 14, "FOTO", fonte(VERDANA_B, 11), BRANCO, sombra=(60, 60, 70), dy=96)
    texto_centro(dd, w, 14, "[preencher]", fonte(VERDANA, 9), BRANCO, sombra=(60, 60, 70), dy=110)
    d.rectangle([0, 0, w - 1, h - 1], outline=(60, 60, 70))
    salvar_jpg(img, pasta / "foto.jpg", 80)


def gerar_imagens(pasta: Path, nomes_projetos: list[str]):
    pasta.mkdir(parents=True, exist_ok=True)
    spacer(pasta)
    fundos(pasta)
    seta(pasta)
    estrela(pasta)
    impressora(pasta)
    logotipo(pasta)
    botoes_laterais(pasta)
    for nome, rotulo in FAIXAS.items():
        faixa(pasta, nome, rotulo)
    faixa(pasta, "projeto", "Detalhes do Projeto", w=500)
    selos(pasta)
    banners(pasta)
    digitos(pasta)
    construcao(pasta)
    novo(pasta)
    email(pasta)
    miniaturas(pasta, nomes_projetos)
    foto(pasta)
