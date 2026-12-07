"""Genera Lu (LUC-105): posa base, 7 espressioni, icona e pagina di anteprima.

Fonte unica delle forme: se cambi una misura qui, rigenera tutto con
    python3 -I design/lu/genera_lu.py
Solo colori del design system (design/lucciola-tokens.css). Il volume "3D" e'
fatto con gradienti radiali e sovrapposizioni trasparenti: niente filtri,
niente librerie, pochi KB per file.
"""
import math
import pathlib

QUI = pathlib.Path(__file__).parent

# --- palette (solo token di sistema) ---
NAVY = "#1C2340"
NOTTE = "#10163A"
CORPO = "#26305C"
GLOW = "#FFC83D"
GLOW_SOFT = "#FFEDB5"
BIANCO = "#FFFFFF"
CORALLO = "#F0604A"
FOGLIA = "#24876F"
FOGLIA_INK = "#1D6F5B"
MENTA = "#9FE3CF"
PESCA = "#FFB4A6"
PERVINCA = "#C9D3FF"
CIELO = "#4D6CF0"
CIELO_INK = "#3D5BD9"


def defs(p):
    """Gradienti con prefisso p: piu' Lu nella stessa pagina non si pestano gli id."""
    return f"""<defs>
<radialGradient id="{p}aura"><stop offset="0" stop-color="{GLOW}" stop-opacity=".55"/><stop offset=".45" stop-color="{GLOW}" stop-opacity=".22"/><stop offset="1" stop-color="{GLOW}" stop-opacity="0"/></radialGradient>
<radialGradient id="{p}ombra"><stop offset="0" stop-color="{NOTTE}" stop-opacity=".28"/><stop offset="1" stop-color="{NOTTE}" stop-opacity="0"/></radialGradient>
<radialGradient id="{p}lanterna" cx=".44" cy=".4" r=".62"><stop offset="0" stop-color="{BIANCO}"/><stop offset=".22" stop-color="{GLOW_SOFT}"/><stop offset=".7" stop-color="{GLOW}"/><stop offset="1" stop-color="{GLOW}"/></radialGradient>
<radialGradient id="{p}caldo" cx=".42" cy=".36" r=".72"><stop offset=".62" stop-color="{CORALLO}" stop-opacity="0"/><stop offset="1" stop-color="{CORALLO}" stop-opacity=".38"/></radialGradient>
<radialGradient id="{p}lucido" cx=".34" cy=".26" r=".62"><stop offset="0" stop-color="{BIANCO}" stop-opacity=".3"/><stop offset="1" stop-color="{BIANCO}" stop-opacity="0"/></radialGradient>
<radialGradient id="{p}scuro" cx=".42" cy=".36" r=".7"><stop offset=".64" stop-color="{NOTTE}" stop-opacity="0"/><stop offset="1" stop-color="{NOTTE}" stop-opacity=".55"/></radialGradient>
<radialGradient id="{p}riflesso" cx=".5" cy="1.08" r=".55"><stop offset="0" stop-color="{GLOW}" stop-opacity=".42"/><stop offset="1" stop-color="{GLOW}" stop-opacity="0"/></radialGradient>
<radialGradient id="{p}iride" cx=".5" cy=".62" r=".6"><stop offset=".5" stop-color="{NAVY}"/><stop offset="1" stop-color="{CIELO_INK}"/></radialGradient>
<radialGradient id="{p}punta"><stop offset="0" stop-color="{BIANCO}"/><stop offset=".35" stop-color="{GLOW_SOFT}"/><stop offset="1" stop-color="{GLOW}"/></radialGradient>
<linearGradient id="{p}ala" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{BIANCO}" stop-opacity=".9"/><stop offset="1" stop-color="{CIELO}" stop-opacity=".32"/></linearGradient>
</defs>"""


def stella(cx, cy, r, colore=GLOW):
    return (f'<path d="M{cx} {cy-r}Q{cx} {cy} {cx+r} {cy}Q{cx} {cy} {cx} {cy+r}'
            f'Q{cx} {cy} {cx-r} {cy}Q{cx} {cy} {cx} {cy-r}Z" fill="{colore}"/>')


