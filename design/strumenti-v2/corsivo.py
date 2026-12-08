#!/usr/bin/env python3
"""Corsivo con le frecce numerate: 52 carte dell'Alfabetiere (LUC-238, Sofia).

Uso:  python3 -I design/strumenti-v2/corsivo.py

Modello nostro (non un font): ogni lettera è fatta di tratti "a linea centrale",
gli stessi che l'app anima con stroke-dashoffset. Le prime 6 minuscole (a o e l b d)
sono quelle di corsivo-frecce.svg (LUC-223). Riferimento per le forme: corsivo della
scuola primaria italiana; Playwrite IT Moderna guardato solo come confronto, non è
nel progetto (vedi docs/librerie-esterne.md).

Coordinate di ogni lettera (come in corsivo-frecce.svg):
  y = 80 riga alta (maiuscole e aste), 150 corpo (x), 200 linea di base, 250 riga bassa.
Ogni tratto è un percorso assoluto (M L H V C) che parte dal punto in cui la penna
appoggia; "." = punto (i, j). Un numero = un pezzo del movimento, anche se la penna
non si alza (come nel modello approvato).

Escono:
  img/corsivo/min-<l>.svg e mai-<l>.svg   52 carte, si aprono anche come <img>
  dati/corsivo-frecce.json                 tratti, punti di partenza e numeri per l'app
  design/strumenti-v2/corsivo-52.html      anteprima con «Guarda come si scrive»
"""
import json
import math
import os
import re

QUI = os.path.dirname(os.path.abspath(__file__))
RADICE = os.path.normpath(os.path.join(QUI, "..", ".."))

NAVY = "#1C2340"
MUTED = "#5B6280"
GLOW = "#FFC83D"
GLOW_SOFT = "#FFEDB5"
WHITE = "#FFFFFF"

LARGO = 200          # larghezza della carta
Y0, ALTO = 56, 210   # viewBox verticale: da 56 a 266
DOT = "."

