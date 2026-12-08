#!/usr/bin/env python3
"""Barre dei Passi del problema, monete e banconote, icone dell'Agenda (LUC-238, Sofia).

Uso:  python3 -I design/strumenti-v2/disegni-238.py

Escono:
  img/strumenti/barre/<id>.svg     4 barre (§13.3 passo 3), caselle vuote per le carte dei numeri
  img/strumenti/soldi/<id>.svg     8 monete e 7 banconote (§12.4), disegno semplice, grandezze in scala
  img/strumenti/agenda/<id>.svg    27 icone a linea 24 x 24 (§10.4): 14 materie, 5 cose da fare, 8 oggetti
  dati/strumenti-disegni.json      id, nome per il lettore di schermo, file (e caselle delle barre)
  design/strumenti-v2/disegni-238.html   anteprima
Colori solo dai token (design/lucciola-tokens.css).
"""
import json
import os

QUI = os.path.dirname(os.path.abspath(__file__))
RADICE = os.path.normpath(os.path.join(QUI, "..", ".."))

NAVY = "#1C2340"
NAVY_BODY = "#26305C"
WHITE = "#FFFFFF"
MUTED = "#5B6280"
GLOW = "#FFC83D"
GLOW_SOFT = "#FFEDB5"
MINT = "#9FE3CF"
PERI = "#C9D3FF"
PEACH = "#FFB4A6"
CREAM = "#FFF4D6"
SAGE_LINE = "#D7E0D4"
LEGNO = "#D49A6A"
GRIGIO = "#C3C9D6"

F_LETTER = "Atkinson Hyperlegible,Lexend,Verdana,sans-serif"
F_READ = "Lexend,Verdana,sans-serif"


def scrivi(rel, s):
    p = os.path.join(RADICE, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(s)


def testo(x, y, t, size=16, weight=400, anchor="middle", font=F_READ, fill=NAVY):
    return (f'<text x="{x}" y="{y}" font-family="{font}" font-size="{size}" font-weight="{weight}" '
            f'fill="{fill}" text-anchor="{anchor}">{t}</text>')


# ------------------------------------------------------------------ barre
# Ogni barra: 320 x 168. Le caselle (tratteggiate, bianche) sono dove il bambino mette le carte dei numeri:
# restano vuote nel disegno. Le situazioni si distinguono per forma (non solo colore) e hanno il nome scritto.
BW, BH = 320, 168


def casella(x, y, ruolo, caselle, w=44, h=30):
    caselle.append({"ruolo": ruolo, "x": x, "y": y, "w": w, "h": h})
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{WHITE}" stroke="{NAVY}" '
            f'stroke-width="2" stroke-dasharray="5 4"/>')


def graffa_su(x0, x1, y):
    """Graffa sopra una barra, punta in alto al centro."""
    m = (x0 + x1) / 2
    return (f'<path d="M{x0} {y}c0-8 4-10 10-10H{m-8}c4 0 8-2 8-8c0 6 4 8 8 8H{x1-10}c6 0 10 2 10 10" '
            f'fill="none" stroke="{NAVY}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')


def barra(x, y, w, h, fill, extra=""):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="{fill}" stroke="{NAVY}" '
            f'stroke-width="2.5" {extra}/>')


def tratteggio(x, y, w, h, pid):
    return (f'<defs><pattern id="{pid}" width="10" height="10" patternUnits="userSpaceOnUse" '
            f'patternTransform="rotate(45)"><path d="M0 0V10" stroke="{MUTED}" stroke-width="2"/></pattern></defs>'
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="url(#{pid})" stroke="{NAVY}" '
            f'stroke-width="2.5" stroke-dasharray="7 5"/>')