def braccio(spalla, ctrl, mano, p, aperta=False):
    (sx, sy), (cx, cy), (mx, my) = spalla, ctrl, mano
    dita = ""
    if aperta:  # mano aperta, palmo verso il bambino: quattro dita tonde a ventaglio
        dita = "".join(
            f'<ellipse cx="{mx + 9 * math.sin(math.radians(a)):.1f}" cy="{my - 9 * math.cos(math.radians(a)):.1f}" rx="3.4" ry="5" '
            f'transform="rotate({a} {mx + 9 * math.sin(math.radians(a)):.1f} {my - 9 * math.cos(math.radians(a)):.1f})" fill="{CORPO}"/>'
            for a in (-48, -16, 16, 48))
    return (f'<path d="M{sx} {sy}Q{cx} {cy} {mx} {my}" fill="none" stroke="{CORPO}" stroke-width="11" stroke-linecap="round"/>'
            f'{dita}<circle cx="{mx}" cy="{my}" r="7.5" fill="{CORPO}"/><circle cx="{mx}" cy="{my}" r="7.5" fill="url(#{p}lucido)"/>'
            # contorno di luce: la mano si legge anche davanti al corpo (es. mano sul petto)
            f'<circle cx="{mx}" cy="{my}" r="7.5" fill="none" stroke="{PERVINCA}" stroke-opacity=".6" stroke-width="1.6"/>')


def occhio(x, y, tipo, guardo, p):
    if tipo == "felice":      # chiusi a ponte ^ ^
        return f'<path d="M{x-13} {y+5}Q{x} {y-11} {x+13} {y+5}" fill="none" stroke="{GLOW_SOFT}" stroke-width="5" stroke-linecap="round"/>'
    if tipo == "chiusi":      # chiusi rilassati, verso il basso
        return f'<path d="M{x-12} {y+2}Q{x} {y+10} {x+12} {y+2}" fill="none" stroke="{GLOW_SOFT}" stroke-width="4.5" stroke-linecap="round"/>'
    dx, dy = guardo
    px, py = x + dx, y + 2 + dy
    luce = py - 2 if tipo == "morbidi" else py - 5
    occ = (f'<ellipse cx="{x}" cy="{y}" rx="14" ry="16" fill="{BIANCO}"/>'
           f'<circle cx="{px}" cy="{py}" r="10.5" fill="url(#{p}iride)"/>'
           f'<circle cx="{px+4.2}" cy="{luce}" r="4.2" fill="{BIANCO}"/>'
           f'<circle cx="{px-3.8}" cy="{py+4.2}" r="1.9" fill="{BIANCO}"/>')
    if tipo == "morbidi":     # aperti, palpebra appena abbassata: attenzione dolce, non sonno
        occ += (f'<path d="M{x-12.6} {y-7}A14 16 0 0 1 {x+12.6} {y-7}Q{x} {y-5} {x-12.6} {y-7}Z" fill="{CORPO}"/>'
                f'<path d="M{x-12.6} {y-7}Q{x} {y-5} {x+12.6} {y-7}" fill="none" stroke="{PERVINCA}" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>')
    return occ


BOCCHE = {
    "sorriso": f'<path d="M109 113Q120 123 131 113" fill="none" stroke="{GLOW_SOFT}" stroke-width="4" stroke-linecap="round"/>',
    "aperta": (f'<path d="M107 110Q120 113 133 110Q131 127 120 128Q109 127 107 110Z" fill="{NOTTE}" stroke="{GLOW_SOFT}" stroke-width="3" stroke-linejoin="round"/>'
               f'<ellipse cx="120" cy="123.5" rx="6" ry="3.2" fill="{CORALLO}"/>'),
    "grande": (f'<path d="M104 108Q120 112 136 108Q134 133 120 134Q106 133 104 108Z" fill="{NOTTE}" stroke="{GLOW_SOFT}" stroke-width="3" stroke-linejoin="round"/>'
               f'<ellipse cx="120" cy="128" rx="8" ry="4" fill="{CORALLO}"/>'),
    "pensa": f'<path d="M112 117Q117 113 122 116Q126 118 130 114" fill="none" stroke="{GLOW_SOFT}" stroke-width="4" stroke-linecap="round"/>',
    "dolce": f'<path d="M113 114Q120 120 127 114" fill="none" stroke="{GLOW_SOFT}" stroke-width="4" stroke-linecap="round"/>',
    # vicina: piccola, quasi dritta. Ne' sorriso ne' broncio
    "ferma": f'<path d="M113.5 116Q120 118 126.5 116" fill="none" stroke="{GLOW_SOFT}" stroke-width="4" stroke-linecap="round"/>',
}