# ---------------------------------------------------------------- minuscole
MIN = {
    "a": ["M42 158C32 146 6 148 4 174C2 198 30 204 40 182",
          "M44 150L42 188C42 200 50 202 60 192"],
    "b": ["M2 190C14 170 32 110 26 88C20 72 4 88 8 130L10 196",
          "M10 182C14 158 44 150 44 174C44 196 20 204 18 192C20 182 42 180 58 176"],
    "c": ["M40 160C40 150 34 148 28 148C12 148 4 162 4 176C4 196 30 204 50 188"],
    "d": ["M42 158C32 146 6 148 4 174C2 198 30 204 40 182",
          "M44 84L42 188C42 200 50 202 60 192"],
    "e": ["M2 184C20 178 36 170 32 158C28 146 8 150 6 172C5 196 28 204 46 188"],
    "f": ["M2 190C14 170 32 110 26 88C20 72 4 88 8 130L10 236C10 254 28 252 26 234"
          "C24 216 18 206 10 200C22 198 34 194 46 186"],
    "g": ["M42 158C32 146 6 148 4 174C2 198 30 204 40 182",
          "M44 150L42 234C40 256 12 254 14 236C16 220 34 206 56 194"],
    "h": ["M2 190C14 170 32 110 26 88C20 72 4 88 8 130L10 198",
          "M10 198L10 178C14 156 40 146 40 170L40 188C40 200 50 202 60 192"],
    "i": ["M2 190C8 178 14 164 16 150L16 188C16 200 26 202 36 192",
          DOT + "16 126"],
    "j": ["M2 190C8 178 14 164 16 150L16 234C16 256 -10 254 -8 236C-6 220 12 206 34 194",
          DOT + "16 126"],
    "k": ["M2 190C14 170 32 110 26 88C20 72 4 88 8 130L10 198",
          "M10 198L10 178C16 156 42 148 40 164C38 176 24 178 16 176"
          "C28 180 34 196 40 198C46 200 52 196 58 190"],
    "l": ["M2 192C16 172 34 112 28 90C22 72 6 88 8 130C9 172 12 202 28 198C34 196 40 190 46 184"],
    "m": ["M2 194C6 182 10 166 12 150L12 198",
          "M12 198L12 176C16 156 34 148 36 168L36 198",
          "M36 198L36 176C40 156 58 148 60 168L60 188C60 200 70 202 80 192"],
    "n": ["M2 194C6 182 10 166 12 150L12 198",
          "M12 198L12 176C16 156 38 148 38 168L38 188C38 200 48 202 58 192"],
    "o": ["M30 150C10 150 2 168 4 182C6 200 32 204 38 182C42 166 36 150 30 150",
          "M30 152C38 160 48 158 58 152"],
    "p": ["M2 194C6 182 10 166 12 150L12 250",
          "M12 250L12 176C16 154 44 148 44 172C44 196 22 204 12 192"],
    "q": ["M42 158C32 146 6 148 4 174C2 198 30 204 40 182",
          "M44 150L42 238C42 254 58 252 56 236C54 220 48 208 46 202C54 198 62 194 70 188"],
    "r": ["M2 196C8 184 12 168 14 150C16 158 22 162 30 158C28 168 28 178 28 188"
          "C28 200 38 202 48 192"],
    "s": ["M2 194C8 180 14 164 18 148C26 162 40 172 36 186C32 202 10 202 6 192"
          "C16 198 32 198 50 188"],
    "t": ["M2 190C10 172 16 140 18 104L18 188C18 200 28 202 40 192",
          "M6 148H34"],
    "u": ["M2 192C6 182 10 166 12 150L12 182C12 202 38 202 38 180L38 150",
          "M38 150L38 188C38 200 48 202 58 192"],
    "v": ["M2 190C6 176 8 160 12 152C14 172 18 198 26 198C34 198 40 172 40 152"
          "C44 158 50 158 56 154"],
    "w": ["M2 190C6 176 8 160 12 152C14 172 16 198 24 198C32 198 34 176 34 160",
          "M34 160C34 176 38 198 46 198C54 198 58 172 58 152C62 158 68 158 74 154"],
    "x": ["M4 160C10 148 22 148 26 162L30 184C32 200 44 202 52 192",
          "M44 152L12 200"],
    "y": ["M2 192C6 182 10 166 12 150L12 182C12 202 38 202 38 180L38 150",
          "M38 150L38 234C38 256 10 254 12 236C14 220 32 206 54 194"],
    "z": ["M6 156C16 148 28 150 40 152L8 198C20 194 34 198 50 192"],
}