def barre():
    out = []
    # Metto insieme: due parti una accanto all'altra, sopra la graffa del tutto
    c = []
    corpo = [testo(16, 26, "Metto insieme", 17, 600, "start"),
             casella(138, 40, "tutto", c),
             graffa_su(24, 296, 96),
             barra(24, 100, 150, 48, MINT), barra(174, 100, 122, 48, PERI),
             casella(77, 109, "parte", c), casella(213, 109, "parte", c)]
    out.append(("metto-insieme", "Metto insieme: due parti formano il tutto",
                "Due barre una accanto all'altra; sopra, una graffa per il tutto. Tre caselle vuote: due parti e il tutto.",
                corpo, c))
    # Tolgo o resta: il tutto sopra; sotto, la parte che resta e la parte tolta (tratteggiata, con la freccia che esce)
    c = []
    corpo = [testo(16, 26, "Tolgo o resta", 17, 600, "start"),
             barra(24, 38, 272, 44, GLOW_SOFT), casella(138, 45, "tutto", c),
             barra(24, 104, 160, 44, MINT), casella(82, 111, "resta", c),
             tratteggio(184, 104, 112, 44, "tg"),
             f'<rect x="218" y="111" width="44" height="30" rx="8" fill="{WHITE}"/>',
             casella(218, 111, "tolgo", c),
             f'<path d="M244 156c10 6 24 6 34 0" fill="none" stroke="{NAVY}" stroke-width="2" stroke-linecap="round"/>'
             f'<path d="m272 151 7 5-6 6" fill="none" stroke="{NAVY}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>']
    out.append(("tolgo-resta", "Tolgo o resta: dal tutto si toglie una parte",
                "Una barra lunga per il tutto; sotto, la parte che resta piena e la parte tolta tratteggiata. Tre caselle vuote.",
                corpo, c))
    # Confronto: due barre allineate a sinistra; la differenza è il pezzo tratteggiato con la doppia freccia
    c = []
    corpo = [testo(16, 26, "Confronto", 17, 600, "start"),
             barra(24, 40, 272, 44, PERI), casella(138, 47, "grande", c),
             barra(24, 104, 168, 44, MINT), casella(86, 111, "piccola", c),
             f'<rect x="192" y="104" width="104" height="44" rx="6" fill="none" stroke="{NAVY}" stroke-width="2" stroke-dasharray="6 5"/>',
             f'<path d="M194 92H294" stroke="{NAVY}" stroke-width="2"/>'
             f'<path d="m201 87-7 5 7 5M287 87l7 5-7 5" fill="none" stroke="{NAVY}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
             casella(222, 111, "differenza", c)]
    out.append(("confronto", "Confronto: due barre, la differenza è il pezzo che manca",
                "Due barre allineate a sinistra, una più corta; il pezzo che manca è tratteggiato con una doppia freccia. Tre caselle vuote.",
                corpo, c))
    # Gruppi uguali: una barra divisa in 4 parti uguali, sopra la graffa del tutto
    c = []
    corpo = [testo(16, 26, "Gruppi uguali", 17, 600, "start"),
             casella(138, 40, "tutto", c),
             graffa_su(24, 296, 96)]
    for i in range(4):
        x = 24 + 68 * i
        corpo.append(barra(x, 100, 68, 48, GLOW_SOFT))
        corpo.append(f'<circle cx="{x+34}" cy="124" r="4" fill="{NAVY}"/>')
    corpo.append(casella(36, 109, "in ogni gruppo", c, w=44))
    corpo.append(f'<path d="M24 158H296" stroke="{NAVY}" stroke-width="2"/>'
                 f'<path d="M24 153v10M92 153v10M160 153v10M228 153v10M296 153v10" stroke="{NAVY}" stroke-width="2"/>')
    corpo.append(f'<rect x="250" y="40" width="46" height="30" rx="8" fill="{WHITE}" stroke="{NAVY}" stroke-width="2" stroke-dasharray="5 4"/>')
    c.append({"ruolo": "gruppi", "x": 250, "y": 40, "w": 46, "h": 30})
    corpo.append(f'<g fill="{NAVY}"><circle cx="226" cy="49" r="3"/><circle cx="236" cy="49" r="3"/>'
                 f'<circle cx="226" cy="61" r="3"/><circle cx="236" cy="61" r="3"/></g>')
    out.append(("gruppi-uguali", "Gruppi uguali: una barra divisa in parti uguali",
                "Una barra divisa in 4 parti uguali con un pallino ciascuna; sopra, la graffa del tutto. "
                "Caselle vuote: il tutto, quanti gruppi, quanti in ogni gruppo.",
                corpo, c))
    dati = []
    for bid, nome, desc, corpo, cas in out:
        s = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {BW} {BH}" width="{BW}" height="{BH}" '
             f'role="img" aria-labelledby="t-{bid} d-{bid}"><title id="t-{bid}">{nome}</title>'
             f'<desc id="d-{bid}">{desc}</desc>\n'
             f'<rect width="{BW}" height="{BH}" rx="16" fill="{CREAM}"/>\n' + "\n".join(corpo) + "\n</svg>\n")
        scrivi(f"img/strumenti/barre/{bid}.svg", s)
        dati.append({"id": bid, "nome": nome, "file": f"img/strumenti/barre/{bid}.svg",
                     "viewBox": f"0 0 {BW} {BH}", "caselle": cas})
    return dati


