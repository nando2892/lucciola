#!/usr/bin/env python3
"""Genera gli schemi SVG degli strumenti v2 e del gioco di ortografia (LUC-223, Sofia).

Uso:  python3 -I design/strumenti-v2/genera.py
Le icone vengono da icone.svg (symbol) e si copiano dentro ogni file, così ogni SVG
si apre da solo (anche come <img>). Colori e misure: design/lucciola-tokens.css e
le regole R10-R18 di docs/spec-strumenti-v2.md.
"""
import os
import re

QUI = os.path.dirname(os.path.abspath(__file__))

# Token (design/lucciola-tokens.css)
NAVY = "#1C2340"
NAVY_BODY = "#26305C"
CREAM = "#FFF4D6"
WHITE = "#FFFFFF"
MUTED = "#5B6280"
GLOW = "#FFC83D"
GLOW_SOFT = "#FFEDB5"
MINT = "#9FE3CF"
PERI = "#C9D3FF"
PEACH = "#FFB4A6"
SAGE_PAPER = "#F2F6F0"
SAGE_LINE = "#D7E0D4"
SKY = "#4D6CF0"
# Tavolozza h-da-u (R17): tinte chiare per le colonne, cifre sempre navy
U_DARK, U, DA, H, K = "#7E95F7", PERI, PEACH, MINT, GLOW
# Decimali (proposta di Sofia): tinte salvia, fuori dalla tavolozza h-da-u
DEC_D, DEC_C = SAGE_LINE, SAGE_PAPER
# Gruppi (R10): striscia piena + tinta leggera della tessera
GRUPPI = {
    "Leggere": (GLOW, "#FFF8E0"),
    "Scrivere": (MINT, "#E6F7F1"),
    "Contare": (PERI, "#EEF1FF"),
    "Organizzarmi": (PEACH, "#FFEDE9"),
}

STILE = f"""
<style>
  .i{{fill:none;stroke:{NAVY};stroke-width:2;stroke-linecap:round;stroke-linejoin:round}}
  .dot{{fill:{NAVY};stroke:none}}
  text{{font-family:Lexend,Verdana,sans-serif;fill:{NAVY};letter-spacing:.02em}}
  .t18{{font-size:18px}} .t16{{font-size:16px}} .t14{{font-size:14px}} .t20{{font-size:20px}}
  .t24{{font-size:24px}} .t28{{font-size:28px}} .t40{{font-size:40px}} .t48{{font-size:48px}}
  .b{{font-weight:600}} .m{{fill:{MUTED}}}
  .disp{{font-family:"Bricolage Grotesque",Lexend,sans-serif;font-weight:700}}
  .nota{{font-size:14px;fill:{NAVY}}} .notah{{font-size:16px;font-weight:600}}
  .lett{{font-family:"Atkinson Hyperlegible",Lexend,Verdana,sans-serif}}
  .tit{{font-family:"Bricolage Grotesque",Lexend,sans-serif;font-weight:700;font-size:26px}}
</style>"""


def simboli():
    s = open(os.path.join(QUI, "icone.svg"), encoding="utf-8").read()
    return "\n".join(re.findall(r"<symbol .*?</symbol>", s, re.S))


SIMBOLI = simboli()


def svg(w, h, titolo, desc, corpo):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
            f'role="img" aria-labelledby="t d">\n<title id="t">{titolo}</title>\n<desc id="d">{desc}</desc>\n'
            f'<defs>{STILE}\n{SIMBOLI}\n'
            f'<marker id="punta" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">'
            f'<path d="M1 1 9 5 1 9" fill="none" stroke="{NAVY}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></marker>'
            f'</defs>\n<rect width="{w}" height="{h}" fill="{SAGE_PAPER}"/>\n{corpo}\n</svg>\n')


def ico(nome, x, y, s=24):
    return f'<use href="#ico-{nome}" x="{x}" y="{y}" width="{s}" height="{s}"/>'


def testo(x, y, t, cls="t18", anchor="start", extra=""):
    return f'<text x="{x}" y="{y}" class="{cls}" text-anchor="{anchor}" {extra}>{t}</text>'


def note(x, y, righe, w=360):
    """Colonna di annotazioni: lista di (titolo, [righe])."""
    out, yy = [], y
    for tit, rr in righe:
        out.append(testo(x, yy, tit, "notah"))
        yy += 22
        for r in rr:
            out.append(testo(x, yy, r, "nota"))
            yy += 19
        yy += 12
    return "\n".join(out)


def bolla_lu(x, y, w, t):
    """Nuvoletta di Lu (r-bubble 20 20 20 6) con il pallino di Lu a sinistra."""
    h = 52 if isinstance(t, str) else 28 + 24 * len(t)
    righe = [t] if isinstance(t, str) else t
    p = [f'<circle cx="{x+20}" cy="{y+h-16}" r="16" fill="{NAVY_BODY}"/>'
         f'<circle cx="{x+20}" cy="{y+h-16}" r="6" fill="{GLOW}"/>']
    bx = x + 44
    p.append(f'<path d="M{bx+20} {y}h{w-60}a20 20 0 0 1 20 20v{h-40}a20 20 0 0 1-20 20H{bx+6}a6 6 0 0 1-6-6V{y+20}a20 20 0 0 1 20-20z" fill="{GLOW_SOFT}" stroke="{NAVY}" stroke-width="2"/>')
    for i, r in enumerate(righe):
        p.append(testo(bx + 16, y + 32 + 24 * i, r, "t16"))
    return "\n".join(p)