SPALLA_S, SPALLA_D = (98, 150), (142, 150)

# Ogni espressione cambia solo: occhi, sopracciglia, bocca, braccia, testa, ali, luce, extra.
ESPRESSIONI = {
    "base": dict(occhi="aperti", guardo=(0, 0), bocca="sorriso",
                 braccia=[(SPALLA_S, (90, 162), (86, 176)), (SPALLA_D, (150, 162), (154, 176))]),
    "felice": dict(occhi="aperti", guardo=(0, 0), bocca="aperta", guance=.7, luce=1.1,
                   braccia=[(SPALLA_S, (90, 162), (86, 176)), (SPALLA_D, (164, 144), (168, 120))]),
    "pensa": dict(occhi="aperti", guardo=(-3.5, -5), bocca="pensa", testa=-5, luce=.85,
                  sopracciglia=["M86 64Q99 55 112 62", "M129 66Q141 64 154 66"],
                  braccia=[(SPALLA_S, (90, 162), (86, 176)), (SPALLA_D, (156, 142), (136, 134))],
                  extra="pensiero"),
    # Elena (LUC-115): niente pugno alzato ne' bocca spalancata. Mano aperta verso il bambino,
    # "dai, riproviamo insieme"; sorriso, scintilla piccola.
    "incoraggia": dict(occhi="aperti", guardo=(0, 1), bocca="sorriso", luce=1.05,
                       sopracciglia=["M86 64Q99 57 112 63", "M128 63Q141 57 154 64"],
                       braccia=[(SPALLA_S, (90, 162), (86, 176)), (SPALLA_D, (164, 160), (172, 146), True)],
                       extra="scintilla"),
    "festeggia": dict(occhi="felice", bocca="grande", guance=.75, luce=1.25, sollevata=-5, ali=-12,
                      braccia=[(SPALLA_S, (70, 146), (62, 116)), (SPALLA_D, (170, 146), (178, 116))],
                      extra="festa"),
    # calma: SOLO sfera del respiro (Lu mostra l'esercizio). Mai accanto a emozioni forti o pericolo.
    "calma": dict(occhi="chiusi", bocca="dolce", guance=.45, luce=.7, ali=8,
                  braccia=[(SPALLA_S, (92, 174), (110, 184)), (SPALLA_D, (148, 174), (130, 184))]),
    "ascolta": dict(occhi="aperti", guardo=(0, 0), bocca="dolce", testa=7, luce=.9,
                    sopracciglia=["M87 64Q99 59 111 62", "M129 62Q141 59 153 64"],
                    braccia=[(SPALLA_S, (92, 172), (114, 164)), (SPALLA_D, (150, 162), (154, 176))]),
    # vicina (LUC-115): emozioni forti e pericolo (G3). Occhi aperti e dritti al bambino,
    # sopracciglia su al centro, bocca ferma, mano sul petto, luce morbida ma mai sotto .7.
    "vicina": dict(occhi="morbidi", guardo=(0, 0), bocca="ferma", testa=5, luce=.8, ali=8, guance=.45,
                   sopracciglia=["M88 62Q100 59 111 58", "M129 58Q140 59 152 62"],
                   braccia=[(SPALLA_S, (92, 172), (114, 164)), (SPALLA_D, (150, 162), (154, 176))]),
}


