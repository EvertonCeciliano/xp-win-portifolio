"""Confere public/portfolio-2002/.

- links internos (href, src, background) e imagens citadas no HTML e no JS existem;
- .htm/.css/.js em ISO-8859-1 com CRLF, sem sinais de UTF-8 (mojibake);
- DOCTYPE e <meta> de charset em todas as páginas;
- nenhuma construção proibida (HTML5, CSS3, JS moderno etc.).

Uso: python3 scripts/portfolio-2002/verificar.py   (sai com código 1 se achar problema)
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent.parent
PASTA = RAIZ / "public" / "portfolio-2002"
DOCTYPE = '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">'
META = '<meta http-equiv="Content-Type" content="text/html; charset=iso-8859-1">'

PROIBIDO_HTML = [
    (r"<!DOCTYPE html>", "DOCTYPE HTML5"),
    (r"<(header|nav|section|article|aside|footer|main|figure|figcaption|video|audio|canvas|svg|picture|source|template|dialog|details|summary|mark|time)\b", "elemento HTML5/SVG/canvas"),
    (r"<meta\s+charset", "<meta charset> (HTML5)"),
    (r"\sdata-[a-z-]+=", "atributo data-*"),
    (r"\saria-[a-z]+=", "atributo aria-*"),
    (r"\s(placeholder|required|autofocus|autocomplete|pattern|contenteditable|draggable|hidden|async|defer)\b(=|\s|>)", "atributo HTML5"),
    (r'type="(email|tel|url|number|date|search|color|range)"', "input HTML5"),
    (r"\sstyle=", "style inline (use CSS 1 ou atributos de HTML)"),
    (r"<iframe", "iframe"),
]

PROIBIDO_CSS = [
    (r"border-radius|box-shadow|text-shadow|opacity|rgba\(|hsla?\(|linear-gradient|radial-gradient|transition|transform|animation|@keyframes|@font-face|display:\s*(flex|grid|inline-flex|inline-block)|flex|grid-|calc\(|var\(|--[a-z]|::|:nth-|:not\(|vh|vw|rem\b|@import|position:\s*fixed|filter:|mix-blend|backdrop|mask", "CSS3/moderno"),
]

PROIBIDO_JS = [
    (r"\blet\s|\bconst\s", "let/const"),
    (r"=>", "arrow function"),
    (r"`", "template literal"),
    (r"\bfetch\(|\bPromise\b|\basync\b|\bawait\b", "fetch/Promise/async"),
    (r"localStorage|sessionStorage|JSON\.|XMLHttpRequest", "API moderna (ou fora de 2002)"),
    (r"addEventListener|querySelector|classList|dataset|textContent", "DOM moderno"),
    (r"\.(forEach|map|filter|reduce|some|every|indexOf|lastIndexOf)\(.*\bfunction\b", "método de Array ES5"),
    (r"\bclass\s+[A-Z]|\bimport\s|\bexport\s|\.\.\.|Symbol|Object\.(keys|assign|create|defineProperty)|Array\.isArray", "ES5+/ES6"),
    (r"canvas|getContext|requestAnimationFrame", "canvas/animação moderna"),
]

problemas: list[str] = []


def ler_latin1(arq: Path) -> str:
    dados = arq.read_bytes()
    if b"\n" in dados.replace(b"\r\n", b""):
        problemas.append(f"{arq.name}: tem LF sem CR (esperado CRLF)")
    if b"\r" in dados.replace(b"\r\n", b""):
        problemas.append(f"{arq.name}: tem CR solto")
    texto = dados.decode("iso-8859-1")
    if re.search(r"[ÃÂ][\x80-\xBF]", texto):
        problemas.append(f"{arq.name}: parece UTF-8 gravado como Latin-1 (mojibake)")
    try:
        dados.decode("utf-8")
        if any(b > 0x7F for b in dados):
            problemas.append(f"{arq.name}: bytes acentuados são UTF-8 válido (deveria ser ISO-8859-1)")
    except UnicodeDecodeError:
        pass
    return texto


def alvo_local(origem: Path, ref: str) -> Path | None:
    ref = ref.strip()
    if not ref or ref.startswith(("#", "http://", "https://", "mailto:", "javascript:")):
        return None
    ref = ref.split("#")[0].split("?")[0]
    if not ref:
        return None
    return (origem.parent / ref).resolve()


def verificar_html(arq: Path, texto: str):
    if not texto.startswith(DOCTYPE):
        problemas.append(f"{arq.name}: DOCTYPE diferente de HTML 4.01 Transitional sem URL")
    if META not in texto:
        problemas.append(f"{arq.name}: falta a <meta> de charset iso-8859-1")
    for padrao, nome in PROIBIDO_HTML:
        for m in re.finditer(padrao, texto, re.I):
            problemas.append(f"{arq.name}: {nome}: {m.group(0).strip()}")
    for m in re.finditer(r'\b(?:href|src|background)="([^"]*)"', texto, re.I):
        alvo = alvo_local(arq, m.group(1))
        if alvo is not None and not alvo.exists():
            problemas.append(f"{arq.name}: link/imagem inexistente: {m.group(1)}")
    # scripts dentro da página
    for bloco in re.findall(r"<script[^>]*>(.*?)</script>", texto, re.S | re.I):
        verificar_js_texto(arq.name, bloco)
    # handlers inline
    for m in re.finditer(r'\son[a-z]+="([^"]*)"', texto, re.I):
        verificar_js_texto(arq.name, m.group(1))


def verificar_js_texto(nome: str, texto: str):
    for padrao, rotulo in PROIBIDO_JS:
        for m in re.finditer(padrao, texto):
            problemas.append(f"{nome}: {rotulo}: {m.group(0)[:60]}")


def verificar_js(arq: Path, texto: str):
    verificar_js_texto(arq.name, texto)
    # imagens e páginas citadas em strings do JS
    for m in re.finditer(r'["\'](imagens/[A-Za-z0-9_.-]+\.(?:gif|jpg)|[a-z]+\.htm)["\']', texto):
        if not (PASTA / m.group(1)).exists():
            problemas.append(f"{arq.name}: arquivo citado não existe: {m.group(1)}")
    # imagens montadas em partes: "imagens/btn_" + nome + "_on.gif", proj + ".jpg"
    if arq.name == "rollover.js":
        botoes = re.search(r"new Array\(([^)]*)\)", texto).group(1)
        for b in re.findall(r'"([a-z]+)"', botoes):
            for suf in ("", "_on"):
                if not (PASTA / f"imagens/btn_{b}{suf}.gif").exists():
                    problemas.append(f"rollover.js: falta imagens/btn_{b}{suf}.gif")
    if arq.name == "data.js":
        for img in re.findall(r'new Projeto\([^)]*"(proj\d+)"\)', texto):
            for suf in (".jpg", "_g.jpg"):
                if not (PASTA / f"imagens/{img}{suf}").exists():
                    problemas.append(f"data.js: falta imagens/{img}{suf}")
        for pag in re.findall(r'paginasCategorias\["\w+"\]\s*=\s*"([^"]+)"', texto):
            if not (PASTA / pag).exists():
                problemas.append(f"data.js: página de categoria não existe: {pag}")
    if arq.name == "funcoes.js":
        for d in range(10):
            if not (PASTA / f"imagens/dig{d}.gif").exists():
                problemas.append(f"funcoes.js: falta imagens/dig{d}.gif")


def verificar_css(arq: Path, texto: str):
    sem_comentarios = re.sub(r"/\*.*?\*/", "", texto, flags=re.S)
    for padrao, nome in PROIBIDO_CSS:
        for m in re.finditer(padrao, sem_comentarios, re.I):
            problemas.append(f"{arq.name}: {nome}: {m.group(0)}")


def main():
    if not PASTA.exists():
        print(f"Pasta não encontrada: {PASTA}")
        sys.exit(1)
    htm = sorted(PASTA.glob("*.htm"))
    css = sorted((PASTA / "css").glob("*.css"))
    js = sorted((PASTA / "js").glob("*.js"))
    for arq in htm:
        verificar_html(arq, ler_latin1(arq))
    for arq in css:
        verificar_css(arq, ler_latin1(arq))
    for arq in js:
        verificar_js(arq, ler_latin1(arq))

    imagens = sorted((PASTA / "imagens").iterdir())
    for img in imagens:
        if img.suffix.lower() not in (".gif", ".jpg"):
            problemas.append(f"imagens/{img.name}: formato fora de GIF/JPEG")

    # acentos: confere algumas palavras que precisam aparecer certas
    index = (PASTA / "index.htm").read_bytes().decode("iso-8859-1")
    for palavra in ("Início", "Currículo", "Você", "homepage", "Copyright &copy; 2002"):
        if palavra not in index:
            problemas.append(f"index.htm: não achei '{palavra}'")

    print(f"Conferidos: {len(htm)} páginas, {len(css)} CSS, {len(js)} JS, {len(imagens)} imagens.")
    if problemas:
        print(f"\n{len(problemas)} problema(s):")
        for p in problemas:
            print(" -", p)
        sys.exit(1)
    print("Tudo certo: links e imagens existem, codificação ISO-8859-1 + CRLF, nada proibido.")


if __name__ == "__main__":
    main()