def pulsante(x, y, w, h, t, prim=False, icona=None, cls="t18", r=16):
    fill = GLOW if prim else WHITE
    out = [f'<rect x="{x}" y="{y+4}" width="{w}" height="{h}" rx="{r}" fill="{NAVY}" opacity=".22"/>',
           f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{NAVY}" stroke-width="2"/>']
    if icona:
        out.append(ico(icona, x + 14, y + h / 2 - 12))
        out.append(testo(x + 46, y + h / 2 + 6, t, cls + (" b" if prim else "")))
    else:
        out.append(testo(x + w / 2, y + h / 2 + 6, t, cls + (" b" if prim else ""), "middle"))
    return "\n".join(out)


def telefono(x, y, h, titolo, corpo, voce=True, azioni=True):
    """Cornice 360 px con barra in alto: indietro, titolo, Voce, Lu; seconda riga «Cosa fa» e «Tienilo nei miei»."""
    p = [f'<g transform="translate({x} {y})">',
         f'<rect x="-8" y="-8" width="376" height="{h+16}" rx="40" fill="{NAVY}"/>',
         f'<rect width="360" height="{h}" rx="32" fill="{CREAM}"/>',
         f'<clipPath id="c{x}{y}"><rect width="360" height="{h}" rx="32"/></clipPath><g clip-path="url(#c{x}{y})">',
         ico("indietro", 18, 22),
         testo(60, 41, titolo, "t20 b")]
    if voce:
        # Voce: tondo 44 con l'icona dello stato (ascolta / voce-no / cuffie); nome per il lettore di schermo «Voce accesa»
        p.append(f'<circle cx="282" cy="36" r="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
        p.append(ico("ascolta", 270, 24))
    p.append(f'<circle cx="334" cy="36" r="20" fill="{NAVY_BODY}"/><circle cx="334" cy="36" r="7" fill="{GLOW}"/>')
    if azioni:
        p.append(f'<rect x="12" y="66" width="140" height="44" rx="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>'
                 + ico("ascolta", 24, 76) + testo(54, 94, "Cosa fa", "t16"))
        p.append(f'<rect x="160" y="66" width="188" height="44" rx="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>'
                 + ico("tienilo", 172, 76) + testo(202, 94, "Tienilo nei miei", "t16"))
    p.append(corpo)
    p.append("</g></g>")
    return "\n".join(p)


def scrivi(nome, contenuto):
    with open(os.path.join(QUI, nome), "w", encoding="utf-8") as f:
        f.write(contenuto)
    print("scritto", nome)


# ---------------------------------------------------------------- 1. Schermata Strumenti
STRUMENTI = [
    ("Leggere", [("leggi", "Leggi per me"), ("foto", "Foto che parla"), ("righello", "Righello di lettura")]),
    ("Scrivere", [("alfabeto", "Alfabetiere")]),
    ("Contare", [("calc", "Calcolatrice"), ("linea", "Linea dei numeri"), ("colonna", "Incolonnare"),
                 ("tavola", "Tavola pitagorica"), ("misure", "Misure e formule"), ("problema", "Passi del problema")]),
    ("Organizzarmi", [("agenda", "Agenda"), ("timer", "Timer")]),
]


def a_capo(t, n=13):
    parole, righe, cur = t.split(), [], ""
    for p in parole:
        if cur and len(cur) + 1 + len(p) > n:
            righe.append(cur)
            cur = p
        else:
            cur = (cur + " " + p).strip()
    righe.append(cur)
    return righe


def tessera(x, y, icona, nome, gruppo, semplice=False):
    stri, tinta = GRUPPI[gruppo]
    fill = WHITE if semplice else tinta
    r = 12 if semplice else 16
    out = [f'<rect x="{x}" y="{y+4}" width="162" height="104" rx="{r}" fill="{NAVY}" opacity=".18"/>',
           f'<rect x="{x}" y="{y}" width="162" height="104" rx="{r}" fill="{fill}" stroke="{NAVY}" stroke-width="2"/>',
           ico(icona, x + 14, y + 14, 32),
           # 🔊 della tessera: pulsante separato 44x44 (non dentro il pulsante della tessera)
           f'<rect x="{x+110}" y="{y+8}" width="44" height="44" rx="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="1.5"/>',
           ico("ascolta", x + 120, y + 18)]
    for i, rr in enumerate(a_capo(nome)):
        out.append(testo(x + 14, y + 74 + 22 * i - (4 if len(a_capo(nome)) > 1 else 0), rr, "t18 b"))
    return "\n".join(out)


def schermata_strumenti():
    c = []
    c.append(testo(20, 46, "Strumenti", "tit"))
    c.append(f'<rect x="248" y="16" width="56" height="44" rx="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
    c.append(testo(276, 45, "Aa", "t20 b", "middle"))
    c.append(f'<circle cx="334" cy="38" r="20" fill="{NAVY_BODY}"/><circle cx="334" cy="38" r="7" fill="{GLOW}"/>')
    # 4 pulsanti dei gruppi, 2x2 (Organizzarmi non entra in una riga da 4 a 360 px)
    for i, (g, _) in enumerate(STRUMENTI):
        x, y = 12 + (i % 2) * 174, 76 + (i // 2) * 56
        c.append(f'<rect x="{x}" y="{y}" width="162" height="48" rx="14" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
        c.append(f'<rect x="{x+10}" y="{y+12}" width="8" height="24" rx="4" fill="{GRUPPI[g][0]}" stroke="{NAVY}" stroke-width="1"/>')
        c.append(testo(x + 28, y + 30, g, "t18"))
    # I miei strumenti: 2 colonne, massimo 4 (qui 3)
    y0 = 200
    c.append(testo(16, y0 + 8, "I miei strumenti", "t20 b"))
    miei = [("foto", "Foto che parla"), ("calc", "Calcolatrice"), ("agenda", "Agenda")]
    for i, (ic, n) in enumerate(miei):
        x, y = 12 + (i % 2) * 174, y0 + 22 + (i // 2) * 72
        c.append(f'<rect x="{x}" y="{y}" width="162" height="62" rx="14" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
        c.append(ico(ic, x + 12, y + 19, 24))
        rr = a_capo(n, 11)
        for j, r in enumerate(rr):
            c.append(testo(x + 44, y + 37 + 20 * j - 10 * (len(rr) - 1), r, "t16"))
    c.append(testo(196, y0 + 22 + 72 + 37, "(se è vuota non c'è)", "t14 m"))
    y = y0 + 22 + 144 + 16
    for g, lista in STRUMENTI:
        c.append(f'<rect x="12" y="{y}" width="8" height="30" rx="4" fill="{GRUPPI[g][0]}" stroke="{NAVY}" stroke-width="1"/>')
        c.append(testo(30, y + 24, g, "t24 disp"))
        y += 44
        for i, (ic, n) in enumerate(lista):
            c.append(tessera(12 + (i % 2) * 174, y + (i // 2) * 116, ic, n, g))
        y += ((len(lista) + 1) // 2) * 116 + 12
    H = y + 20
    corpo = (f'<g transform="translate(40 40)"><rect x="-8" y="-8" width="376" height="{H+16}" rx="40" fill="{NAVY}"/>'
             f'<rect width="360" height="{H}" rx="32" fill="{CREAM}"/>' + "\n".join(c) + "</g>")
    # varianti di fascia
    vx = 460
    v = [testo(vx, 60, "Fascia A: una colonna con la frase", "notah")]
    for j, (ic, n, f) in enumerate([("foto", "Foto che parla", "Lu ti legge la pagina."),
                                    ("linea", "Linea dei numeri", "Conti a salti sulla linea.")]):
        yy = 76 + j * 104
        v.append(f'<rect x="{vx}" y="{yy}" width="336" height="92" rx="16" fill="{GRUPPI["Leggere" if j == 0 else "Contare"][1]}" stroke="{NAVY}" stroke-width="2"/>')
        v.append(ico(ic, vx + 14, yy + 14, 32) + testo(vx + 58, yy + 38, n, "t18 b") + testo(vx + 58, yy + 66, f, "t16"))
        v.append(f'<rect x="{vx+284}" y="{yy+8}" width="44" height="44" rx="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="1.5"/>' + ico("ascolta", vx + 294, yy + 18))
    v.append(testo(vx, 300, "Fascia C: tessere bianche, angoli 12, niente Lu fisso", "notah"))
    v.append(tessera(vx, 316, "calc", "Calcolatrice", "Contare", semplice=True))
    v.append(tessera(vx + 174, 316, "agenda", "Agenda", "Organizzarmi", semplice=True))
    v.append(f'<rect x="{vx}" y="316" width="8" height="104" fill="{PERI}"/><rect x="{vx+174}" y="316" width="8" height="104" fill="{PEACH}"/>')
    v.append(note(vx, 470, [
        ("Misure", ["Tessera 162 × 104, 2 colonne, 12 px tra le tessere.",
                    "Pulsante «ascolta» della tessera: 44 × 44, separato",
                    "dalla tessera (due pulsanti vicini, mai uno nell'altro).",
                    "Pulsanti dei gruppi: 2 × 2, alti 48, non fissi in alto:",
                    "a 360 px «Organizzarmi» non entra in una riga da 4."]),
        ("I miei strumenti", ["2 colonne, al massimo 4 (2 righe), tessere basse 62 px.",
                              "Stesso ordine della pagina, non dell'uso.",
                              "Lo strumento resta anche nel suo gruppo."]),
        ("Nomi", ["Regola «2 parole» → «al massimo 2 righe a 18 px, mai",
                  "tagliato»: Linea dei numeri, Passi del problema ci stanno.",
                  "Nella riga «I miei» un nome lungo va a capo (16 px)."]),
        ("Colori dei gruppi", ["Leggere giallo · Scrivere menta · Contare pervinca ·",
                               "Organizzarmi pesca. Striscia 8 px + tinta leggera.",
                               "Il nome del gruppo c'è sempre: il colore non è l'unico segno.",
                               "Dentro gli strumenti di matematica la tinta del gruppo",
                               "resta solo nella barra: pervinca e pesca sono anche u e da."]),
        ("Accessibilità", ["Titoli dei gruppi = h2; pulsanti dei gruppi = link alla sezione,",
                           "con fuoco spostato sul titolo. Ordine fisso (R10).",
                           "Fuoco: anello blu 3 px (--lc-focus)."]),
    ]))
    W, HH = 840, max(H + 80, 1100)
    scrivi("schermata-strumenti.svg", svg(1060, HH, "Schermata Strumenti a 4 gruppi con I miei strumenti (LUC-223)",
                                         "Schema statico in fascia B, con le varianti di fascia A e C e le misure.",
                                         corpo + "\n".join(v)))


# ---------------------------------------------------------------- 2. Calcolatrice
def tasto(x, y, w, t, tipo="cifra", icona=None):
    fill = {"cifra": WHITE, "op": SAGE_PAPER, "uguale": GLOW, "canc": SAGE_PAPER}[tipo]
    out = [f'<rect x="{x}" y="{y+4}" width="{w}" height="64" rx="16" fill="{NAVY}" opacity=".22"/>',
           f'<rect x="{x}" y="{y}" width="{w}" height="64" rx="16" fill="{fill}" stroke="{NAVY}" stroke-width="2"/>']
    if icona:
        out.append(icona(x + w / 2, y + 32))
    else:
        out.append(testo(x + w / 2, y + 42, t, "t28" + (" b" if tipo == "uguale" else ""), "middle"))
    return "\n".join(out)


def ico_canc(cx, cy):
    return (f'<path d="M{cx-14} {cy}l8-10h20v20h-20z" class="i" stroke-width="2.5"/>'
            f'<path d="m{cx-1} {cy-5} 9 10m0-10-9 10" class="i" stroke-width="2.5"/>')


def calcolatrice():
    c = []
    ops = [("17 : 5 = 3 resto 2"), ("2,50 + 1,20 = 3,70"), ("12 + 7 = 19")]
    for i, o in enumerate(ops):
        y = 120 + i * 46
        c.append(f'<rect x="12" y="{y}" width="336" height="44" rx="12" fill="{WHITE}" stroke="{SAGE_LINE}" stroke-width="2"/>')
        c.append(testo(28, y + 28, o, "t16 m"))
        c.append(ico("ascolta", 312, y + 10))
    c.append(f'<rect x="12" y="264" width="336" height="96" rx="16" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
    c.append(testo(332, 294, "340 + 25 =", "t20 m", "end"))
    c.append(testo(332, 344, "365", "t48 b", "end"))
    x0, y0, s = 40, 380, 72
    righe = [["7", "8", "9", ":"], ["4", "5", "6", "×"], ["1", "2", "3", "−"], [",", "0", "⌫", "+"]]
    for r, riga in enumerate(righe):
        for k, t in enumerate(riga):
            tipo = "op" if k == 3 else "cifra"
            if t == "⌫":
                c.append(tasto(x0 + k * s, y0 + r * s, 64, t, "canc", ico_canc))
            else:
                c.append(tasto(x0 + k * s, y0 + r * s, 64, t, tipo))
    c.append(tasto(x0, y0 + 4 * s, 64, "C", "canc"))
    c.append(tasto(x0 + s, y0 + 4 * s, 64 * 3 + 16, "=", "uguale"))
    tel = telefono(40, 40, 760, "Calcolatrice", "\n".join(c))
    # variante: cifre colorate (opzione)
    vx, vy = 460, 60
    v = [testo(vx, vy, "Opzione «cifre colorate» (spenta all'inizio)", "notah")]
    v.append(f'<rect x="{vx}" y="{vy+14}" width="336" height="120" rx="16" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
    for i, (lett, col, cif) in enumerate([("h", H, "3"), ("da", DA, "6"), ("u", U, "5")]):
        x = vx + 168 + i * 52
        v.append(f'<rect x="{x}" y="{vy+30}" width="48" height="92" rx="10" fill="{col}"/>')
        v.append(testo(x + 24, vy + 52, lett, "t16 b", "middle"))
        v.append(testo(x + 24, vy + 106, cif, "t48 b", "middle"))
    v.append(testo(vx + 20, vy + 106, "340 + 25 =", "t16 m"))
    v.append(note(vx, vy + 180, [
        ("Disposizione dei tasti (§6.3, decisa da Sofia)", [
            "4 × 4 come le calcolatrici (7 8 9 in alto), operazioni a destra",
            "con i segni di scuola : × − +. Riga larga in basso: C e =.",
            "⌫ sta accanto allo 0 (toglie una cifra sola: se si tocca",
            "per sbaglio si perde poco). C, che cancella tutto, va in basso",
            "a sinistra, lontano dalle cifre più usate e dall'=.",
            "Rispetto alla spec: ⌫ entra nella griglia e C va nella riga",
            "larga (la spec diceva «riga larga: ⌫ e =»)."]),
        ("Misure (R16)", [
            "Tasti 64 × 64, 8 px di spazio; = largo 3 tasti (208 × 64).",
            "Griglia 280 px: a 360 px restano 40 px per lato.",
            "Cifre 28 px Lexend; numero grande 48 px; striscia 16 px.",
            "Cifre e segni sempre navy. = giallo (azione principale)."]),
        ("Calcolatrice neutra", [
            "Tasti bianchi, operazioni e C su salvia chiaro, niente colori",
            "h-da-u. Con l'opzione accesa si colorano solo le cifre del",
            "risultato, con le lettere h da u sopra (mai solo il colore)."]),
        ("Striscia delle ultime 3", [
            "Righe da 44 px, toccabili, con l'icona «ascolta» a linea.",
            "La più recente in basso, vicino al numero grande."]),
        ("Nomi per il lettore di schermo", [
            "«diviso», «per», «meno», «più», «virgola», «cancella l'ultima",
            "cifra», «cancella tutto», «uguale». Mai «x» o «due punti»."]),
        ("Movimento", [
            "Al tocco il tasto scende di 4 px (--lc-press-down, 120 ms).",
            "Nessun lampo, nessun suono di festa sul risultato."]),
    ]))
    scrivi("calcolatrice.svg", svg(1060, 860, "Calcolatrice che parla: tasti, schermo e opzione cifre colorate (LUC-223)",
                                   "Schermata in fascia B a 360 px; a destra l'opzione h-da-u e le misure.", tel + "\n".join(v)))


# ---------------------------------------------------------------- 3. Linea dei numeri
def linea_numeri():
    c = []
    # linea piccola intera (dove sono)
    c.append(testo(16, 140, "0", "t14 m") + testo(344, 140, "100", "t14 m", "end"))
    c.append(f'<rect x="12" y="148" width="336" height="44" rx="10" fill="{WHITE}" stroke="{SAGE_LINE}" stroke-width="2"/>')
    c.append(f'<path d="M28 170h304" stroke="{NAVY}" stroke-width="2"/>')
    for n in range(0, 101, 10):
        x = 28 + n * 3.04
        c.append(f'<path d="M{x} 164v12" stroke="{NAVY}" stroke-width="2"/>')
    c.append(f'<rect x="{28+20*3.04}" y="156" width="{40*3.04}" height="28" rx="6" fill="{GLOW_SOFT}" stroke="{NAVY}" stroke-width="2.5"/>')
    c.append(f'<path d="M{28+53*3.04} 158l-5-7h10z" fill="{NAVY}"/>')
    # linea grande: 20-60, 8 px per unità
    X = lambda n: 20 + (n - 20) * 8
    ly = 420
    c.append(f'<rect x="0" y="{ly-40}" width="360" height="72" fill="{WHITE}" opacity=".6"/>')
    c.append(f'<path d="M0 {ly}h360" stroke="{NAVY}" stroke-width="3"/>')
    for n in range(18, 63):
        h = 22 if n % 10 == 0 else 14 if n % 5 == 0 else 8
        c.append(f'<path d="M{X(n)} {ly-h/2}v{h}" stroke="{NAVY}" stroke-width="{3 if n % 10 == 0 else 2}"/>')
        if n % 10 == 0:
            c.append(testo(X(n), ly + 38, str(n), "t18", "middle"))
    # salti +10
    for a in (23, 33, 43):
        b = a + 10
        c.append(f'<path d="M{X(a)} {ly-12}C{X(a)+8} {ly-62} {X(b)-8} {ly-62} {X(b)} {ly-14}" fill="none" stroke="{NAVY}" stroke-width="2" marker-end="url(#punta)"/>')
        c.append(f'<rect x="{X(a)+14}" y="{ly-78}" width="52" height="28" rx="14" fill="{WHITE}" stroke="{NAVY}" stroke-width="1.5"/>')
        c.append(testo(X(a) + 40, ly - 58, "+10", "t16 b", "middle"))
    # segnaposto: triangolo navy (R3: niente lucciola)
    c.append(f'<path d="M{X(53)-11} {ly-30}h22l-11 16z" fill="{NAVY}"/>')
    c.append(testo(X(53), ly - 96, "53", "t40 b", "middle"))
    c.append(f'<path d="M{X(23)} {ly-12}v-6" stroke="{NAVY}" stroke-width="2"/>' + f'<circle cx="{X(23)}" cy="{ly}" r="5" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
    # frecce per scorrere
    for x, d in ((12, "M30 0l-10 10 10 10"), (304, "M14 0l10 10-10 10")):
        c.append(f'<rect x="{x}" y="{ly+56}" width="44" height="44" rx="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
        c.append(f'<path d="{d}" transform="translate({x} {ly+68})" class="i" stroke-width="2.5"/>')
    c.append(pulsante(68, ly + 56, 224, 44, "Scrivi il numero", r=22, cls="t16"))
    # salti
    yb = ly + 124
    c.append(testo(16, yb + 30, "Salto", "t18"))
    for i, s in enumerate(["1", "2", "5", "10"]):
        x = 80 + i * 68
        sel = s == "10"
        c.append(f'<rect x="{x}" y="{yb}" width="60" height="48" rx="14" fill="{GLOW if sel else WHITE}" stroke="{NAVY}" stroke-width="{3 if sel else 2}"/>')
        c.append(testo(x + 30, yb + 31, "+" + s, "t18" + (" b" if sel else ""), "middle"))
    c.append(pulsante(12, yb + 64, 162, 56, "Indietro"))
    c.append(pulsante(186, yb + 64, 162, 56, "Avanti", prim=True))
    ys = yb + 136
    c.append(f'<rect x="12" y="{ys}" width="336" height="56" rx="14" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
    c.append(testo(24, ys + 35, "23 → +10 → +10 → +10 → 53", "t16"))
    c.append(ico("ascolta", 316, ys + 16))
    c.append(pulsante(12, ys + 70, 150, 44, "Ricomincia", r=22, cls="t16"))
    tel = telefono(40, 40, 840, "Linea dei numeri", "\n".join(c))
    v = note(460, 70, [
        ("Linea (Sofia §6.5)", [
            "Solo navy, nessun colore della tavolozza: la linea è una sola.",
            "Tacche: ogni 1 alte 8, ogni 5 alte 14, ogni 10 alte 22 e più",
            "spesse; numeri ogni 10, 18 px, sotto la linea.",
            "Su 0-100 si vede un pezzo di 40 numeri (8 px a numero);",
            "su 0-20 tutta la linea (16 px a numero); su 0-1000 un pezzo",
            "di 400 (tacche ogni 10, numeri ogni 100)."]),
        ("Linea piccola intera (§7.3, «Sofia decide come»)", [
            "Striscia alta 44 px in alto: tutta la linea con le tacche",
            "delle decine e un riquadro giallo chiaro bordato navy",
            "sul pezzo che si vede. Toccarla porta lì; il triangolino",
            "mostra il segnaposto. Per il lettore di schermo è un",
            "cursore (slider) «Pezzo di linea da 20 a 60»."]),
        ("Segnaposto e salti", [
            "Triangolo navy, mai una lucciola (R3). Il numero grande",
            "sopra (40 px) è quello del segnaposto.",
            "Ogni salto è un arco con la punta e l'etichetta «+10»",
            "in un ovale bianco: restano tutti visibili fino a",
            "«Ricomincia», così si contano i salti fatti.",
            "Arco disegnato in 300 ms dopo il tocco; con movimento",
            "ridotto compare già intero e il triangolo è subito lì."]),
        ("Tocco", [
            "Tutta la striscia della linea (72 px) è toccabile; il tocco",
            "va alla tacca più vicina. Frecce ‹ › 44 px e tastiera:",
            "frecce = 1 passo, Pagina su/giù = un pezzo di linea.",
            "Salti «+1 +2 +5 +10»: 60 × 48; Avanti e Indietro 56 alti.",
            "Il salto scelto ha bordo spesso e sfondo giallo:",
            "non solo il colore."]),
        ("−20…+20 (C)", [
            "Lo zero ha la tacca più alta (30 px) e un cerchietto;",
            "i negativi si scrivono con il segno «−» vero, non il trattino."]),
    ])
    scrivi("linea-numeri.svg", svg(1060, 920, "Linea dei numeri: salti +10 da 23 a 53 su 0-100 (LUC-223)",
                                   "Schermata in fascia B con la linea piccola intera, i salti e la striscia.", tel + v))


# ---------------------------------------------------------------- 4. Incolonnare
def colonne(x, y, cols, righe, attiva=None, cella=56, gap=4, segno="+", riporti=None, zeri=()):
    """cols: lista di (lettera, colore) o (',', None); righe: lista di stringhe allineate alle colonne."""
    out = []
    altezza = 24 + 48 + cella * len(righe) + 12
    xs, cx = [], x + 36
    for lett, col in cols:
        w = 16 if lett == "," else cella
        xs.append((cx, w))
        if col:
            out.append(f'<rect x="{cx}" y="{y}" width="{w}" height="{altezza}" rx="8" fill="{col}"/>')
            out.append(testo(cx + w / 2, y + 20, lett, "t16 b", "middle"))
        cx += w + gap
    larg = cx - gap - (x + 36)
    # riporti tratteggiati 44
    for i, (lett, col) in enumerate(cols):
        if lett == ",":
            continue
        X0, w = xs[i]
        v = (riporti or {}).get(i, "")
        out.append(f'<rect x="{X0 + (w-44)/2}" y="{y+26}" width="44" height="44" rx="8" fill="{WHITE}" stroke="{NAVY}" stroke-width="1.5" stroke-dasharray="5 4"/>')
        if v:
            out.append(testo(X0 + w / 2, y + 56, v, "t20 b", "middle"))
    yr = y + 76
    for r, riga in enumerate(righe):
        ultima = r == len(righe) - 1
        if ultima:
            out.append(f'<path d="M{x} {yr-4}h{larg+40}" stroke="{NAVY}" stroke-width="3"/>')
        for i, ch in enumerate(riga):
            X0, w = xs[i]
            if cols[i][0] == ",":
                if ch == ",":
                    out.append(testo(X0 + 8, yr + 40, ",", "t28 b", "middle"))
                continue
            if ultima:
                out.append(f'<rect x="{X0+4}" y="{yr+4}" width="{w-8}" height="{cella-8}" rx="8" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
            if ch.strip():
                cls = "t28" + ("" if (r, i) in zeri else " b")
                extra = f'fill="{MUTED}"' if (r, i) in zeri else ""
                out.append(testo(X0 + w / 2, yr + 38, ch, cls, "middle", extra))
        if r == len(righe) - 2:
            out.append(testo(x + 14, yr + 38, segno, "t28 b", "middle"))
        yr += cella
    if attiva is not None:
        X0, w = xs[attiva]
        out.append(f'<rect x="{X0-4}" y="{y-4}" width="{w+8}" height="{altezza+8}" rx="10" fill="none" stroke="{NAVY}" stroke-width="2"/>')
        out.append(f'<rect x="{X0-1}" y="{y-1}" width="{w+2}" height="{altezza+2}" rx="9" fill="none" stroke="{GLOW}" stroke-width="4"/>')
    return "\n".join(out)


def incolonnare():
    c = []
    c.append(bolla_lu(12, 120, 300, "Unità: sette più otto."))
    c.append(colonne(110, 196, [("da", DA), ("u", U)], ["47", "38", " 5"],
                     attiva=1, riporti={0: "1"}))
    c.append(f'<rect x="12" y="498" width="336" height="52" rx="14" fill="{WHITE}" stroke="{SAGE_LINE}" stroke-width="2"/>')
    c.append(testo(24, 530, "Se fa 10 o più, la decina va sopra.", "t16"))
    c.append(ico("ascolta", 316, 512))
    for i, d in enumerate("1234567890"):
        x, y = 16 + (i % 5) * 66, 566 + (i // 5) * 64
        c.append(f'<rect x="{x}" y="{y+3}" width="58" height="56" rx="14" fill="{NAVY}" opacity=".2"/>'
                 f'<rect x="{x}" y="{y}" width="58" height="56" rx="14" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>'
                 + testo(x + 29, y + 37, d, "t24", "middle"))
    c.append(pulsante(186, 702, 162, 56, "Avanti", prim=True))
    c.append(pulsante(12, 702, 162, 56, "Nuova", cls="t18"))
    tel = telefono(40, 40, 790, "Incolonnare", "\n".join(c))
    # pannello C: decimali
    vx = 460
    v = [testo(vx, 60, "Fascia C: 12,5 + 3,75 (virgola sotto virgola)", "notah")]
    v.append(f'<rect x="{vx}" y="76" width="340" height="330" rx="20" fill="{CREAM}" stroke="{NAVY}" stroke-width="2"/>')
    v.append(colonne(vx + 12, 92, [("da", DA), ("u", U), (",", None), ("d", DEC_D), ("c", DEC_C)],
                     ["12,50", " 3,75", "     "], riporti={}, cella=56, zeri={(0, 4)}))
    v.append(note(vx, 440, [
        ("Colonne (R17, Sofia §6.5)", [
            "Ogni colonna ha la sua tinta per tutta l'altezza e la lettera",
            "sopra: k giallo, h menta, da pesca, u pervinca. Cifre navy.",
            "Decimali (domanda di Paolo §15.3): d e c in salvia",
            "(#D7E0D4 e #F2F6F0), fuori dalla tavolozza h-da-u, con le",
            "lettere d c sopra. La virgola ha una colonna stretta senza tinta."]),
        ("Colonna su cui si lavora", [
            "Contorno giallo 4 px fermo + filo navy 2 px fuori",
            "(il giallo da solo su pervinca non si vede: serve il navy).",
            "Si va da destra a sinistra; nessun lampeggio."]),
        ("Caselle", [
            "Cifre 56 × 56; riporto e prestito 44 × 44 tratteggiate,",
            "sopra la colonna dove va il numero. Risultato: caselle",
            "bianche con bordo navy, riga del risultato navy 3 px.",
            "Zero leggero (12,50): grigio #5B6280, non grassetto.",
            "Cifra vecchia nel prestito: barrata con una riga sottile",
            "e grigia, ancora leggibile."]),
        ("Larghezza (correzione)", [
            "A 360 px stanno 5 colonne da 56 + il segno. In C (fino",
            "a 999 999 + colonna nuova = 7 colonne) le caselle",
            "scendono a 44 × 44 (minimo G4) e il testo resta 24 px.",
            "Da decidere con Paolo: limite di C a 99 999, oppure",
            "caselle da 44 sopra le 5 colonne. Mai lo scorrimento."]),
    ]))
    scrivi("incolonnare.svg", svg(1060, 980, "Incolonnare: 47 + 38 al passo delle unità, e decimali in fascia C (LUC-223)",
                                  "Schermata in fascia B con colonne h-da-u, riporto tratteggiato e tastierino; pannello dei decimali.",
                                  tel + "\n".join(v)))


# ---------------------------------------------------------------- 5. Figure delle formule
def formule():
    A = PERI
    L = f'stroke="{NAVY}" stroke-width="3" stroke-linejoin="round"'
    T = f'stroke="{NAVY}" stroke-width="2" stroke-dasharray="6 5"'

    def ang(x, y, sx=1, sy=-1):
        return f'<path d="M{x+10*sx} {y}v{10*sy}h{-10*sx}" fill="none" stroke="{NAVY}" stroke-width="1.5"/>'

    figure = [
        ("Quadrato", f'<rect x="80" y="30" width="120" height="120" fill="{A}" {L}/>'
         + testo(140, 176, "l", "t20 b lett", "middle") + testo(214, 96, "l", "t20 b lett"),
         ["P = l × 4", "A = l × l"]),
        ("Rettangolo", f'<rect x="50" y="50" width="180" height="100" fill="{A}" {L}/>'
         + testo(140, 176, "b", "t20 b lett", "middle") + testo(244, 106, "h", "t20 b lett"),
         ["P = (b + h) × 2", "A = b × h"]),
        ("Triangolo", f'<path d="M40 150h200L110 30z" fill="{A}" {L}/><path d="M110 30v120" {T}/>' + ang(110, 150)
         + testo(140, 176, "b", "t20 b lett", "middle") + testo(118, 104, "h", "t20 b lett") + testo(60, 90, "l", "t20 b lett") + testo(184, 90, "l", "t20 b lett"),
         ["P = l + l + l", "A = b × h : 2"]),
        ("Parallelogramma", f'<path d="M40 150h160l50-110H90z" fill="{A}" {L}/><path d="M90 40v110" {T}/>' + ang(90, 150)
         + testo(120, 176, "b", "t20 b lett", "middle") + testo(98, 104, "h", "t20 b lett") + testo(234, 104, "l", "t20 b lett"),
         ["P = (b + l) × 2", "A = b × h"]),
        ("Rombo", f'<path d="M140 20l90 70-90 70-90-70z" fill="{A}" {L}/><path d="M50 90h180M140 20v140" {T}/>'
         + testo(190, 84, "D", "t20 b lett") + testo(148, 136, "d", "t20 b lett") + testo(196, 140, "l", "t20 b lett"),
         ["P = l × 4", "A = D × d : 2"]),
        ("Trapezio", f'<path d="M30 150h220l-60-110h-90z" fill="{A}" {L}/><path d="M100 40v110" {T}/>' + ang(100, 150)
         + testo(140, 176, "B", "t20 b lett", "middle") + testo(145, 30, "b", "t20 b lett", "middle") + testo(108, 104, "h", "t20 b lett")
         + testo(48, 96, "l", "t20 b lett") + testo(230, 96, "l", "t20 b lett"),
         ["P = B + b + l + l", "A = (B + b) × h : 2"]),
        ("Poligono regolare", f'<path d="M140 20l70 40v80l-70 40-70-40V60z" fill="{A}" {L}/>'
         f'<path d="M140 100h70" {T}/><circle cx="140" cy="100" r="3.5" fill="{NAVY}"/>' + ang(210, 100, -1, -1)
         + testo(168, 92, "a", "t20 b lett") + testo(226, 106, "l", "t20 b lett"),
         ["P = l × numero dei lati", "A = P × a : 2"]),
        ("Cerchio", f'<circle cx="140" cy="95" r="72" fill="{A}" {L}/><path d="M140 95h72" stroke="{NAVY}" stroke-width="2.5"/>'
         f'<path d="M68 95h72" {T}/><circle cx="140" cy="95" r="3.5" fill="{NAVY}"/>'
         + testo(176, 86, "r", "t20 b lett") + testo(96, 86, "d", "t20 b lett") + testo(214, 30, "C", "t20 b lett"),
         ["C = d × 3,14", "A = r × r × 3,14"]),
    ]
    out = [testo(40, 50, "Figure delle formule (§12.5)", "tit"),
           testo(40, 76, "Linee navy 3 px · area pervinca (gruppo Contare) · lati con le lettere · altezza tratteggiata con l'angolo retto", "nota")]
    for i, (nome, disegno, ff) in enumerate(figure):
        x, y = 40 + (i % 2) * 400, 100 + (i // 2) * 340
        out.append(f'<rect x="{x}" y="{y}" width="380" height="324" rx="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
        out.append(testo(x + 20, y + 36, nome, "t20 b"))
        out.append(f'<g transform="translate({x+50} {y+44})">{disegno}</g>')
        out.append(f'<path d="M{x+20} {y+240}h340" stroke="{SAGE_LINE}" stroke-width="2"/>')
        for j, f in enumerate(ff):
            out.append(testo(x + 20, y + 272 + j * 32, f, "t20 lett"))
            out.append(ico("ascolta", x + 336, y + 254 + j * 32))
    out.append(note(40, 1490, [("Note", [
        "Lettere e formule in Atkinson Hyperlegible (--lc-f-letter): in Lexend la l minuscola è un'asta come la I maiuscola e il numero 1.",
        "Le lettere stanno fuori dall'area, vicino al lato, 20 px grassetto: mai dentro la tinta se il contrasto scende.",
        "Altezza e diagonali tratteggiate (6/5) con il quadratino dell'angolo retto; raggio pieno, diametro tratteggiato.",
        "Nel cerchio si scrive 3,14, non π. Ogni formula ha «ascolta» a destra: Lu la legge in parole («base per altezza, diviso due»).",
        "Le formule inverse vanno sotto, chiuse, con lo stesso stile. Disegni in viewBox 280 × 180: si scalano senza perdere il tratto (vector-effect se serve)."])]))
    scrivi("formule.svg", svg(1000, 1600, "Figure delle formule di Misure e formule (LUC-223)",
                              "Le 8 figure della primaria con lati, altezze e formule.", "\n".join(out)))


# ---------------------------------------------------------------- 6. Foto che parla
def pagina_finta(x, y, w, h, blocchi=True, scelti=(1, 2, 3)):
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#EDE9DF"/>',
           f'<rect x="{x+14}" y="{y+12}" width="{w-28}" height="{h-24}" fill="#FBFAF6" transform="rotate(-1 {x+w/2} {y+h/2})"/>']
    cw = (w - 28 - 30) / 2
    righe = lambda X, Y, n, ww: "".join(f'<rect x="{X}" y="{Y+i*11}" width="{ww - (18 if i == n-1 else 0)}" height="5" rx="2" fill="#7A7468"/>' for i in range(n))
    out.append(righe(x + 26, y + 30, 9, cw - 8))
    out.append(righe(x + 26 + cw + 14, y + 30, 9, cw - 8))
    out.append(f'<rect x="{x+26}" y="{y+140}" width="{w-52}" height="40" fill="#F2E8C9"/>' + righe(x + 34, y + 150, 2, w - 80))
    out.append(f'<rect x="{x+26}" y="{y+192}" width="{w-52}" height="70" fill="#D9E3EA"/>' + righe(x + 26, y + 272, 1, 140))
    if blocchi:
        bb = [(x + 20, y + 24, cw + 2, 104), (x + 20 + cw + 14, y + 24, cw + 2, 104), (x + 20, y + 134, w - 40, 52), (x + 20, y + 266, 152, 18)]
        for n, (bx, by, bw, bh) in enumerate(bb, 1):
            if n in scelti:
                out.append(f'<rect x="{bx-2}" y="{by-2}" width="{bw+4}" height="{bh+4}" rx="6" fill="none" stroke="{NAVY}" stroke-width="2"/>')
                out.append(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="5" fill="none" stroke="{GLOW}" stroke-width="4"/>')
                k = scelti.index(n) + 1
                out.append(f'<circle cx="{bx+bw-2}" cy="{by+2}" r="14" fill="{GLOW}" stroke="{NAVY}" stroke-width="2"/>')
                out.append(testo(bx + bw - 2, by + 8, str(k), "t16 b", "middle"))
            else:
                out.append(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="5" fill="none" stroke="{NAVY}" stroke-width="1.5" stroke-dasharray="5 4"/>')
    return "\n".join(out)


def passi(attivo):
    out = []
    for i, n in enumerate(["Inquadra", "Scegli", "Leggi"]):
        x = 14 + i * 116
        on = i == attivo
        fatto = i < attivo
        out.append(f'<circle cx="{x+14}" cy="136" r="14" fill="{GLOW if on else (WHITE)}" stroke="{NAVY}" stroke-width="{3 if on else 2}"/>')
        out.append(testo(x + 14, 142, "✓" if fatto else str(i + 1), "t16 b", "middle"))
        out.append(testo(x + 33, 141, n, "t14" + (" b" if on else "")))
    return "\n".join(out)


def non_si_salva(y):
    return testo(180, y, "La foto non si salva", "t16 m", "middle")


def foto_che_parla():
    # 1 Inquadra
    c1 = [passi(0), bolla_lu(12, 160, 300, ["Tieni il telefono dritto", "sopra la pagina."])]
    c1.append(f'<rect x="12" y="246" width="336" height="380" rx="16" fill="#2B2B2B"/>')
    c1.append(pagina_finta(30, 270, 300, 300, blocchi=False))
    for (x, y, sx, sy) in ((40, 280, 1, 1), (320, 280, -1, 1), (40, 590, 1, -1), (320, 590, -1, -1)):
        d = f"M{x} {y+30*sy}V{y}h{30*sx}"
        c1.append(f'<path d="{d}" fill="none" stroke="{NAVY}" stroke-width="9" stroke-linecap="round"/>')
        c1.append(f'<path d="{d}" fill="none" stroke="{WHITE}" stroke-width="5" stroke-linecap="round"/>')
    c1.append(f'<circle cx="180" cy="688" r="40" fill="{NAVY}" opacity=".22"/><circle cx="180" cy="684" r="40" fill="{GLOW}" stroke="{NAVY}" stroke-width="3"/>')
    c1.append(ico("foto", 162, 666, 36))
    c1.append(testo(180, 752, "Fai la foto", "t18 b", "middle"))
    c1.append(non_si_salva(780))
    # 2 Scegli
    c2 = [passi(1), bolla_lu(12, 160, 300, "Tocca i pezzi che vuoi sentire.")]
    c2.append(f'<rect x="12" y="226" width="336" height="320" rx="16" fill="#2B2B2B"/>')
    c2.append(pagina_finta(24, 236, 312, 300, blocchi=True, scelti=(1, 2, 3)))
    c2.append(testo(24, 574, "Pezzi scelti: 3. La didascalia no.", "t16"))
    c2.append(pulsante(12, 600, 162, 56, "Togli tutti"))
    c2.append(pulsante(186, 600, 162, 56, "Leggi", prim=True))
    c2.append(non_si_salva(700))
    # 3 Leggi
    c3 = [passi(2)]
    c3.append(f'<rect x="12" y="164" width="96" height="96" rx="12" fill="#2B2B2B"/>')
    c3.append(f'<g transform="translate(14 166) scale(.3)">{pagina_finta(0, 0, 306, 306, blocchi=True)}</g>')
    c3.append(testo(122, 196, "Tocca la foto", "t16") + testo(122, 218, "per ingrandirla.", "t16"))
    c3.append(testo(122, 248, "La foto non si salva", "t16 m"))
    testo_righe = ["L'acqua dei mari, dei", "laghi e dei fiumi si", "scalda con il sole e", "diventa vapore: è",
                   "l'evaporazione. In alto", "il vapore si raffredda"]
    c3.append(f'<rect x="12" y="276" width="336" height="300" rx="16" fill="{WHITE}" stroke="{SAGE_LINE}" stroke-width="2"/>')
    c3.append(f'<rect x="12" y="{290+3*40}" width="336" height="40" fill="{GLOW_SOFT}"/>')
    c3.append(f'<path d="M12 {290+3*40}h336M12 {290+4*40}h336" stroke="{NAVY}" stroke-width="2"/>')
    c3.append(f'<rect x="112" y="{294+3*40}" width="84" height="32" rx="6" fill="{GLOW}"/>')
    for i, r in enumerate(testo_righe):
        c3.append(testo(24, 316 + i * 40, r, "t20"))
    c3.append(f'<circle cx="40" cy="626" r="28" fill="{GLOW}" stroke="{NAVY}" stroke-width="3"/><path d="M33 612v28l23-14z" fill="{NAVY}"/>')
    for i, v in enumerate(["Piano", "Normale", "Svelta"]):
        x = 80 + i * 90
        on = v == "Normale"
        c3.append(f'<rect x="{x}" y="604" width="86" height="44" rx="22" fill="{GLOW_SOFT if on else WHITE}" stroke="{NAVY}" stroke-width="{3 if on else 2}"/>')
        c3.append(testo(x + 43, 632, v, "t14", "middle"))
    c3.append(pulsante(12, 670, 162, 48, "Righello: sì", icona="righello", cls="t16"))
    c3.append(pulsante(186, 670, 162, 48, "Nuova foto", icona="foto", cls="t16"))
    c3.append(pulsante(12, 732, 336, 48, "Usa nei Passi del problema", icona="problema", cls="t16"))
    tel = "".join([telefono(40, 40, 800, "Foto che parla", "\n".join(c1)),
                   telefono(440, 40, 800, "Foto che parla", "\n".join(c2)),
                   telefono(840, 40, 800, "Foto che parla", "\n".join(c3))])
    n = note(40, 900, [
        ("1 · Inquadra", ["4 angoli guida fermi: bianchi con bordo navy, si vedono su pagine chiare e scure.",
                          "Scatto a mano: pulsante 80 px giallo con la scritta sotto. Niente conto alla rovescia, niente lampo bianco.",
                          "Dopo lo scatto la foto resta ferma con «Va bene questa?» e due pulsanti grandi: Sì · Rifai."]),
        ("Riconoscimento", ["«Sto leggendo la foto» e 3 puntini fermi che si accendono uno dopo l'altro (400 ms l'uno); con movimento ridotto solo la frase.",
                            "Dopo 10 secondi F5 e «Lascia stare»."]),
        ("2 · Scegli il pezzo", ["Blocchi scelti: contorno giallo 4 px + filo navy 2 px (il giallo da solo sulla carta bianca ha contrasto 1,6:1) e numero",
                                 "dell'ordine in un tondo giallo da 28 px. Blocco non scelto: tratteggio navy sottile, senza numero (non solo il colore).",
                                 "Tutto il blocco è toccabile (minimo 44 px di altezza; i blocchi più bassi hanno un'area di tocco più alta del disegno)."]),
        ("3 · Leggi", ["Miniatura 96 × 96 fissa in alto: non scorre con il testo. Accanto «La foto non si salva», sempre visibile.",
                       "Testo con Lettere comode (qui 20 px, interlinea 2), righello: fascia giallo chiaro tra due fili navy; parola letta in giallo pieno.",
                       "Velocità: «Veloce» non si può scrivere (SC7): propongo «Piano · Normale · Svelta» anche in Leggi per me (testo per Giorgio)."]),
        ("Errori della macchina", ["Frasi F8-F14 nella nuvoletta di Lu con i pulsanti sotto, mai rosso, mai icona di avviso; la foto resta visibile, piccola, sopra."]),
    ], w=1100)
    scrivi("foto-che-parla.svg", svg(1240, 1320, "Foto che parla in 3 passi: inquadra, scegli il pezzo, leggi (LUC-223)",
                                     "Tre schermate a 360 px con le note di misura e di accessibilità.", tel + n))


# ---------------------------------------------------------------- 7. Gioco di ortografia
def gatto(x, y, s=1.0):
    return (f'<g transform="translate({x} {y}) scale({s})" fill="none" stroke="{NAVY}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'
            f'<path d="M40 150c-6-40 10-74 46-78 40-4 62 28 58 78z" fill="{GLOW_SOFT}"/>'
            f'<path d="M56 78 50 30l30 26M116 76l8-46-30 26" fill="{GLOW_SOFT}"/>'
            f'<circle cx="86" cy="64" r="42" fill="{GLOW_SOFT}"/>'
            f'<circle cx="72" cy="60" r="4" fill="{NAVY}"/><circle cx="100" cy="60" r="4" fill="{NAVY}"/>'
            f'<path d="M86 72v6m0 0c-4 6-10 6-14 2m14-2c4 6 10 6 14 2"/>'
            f'<path d="M144 132c24-6 30 18 14 26"/></g>')


def buco(x, y, w, h=64):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{WHITE}" stroke="{NAVY}" stroke-width="2.5" stroke-dasharray="8 6"/>'


def pezzo(x, y, t, acceso=False, w=120):
    out = [f'<rect x="{x}" y="{y+5}" width="{w}" height="88" rx="20" fill="{NAVY}" opacity=".22"/>',
           f'<rect x="{x}" y="{y}" width="{w}" height="88" rx="20" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>']
    if acceso:
        out.append(f'<rect x="{x-7}" y="{y-7}" width="{w+14}" height="102" rx="26" fill="none" stroke="{NAVY}" stroke-width="2"/>')
        out.append(f'<rect x="{x-3}" y="{y-3}" width="{w+6}" height="94" rx="23" fill="none" stroke="{GLOW}" stroke-width="6"/>')
        out.append(f'<path d="M{x+w-4} {y-22}l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="{GLOW}" stroke="{NAVY}" stroke-width="2" stroke-linejoin="round"/>')
    out.append(testo(x + w / 2, y + 60, t, "t40 b", "middle", 'style="font-family:\'Atkinson Hyperlegible\',Lexend,sans-serif;letter-spacing:.08em"'))
    return "\n".join(out)


def parola(x, y, prima, dopo, w_buco, pieno=None, cls="t48"):
    stile = 'style="font-family:\'Atkinson Hyperlegible\',Lexend,sans-serif;letter-spacing:.08em"'
    if pieno:
        # parola intera, con il pezzo entrato sottolineato
        return (f'<text x="180" y="{y}" class="{cls} b" text-anchor="middle" {stile}>{prima}'
                f'<tspan style="text-decoration:underline;text-decoration-thickness:4px;text-underline-offset:8px">{pieno}</tspan>{dopo}</text>')
    lp = len(prima) * 42
    out = [testo(x, y, prima, cls + " b", "start", stile)]
    out.append(buco(x + lp + 4, y - 52, w_buco))
    out.append(testo(x + lp + w_buco + 10, y, dopo, cls + " b", "start", stile))
    return "\n".join(out)


def barra_gioco(n, tot):
    out = []
    for i in range(tot):
        out.append(f'<circle cx="{150 + i * 22}" cy="96" r="7" fill="{GLOW if i < n else WHITE}" stroke="{NAVY}" stroke-width="2"/>')
    out.append(f'<rect x="12" y="74" width="108" height="44" rx="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>' + ico("ascolta", 22, 84) + testo(50, 102, "Riascolta", "t14"))
    return "\n".join(out)


def gioco():
    # A: domanda
    a1 = [barra_gioco(1, 5), f'<rect x="80" y="140" width="200" height="200" rx="28" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>',
          gatto(92, 156, 1.0), parola(56, 420, "GA", "O", 108), pezzo(48, 500, "TT"), pezzo(192, 500, "T"),
          bolla_lu(12, 640, 300, ["Ascolta la parola e scegli", "il pezzo che manca."])]
    # A: scalino 2
    a2 = [barra_gioco(1, 5), f'<rect x="80" y="140" width="200" height="200" rx="28" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>',
          gatto(92, 156, 1.0), parola(56, 420, "GA", "O", 108), pezzo(48, 500, "TT", acceso=True), pezzo(192, 500, "T"),
          bolla_lu(12, 640, 300, ["Guarda: il pezzo giusto", "si accende."])]
    # A: giusto
    a3 = [barra_gioco(2, 5), f'<rect x="80" y="140" width="200" height="200" rx="28" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>',
          gatto(92, 156, 1.0), parola(56, 420, "GA", "O", 108, pieno="TT"),
          bolla_lu(12, 640, 300, "Sì! Ascolta: gatto.")]
    # C: frase
    stile = 'style="letter-spacing:.04em"'
    c1 = [barra_gioco(3, 8), f'<rect x="110" y="140" width="140" height="140" rx="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="2" stroke-dasharray="6 5"/>',
          testo(180, 196, "figura:", "t14 m", "middle") + testo(180, 216, "bambino con", "t14 m", "middle") + testo(180, 236, "un cane", "t14 m", "middle"),
          testo(28, 360, "Io", "t28", "start", stile), buco(70, 326, 96, 48), testo(178, 360, "un cane.", "t28", "start", stile),
          pezzo(48, 420, "ho", w=120), pezzo(192, 420, "o", w=120),
          bolla_lu(12, 560, 300, ["Trucco: se puoi dire «avevo»", "o «aveva», ci vuole la h."])]
    tel = "".join([telefono(40, 40, 740, "Completa la parola", "\n".join(a1), voce=False, azioni=False),
                   telefono(440, 40, 740, "Completa la parola", "\n".join(a2), voce=False, azioni=False),
                   telefono(840, 40, 740, "Completa la parola", "\n".join(a3), voce=False, azioni=False),
                   telefono(1240, 40, 740, "Completa la parola", "\n".join(c1), voce=False, azioni=False)])
    cap = [testo(40 + i * 400 + 180, 820, t, "notah", "middle") for i, t in enumerate(
        ["A · la prova", "A · scalino 2", "A · giusto", "C · frase (famiglia H, scalino 1)"])]
    n = note(40, 870, [
        ("Parola con il buco (§1.2)", [
            "Buco tratteggiato navy, largo come il pezzo più lungo dell'item + 24 px, uguale per tutti i pezzi (qui 108 px per TT e T):",
            "la larghezza non suggerisce la risposta. Lettere 48 px (A, maiuscolo) / 28-32 px (B e C) in Atkinson Hyperlegible,",
            "il carattere delle lettere singole dei giochi (--lc-f-letter), spaziatura .08em; con Lettere comode vale il carattere scelto."]),
        ("Pezzi", [
            "2 pezzi (3 per cqu/qu/cu) da 120 × 88, in fila; con 3 pezzi 100 × 88. Tocco o trascinamento; il tocco basta sempre.",
            "Un pezzo non giusto torna giù in 250 ms (subito con movimento ridotto) e il buco resta vuoto: nessuna parola scritta male.",
            "Scalino 2: contorno giallo 6 px + filo navy 2 px e una stellina ferma in alto a destra (colore mai unico segno)."]),
        ("Giusto", [
            "Il pezzo entra e resta sottolineato (riga navy 4 px); Lu rilegge la parola. Nessun lampo, nessun rosso, nessun suono di errore.",
            "Pallini in alto: a che prova sei, fermi, senza numero (non è un punteggio). «Riascolta» con l'icona a linea, 44 px."]),
        ("Figura", [
            "Riquadro 200 × 200 in A, 140 × 140 in B e C, bianco con bordo navy. In A disegno con tinte piene morbide;",
            "in B e C linea navy e tinte piatte, niente faccine sugli oggetti. Nella frase (H, AP, AC) la figura è facoltativa.",
            "Testo alternativo = la parola giusta (non dà la risposta: la parola si sente già)."]),
    ])
    scrivi("gioco-completa-la-parola.svg", svg(1640, 1240, "Completa la parola: parola con il buco e figura (LUC-223)",
                                               "Quattro schermate a 360 px: prova, aiuto con il pezzo acceso, risposta giusta, frase di fascia C.",
                                               tel + "\n".join(cap) + n))


# ---------------------------------------------------------------- 8. Corsivo con frecce numerate
# Ogni lettera: lista di tratti (path relativo a x=0, righe: ascendente 80, x-height 150, base 200, discendente 250).
CORSIVO = {
    "a": [("M42 158C32 146 6 148 4 174C2 198 30 204 40 182", (42, 158)),
          ("M44 150 42 188C42 200 50 202 60 192", (44, 150))],
    "o": [("M30 150C10 150 2 168 4 182C6 200 32 204 38 182C42 166 36 150 30 150", (30, 150)),
          ("M30 152C38 160 48 158 58 152", (30, 152))],
    "e": [("M2 184C20 178 36 170 32 158C28 146 8 150 6 172C5 196 28 204 46 188", (2, 184))],
    "l": [("M2 192C16 172 34 112 28 90C22 72 6 88 8 130C9 172 12 202 28 198C34 196 40 190 46 184", (2, 192))],
    "b": [("M2 190C14 170 32 110 26 88C20 72 4 88 8 130L10 196", (2, 190)),
          ("M10 182C14 158 44 150 44 174C44 196 20 204 18 192C20 182 42 180 58 176", (10, 182))],
    "d": [("M42 158C32 146 6 148 4 174C2 198 30 204 40 182", (42, 158)),
          ("M44 84 42 188C42 200 50 202 60 192", (44, 84))],
}


def corsivo():
    out = [testo(40, 50, "Corsivo con le frecce numerate (Alfabetiere §8.3)", "tit"),
           testo(40, 76, "Modello del sistema grafico su 6 lettere minuscole. Frecce e numeri fermi; il tratto si anima solo dopo un tocco.", "nota")]
    x0, y0 = 40, 100
    for i, (lett, tratti) in enumerate(CORSIVO.items()):
        x, y = x0 + (i % 3) * 270, y0 + (i // 3) * 300
        out.append(f'<rect x="{x}" y="{y}" width="256" height="284" rx="22" fill="{WHITE}" stroke="{NAVY}" stroke-width="2"/>')
        g = [f'<rect x="0" y="150" width="200" height="50" fill="{GLOW_SOFT}"/>']
        for yy, sp in ((80, 1), (150, 1.5), (200, 2.5), (250, 1)):
            tratteggio = 'stroke-dasharray="4 4"' if sp == 1 else ""
            g.append(f'<path d="M0 {yy}h200" stroke="{MUTED}" stroke-width="{sp}" {tratteggio}/>')
        sx = 70
        for k, (d, (px, py)) in enumerate(tratti, 1):
            g.append(f'<path d="{d}" transform="translate({sx} 0)" fill="none" stroke="{NAVY}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>')
        for k, (d, (px, py)) in enumerate(tratti, 1):
            g.append(f'<path d="{d}" transform="translate({sx} 0)" fill="none" stroke="{GLOW}" stroke-width="2.5" stroke-linecap="round" marker-end="url(#punta2)"/>')
            ox = -20 if k == 1 else 20
            g.append(f'<path d="M{sx+px} {py}L{sx+px+ox} {py-18}" stroke="{NAVY}" stroke-width="1.5"/>')
            g.append(f'<circle cx="{sx+px+ox}" cy="{py-20}" r="12" fill="{GLOW}" stroke="{NAVY}" stroke-width="2"/>')
            g.append(testo(sx + px + ox, py - 14, str(k), "t14 b", "middle"))
            g.append(f'<circle cx="{sx+px}" cy="{py}" r="5" fill="{NAVY}"/>')
        out.append(f'<g transform="translate({x+8} {y-84}) scale(1.2)">' + "".join(g) + "</g>")
        out.append(testo(x + 20, y + 266, f"{lett} · {len(tratti)} {'tratto' if len(tratti) == 1 else 'tratti'}", "t16 b"))
        out.append(ico("ascolta", x + 216, y + 246))
    out.append(note(40, 730, [
        ("Come si legge", [
            "Lettera navy 7 px sul rigo di scuola: fascia gialla chiara = corpo delle lettere (x), linea di base più spessa.",
            "Sopra la lettera un filo giallo con la punta (marker navy) mostra il verso; il tondo giallo con il numero sta vicino",
            "al pallino navy da cui parte quel tratto. Numero = ordine dei pezzi del movimento, anche quando la penna non si alza."]),
        ("Animazione (solo dopo un tocco su «Guarda come si scrive»)", [
            "Ogni tratto si disegna con stroke-dashoffset in 900 ms, uno dopo l'altro, poi resta fermo. Si può ripetere.",
            "Con prefers-reduced-motion o animazioni spente: nessuna animazione, si vedono solo frecce e numeri."]),
        ("Per le 52 carte (21 + 5 lettere, minuscole e maiuscole)", [
            "Base consigliata: carattere Playwrite IT Moderna (Google Fonts, licenza OFL, corsivo della scuola italiana): forme",
            "uguali per tutte le carte; da verificare in docs/librerie-esterne.md e con Paolo sul modello usato nelle scuole.",
            "Le frecce e i numeri si disegnano sopra a mano, con queste regole. Il corsivo maiuscolo si può nascondere (Per i grandi)."]),
    ]))
    marker2 = (f'<defs><marker id="punta2" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto">'
               f'<path d="M1 1 9 5 1 9z" fill="{NAVY}"/></marker></defs>')
    scrivi("corsivo-frecce.svg", svg(1000, 960, "Corsivo con frecce numerate ferme: modello su a o e l b d (LUC-223)",
                                     "Sei lettere minuscole del corsivo con il verso e l'ordine dei tratti.", marker2 + "\n".join(out)))


# ---------------------------------------------------------------- anteprima
def anteprima():
    file = ["schermata-strumenti.svg", "icone.svg", "calcolatrice.svg", "linea-numeri.svg", "incolonnare.svg",
            "formule.svg", "corsivo-frecce.svg", "foto-che-parla.svg", "gioco-completa-la-parola.svg"]
    righe = "\n".join(f'<section><h2>{f}</h2><img src="{f}" alt="{f}"></section>' for f in file)
    html = f"""<!doctype html><html lang="it"><meta charset="utf-8"><title>Strumenti v2: disegni di Sofia (LUC-223)</title>
<link rel="stylesheet" href="../lucciola-tokens.css">
<style>body{{font-family:Lexend,Verdana,sans-serif;background:#F2F6F0;color:#1C2340;margin:24px}}
img{{max-width:100%;height:auto;border:1px solid #D7E0D4;border-radius:12px;background:#fff}} section{{margin:0 0 48px}}</style>
<h1>Strumenti v2 e gioco di ortografia: disegni (LUC-223)</h1>
<p>Schemi statici a 360 px. Si rigenerano con <code>python3 -I design/strumenti-v2/genera.py</code>. Lista delle figure dei giochi: <a href="immagini-giochi.md">immagini-giochi.md</a>.</p>
{righe}
</html>
"""
    scrivi("anteprima.html", html)


if __name__ == "__main__":
    schermata_strumenti()
    calcolatrice()
    linea_numeri()
    incolonnare()
    formule()
    foto_che_parla()
    gioco()
    corsivo()
    anteprima()