def ali(p, gradi):
    sup = "M102 136C74 104 30 96 24 120C18 144 62 156 102 146Z"
    inf = "M104 152C80 158 54 178 62 192C72 204 98 182 106 160Z"
    vena = "M100 140Q66 124 32 120"
    una = (f'<path d="{inf}" fill="url(#{p}ala)" stroke="{PERVINCA}" stroke-width="2"/>'
           f'<path d="{sup}" fill="url(#{p}ala)" stroke="{PERVINCA}" stroke-width="2"/>'
           f'<path d="{vena}" fill="none" stroke="{BIANCO}" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>'
           f'<ellipse cx="44" cy="114" rx="9" ry="4" transform="rotate(-18 44 114)" fill="{BIANCO}" fill-opacity=".75"/>')
    return (f'<g class="lu-ala lu-ala-s"><g transform="rotate({gradi} 102 142)">{una}</g></g>'
            f'<g class="lu-ala lu-ala-d"><g transform="matrix(-1 0 0 1 240 0)"><g transform="rotate({gradi} 102 142)">{una}</g></g></g>')


def testa(p, e):
    sop = "".join(f'<path d="{d}" fill="none" stroke="{PERVINCA}" stroke-width="3.5" stroke-linecap="round"/>'
                  for d in e.get("sopracciglia", []))
    g = e.get("guance", .55)
    return (
        f'<g class="lu-testa" transform="rotate({e.get("testa", 0)} 120 136)">'
        # antenne (dietro la testa) con punte luminose
        f'<path d="M104 40Q96 16 80 10M136 40Q144 16 160 10" fill="none" stroke="{CORPO}" stroke-width="5.5" stroke-linecap="round"/>'
        f'<g class="lu-punte"><circle cx="80" cy="10" r="20" fill="url(#{p}aura)"/><circle cx="160" cy="10" r="20" fill="url(#{p}aura)"/>'
        f'<circle cx="80" cy="10" r="8" fill="url(#{p}punta)"/><circle cx="160" cy="10" r="8" fill="url(#{p}punta)"/></g>'
        # ciuffo: il segno che rende Lu riconoscibile anche in silhouette
        f'<path d="M114 34C106 18 120 4 134 12C124 13 121 22 127 32Z" fill="{CORPO}"/>'
        # testa: base, lucido, ombra, riflesso caldo della lanterna, contorno di luce
        f'<circle cx="120" cy="84" r="54" fill="{CORPO}"/>'
        f'<circle cx="120" cy="84" r="54" fill="url(#{p}lucido)"/>'
        f'<circle cx="120" cy="84" r="54" fill="url(#{p}scuro)"/>'
        f'<circle cx="120" cy="84" r="54" fill="url(#{p}riflesso)"/>'
        f'<circle cx="120" cy="84" r="53" fill="none" stroke="{PERVINCA}" stroke-opacity=".35" stroke-width="2"/>'
        f'<ellipse cx="94" cy="52" rx="15" ry="8" transform="rotate(-28 94 52)" fill="{BIANCO}" fill-opacity=".28"/>'
        # viso
        f'<ellipse cx="84" cy="111" rx="9.5" ry="5.5" fill="{CORALLO}" fill-opacity="{g}"/>'
        f'<ellipse cx="156" cy="111" rx="9.5" ry="5.5" fill="{CORALLO}" fill-opacity="{g}"/>'
        f'<g class="lu-occhi">{occhio(99, 88, e["occhi"], e.get("guardo", (0, 0)), p)}{occhio(141, 88, e["occhi"], e.get("guardo", (0, 0)), p)}</g>'
        f'{sop}<g class="lu-bocca">{BOCCHE[e["bocca"]]}</g>'
        f'</g>')


