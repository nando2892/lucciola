#!/usr/bin/env python3
"""Porta la Lu di design/lu/ nel sito (LUC-106). Fonte unica: design/lu/genera_lu.py.

Rigenera in index.html i pezzi tra i segnaposto:
  <!-- LU:nome -->...<!-- /LU:nome -->   Lu disegnata inline (si anima con lu-motion.css)
  /* LU:motion */.../* /LU:motion */     copia di design/lu/lu-motion.css
Uso, dopo ogni modifica di Sofia:
  python3 -I tools/lu-sito.py && sh tools/sync-web.sh
"""
import pathlib
import re
import sys

RADICE = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RADICE / "design" / "lu"))
import genera_lu as g  # noqa: E402

PAGINA = RADICE / "index.html"


def mark():
    """Logo della barra e avatar della chat: la testa di Lu come nell'icona dell'app, senza sfondo."""
    e = dict(g.ESPRESSIONI["felice"], braccia=[])
    gradienti = g.defs("m").removeprefix("<defs>").removesuffix("</defs>").strip()
    return (f'{gradienti}\n    <symbol id="mark" viewBox="39 -6 162 162">'
            f'<path d="M92 134Q120 147 148 134L150 142Q120 157 90 142Z" fill="{g.FOGLIA}"/>'
            f'{g.testa("m", e)}</symbol>')


PEZZI = {
    "mark": mark,
    # hero: Lu saluta. L'etichetta resta tradotta da testi/ (G8)
    "hero": lambda: g.lu("h", "felice", attr='class="lu lu--felice" role="img" '
                         'data-t-attr="aria-label=comune.lu.immagine" aria-label="Lu, la lucciola tutor"'),
    # pagina Tutor: accanto al titolo che la presenta, decorativa (il testo dice gia' chi e')
    "tutor": lambda: g.lu("t", "base", attr='class="lu lu--base" aria-hidden="true" focusable="false"'),
}


def main():
    testo = PAGINA.read_text()
    for nome, fai in PEZZI.items():
        segno = re.compile(rf"(<!-- LU:{nome} -->).*?(<!-- /LU:{nome} -->)", re.S)
        if not segno.search(testo):
            sys.exit(f"manca il segnaposto LU:{nome} in index.html")
        testo = segno.sub(lambda m: m[1] + fai() + m[2], testo, count=1)
    css = (RADICE / "design" / "lu" / "lu-motion.css").read_text().strip()
    segno = re.compile(r"(/\* LU:motion \*/).*?(/\* /LU:motion \*/)", re.S)
    if not segno.search(testo):
        sys.exit("manca il segnaposto LU:motion in index.html")
    testo = segno.sub(lambda m: f"{m[1]}\n{css}\n{m[2]}", testo, count=1)
    PAGINA.write_text(testo)
    print("Lu aggiornata in index.html: " + ", ".join(PEZZI) + ", motion")


if __name__ == "__main__":
    main()