# ---------------------------------------------------------------- maiuscole
MAI = {
    "A": ["M4 198C16 170 34 116 46 82",
          "M46 82C52 116 60 160 66 190C68 200 78 202 86 194",
          "M22 154C36 150 52 150 64 154"],
    "B": ["M16 84C16 120 14 170 12 200",
          "M6 92C20 78 56 76 56 104C56 124 34 136 22 138C48 136 66 150 64 172"
          "C62 200 26 206 8 192"],
    "C": ["M70 98C62 82 44 78 30 86C10 98 4 130 6 158C8 192 36 206 60 196C68 192 74 186 78 180"],
    "D": ["M16 84C16 120 16 170 14 200",
          "M14 200C52 202 78 180 78 142C78 106 54 82 6 88"],
    "E": ["M64 96C58 82 36 78 24 88C12 98 16 128 42 136C12 138 4 160 8 178"
          "C14 202 50 206 72 188"],
    "F": ["M8 90C24 80 46 90 74 82",
          "M44 86C44 124 40 170 28 194C22 204 8 202 6 192",
          "M24 144H58"],
    "G": ["M70 98C62 82 44 78 30 86C10 98 4 130 6 158C8 192 36 206 58 196"
          "C70 190 74 170 74 146",
          "M74 146H50"],
    "H": ["M6 96C10 84 20 82 20 96C20 130 18 170 12 198",
          "M64 84C66 124 66 166 64 190C64 202 76 202 84 194",
          "M18 146C34 140 50 140 64 146"],
    "I": ["M14 88C26 82 40 86 54 84",
          "M34 86L32 200",
          "M14 200H52"],
    "J": ["M16 88C30 82 50 86 66 84",
          "M48 86L46 222C46 250 12 252 8 228"],
    "K": ["M6 96C10 84 20 82 20 96C20 130 18 170 12 198",
          "M66 86C52 108 36 128 20 146C40 150 52 176 60 192C64 202 74 202 82 194"],
    "L": ["M24 84C26 124 24 168 14 194C10 202 2 196 8 190C24 186 48 202 74 192"],
    "M": ["M4 198C10 160 14 120 18 84",
          "M18 84C26 112 34 140 42 162C50 140 58 112 66 84C68 120 70 160 74 190"
          "C76 202 86 202 92 194"],
    "N": ["M4 198C10 160 14 120 18 84",
          "M18 84C30 120 46 164 60 198C62 160 64 120 66 84"],
    "O": ["M44 82C18 82 6 110 6 140C6 176 22 202 44 202C66 202 80 176 80 140"
          "C80 108 66 82 44 82"],
    "P": ["M16 84C16 120 16 170 14 200",
          "M16 84C46 80 68 92 68 114C68 138 44 148 16 146"],
    "Q": ["M44 82C18 82 6 110 6 140C6 176 22 202 44 202C66 202 80 176 80 140"
          "C80 108 66 82 44 82",
          "M50 172C58 184 68 196 84 204"],
    "R": ["M16 84C16 120 16 170 14 200",
          "M16 84C46 80 68 92 68 114C68 138 44 148 18 146",
          "M38 146C50 166 58 188 64 194C68 200 76 200 82 194"],
    "S": ["M66 96C58 82 40 78 26 86C10 96 14 122 38 134C60 146 66 168 58 186"
          "C48 204 18 204 6 188"],
    "T": ["M8 92C20 80 34 90 48 86C58 84 68 80 78 84",
          "M44 88C44 124 42 168 34 194C30 204 16 202 12 192"],
    "U": ["M4 96C8 84 18 82 18 96L18 160C18 190 30 202 44 202C60 202 70 188 70 160L70 84",
          "M70 84L70 190C70 202 82 202 90 194"],
    "V": ["M4 96C8 84 18 82 20 96C26 130 34 170 40 200",
          "M40 200C50 160 62 120 76 84"],
    "W": ["M4 96C8 84 16 82 18 96C20 130 24 170 28 200",
          "M28 200L48 122",
          "M48 122L66 200",
          "M66 200C72 160 80 120 92 84"],
    "X": ["M8 92C14 82 24 82 30 96C40 130 56 176 66 194C70 202 80 202 86 194",
          "M70 84L12 200"],
    "Y": ["M4 96C8 84 18 82 20 96L20 136C20 152 30 158 44 158C58 158 68 150 68 136L68 84",
          "M68 84L68 226C68 252 34 254 30 232"],
    "Z": ["M10 88C26 82 50 90 72 84",
          "M72 84L10 198",
          "M10 198C30 192 54 204 76 196"],
}


# ---------------------------------------------------------------- percorsi
def leggi(d):
    """Percorso assoluto -> lista di segmenti [(tipo, punti)] con tipo L o C."""
    tok = re.findall(r"[MLHVC]|-?\d+(?:\.\d+)?", d)
    seg, i, cmd, cur, start = [], 0, None, (0.0, 0.0), None
    while i < len(tok):
        if tok[i] in "MLHVC":
            cmd = tok[i]
            i += 1
        n = lambda k: float(tok[i + k])
        if cmd == "M":
            cur = (n(0), n(1)); start = cur; i += 2; cmd = "L"
        elif cmd == "L":
            p = (n(0), n(1)); seg.append(("L", [cur, p])); cur = p; i += 2
        elif cmd == "H":
            p = (n(0), cur[1]); seg.append(("L", [cur, p])); cur = p; i += 1
        elif cmd == "V":
            p = (cur[0], n(0)); seg.append(("L", [cur, p])); cur = p; i += 1
        elif cmd == "C":
            a, b, p = (n(0), n(1)), (n(2), n(3)), (n(4), n(5))
            seg.append(("C", [cur, a, b, p])); cur = p; i += 6
    return start, seg