# ------------------------------------------------------------------ soldi
# Monete: diametri veri in mm; 1 mm = 3.6 unità, viewBox 100 x 100 per tutte: si vedono in scala tra loro.
MONETE = [("moneta-1c", "1", "cent", "1 centesimo", 16.25, "rame"),
          ("moneta-2c", "2", "cent", "2 centesimi", 18.75, "rame"),
          ("moneta-5c", "5", "cent", "5 centesimi", 21.25, "rame"),
          ("moneta-10c", "10", "cent", "10 centesimi", 19.75, "oro"),
          ("moneta-20c", "20", "cent", "20 centesimi", 22.25, "oro"),
          ("moneta-50c", "50", "cent", "50 centesimi", 24.25, "oro"),
          ("moneta-1e", "1", "€", "1 euro", 23.25, "bi1"),
          ("moneta-2e", "2", "€", "2 euro", 25.75, "bi2")]
# Banconote: misure vere in mm (1 mm = 1 unità), viewBox 170 x 90 per tutte. Tinta vicina a quella vera,
# solo dai token; niente disegni delle banconote vere: un arco (ponte) semplice e il valore.
BANCONOTE = [("banconota-5", "5", "5 euro", 120, 62, GRIGIO),
             ("banconota-10", "10", "10 euro", 127, 67, PEACH),
             ("banconota-20", "20", "20 euro", 133, 72, PERI),
             ("banconota-50", "50", "50 euro", 140, 77, GLOW),
             ("banconota-100", "100", "100 euro", 147, 82, MINT),
             ("banconota-200", "200", "200 euro", 153, 77, LEGNO),
             ("banconota-500", "500", "500 euro", 160, 82, NAVY_BODY)]


def moneta(mid, v, u, nome, mm, metallo):
    r = mm * 3.6 / 2
    cx = cy = 50
    p = []
    if metallo == "rame":
        p.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{LEGNO}" stroke="{NAVY}" stroke-width="2.5"/>')
        p.append(f'<circle cx="{cx}" cy="{cy}" r="{r-4}" fill="none" stroke="{NAVY}" stroke-width="1.2"/>')
    elif metallo == "oro":
        p.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{GLOW}" stroke="{NAVY}" stroke-width="2.5"/>')
        p.append(f'<circle cx="{cx}" cy="{cy}" r="{r-4}" fill="none" stroke="{NAVY}" stroke-width="1.2"/>')
    else:  # bimetallica: 1 € anello oro e centro argento; 2 € il contrario
        anello, centro = (GLOW, GRIGIO) if metallo == "bi1" else (GRIGIO, GLOW)
        p.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{anello}" stroke="{NAVY}" stroke-width="2.5"/>')
        p.append(f'<circle cx="{cx}" cy="{cy}" r="{r*0.7}" fill="{centro}" stroke="{NAVY}" stroke-width="1.5"/>')
    size = 26 if len(v) == 1 else 22
    if u == "€":
        p.append(testo(cx, cy + 9, f"{v} €", size, 700, font=F_LETTER))
    else:
        p.append(testo(cx, cy + 4, v, size, 700, font=F_LETTER))
        p.append(testo(cx, cy + 17, "cent", 11, 600, font=F_LETTER))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100" '
            f'role="img"><title>Moneta da {nome}</title>\n' + "\n".join(p) + "\n</svg>\n")


