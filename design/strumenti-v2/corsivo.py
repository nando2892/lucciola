#!/usr/bin/env python3
"""Corsivo con le frecce numerate: 52 carte dell'Alfabetiere (LUC-238, Sofia).

Uso:  python3 -I design/strumenti-v2/corsivo.py

Modello: Playwrite IT Moderna 1.003 (fonts/playwrite-it-moderna-1.003.ttf, OFL;
decisione di Paolo LUC-240 / LUC-257). Minuscole nella forma che il font usa dentro
una parola (calt: attacco dalla riga di base e uscita verso la lettera dopo),
maiuscole dalla variante ss19 (corsive semplici). Scelte del pedagogista applicate:
b ad asta dritta con chiusura a destra; f senza occhielli, asta dritta fin sotto il
rigo; q a coda dritta, g con il ricciolo; r con la spalla; s chiusa e tonda; z tutta
sul rigo. a c d g o q partono dall'ovale, senza attacco.

Ogni lettera è fatta di tratti "a linea centrale", gli stessi che l'app anima con
stroke-dashoffset: ricavati dal font a peso 100 (Thin), poi semplificati in poche
curve. Ordine e verso dei tratti sono quelli della mano del bambino, non quelli dei
contorni del font.

Coordinate di ogni lettera (come in corsivo-frecce.svg):
  y = 80 riga alta (maiuscole e aste), 150 corpo (x), 200 linea di base, 250 riga bassa.
Il font è scalato a tratti in verticale perché corpo, aste e gambe cadano su queste righe.
Ogni tratto è un percorso assoluto (M L H V C) che parte dal punto in cui la penna
appoggia; "." = punto (i, j). Un numero = un pezzo del movimento, anche se la penna
non si alza; dove la penna torna indietro sulla stessa riga (asta su e giù) il tratto
fa una punta.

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
    "a": ["M46 152C6 137 1 200 30 200C38 200 43 195 47 189",
          "M52 152C52 164 49 183 53 194C59 211 81 192 86 177"],
    "b": ["M-8 200C3 198 14 190 17 179C20 169 17 101 18 83C17 94 16 190 18 194C22 201 41 200 47 197",
          "M18 167C22 162 24 157 30 153C55 135 68 181 48 196C54 206 79 200 86 177"],
    "c": ["M49 156C23 134 -1 174 18 193C37 213 65 190 75 173"],
    "d": ["M46 152C7 136 1 200 30 200C38 200 43 195 47 189",
          "M52 83C52 99 49 188 53 196C56 200 63 200 68 199C78 197 83 187 87 178"],
    "e": ["M-8 200C5 198 51 169 40 154C28 139 9 159 11 177C14 213 60 202 70 173"],
    "f": ["M42 88C34 80 24 81 21 92C13 123 27 220 14 244C22 230 16 210 22 201C29 190 51 189 62 167",
          "M8 152C18 152 27 152 37 152"],
    "g": ["M46 152C6 137 1 200 30 200C38 199 43 195 47 189",
          "M52 152C52 172 55 217 50 234C48 243 39 251 30 246C26 244 24 240 24 236C23 209 75 198 86 175"],
    "h": ["M-8 200C3 198 13 190 17 180C20 173 18 96 18 83C19 121 18 160 18 198",
          "M18 167C24 163 26 155 33 152C37 150 42 149 47 150C67 156 44 216 76 197C84 193 88 185 91 178"],
    "i": ["M-8 200C19 195 17 172 17 151C17 166 10 207 34 199C44 195 49 186 52 177",
          DOT + "17 108"],
    "j": ["M-8 200C19 195 17 172 17 152C17 172 20 221 15 238C13 244 7 250 0 246C-4 245 -5 240 -5 236C-6 203 39 200 51 175",
          DOT + "17 108"],
    "k": ["M-8 200C3 198 13 190 17 180C20 173 18 96 18 83C19 121 18 160 18 198",
          "M50 151C40 158 30 165 21 173C40 194 65 219 80 177"],
    "l": ["M-8 200C3 198 13 191 16 181C19 173 17 99 17 84C17 99 15 190 19 196C23 202 33 200 38 197C45 192 49 185 52 177"],
    "m": ["M-8 200C20 195 17 172 17 151C17 167 17 182 17 198",
          "M18 167C22 163 24 157 29 153C33 151 38 149 42 150C59 152 54 185 54 198",
          "M55 167C60 163 61 156 68 152C72 150 77 149 81 150C102 156 80 198 100 200C105 200 110 198 114 195C119 191 123 184 125 178"],
    "n": ["M-8 200C20 195 17 172 17 151C17 167 17 182 17 198",
          "M18 167C22 163 24 157 29 153C34 150 40 149 45 150C68 155 45 197 64 200C69 200 73 199 77 196C84 192 88 185 90 178"],
    "o": ["M47 154C8 132 -3 203 36 200C66 198 51 159 53 157C55 156 73 157 82 151"],
    "p": ["M-8 200C20 195 17 172 17 151C17 183 17 215 17 247",
          "M18 167C21 163 23 158 28 154C38 145 53 151 56 164C60 181 53 201 33 200C27 199 23 197 18 195C45 204 33 197 46 198C68 199 77 203 86 177"],
    "q": ["M47 152C6 136 1 201 31 200C38 199 43 195 47 189",
          "M52 152C52 184 51 215 52 247C52 240 50 203 53 199C54 196 79 208 89 177"],
    "r": ["M-8 200C20 195 17 172 17 151C17 167 17 182 17 198",
          "M18 167C21 163 22 157 27 153C36 145 49 156 60 151"],
    "s": ["M-13 200C13 196 4 129 42 154",
          "M9 168C11 167 12 166 14 167C21 171 41 177 43 184C49 205 18 201 9 193C18 201 26 199 37 199C59 198 66 202 75 178"],
    "t": ["M-8 200C4 198 13 192 18 181C20 173 18 125 18 113C18 129 15 180 20 192C24 200 35 201 43 198C51 195 56 185 59 177",
          "M6 152C16 152 26 152 36 152"],
    "u": ["M-8 200C19 195 17 172 17 151C17 164 11 198 30 200C57 202 55 169 55 151",
          "M55 151C55 165 48 209 74 198C82 195 87 186 90 178"],
    "v": ["M-21 200C-1 196 0 170 5 154C13 158 21 188 27 197C35 191 45 161 49 151C56 150 63 154 71 151"],
    "w": ["M-21 200C-1 196 -1 170 5 155C13 160 19 187 22 197C30 193 38 162 43 153",
          "M43 153C51 158 59 187 63 197C70 194 79 160 81 152C88 150 95 154 103 151"],
    "x": ["M-23 200C-5 196 2 169 7 153C23 154 38 210 64 198C73 194 77 185 80 177",
          "M50 151C36 167 22 184 7 199"],
    "y": ["M-8 200C19 195 17 172 17 151C17 155 17 159 17 164C17 172 16 183 18 191C25 212 51 194 55 179C57 171 55 160 55 151",
          "M55 151C55 172 59 216 53 234C51 242 42 252 33 246C29 244 28 240 27 236C25 209 78 198 89 175"],
    "z": ["M-17 200C3 196 6 168 9 152C21 151 33 152 44 152C45 160 17 186 12 196C17 198 24 197 30 197C52 200 62 202 71 177"],
}

# ---------------------------------------------------------------- maiuscole
MAI = {
    "A": ["M81 114C63 52 12 89 11 157C10 209 58 215 76 168",
          "M80 152C80 162 78 184 82 193C91 212 113 193 119 177"],
    "B": ["M33 107C33 122 35 182 32 193C28 205 13 199 7 192",
          "M11 106C16 96 26 88 36 85C84 71 96 130 68 149C63 152 57 152 51 153C109 142 89 218 43 195"],
    "C": ["M78 107C43 39 3 128 14 171C24 212 75 204 97 178"],
    "D": ["M33 106C33 121 35 183 32 193C28 205 13 199 7 192",
          "M12 105C19 93 33 84 48 83C102 81 118 186 67 198C59 200 50 200 43 195"],
    "E": ["M66 100C56 85 36 75 23 94C15 108 14 135 26 148C28 151 36 153 36 154C36 154 26 158 25 158C-6 176 23 213 65 195C76 190 85 183 91 174",
          "M40 154C44 154 49 154 53 154"],
    "F": ["M7 102C11 96 14 90 21 87C31 83 64 86 76 86",
          "M31 86C35 93 35 186 32 194C27 205 13 199 7 192",
          "M33 157C45 154 58 156 70 156"],
    "G": ["M78 101C72 92 64 84 53 83C20 81 10 141 13 165C18 208 64 205 78 168",
          "M82 158C82 173 91 261 60 246C55 244 53 240 53 235C51 202 106 199 117 174"],
    "H": ["M9 100C11 96 13 92 16 88C18 86 21 83 25 83C28 83 31 85 33 88C38 102 35 141 35 157C35 165 40 205 23 199C19 198 16 193 16 189C13 168 46 162 61 155C67 153 72 150 78 147",
          "M79 147C80 136 76 82 90 83C105 85 98 121 94 129C90 136 84 140 80 146C81 162 72 208 101 199C110 196 116 187 119 178"],
    "I": ["M40 176C33 175 17 171 12 174C15 185 23 195 35 199C51 202 64 197 73 185C79 179 83 176 86 167C92 151 98 87 75 83",
          "M75 83C44 85 48 199 102 200C114 200 122 189 126 178"],
    "J": ["M40 186C31 181 23 175 18 166C8 147 12 89 38 83",
          "M38 83C43 83 47 84 50 88C61 103 57 158 57 178C57 191 64 259 36 246C32 245 30 240 29 236C28 223 40 209 52 204C54 203 56 204 57 204C59 203 60 199 62 198C73 191 87 187 93 174"],
    "K": ["M8 103C12 97 20 75 31 85C36 90 36 188 33 194C27 205 14 198 8 191",
          "M85 85C73 104 57 135 43 151C42 153 41 155 42 158C44 164 50 170 54 175C70 195 92 217 107 179"],
    "L": ["M67 107C65 100 63 92 57 86C53 83 47 82 42 84C9 95 46 207 12 200C10 199 8 198 7 197C6 194 7 192 9 190C29 174 78 229 97 178"],
    "M": ["M6 103C8 96 12 85 20 83C24 83 28 84 29 88C35 100 31 180 31 199",
          "M32 118C37 109 38 98 45 90C49 86 54 83 59 83C66 84 70 88 72 94C79 112 75 176 75 198",
          "M76 118C81 110 82 100 88 92C92 86 97 82 104 83C133 89 110 175 121 194C124 199 131 200 137 199C148 197 154 187 158 178"],
    "N": ["M6 104C8 97 12 85 20 83C25 83 28 85 29 89C34 101 31 180 31 199",
          "M32 118C37 110 38 99 45 91C50 85 58 82 65 83C96 90 73 172 84 193C87 199 95 201 101 199C111 197 118 186 121 177"],
    "O": ["M26 100C11 126 1 186 38 198C47 201 57 200 65 197C107 180 89 78 55 83C41 86 35 104 32 116"],
    "P": ["M33 106C32 124 36 180 32 193C28 205 13 199 7 192",
          "M11 105C18 94 28 87 41 84C86 75 93 132 76 151C68 159 55 162 45 163"],
    "Q": ["M19 180C6 156 16 78 54 83C83 87 90 142 87 166C85 176 76 186 76 194",
          "M76 194C64 195 40 210 32 191C28 178 43 174 52 178C74 188 106 223 121 177"],
    "R": ["M33 107C33 123 36 181 32 193C27 205 12 199 7 192",
          "M11 105C19 93 30 85 45 83C103 77 84 173 45 157C63 165 73 210 98 198C106 194 111 186 114 178"],
    "S": ["M5 199C11 199 16 198 20 194C34 183 50 141 50 123C50 110 42 98 43 85C44 80 46 72 52 75C58 77 57 86 57 91C57 99 51 111 53 119C58 143 99 161 87 187C84 192 79 196 73 198C63 202 52 199 43 192"],
    "T": ["M3 108C5 101 7 93 14 89C22 83 63 86 75 86",
          "M47 89C42 112 -2 209 56 199C72 197 83 186 90 173"],
    "U": ["M5 103C8 96 11 86 18 84C41 76 24 172 32 190C35 196 42 199 48 200C62 200 74 191 79 179C82 170 80 97 80 84",
          "M80 84C81 102 76 184 82 194C86 202 98 201 105 197C111 193 116 185 118 178"],
    "V": ["M4 106C6 99 8 87 16 84C46 71 11 195 50 200",
          "M50 200C88 198 87 99 76 86C78 88 79 92 81 93C81 94 96 99 98 100"],
    "W": ["M4 105C6 99 8 90 14 85C47 59 9 217 55 199C69 193 72 170 74 157C75 147 76 138 76 128",
          "M76 128C76 142 77 219 107 197C117 190 120 174 121 163C124 148 126 97 117 86C124 95 125 94 137 99"],
    "X": ["M3 88C7 84 13 81 18 86C28 96 34 134 40 149C44 160 60 192 70 198C74 200 79 200 83 199C93 196 98 186 101 178",
          "M72 83C63 105 58 130 46 150C37 168 22 183 13 200"],
    "Y": ["M5 103C8 96 11 86 18 84C41 77 25 166 32 183C35 189 41 192 47 193C60 194 73 184 76 171C79 163 78 96 77 84",
          "M77 84C78 105 79 224 74 237C72 244 66 248 58 247C55 247 52 245 50 243C48 239 48 235 48 231C49 230 49 229 49 228C58 198 101 200 112 174"],
    "Z": ["M8 106C38 64 73 83 71 131C70 138 70 146 67 152C60 166 43 169 38 178",
          "M38 178C44 179 51 180 55 185C59 188 63 197 64 201C65 204 63 207 63 209C62 218 63 257 44 246C40 244 38 239 38 235C37 224 47 212 57 206C59 206 61 206 62 206C64 205 65 201 67 200C79 192 96 189 102 174"],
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
Frecce e numeri sono fermi; il tratto si anima solo dopo il tocco su «Guarda come si scrive», 900 ms a tratto. Con movimento ridotto non parte.
Modello delle forme: Playwrite IT Moderna (maiuscole ss19), decisione LUC-240.</p>
<p><strong>Se a scuola una lettera si scrive in un altro modo, vale quella della maestra.</strong></p>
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
