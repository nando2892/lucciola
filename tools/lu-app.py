#!/usr/bin/env python3
"""Porta la Lu di design/lu/ nell'app dei bambini (LUC-125). Fonte unica: design/lu/genera_lu.py.

Rigenera in app.html i pezzi tra i segnaposto (stesso schema di tools/lu-sito.py):
  <!-- LU:nome -->...<!-- /LU:nome -->   Lu disegnata inline (si anima con lu-motion.css)
  /* LU:motion */.../* /LU:motion */     copia di design/lu/lu-motion.css
Le pose che cambiano (chat e giochi) stanno in <template id="luPosa-NOME"> con prefisso "luxNOME_":
il JS le copia con un prefisso nuovo a ogni uso (luPosa), cosi' gli id dei gradienti non si ripetono.
Uso, dopo ogni modifica di Sofia:
  python3 -I tools/lu-app.py && node tools/sync-app.mjs
"""
import pathlib
import re
import sys

RADICE = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RADICE / "design" / "lu"))
import genera_lu as g  # noqa: E402

PAGINA = RADICE / "app.html"
DECORATIVA = 'aria-hidden="true" focusable="false"'


def mark():
    """Logo della barra: la testa di Lu come nell'icona, senza sfondo (come il sito)."""
    e = dict(g.ESPRESSIONI["felice"], braccia=[])
    gradienti = g.defs("m").removeprefix("<defs>").removesuffix("</defs>").strip()
    return (f'{gradienti}\n  <symbol id="lu" viewBox="39 -6 162 162">'
            f'<path d="M92 134Q120 147 148 134L150 142Q120 157 90 142Z" fill="{g.FOGLIA}"/>'
            f'{g.testa("m", e)}</symbol>')


def inline(p, nome, classi="", extra=""):
    return g.lu(p, nome, attr=f'class="lu lu--{nome}{" " + classi if classi else ""}" {DECORATIVA}{extra}')


# pose che il JS cambia: chat (ascolta, vicina) e giochi (base, felice, incoraggia, pensa)
POSE = ["base", "felice", "ascolta", "vicina", "incoraggia", "pensa"]


def pose():
    return "".join(f'<template id="luPosa-{n}">{inline(f"lux{n}_", n)}</template>' for n in POSE)


PEZZI = {
    "mark": mark,
    # Casa e primo avvio: saluto (lu-identita §4)
    "casa": lambda: inline("c", "base"),
    "avvio": lambda: inline("v", "base"),
    # fine partita: stella guadagnata
    "fine": lambda: inline("f", "festeggia", "fineLu", ' id="fineLu"'),
    # SOLO sfera del respiro: occhi chiusi, respira con la sfera
    "respiro": lambda: inline("r", "calma", extra=' id="luRespiro"'),
    "pose": pose,
}


def main():
    testo = PAGINA.read_text()
    for nome, fai in PEZZI.items():
        segno = re.compile(rf"(<!-- LU:{nome} -->).*?(<!-- /LU:{nome} -->)", re.S)
        if not segno.search(testo):
            sys.exit(f"manca il segnaposto LU:{nome} in app.html")
        testo = segno.sub(lambda m: m[1] + fai() + m[2], testo, count=1)
    css = (RADICE / "design" / "lu" / "lu-motion.css").read_text().strip()
    segno = re.compile(r"(/\* LU:motion \*/).*?(/\* /LU:motion \*/)", re.S)
    if not segno.search(testo):
        sys.exit("manca il segnaposto LU:motion in app.html")
    testo = segno.sub(lambda m: f"{m[1]}\n{css}\n{m[2]}", testo, count=1)
    PAGINA.write_text(testo)
    print("Lu aggiornata in app.html: " + ", ".join(PEZZI) + ", motion")


if __name__ == "__main__":
    main()