def punto(s, t):
    tipo, q = s
    if tipo == "L":
        return (q[0][0] + (q[1][0] - q[0][0]) * t, q[0][1] + (q[1][1] - q[0][1]) * t)
    u = 1 - t
    return tuple(u**3 * q[0][k] + 3 * u * u * t * q[1][k] + 3 * u * t * t * q[2][k] + t**3 * q[3][k]
                 for k in (0, 1))


def campioni(d, passi=24):
    start, seg = leggi(d)
    pts = [start]
    for s in seg:
        pts += [punto(s, j / passi) for j in range(1, passi + 1)]
    return pts


def sposta(d, dx):
    """Sposta in orizzontale un percorso assoluto (M L H C: x pari; V invariato)."""
    out, cmd, k = [], None, 0
    for t in re.findall(r"[MLHVC]|-?\d+(?:\.\d+)?", d):
        if t in "MLHVC":
            cmd, k = t, 0
            out.append(t)
            continue
        v = float(t)
        if cmd == "H" or (cmd in "MLC" and k % 2 == 0):
            v += dx
        k += 1
        out.append(f"{v:g}")
    s = ""
    for t in out:
        if t in "MLHVC":
            s += t
        else:
            s += ("" if s[-1] in "MLHVC" else " ") + t
    return s


def lunghezza(pts):
    return sum(math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1))


# ---------------------------------------------------------------- carta
def prepara(tratti):
    """Centra la lettera nella carta e sceglie dove mettere i numeri."""
    pts = []
    for t in tratti:
        if t.startswith(DOT):
            x, y = map(float, t[1:].split())
            pts.append((x, y))
        else:
            pts += campioni(t)
    x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts)
    dx = round(LARGO / 2 - (x0 + x1) / 2)
    pts = [(x + dx, y) for x, y in pts]
    out, badge = [], []
    for n, t in enumerate(tratti, 1):
        if t.startswith(DOT):
            x, y = map(float, t[1:].split())
            out.append({"n": n, "tipo": "punto", "centro": [x + dx, y]})
            inizio = (x + dx, y)
            direzione = None
        else:
            d = sposta(t, dx)
            cp = campioni(d)
            out.append({"n": n, "tipo": "tratto", "d": d,
                        "lunghezza": round(lunghezza(cp))})
            inizio = cp[0]
            direzione = (cp[2][0] - cp[0][0], cp[2][1] - cp[0][1])
        out[-1]["inizio"] = [round(inizio[0], 1), round(inizio[1], 1)]
        # numero: 16 posizioni a 26 px dal punto di partenza; vince quella più lontana
        # dalla lettera e dagli altri numeri, mai dove va la penna, dentro la carta
        best, bscore = None, -1e9
        for k in range(16):
            a = 2 * math.pi * k / 16
            for r in (26, 32):
                c = (inizio[0] + r * math.cos(a), inizio[1] + r * math.sin(a))
                if not (14 <= c[0] <= LARGO - 14 and Y0 + 14 <= c[1] <= Y0 + ALTO - 14):
                    continue
                dl = min(math.dist(c, p) for p in pts)
                db = min([math.dist(c, b) for b in badge] + [99])
                s = min(dl, 22) * 3 + min(db, 40) - r * 0.4
                if direzione:  # non davanti alla penna
                    dn = math.hypot(*direzione) or 1
                    cos = ((c[0] - inizio[0]) * direzione[0] + (c[1] - inizio[1]) * direzione[1]) / (r * dn)
                    s -= max(cos, 0) * 10
                if s > bscore:
                    best, bscore = c, s
        badge.append(best)
        out[-1]["numero"] = [round(best[0], 1), round(best[1], 1)]
    return out