def corpo(p, e):
    braccia = "".join(braccio(*b[:3], p, *b[3:]) for b in e["braccia"])
    return (
        # piedini
        f'<ellipse cx="106" cy="226" rx="9" ry="6" fill="{CORPO}"/><ellipse cx="134" cy="226" rx="9" ry="6" fill="{CORPO}"/>'
        # pancia-lanterna: la luce viene da dentro
        f'<g class="lu-respiro">'
        f'<ellipse cx="120" cy="192" rx="33" ry="36" fill="url(#{p}lanterna)"/>'
        f'<ellipse cx="120" cy="192" rx="33" ry="36" fill="url(#{p}caldo)"/>'
        f'<path d="M92 188Q120 198 148 188M96 208Q120 217 144 208" fill="none" stroke="{CORALLO}" stroke-opacity=".28" stroke-width="2.5" stroke-linecap="round"/>'
        f'<ellipse class="lu-luce" cx="113" cy="184" rx="13" ry="10" fill="{BIANCO}" fill-opacity=".65"/>'
        # busto
        f'<ellipse cx="120" cy="150" rx="28" ry="22" fill="{CORPO}"/>'
        f'<ellipse cx="120" cy="150" rx="28" ry="22" fill="url(#{p}lucido)"/>'
        f'<ellipse cx="120" cy="150" rx="28" ry="22" fill="url(#{p}riflesso)"/>'
        f'</g>'
        # sciarpa salvia: secondo segno di riconoscimento
        f'<path d="M92 134Q120 147 148 134L150 142Q120 157 90 142Z" fill="{FOGLIA}"/>'
        f'<path d="M96 137Q120 148 144 137" fill="none" stroke="{MENTA}" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>'
        f'<path d="M134 143L148 166L139 169L129 147Z" fill="{FOGLIA_INK}"/>'
        f'<circle cx="134" cy="144" r="6.5" fill="{FOGLIA}"/>'
        f'{braccia}'
    )


def extra(tipo):
    if tipo == "pensiero":
        return (f'<g class="lu-extra" fill="{GLOW}"><circle cx="54" cy="54" r="4"/>'
                f'<circle cx="38" cy="36" r="6" fill-opacity=".85"/><circle cx="20" cy="14" r="8.5" fill-opacity=".7"/></g>')
    if tipo == "scintilla":
        return f'<g class="lu-extra">{stella(196, 118, 8)}</g>'
    if tipo == "festa":
        coriandoli = "".join(
            f'<rect x="{x}" y="{y}" width="9" height="5" rx="2.5" transform="rotate({r} {x+4} {y+2})" fill="{c}"/>'
            for x, y, r, c in [(36, 70, -25, MENTA), (196, 60, 30, PESCA), (24, 150, 15, PERVINCA),
                               (206, 140, -35, MENTA), (58, 30, 40, PESCA), (186, 30, -10, PERVINCA)])
        return f'<g class="lu-extra">{stella(40, 104, 12)}{stella(204, 96, 10)}{stella(120, -4, 8, GLOW_SOFT)}{coriandoli}</g>'
    return ""


def lu(p, nome, viewbox=True, attr=""):
    e = ESPRESSIONI[nome]
    luce = e.get("luce", 1)
    su = e.get("sollevata", 0)
    corpo_svg = (
        f'<g class="lu-aura" opacity="{min(luce, 1.25) / 1.25:.2f}"><circle cx="120" cy="180" r="{round(96 * min(1.1, .8 + luce * .2))}" fill="url(#{p}aura)"/></g>'
        f'{ali(p, e.get("ali", 0))}{corpo(p, e)}{testa(p, e)}{extra(e.get("extra"))}'
    )
    inner = (f'<ellipse class="lu-ombra" cx="120" cy="256" rx="46" ry="8" fill="url(#{p}ombra)"/>'
             f'<g class="lu-volo"><g transform="translate(0 {12 + su})">{corpo_svg}</g></g>')
    if not viewbox:
        return inner
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 270" {attr}>'
            f'{defs(p)}{inner}</svg>')