def banconota(bid, v, nome, w, h, fill):
    x, y = (170 - w) / 2, (90 - h) / 2
    scuro = fill == NAVY_BODY
    ink = WHITE if scuro else NAVY
    p = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="5" fill="{fill}" stroke="{NAVY}" stroke-width="2.5"/>',
         # arco semplice (non è il disegno vero)
         f'<path d="M{x+w*0.52} {y+h-8}V{y+h*0.5}a{w*0.16} {w*0.16} 0 0 1 {w*0.32} 0V{y+h-8}" fill="none" '
         f'stroke="{ink}" stroke-width="2" opacity=".55"/>',
         f'<path d="M{x+w*0.52} {y+h-8}H{x+w*0.84}" stroke="{ink}" stroke-width="2" opacity=".55"/>',
         # scritta piccola in alto, numero grande in basso: non si toccano
         testo(x + 9, y + 17, f"{v} €", 12, 700, "start", F_LETTER, ink),
         testo(x + w * 0.29, y + h - 9, v, 34 if len(v) < 3 else 30, 700, "middle", F_LETTER, ink)]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 90" width="170" height="90" '
            f'role="img"><title>Banconota da {nome}</title>\n' + "\n".join(p) + "\n</svg>\n")


def soldi():
    dati = []
    for mid, v, u, nome, mm, met in MONETE:
        scrivi(f"img/strumenti/soldi/{mid}.svg", moneta(mid, v, u, nome, mm, met))
        dati.append({"id": mid, "nome": f"Moneta da {nome}", "file": f"img/strumenti/soldi/{mid}.svg",
                     "mm": mm})
    for bid, v, nome, w, h, fill in BANCONOTE:
        scrivi(f"img/strumenti/soldi/{bid}.svg", banconota(bid, v, nome, w, h, fill))
        dati.append({"id": bid, "nome": f"Banconota da {nome}", "file": f"img/strumenti/soldi/{bid}.svg",
                     "mm": [w, h]})
    return dati


# ------------------------------------------------------------------ agenda
STILE_I = (f'<style>.i{{fill:none;stroke:{NAVY};stroke-width:2;stroke-linecap:round;stroke-linejoin:round}}'
           f'.dot{{fill:{NAVY};stroke:none}}</style>')