def svg_carta(chiave, lettera, caso, tratti):
    mid = f"p-{chiave}"
    n = len(tratti)
    nome = f"{lettera} corsivo {caso}"
    parti = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {Y0} {LARGO} {ALTO}" '
             f'width="{LARGO}" height="{ALTO}" role="img" aria-labelledby="t-{chiave}">',
             f'<title id="t-{chiave}">{nome}: {n} {"tratto" if n == 1 else "tratti"}. '
             f'Si parte dal pallino bianco, i numeri dicono l\'ordine.</title>',
             f'<defs><marker id="{mid}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" '
             f'markerHeight="5" orient="auto"><path d="M1 1 9 5 1 9z" fill="{GLOW}" '
             f'stroke="{NAVY}" stroke-width="1.2" stroke-linejoin="round"/></marker></defs>',
             # rigo di scuola
             f'<g class="rigo"><rect x="0" y="150" width="{LARGO}" height="50" fill="{GLOW_SOFT}"/>'
             f'<path d="M0 80H{LARGO}M0 250H{LARGO}" stroke="{MUTED}" stroke-width="1" stroke-dasharray="4 4"/>'
             f'<path d="M0 150H{LARGO}" stroke="{MUTED}" stroke-width="1.5"/>'
             f'<path d="M0 200H{LARGO}" stroke="{MUTED}" stroke-width="2.5"/></g>',
             '<g class="lettera">']
    for t in tratti:
        if t["tipo"] == "punto":
            x, y = t["centro"]
            parti.append(f'<circle class="tratto" data-n="{t["n"]}" cx="{x:g}" cy="{y:g}" r="5.5" fill="{NAVY}"/>')
        else:
            parti.append(f'<path class="tratto" data-n="{t["n"]}" d="{t["d"]}" fill="none" stroke="{NAVY}" '
                         f'stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>')
    parti.append('</g><g class="frecce">')
    for t in tratti:
        if t["tipo"] == "tratto":
            parti.append(f'<path d="{t["d"]}" fill="none" stroke="{GLOW}" stroke-width="2.5" '
                         f'stroke-linecap="round" stroke-linejoin="round" marker-end="url(#{mid})"/>')
    for t in tratti:
        (sx, sy), (bx, by) = t["inizio"], t["numero"]
        parti.append(f'<path d="M{sx:g} {sy:g}L{bx:g} {by:g}" stroke="{NAVY}" stroke-width="1.5"/>')
        if t["tipo"] == "tratto":
            parti.append(f'<circle cx="{sx:g}" cy="{sy:g}" r="5" fill="{WHITE}" stroke="{NAVY}" stroke-width="2.5"/>')
        parti.append(f'<circle cx="{bx:g}" cy="{by:g}" r="12" fill="{GLOW}" stroke="{NAVY}" stroke-width="2"/>'
                     f'<text x="{bx:g}" y="{by + 5:g}" text-anchor="middle" font-family="Lexend,Verdana,sans-serif" '
                     f'font-size="14" font-weight="600" fill="{NAVY}">{t["n"]}</text>')
    parti.append("</g></svg>")
    return "\n".join(parti) + "\n"


def main():
    dati = {"versione": 1,
            "fonte": "design/strumenti-v2/corsivo.py (LUC-238, Sofia)",
            "viewBox": f"0 {Y0} {LARGO} {ALTO}",
            "righe": {"alta": 80, "corpo": 150, "base": 200, "bassa": 250},
            "animazione": "Solo dopo un tocco su «Guarda come si scrive»: un tratto alla volta, "
                          "900 ms ciascuno, stroke-dashoffset da lunghezza a 0 sui .tratto in ordine di n; "
                          "il punto (tipo punto) appare in 200 ms. Con prefers-reduced-motion o "
                          "animazioni spente: niente animazione, la carta resta ferma.",
            "lettere": {}}
    cartella = os.path.join(RADICE, "img", "corsivo")
    os.makedirs(cartella, exist_ok=True)
    for caso, tab, pref in (("minuscola", MIN, "min"), ("maiuscola", MAI, "mai")):
        for l in sorted(tab):
            chiave = f"{pref}-{l.lower()}"
            tratti = prepara(tab[l])
            dati["lettere"][chiave] = {"lettera": l, "caso": caso, "file": f"img/corsivo/{chiave}.svg",
                                       "tratti": tratti}
            with open(os.path.join(cartella, chiave + ".svg"), "w", encoding="utf-8") as f:
                f.write(svg_carta(chiave, l, caso, tratti))
    with open(os.path.join(RADICE, "dati", "corsivo-frecce.json"), "w", encoding="utf-8") as f:
        json.dump(dati, f, ensure_ascii=False, indent=1)
        f.write("\n")
    anteprima(dati)
    print(len(dati["lettere"]), "carte")