def icona(p="i"):
    """512x512, maskable: tutto il disegno sta nel cerchio sicuro (r 205)."""
    e = dict(ESPRESSIONI["felice"], braccia=[])
    s = 2.6
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{defs(p)}'
            f'<radialGradient id="{p}cielo" cx=".5" cy=".78" r=".75"><stop offset="0" stop-color="{CORPO}"/><stop offset="1" stop-color="{NOTTE}"/></radialGradient>'
            f'<radialGradient id="{p}alone" cx=".5" cy=".92" r=".5"><stop offset="0" stop-color="{GLOW}" stop-opacity=".6"/><stop offset="1" stop-color="{GLOW}" stop-opacity="0"/></radialGradient>'
            f'<rect width="512" height="512" fill="url(#{p}cielo)"/>'
            f'<rect width="512" height="512" fill="url(#{p}alone)"/>'
            f'<g transform="translate({256 - 120 * s} {284 - 84 * s}) scale({s})">'
            f'<path d="M92 134Q120 147 148 134L150 142Q120 157 90 142Z" fill="{FOGLIA}"/>'
            f'{testa(p, e)}</g>'
            f'{stella(96, 132, 14, GLOW_SOFT)}{stella(420, 160, 10, GLOW_SOFT)}</svg>')


def anteprima(nomi):
    css = (QUI / "lu-motion.css").read_text()
    def scheda(n):
        attr = 'class="lu lu--' + n + '" aria-hidden="true"'
        return (f'<figure><div class="lu-stage">{lu("a" + n, n, attr=attr)}</div>'
                f'<figcaption>{n}</figcaption></figure>')
    schede = "".join(scheda(n) for n in nomi)
    return f"""<!doctype html><html lang="it"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lu - anteprima identita (LUC-105)</title>
<style>
body{{margin:0;font:18px/1.6 Lexend,Verdana,system-ui,sans-serif;background:#FFF4D6;color:#1C2340}}
header,main{{max-width:1100px;margin:0 auto;padding:24px 16px}}
h1,h2{{font-family:"Bricolage Grotesque","Trebuchet MS",sans-serif;line-height:1.1}}
.griglia{{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px}}
figure{{margin:0;background:#fff;border:2px solid #1C2340;border-radius:22px;padding:12px;text-align:center}}
.notte figure{{background:#10163A;color:#FFEDB5;border-color:#26305C}}
.lu-stage svg{{width:100%;height:auto;overflow:visible}}
figcaption{{font-weight:600}}
button{{font:inherit;padding:10px 20px;border-radius:999px;border:2px solid #1C2340;background:#FFC83D;color:#1C2340;cursor:pointer}}
button:focus-visible{{outline:3px solid #4D6CF0;outline-offset:3px}}
.taglie{{display:flex;gap:24px;align-items:end;flex-wrap:wrap}}
.taglie img{{display:block;border-radius:22%}}
{css}
</style></head><body>
<header><h1>Lu: nuova identita</h1>
<p>Anteprima interna per Elena e per il team. Le animazioni seguono <code>design/lu/lu-motion.css</code>.</p>
<button type="button" id="ferma" aria-pressed="false">Ferma le animazioni</button></header>
<main>
<h2>Su crema (app, giorno)</h2><div class="griglia">{schede}</div>
<h2>Sul cielo di notte</h2><div class="griglia notte">{schede.replace('id="a', 'id="n').replace('url(#a', 'url(#n')}</div>
<h2>Icona</h2><div class="taglie">
<img src="lu-icona.svg" width="192" height="192" alt="Icona di Lu, 192 px">
<img src="lu-icona.svg" width="96" height="96" alt="Icona di Lu, 96 px">
<img src="lu-icona.svg" width="48" height="48" alt="Icona di Lu, 48 px">
<img src="lu-icona.svg" width="32" height="32" alt="Icona di Lu, 32 px"></div>
</main>
<script>
const b=document.getElementById('ferma');
b.onclick=()=>{{const on=document.documentElement.classList.toggle('calmo');b.setAttribute('aria-pressed',on);b.textContent=on?'Riattiva le animazioni':'Ferma le animazioni'}};
</script></body></html>"""


if __name__ == "__main__":
    nomi = list(ESPRESSIONI)
    for n in nomi:
        (QUI / f"lu-{n}.svg").write_text(lu("l", n, attr='role="img" aria-label="Lu"') + "\n")
    (QUI / "lu-icona.svg").write_text(icona() + "\n")
    (QUI / "anteprima.html").write_text(anteprima(nomi) + "\n")
    for f in sorted(QUI.glob("*.svg")):
        print(f"{f.name:22} {f.stat().st_size / 1024:.1f} KB")