AGENDA = [
    # materie (§10.4)
    ("materia", "italiano", "Italiano",
     '<g class="i"><path d="M4 20h10"/><path d="M19.5 3.5c-6 1-10 6-11.5 12.5l2 .5c3-1 6-3.5 8-7l-3 .5c2-1.5 3.5-3.5 4.5-6.5z"/><path d="M8 16l-2.5 3"/></g>'),
    ("materia", "matematica", "Matematica",
     '<g class="i"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 3v18M3 12h18"/>'
     '<path d="M7.5 5.5v4M5.5 7.5h4M14.5 7.5h4M5.8 14.8l3.4 3.4M9.2 14.8l-3.4 3.4M14.5 16.5h4"/></g>'
     '<circle class="dot" cx="16.5" cy="14.6" r=".9"/><circle class="dot" cx="16.5" cy="18.4" r=".9"/>'),
    ("materia", "inglese", "Inglese",
     '<g class="i"><path d="M3 5.5A2.5 2.5 0 0 1 5.5 3h7A2.5 2.5 0 0 1 15 5.5v4a2.5 2.5 0 0 1-2.5 2.5H8l-3.5 3v-3A2.5 2.5 0 0 1 3 9.5z"/>'
     '<path d="M15 8h3.5A2.5 2.5 0 0 1 21 10.5v4a2.5 2.5 0 0 1-2.5 2.5V20l-3.5-3h-3.5A2.5 2.5 0 0 1 9 14.5V14"/></g>'),
    ("materia", "storia", "Storia",
     '<g class="i"><path d="M6 3h12M6 21h12"/><path d="M7.5 3c0 5 9 6 9 9s-9 4-9 9M16.5 3c0 5-9 6-9 9s9 4 9 9"/><path d="M10 18.5h4"/></g>'),
    ("materia", "geografia", "Geografia",
     '<g class="i"><path d="M3 6.5 8.5 4l7 2.5L21 4v13.5L15.5 20l-7-2.5L3 20z"/><path d="M8.5 4v13.5M15.5 6.5V20"/></g>'),
    ("materia", "scienze", "Scienze",
     '<g class="i"><path d="M9.5 3h5M10.5 3v6L4.8 18.3A1.8 1.8 0 0 0 6.4 21h11.2a1.8 1.8 0 0 0 1.6-2.7L13.5 9V3"/><path d="M7.3 14.5h9.4"/></g>'
     '<circle class="dot" cx="10.5" cy="17.5" r="1"/><circle class="dot" cx="14" cy="18.2" r=".9"/>'),
    ("materia", "tecnologia", "Tecnologia",
     '<g class="i"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>'
     '<circle cx="12" cy="12" r="6.5"/></g>'),
    ("materia", "arte", "Arte",
     '<g class="i"><path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/></g>'
     '<circle class="dot" cx="7.5" cy="11" r="1.3"/><circle class="dot" cx="10" cy="7" r="1.3"/><circle class="dot" cx="15" cy="7" r="1.3"/>'),
    ("materia", "musica", "Musica",
     '<g class="i"><path d="M9 17.5V5l11-2v12"/><path d="M9 9l11-2"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="15" r="2.5"/></g>'),
    ("materia", "motoria", "Motoria",
     '<g class="i"><path d="M3 16.5c0-1 .5-1.5 1.5-1.5H9l2-4 2.5 1.5c1 .6 2 1 3 1H19a2 2 0 0 1 2 2v2.5H3z"/><path d="M3 19.5h18"/>'
     '<path d="M9.5 9.5 11 7l3 1.5"/><path d="M13 15v-2M16 15v-1.5"/></g>'),
    ("materia", "religione", "Religione",
     '<g class="i"><path d="M8.5 11h7v9.5h-7z"/><path d="M12 11V9"/><path d="M12 3.5c-1.8 2-2.2 3.4-1.4 4.4.7.9 2.1.9 2.8 0 .8-1 .4-2.4-1.4-4.4z"/><path d="M6 20.5h12"/></g>'),
    ("materia", "alternativa", "Attività alternativa",
     '<g class="i"><path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4v-4a2 2 0 1 0 0-4z"/></g>'),
    ("materia", "civica", "Educazione civica",
     '<g class="i"><circle cx="8" cy="7" r="2.5"/><circle cx="16" cy="7" r="2.5"/><path d="M3.5 19v-3a4.5 4.5 0 0 1 9 0v3M11.5 19v-3a4.5 4.5 0 0 1 9 0v3"/><path d="M3 19h18"/></g>'),
    ("materia", "altro", "Altro",
     '<g class="i"><rect x="3" y="5" width="18" height="14" rx="4"/></g>'
     '<circle class="dot" cx="8" cy="12" r="1.4"/><circle class="dot" cx="12" cy="12" r="1.4"/><circle class="dot" cx="16" cy="12" r="1.4"/>'),
    # cosa fare
    ("cosa", "leggere", "Leggere",
     '<g class="i"><path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5z"/><path d="M12 6.5v13"/>'
     '<path d="M5.5 9h4M5.5 12h4M14.5 9h4M14.5 12h4"/></g>'),
    ("cosa", "scrivere", "Scrivere",
     '<g class="i"><path d="M15.5 4.5l4 4L9 19l-5 1 1-5z"/><path d="M13 7l4 4"/><path d="M14 20h6"/></g>'),
    ("cosa", "esercizi", "Esercizi",
     '<g class="i"><rect x="4" y="3" width="16" height="18" rx="2"/><rect x="7" y="6.5" width="3" height="3" rx=".6"/><rect x="7" y="11" width="3" height="3" rx=".6"/>'
     '<rect x="7" y="15.5" width="3" height="3" rx=".6"/><path d="M12.5 8h4.5M12.5 12.5h4.5M12.5 17h4.5"/></g>'),
    ("cosa", "studiare", "Studiare",
     '<g class="i"><path d="M3 19.5h18"/><rect x="4.5" y="15" width="15" height="4.5" rx="1"/><rect x="6" y="10.5" width="12" height="4.5" rx="1"/>'
     '<path d="M12 2.5a3 3 0 0 0-1.8 5.4c.4.3.8.8.8 1.4V10h2v-.7c0-.6.4-1.1.8-1.4A3 3 0 0 0 12 2.5z"/></g>'),
    ("cosa", "portare", "Portare a scuola",
     '<g class="i"><path d="M4 9.5A3.5 3.5 0 0 1 7.5 6h5A3.5 3.5 0 0 1 16 9.5V21H4z"/><path d="M7.5 6V4.5a2.5 2.5 0 0 1 5 0V6"/><path d="M6.5 14h7v4h-7z"/>'
     '<path d="M17 13h5M19.5 10.5 22 13l-2.5 2.5"/></g>'),
    # zaino
    ("zaino", "astuccio", "Astuccio",
     '<g class="i"><rect x="2.5" y="8" width="19" height="10" rx="4"/><path d="M6 11.5h12"/><path d="M16 11.5v3"/>'
     '<path d="M5 8l2.5-3.5h3L9 8"/></g>'),
    ("zaino", "diario", "Diario",
     '<g class="i"><path d="M6 3h12a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 18 21H6z"/><path d="M6 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2"/>'
     '<path d="M14 3v7l2-1.5 2 1.5V3"/><path d="M9 13h7M9 16h5"/></g>'),
    ("zaino", "merenda", "Merenda",
     '<g class="i"><path d="M12 8c-2-1.5-7-1.5-7 4.5 0 4.5 3 8 5 8 1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 5-3.5 5-8 0-6-5-6-7-4.5z"/>'
     '<path d="M12 8c0-2 .5-3.5 2-4.5"/><path d="M12.5 5.5c1.5-1.8 4-2 5-1.5-.5 1.8-2.5 2.8-5 1.5z"/></g>'),
    ("zaino", "borraccia", "Borraccia",
     '<g class="i"><rect x="10" y="2.5" width="4" height="3" rx=".8"/><path d="M9 5.5h6l1.5 3.5v10.5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V9z"/>'
     '<path d="M7.5 12h9"/></g>'),
    ("zaino", "tuta", "Tuta di ginnastica",
     '<g class="i"><path d="M8.5 3.5 4 6l-1.5 5 3 1L7 9.5V21h10V9.5l1.5 2.5 3-1L20 6l-4.5-2.5"/><path d="M8.5 3.5a3.5 3.5 0 0 0 7 0"/><path d="M12 7v14"/></g>'),
    ("zaino", "flauto", "Flauto",
     '<g class="i"><path d="M7.5 3.5h4l1 2.5-1 1.5v10.5l1.5 2.5h-6l1.5-2.5V7.5l-1-1.5z" transform="rotate(30 12 12)"/></g>'
     '<g class="dot" transform="rotate(30 12 12)"><circle cx="9.5" cy="10" r=".9"/><circle cx="9.5" cy="12.5" r=".9"/><circle cx="9.5" cy="15" r=".9"/></g>'),
    ("zaino", "biblioteca", "Libro della biblioteca",
     '<g class="i"><path d="M5 3.5h12.5a1.5 1.5 0 0 1 1.5 1.5v14.5a1.5 1.5 0 0 1-1.5 1.5H5z"/><path d="M5 3.5a1.5 1.5 0 0 0-1.5 1.5v14.5"/>'
     '<rect x="8.5" y="14" width="7" height="4" rx="1"/><path d="M8.5 7h7M8.5 10h5"/></g>'),
    ("zaino", "firma", "Firma di un grande",
     '<g class="i"><path d="M5 2.5h9l4 4V14"/><path d="M14 2.5v4h4"/><path d="M5 2.5v18h7"/><path d="M8 9h6M8 12h4"/>'
     '<path d="M8 17c1-2 2-2 2.5-.5s1.5 1.5 2.5 0"/><path d="M19.5 13.5l2 2-5.5 5.5-2.5.5.5-2.5z"/></g>'),
]