def anteprima(dati):
    righe = []
    for caso, pref, tab in (("Minuscole", "min", MIN), ("Maiuscole", "mai", MAI)):
        righe.append(f"<h2>{caso}</h2><div class=griglia>")
        for l in sorted(tab):
            chiave = f"{pref}-{l.lower()}"
            svg = open(os.path.join(RADICE, "img", "corsivo", chiave + ".svg"), encoding="utf-8").read()
            n = len(dati["lettere"][chiave]["tratti"])
            righe.append(f'<figure>{svg}<figcaption><b>{l}</b> · {n} {"tratto" if n == 1 else "tratti"}'
                         f'<button type=button>Guarda come si scrive</button></figcaption></figure>')
        righe.append("</div>")
    html = f"""<!doctype html><html lang="it"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Corsivo con le frecce: 52 carte (LUC-238)</title>
<link rel="stylesheet" href="../lucciola-tokens.css">
<style>
body{{font-family:Lexend,Verdana,sans-serif;background:#F2F6F0;color:#1C2340;margin:24px;line-height:1.5}}
.griglia{{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px}}
figure{{margin:0;background:#fff;border:2px solid #1C2340;border-radius:22px;padding:8px 8px 12px}}
figure svg{{width:100%;height:auto;display:block}}
figcaption{{display:flex;flex-direction:column;gap:8px;padding:4px 8px 0;font-size:16px}}
button{{font:inherit;font-size:15px;min-height:44px;border-radius:12px;border:2px solid #1C2340;background:#FFEDB5;color:#1C2340}}
button:focus-visible{{outline:3px solid #4D6CF0;outline-offset:2px}}
</style>
<h1>Corsivo con le frecce numerate · 52 carte</h1>
<p>Si rigenera con <code>python3 -I design/strumenti-v2/corsivo.py</code>. Dati per l'app: <code>dati/corsivo-frecce.json</code>; carte singole: <code>img/corsivo/</code>.
Frecce e numeri sono fermi; il tratto si anima solo dopo il tocco su «Guarda come si scrive», 900 ms a tratto. Con movimento ridotto non parte.</p>
{''.join(righe)}
<script>
const fermo = matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('figure').forEach(fig => {{
  const b = fig.querySelector('button');
  if (fermo.matches) {{ b.hidden = true; return; }}
  b.addEventListener('click', () => {{
    const tratti = [...fig.querySelectorAll('.lettera .tratto')];
    const frecce = fig.querySelector('.frecce');
    frecce.style.opacity = .25;
    tratti.forEach(t => {{ t.getAnimations().forEach(a => a.cancel()); t.style.opacity = 0; }});
    let ritardo = 0;
    tratti.forEach(t => {{
      t.style.opacity = 1;
      if (t.tagName === 'circle') {{
        t.animate([{{opacity:0}},{{opacity:1}}], {{duration:200, delay:ritardo, fill:'backwards'}});
        ritardo += 300;
      }} else {{
        const L = t.getTotalLength();
        t.style.strokeDasharray = L;
        t.animate([{{strokeDashoffset:L}},{{strokeDashoffset:0}}], {{duration:900, delay:ritardo, easing:'ease-in-out', fill:'backwards'}});
        ritardo += 1000;
      }}
    }});
    setTimeout(() => {{ frecce.style.opacity = 1; }}, ritardo);
  }});
}});
</script>
</html>
"""
    with open(os.path.join(QUI, "corsivo-52.html"), "w", encoding="utf-8") as f:
        f.write(html)


if __name__ == "__main__":
    main()