def agenda():
    dati = []
    for gruppo, aid, nome, corpo in AGENDA:
        s = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" role="img">'
             f'<title>{nome}</title>{STILE_I}\n{corpo}\n</svg>\n')
        scrivi(f"img/strumenti/agenda/{aid}.svg", s)
        dati.append({"id": aid, "gruppo": gruppo, "nome": nome, "file": f"img/strumenti/agenda/{aid}.svg"})
    return dati


def anteprima(b, s, a):
    def img(d, w=None):
        return f'<img src="../../{d["file"]}" alt="{d["nome"]}"' + (f' width="{w}"' if w else "") + ">"
    gruppi = {"materia": "Materie", "cosa": "Cosa fare", "zaino": "Oggetti dello zaino"}
    righe = ['<h2>Barre dei Passi del problema (§13.3)</h2><div class="barre">']
    righe += [f"<figure>{img(d)}<figcaption>{d['nome']}</figcaption></figure>" for d in b]
    righe.append('</div><h2>Monete e banconote (§12.4), in scala tra loro</h2><div class="soldi">')
    righe += [f"<figure>{img(d)}<figcaption>{d['nome']}</figcaption></figure>" for d in s if d["id"].startswith("moneta")]
    righe.append('</div><div class="soldi banc">')
    righe += [f"<figure>{img(d)}<figcaption>{d['nome']}</figcaption></figure>" for d in s if d["id"].startswith("banconota")]
    righe.append("</div>")
    for g, tit in gruppi.items():
        ds = [d for d in a if d["gruppo"] == g]
        righe.append(f'<h2>Agenda · {tit} ({len(ds)})</h2><div class="ico">')
        righe += [f'<figure><span class="t48">{img(d)}</span><span class="t24">{img(d)}</span>'
                  f'<figcaption>{d["nome"]}</figcaption></figure>' for d in ds]
        righe.append("</div>")
    html = f"""<!doctype html><html lang="it"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Barre, soldi e icone dell'Agenda (LUC-238)</title>
<style>
body{{font-family:Lexend,Verdana,sans-serif;background:#F2F6F0;color:#1C2340;margin:16px;line-height:1.5;font-size:16px}}
h2{{font-size:20px;margin:28px 0 10px}}
figure{{margin:0;background:#fff;border:2px solid #D7E0D4;border-radius:14px;padding:8px;text-align:center;font-size:14px}}
img{{display:block;margin:0 auto;max-width:100%;height:auto}}
.barre{{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}}
.soldi{{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:10px;margin-bottom:10px}}
.soldi.banc{{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}}
.ico{{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}}
.ico .t48 img{{width:48px;height:48px}} .ico .t24 img{{width:24px;height:24px;margin-top:6px}}
</style>
<h1 style="font-size:24px">Barre, monete e banconote, icone dell'Agenda</h1>
<p>LUC-238. Si rigenera con <code>python3 -I design/strumenti-v2/disegni-238.py</code>. Dati: <code>dati/strumenti-disegni.json</code>.
Barre: caselle tratteggiate vuote = dove vanno le carte dei numeri; il nome è scritto e la forma cambia (non solo il colore). Icone a 48 e a 24 px.</p>
{''.join(righe)}
</html>
"""
    scrivi("design/strumenti-v2/disegni-238.html", html)


def main():
    b, s, a = barre(), soldi(), agenda()
    dati = {"versione": 1, "fonte": "design/strumenti-v2/disegni-238.py (LUC-238, Sofia)",
            "barre": b, "soldi": s, "agenda": a}
    scrivi("dati/strumenti-disegni.json", json.dumps(dati, ensure_ascii=False, indent=1) + "\n")
    anteprima(b, s, a)
    print(f"barre {len(b)} · soldi {len(s)} · icone agenda {len(a)}")


if __name__ == "__main__":
    main()
