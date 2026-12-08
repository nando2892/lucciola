"""Squadra Scintilla (LUC-231, LUC-230): Robot Ruggine, Tartaruga Turbo, il supereroe del bambino, il Professor Pasticcio.

Fonte unica delle forme: se cambi una misura qui, rigenera tutto con
    python3 -I design/avventure/scintilla/genera_scintilla.py
Stesso linguaggio della nuova Lu (design/lu/genera_lu.py): teste grandi, occhi di Lu,
guance corallo, volume con gradienti radiali, contorno di luce. Solo colori dei token,
niente filtri, niente testo dentro i disegni.

Regole di Elena (docs/avventure/squadra-scintilla-regole.md) che toccano il disegno:
- SC5/SC6: l'eroe con una cosa difficile non e' piu' piccolo, triste o in secondo piano;
- SC12: il gadget e' lo strumento vero, con la sua icona (Leggi per me = altoparlante, Tavola = griglia), ben in vista;
- SC17/SC20: il Pasticcio non fa paura, non e' un insegnante, mescola solo colori, suoni e oggetti;
- SC23: mantello e simbolo del bambino solo da lista. Nessuna lettera sul petto, niente fulmine sul petto.
"""
import pathlib
import sys

QUI = pathlib.Path(__file__).parent
sys.path.insert(0, str(QUI.parent.parent / "lu"))
from genera_lu import (  # noqa: E402  stessa palette e stessi occhi di Lu
    NAVY, NOTTE, CORPO, GLOW, GLOW_SOFT, BIANCO, CORALLO, FOGLIA, FOGLIA_INK,
    MENTA, PESCA, PERVINCA, CIELO, CIELO_INK, occhio, stella,
)

# Mantelli: niente rosso (con la tuta blu ricorderebbe un eroe famoso). Contrasto col crema
# garantito dal bordo navy del mantello, non dal colore.
MANTELLI = {
    "giallo": GLOW,
    "salvia": FOGLIA,
    "cielo": CIELO,
    "pesca": PESCA,
    "menta": MENTA,
    "pervinca": PERVINCA,
}

# Simboli: forme semplici, piene, leggibili a 24 px. Niente lettere, niente fulmine, niente pipistrelli o ragni.
# Disegnati in un riquadro 0..24 centrato su 12,12.
SIMBOLI = {
    "stella": "M12 1.5L15 8.6L22.6 9.2L16.8 14.2L18.6 21.6L12 17.6L5.4 21.6L7.2 14.2L1.4 9.2L9 8.6Z",
    "cuore": "M12 21C4.5 15.6 1.5 12 1.5 8A5 5 0 0 1 12 5.6A5 5 0 0 1 22.5 8C22.5 12 19.5 15.6 12 21Z",
    "foglia": "M3 21C3 9 10 3 21 3C21 14 15 21 3 21ZM5.5 18.5L15 9",
    "luna": "M15.5 2.5A10 10 0 1 0 21.5 17A8 8 0 0 1 15.5 2.5Z",
    "goccia": "M12 2C12 2 4.5 10.5 4.5 15A7.5 7.5 0 0 0 19.5 15C19.5 10.5 12 2 12 2Z",
    "fiore": ("M12 9.2A3.4 3.4 0 1 1 12 2.4A3.4 3.4 0 1 1 12 9.2Z"
              "M14.6 11A3.4 3.4 0 1 1 21.4 11A3.4 3.4 0 1 1 14.6 11Z"
              "M13.6 14A3.4 3.4 0 1 1 17.8 19.4A3.4 3.4 0 1 1 13.6 14Z"
              "M10.4 14A3.4 3.4 0 1 1 6.2 19.4A3.4 3.4 0 1 1 10.4 14Z"
              "M9.4 11A3.4 3.4 0 1 1 2.6 11A3.4 3.4 0 1 1 9.4 11Z"),
}


def defs(p):
    return f"""<defs>
<radialGradient id="{p}ombra"><stop offset="0" stop-color="{NOTTE}" stop-opacity=".28"/><stop offset="1" stop-color="{NOTTE}" stop-opacity="0"/></radialGradient>
<radialGradient id="{p}lucido" cx=".34" cy=".26" r=".62"><stop offset="0" stop-color="{BIANCO}" stop-opacity=".34"/><stop offset="1" stop-color="{BIANCO}" stop-opacity="0"/></radialGradient>
<radialGradient id="{p}scuro" cx=".42" cy=".36" r=".7"><stop offset=".62" stop-color="{NOTTE}" stop-opacity="0"/><stop offset="1" stop-color="{NOTTE}" stop-opacity=".32"/></radialGradient>
<radialGradient id="{p}iride" cx=".5" cy=".62" r=".6"><stop offset=".5" stop-color="{NAVY}"/><stop offset="1" stop-color="{CIELO_INK}"/></radialGradient>
<radialGradient id="{p}aura"><stop offset="0" stop-color="{GLOW}" stop-opacity=".45"/><stop offset="1" stop-color="{GLOW}" stop-opacity="0"/></radialGradient>
</defs>"""


def volume(forma, p, bordo=None):
    """Una forma con lucido e ombra sopra, come la testa di Lu. forma = '<circle .../>' senza fill."""
    out = forma.replace("/>", f' fill="url(#{p}lucido)"/>') + forma.replace("/>", f' fill="url(#{p}scuro)"/>')
    if bordo:
        out += forma.replace("/>", f' fill="none" stroke="{bordo}" stroke-opacity=".45" stroke-width="2"/>')
    return out


def svg(p, corpo, label, classe):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 270" class="sc {classe}" role="img" aria-label="{label}">'
            f'{defs(p)}<ellipse class="sc-ombra" cx="120" cy="256" rx="50" ry="8" fill="url(#{p}ombra)"/>'
            f'<g class="sc-figura">{corpo}</g></svg>')


def occhi(p, xs=(99, 141), y=88, guardo=(0, 0)):
    return f'<g class="sc-occhi">{"".join(occhio(x, y, "aperti", guardo, p) for x in xs)}</g>'


# --------------------------------------------------------------------------------------------
# Tartaruga Turbo: supereroina, guida la tappa 3. Forte, dritta, il gadget in alto davanti a se'.
# --------------------------------------------------------------------------------------------
def tartaruga(p="tt"):
    pelle, pelle_ombra = FOGLIA, FOGLIA_INK
    # mantello corallo dietro il guscio, mosso a destra (avanti, non di corsa)
    mantello = (f'<path d="M84 134Q44 186 34 240Q80 250 120 244Q164 250 206 238Q194 186 156 134Z" fill="{CORALLO}"/>'
                f'<path d="M84 134Q58 190 50 240Q86 248 120 244" fill="none" stroke="{PESCA}" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>')
    # piedi
    piedi = (f'<ellipse cx="98" cy="240" rx="15" ry="9" fill="{pelle}"/><ellipse cx="142" cy="240" rx="15" ry="9" fill="{pelle}"/>'
             f'<path d="M88 238h6M102 238h6M132 238h6M146 238h6" stroke="{MENTA}" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>')
    # guscio: bordo con le placche, poi il "piastrone" chiaro davanti
    placche = "".join(f'<circle cx="{x}" cy="{y}" r="7" fill="{GLOW_SOFT}" fill-opacity=".55"/>'
                      for x, y in [(70, 168), (66, 192), (72, 216), (170, 168), (174, 192), (168, 216)])
    guscio = (f'<ellipse cx="120" cy="190" rx="58" ry="52" fill="{GLOW}"/>{placche}'
              + volume('<ellipse cx="120" cy="190" rx="58" ry="52"/>', p, NAVY)
              + f'<ellipse cx="120" cy="196" rx="38" ry="42" fill="{GLOW_SOFT}"/>'
              f'<path d="M84 182Q120 192 156 182M86 206Q120 216 154 206M120 158V236" fill="none" stroke="{FOGLIA_INK}" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round"/>'
              f'<ellipse cx="108" cy="176" rx="12" ry="8" fill="{BIANCO}" fill-opacity=".6"/>')
    # braccio sinistro sul fianco (mano tonda), braccio destro alzato col gadget
    braccia = (f'<path d="M90 150Q70 164 80 186" fill="none" stroke="{pelle}" stroke-width="13" stroke-linecap="round"/>'
               f'<circle cx="80" cy="186" r="8.5" fill="{pelle}"/>'
               f'<path d="M150 150Q174 148 178 126" fill="none" stroke="{pelle}" stroke-width="13" stroke-linecap="round"/>')
    # gadget "Leggi per me": tessera gialla con l'altoparlante, come la piastrella dell'app (SC12)
    gadget = (f'<g class="sc-gadget">'
              f'<path d="M196 96Q206 110 196 124M204 88Q220 110 204 132" fill="none" stroke="{GLOW}" stroke-width="4" stroke-linecap="round"/>'
              f'<rect x="156" y="88" width="38" height="38" rx="10" fill="{GLOW}" stroke="{NAVY}" stroke-width="3"/>'
              f'<path d="M165 101h6l8-7v26l-8-7h-6Z" fill="{NAVY}"/>'
              f'<path d="M183 102Q187 107 183 112" fill="none" stroke="{NAVY}" stroke-width="2.6" stroke-linecap="round"/>'
              f'<circle cx="178" cy="128" r="8.5" fill="{pelle}"/>'
              f'</g>')
    # testa: ovale largo, occhiali da volo sulla fronte
    testa = (f'<g class="sc-testa">'
             f'<path d="M106 136Q120 146 134 136V124H106Z" fill="{pelle}"/>'
             f'<ellipse cx="120" cy="88" rx="56" ry="50" fill="{pelle}"/>'
             + volume('<ellipse cx="120" cy="88" rx="56" ry="50"/>', p, MENTA)
             + f'<ellipse cx="94" cy="58" rx="14" ry="7" transform="rotate(-24 94 58)" fill="{BIANCO}" fill-opacity=".3"/>'
             # occhiali sulla fronte: cinghia navy, lenti cielo
             f'<path d="M66 70Q120 50 174 70" fill="none" stroke="{NAVY}" stroke-width="7" stroke-linecap="round"/>'
             f'<circle cx="102" cy="58" r="12" fill="{CIELO}" stroke="{NAVY}" stroke-width="4"/>'
             f'<circle cx="138" cy="58" r="12" fill="{CIELO}" stroke="{NAVY}" stroke-width="4"/>'
             f'<path d="M97 53Q101 50 105 51M133 53Q137 50 141 51" stroke="{BIANCO}" stroke-width="2.4" stroke-linecap="round" fill="none"/>'
             f'<ellipse cx="80" cy="110" rx="9.5" ry="5.5" fill="{CORALLO}" fill-opacity=".55"/>'
             f'<ellipse cx="160" cy="110" rx="9.5" ry="5.5" fill="{CORALLO}" fill-opacity=".55"/>'
             f'{occhi(p, y=90, guardo=(2, 0))}'
             f'<path d="M114 106h1.5M125 106h1.5" stroke="{NOTTE}" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>'
             f'<path d="M106 114Q120 126 134 114" fill="none" stroke="{NOTTE}" stroke-width="4" stroke-linecap="round"/>'
             f'</g>')
    return svg(p, mantello + piedi + guscio + braccia + testa + gadget, "Tartaruga Turbo", "sc--tartaruga")


# --------------------------------------------------------------------------------------------
# Robot Ruggine (LUC-230, eroe di prova scelto da Paolo in LUC-228): ripara tutto, guida la tappa 4.
# Gadget = Tavola pitagorica sul petto, con l'icona vera (griglia 3x3) e riga/colonna accese come
# nell'app (ST3). Rame lucido, mai arrugginito o rotto: niente macchie, bulloni storti, segni di cigolio (SC3, SC6).
# --------------------------------------------------------------------------------------------
def robot(p="rr"):
    rame, rame_chiaro = CORALLO, PESCA
    bordo = f'stroke="{NAVY}" stroke-opacity=".5" stroke-width="2.5" stroke-linejoin="round"'
    mantello = (f'<path d="M88 140Q56 190 44 240Q82 250 120 244Q158 250 196 240Q184 190 152 140Z" fill="{FOGLIA}" {bordo}/>'
                f'<path d="M88 140Q70 196 66 240Q94 247 120 244" fill="{NOTTE}" fill-opacity=".16"/>')
    gambe = (f'<rect x="96" y="208" width="19" height="28" rx="8" fill="{rame}" {bordo}/>'
             f'<rect x="125" y="208" width="19" height="28" rx="8" fill="{rame}" {bordo}/>'
             f'<ellipse cx="105" cy="238" rx="15" ry="9" fill="{CORPO}"/><ellipse cx="135" cy="238" rx="15" ry="9" fill="{CORPO}"/>')
    tronco = '<rect x="76" y="138" width="88" height="78" rx="22"/>'
    busto = (tronco.replace("/>", f' fill="{rame}"/>') + volume(tronco, p, NAVY)
             + f'<path d="M84 150Q90 142 104 142" fill="none" stroke="{rame_chiaro}" stroke-width="4" stroke-linecap="round"/>')
    # gadget: la Tavola pitagorica, schermo bianco con la griglia dell'icona e una casella accesa
    gadget = (f'<g class="sc-gadget">'
              f'<rect x="94" y="152" width="52" height="52" rx="9" fill="{BIANCO}" stroke="{NAVY}" stroke-width="3.5"/>'
              f'<rect x="128" y="155" width="15.5" height="46" fill="{GLOW_SOFT}"/>'
              f'<rect x="97" y="170" width="46" height="16" fill="{GLOW_SOFT}"/>'
              f'<rect x="128" y="170" width="16" height="16" fill="{GLOW}"/>'
              f'<path d="M112 154V202M128 154V202M96 170H144M96 186H144" stroke="{NAVY}" stroke-width="2.6"/>'
              f'</g>')
    # braccio sinistro: mano sul fianco. Braccio destro alzato con la chiave inglese (la sua forza: riparare)
    braccia = (f'<path d="M80 154Q58 168 70 192" fill="none" stroke="{NAVY}" stroke-opacity=".5" stroke-width="16" stroke-linecap="round"/>'
               f'<path d="M80 154Q58 168 70 192" fill="none" stroke="{rame}" stroke-width="11" stroke-linecap="round"/>'
               f'<circle cx="70" cy="194" r="9" fill="{CORPO}" stroke="{PERVINCA}" stroke-opacity=".6" stroke-width="1.6"/>'
               f'<path d="M160 154Q180 150 180 128" fill="none" stroke="{NAVY}" stroke-opacity=".5" stroke-width="16" stroke-linecap="round"/>'
               f'<path d="M160 154Q180 150 180 128" fill="none" stroke="{rame}" stroke-width="11" stroke-linecap="round"/>'
               # chiave inglese: contorno pervinca sotto, cosi' si vede anche sul cielo di notte
               + "".join(f'<path d="M182 128L198 94M190 84A11 11 0 1 0 209 90" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
                         for c, w in ((PERVINCA, 11), (NAVY, 7)))
               + f'<circle cx="181" cy="126" r="8.5" fill="{CORPO}" stroke="{PERVINCA}" stroke-opacity=".6" stroke-width="1.6"/>')
    testa_forma = '<rect x="64" y="40" width="112" height="96" rx="34"/>'
    testa = (f'<g class="sc-testa">'
             f'<rect x="110" y="130" width="20" height="14" rx="4" fill="{CORPO}"/>'
             # antenna con la lampadina: luce di squadra, ferma (si muove solo con il respiro della figura)
             f'<path d="M120 42V22" stroke="{NAVY}" stroke-width="4" stroke-linecap="round"/>'
             f'<circle cx="120" cy="18" r="14" fill="url(#{p}aura)"/><circle cx="120" cy="18" r="7" fill="{GLOW}" stroke="{NAVY}" stroke-width="2.5"/>'
             # orecchie tonde (non quadrate, niente binocolo: lontano da Wall-E)
             f'<circle cx="62" cy="88" r="11" fill="{CORPO}"/><circle cx="178" cy="88" r="11" fill="{CORPO}"/>'
             + testa_forma.replace("/>", f' fill="{rame}"/>') + volume(testa_forma, p, NAVY)
             + f'<ellipse cx="90" cy="54" rx="14" ry="6" transform="rotate(-18 90 54)" fill="{BIANCO}" fill-opacity=".35"/>'
             # viso: schermo navy con gli occhi di Lu, guance e sorriso di luce
             f'<rect x="78" y="58" width="84" height="66" rx="24" fill="{CORPO}"/>'
             f'{occhi(p, xs=(101, 139), y=86)}'
             f'<ellipse cx="88" cy="108" rx="7.5" ry="4.5" fill="{CORALLO}" fill-opacity=".8"/>'
             f'<ellipse cx="152" cy="108" rx="7.5" ry="4.5" fill="{CORALLO}" fill-opacity=".8"/>'
             f'<path d="M108 108Q120 118 132 108" fill="none" stroke="{GLOW_SOFT}" stroke-width="4" stroke-linecap="round"/>'
             f'</g>')
    return svg(p, mantello + gambe + busto + gadget + braccia + testa, "Robot Ruggine", "sc--robot")


# --------------------------------------------------------------------------------------------
# Supereroe del bambino:cappuccio e mantello del colore scelto, simbolo nel distintivo.
# Viso chiaro "di luce" (niente colore di pelle da scegliere), mascherina semplice.
# Inline: colore con la variabile CSS --sc-mantello, simbolo nel gruppo .sc-simbolo.
# --------------------------------------------------------------------------------------------
def eroe(p="er", mantello=GLOW, simbolo="stella", inline=False):
    m = f'style="fill:var(--sc-mantello,{mantello})"' if inline else f'fill="{mantello}"'
    bordo = f'stroke="{NAVY}" stroke-opacity=".55" stroke-width="2.5" stroke-linejoin="round"'
    cappa = (f'<path class="sc-mantello" d="M92 138Q62 190 50 240Q86 250 120 244Q156 250 190 240Q178 190 148 138Z" {m} {bordo}/>'
             f'<path d="M92 138Q76 196 74 240Q98 246 120 244" fill="{NOTTE}" fill-opacity=".14"/>')
    gambe = (f'<rect x="100" y="206" width="16" height="30" rx="8" fill="{CORPO}"/><rect x="124" y="206" width="16" height="30" rx="8" fill="{CORPO}"/>'
             f'<ellipse cx="106" cy="238" rx="13" ry="8" fill="{NOTTE}"/><ellipse cx="134" cy="238" rx="13" ry="8" fill="{NOTTE}"/>')
    busto = (f'<path d="M92 150Q90 196 98 214Q120 222 142 214Q150 196 148 150Q120 138 92 150Z" fill="{CORPO}"/>'
             + volume('<path d="M92 150Q90 196 98 214Q120 222 142 214Q150 196 148 150Q120 138 92 150Z"/>', p, PERVINCA)
             + f'<path d="M96 200Q120 208 144 200" fill="none" stroke="{GLOW}" stroke-width="6" stroke-linecap="round"/>'
             # distintivo: cerchio bianco, simbolo navy. Mai una lettera.
             f'<circle cx="120" cy="172" r="17" fill="{BIANCO}"/>'
             f'<circle cx="120" cy="172" r="17" fill="none" {m.replace("fill:", "stroke:").replace("fill=", "stroke=")} stroke-width="4"/>'
             f'<g class="sc-simbolo" transform="translate(108 160)"><path d="{SIMBOLI[simbolo]}" fill="{NAVY}" stroke="{NAVY}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></g>')
    braccia = (f'<path d="M96 156Q78 172 82 194" fill="none" stroke="{CORPO}" stroke-width="12" stroke-linecap="round"/>'
               f'<circle cx="82" cy="196" r="8" fill="{GLOW_SOFT}" stroke="{NAVY}" stroke-opacity=".35" stroke-width="1.6"/>'
               # mano aperta che saluta
               f'<path d="M144 156Q166 150 172 128" fill="none" stroke="{CORPO}" stroke-width="12" stroke-linecap="round"/>'
               f'<circle cx="173" cy="122" r="9" fill="{GLOW_SOFT}" stroke="{NAVY}" stroke-opacity=".35" stroke-width="1.6"/>'
               f'<path d="M166 116l-3-7M172 113v-8M178 114l3-7" stroke="{NAVY}" stroke-opacity=".4" stroke-width="7.6" stroke-linecap="round"/>'
               f'<path d="M166 116l-3-7M172 113v-8M178 114l3-7" stroke="{GLOW_SOFT}" stroke-width="4.6" stroke-linecap="round"/>'
               f'<circle cx="173" cy="122" r="7.4" fill="{GLOW_SOFT}"/>')
    testa = (f'<g class="sc-testa">'
             # cappuccio con una punta morbida (niente orecchie: non deve ricordare un pipistrello)
             f'<path class="sc-mantello" d="M64 96C62 54 90 30 120 30C134 30 142 22 150 14C150 26 148 32 158 40C172 52 178 72 176 96C176 128 152 146 120 146C88 146 64 128 64 96Z" {m} {bordo}/>'
             f'<path d="M64 96C62 54 90 30 120 30C134 30 142 22 150 14C150 26 148 32 158 40C172 52 178 72 176 96C176 128 152 146 120 146C88 146 64 128 64 96Z" fill="url(#{p}lucido)"/>'
             # viso di luce
             f'<ellipse cx="120" cy="96" rx="44" ry="40" fill="{GLOW_SOFT}"/>'
             f'<ellipse cx="120" cy="96" rx="44" ry="40" fill="url(#{p}scuro)" fill-opacity=".5"/>'
             f'<ellipse cx="86" cy="112" rx="8" ry="5" fill="{CORALLO}" fill-opacity=".45"/>'
             f'<ellipse cx="154" cy="112" rx="8" ry="5" fill="{CORALLO}" fill-opacity=".45"/>'
             # mascherina semplice, bordi tondi
             f'<path d="M78 84Q78 70 99 72Q120 76 141 72Q162 70 162 84Q162 102 143 104Q128 104 120 96Q112 104 97 104Q78 102 78 84Z" fill="{CORPO}"/>'
             f'{occhi(p, y=88)}'
             f'<path d="M108 116Q120 126 132 116" fill="none" stroke="{NAVY}" stroke-width="4" stroke-linecap="round"/>'
             f'</g>')
    return svg(p, cappa + gambe + busto + braccia + testa, "Il tuo supereroe", "sc--eroe")


# --------------------------------------------------------------------------------------------
# Professor Pasticcio: inventore, non insegnante. Camice troppo lungo con macchie di colore,
# capelli a nuvola, occhialoni sulla fronte, ride. In mano il frullino dei colori (niente lettere).
# --------------------------------------------------------------------------------------------
def pasticcio(p="pp"):
    pelle = PESCA
    camice = ('<path d="M92 140Q74 196 64 248Q120 256 176 248Q166 196 148 140Q120 130 92 140Z"/>')
    macchie = "".join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}"/>'
                      for x, y, rx, ry, c in [(82, 222, 7, 5, MENTA), (160, 210, 6, 8, CIELO),
                                              (150, 238, 8, 4, GLOW), (90, 190, 4, 4, CORALLO)])
    corpo = (f'<ellipse cx="146" cy="250" rx="12" ry="6" fill="{NAVY}"/>'  # una scarpa sbuca e pesta il camice
             + camice.replace("/>", f' fill="{BIANCO}"/>')
             + camice.replace("/>", f' fill="url(#{p}scuro)"/>')
             + camice.replace("/>", f' fill="none" stroke="{NAVY}" stroke-opacity=".4" stroke-width="2.5" stroke-linejoin="round"/>')
             + f'<path d="M66 246Q80 240 92 248Q104 240 116 250" fill="none" stroke="{PERVINCA}" stroke-width="2.5" stroke-linecap="round"/>'
             f'{macchie}'
             # camicia, papillon, risvolti
             f'<path d="M108 142L120 176L132 142Z" fill="{GLOW_SOFT}"/>'
             f'<path d="M92 140L110 142L118 178L100 160Z M148 140L130 142L122 178L140 160Z" fill="{PERVINCA}" fill-opacity=".55"/>'
             f'<path d="M108 146L120 152L108 158Z M132 146L120 152L132 158Z" fill="{CIELO}"/><circle cx="120" cy="152" r="3.5" fill="{CIELO_INK}"/>'
             f'<path d="M100 214h22" stroke="{PERVINCA}" stroke-width="3" stroke-linecap="round"/>')
    braccia = (f'<path d="M94 150Q66 160 64 132" fill="none" stroke="{BIANCO}" stroke-width="14" stroke-linecap="round"/>'
               f'<path d="M94 150Q66 160 64 132" fill="none" stroke="{NAVY}" stroke-opacity=".25" stroke-width="1.5" stroke-linecap="round"/>'
               f'<circle cx="64" cy="126" r="8" fill="{pelle}"/>'
               f'<path d="M146 152Q170 166 176 186" fill="none" stroke="{BIANCO}" stroke-width="14" stroke-linecap="round"/>'
               f'<path d="M146 152Q170 166 176 186" fill="none" stroke="{NAVY}" stroke-opacity=".25" stroke-width="1.5" stroke-linecap="round"/>'
               f'<circle cx="177" cy="190" r="8" fill="{pelle}"/>'
               # frullino dei colori: manico e spirale di pallini colorati
               f'<path d="M180 196L196 222" stroke="{NAVY}" stroke-width="5" stroke-linecap="round"/>'
               f'<g fill="none" stroke="{NAVY}" stroke-width="2.4"><path d="M194 220Q200 246 214 238Q220 226 194 220Z"/><path d="M194 220Q192 244 206 242Q216 236 194 220Z" stroke-opacity=".7"/></g>'
               + "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
                         for x, y, r, c in [(214, 206, 5, GLOW), (222, 192, 4, MENTA), (212, 180, 3.5, CORALLO), (200, 176, 3, CIELO)])
               # mano alzata: saluta
               + f'<path d="M58 120l-3-7M64 117v-8M70 119l3-7" stroke="{pelle}" stroke-width="5" stroke-linecap="round"/>')
    capelli = "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{PERVINCA}"/>'
                      for x, y, r in [(70, 76, 18), (66, 98, 14), (82, 52, 20), (108, 38, 20), (136, 38, 20),
                                      (160, 52, 20), (172, 76, 18), (176, 98, 14)])
    testa = (f'<g class="sc-testa">{capelli}'
             f'<circle cx="120" cy="90" r="48" fill="{pelle}"/>'
             + volume('<circle cx="120" cy="90" r="48"/>', p, CORALLO)
             # occhialoni sulla fronte con lenti di due colori
             + f'<path d="M74 66Q120 46 166 66" fill="none" stroke="{NAVY}" stroke-width="6" stroke-linecap="round"/>'
             f'<circle cx="104" cy="58" r="12" fill="{MENTA}" stroke="{NAVY}" stroke-width="4"/>'
             f'<circle cx="136" cy="58" r="12" fill="{GLOW}" stroke="{NAVY}" stroke-width="4"/>'
             f'<path d="M99 53Q103 50 107 51M131 53Q135 50 139 51" stroke="{BIANCO}" stroke-width="2.4" stroke-linecap="round" fill="none"/>'
             # sopracciglia in su (allegro, sorpreso), occhi di Lu, guance
             f'<path d="M86 72Q98 66 110 72M130 72Q142 66 154 72" fill="none" stroke="{CORPO}" stroke-width="4" stroke-linecap="round"/>'
             f'{occhi(p, xs=(100, 140), y=88)}'
             f'<ellipse cx="82" cy="110" rx="9" ry="5.5" fill="{CORALLO}" fill-opacity=".5"/>'
             f'<ellipse cx="158" cy="110" rx="9" ry="5.5" fill="{CORALLO}" fill-opacity=".5"/>'
             # baffi a ricciolo e risata aperta (ride come una teiera)
             f'<path d="M120 110Q108 104 98 110Q94 116 100 116M120 110Q132 104 142 110Q146 116 140 116" fill="none" stroke="{CIELO_INK}" stroke-opacity=".45" stroke-width="8" stroke-linecap="round"/>'
             f'<path d="M120 110Q108 104 98 110Q94 116 100 116M120 110Q132 104 142 110Q146 116 140 116" fill="none" stroke="{PERVINCA}" stroke-width="5" stroke-linecap="round"/>'
             f'<path d="M106 116Q120 118 134 116Q132 134 120 135Q108 134 106 116Z" fill="{NOTTE}" stroke="{NOTTE}" stroke-width="2" stroke-linejoin="round"/>'
             f'<ellipse cx="120" cy="129" rx="7" ry="3.5" fill="{CORALLO}"/>'
             # sbuffi da teiera
             f'<g class="sc-sbuffi" fill="{BIANCO}" stroke="{PERVINCA}" stroke-width="2"><circle cx="184" cy="40" r="7"/><circle cx="198" cy="26" r="5"/><circle cx="208" cy="14" r="3.5"/></g>'
             f'</g>')
    return svg(p, corpo + braccia + testa, "Professor Pasticcio", "sc--pasticcio")


def modulo_js():
    """Per l'app: stringhe pronte da mettere inline. eroe usa var(--sc-mantello) e il gruppo .sc-simbolo."""
    import json
    dati = {
        "tartaruga": tartaruga("sctt"),
        "robot": robot("scrr"),
        "pasticcio": pasticcio("scpp"),
        "eroe": eroe("scer", inline=True).replace('role="img" aria-label="Il tuo supereroe"', 'aria-hidden="true" focusable="false"'),
        "mantelli": MANTELLI,
        "simboli": SIMBOLI,
    }
    return ("/* Generato da design/avventure/scintilla/genera_scintilla.py (LUC-231). Non modificare a mano.\n"
            "   eroe: imposta style.setProperty('--sc-mantello', colore) sull'<svg> e sostituisci il d del path in .sc-simbolo. */\n"
            f"window.SCINTILLA_DISEGNI = {json.dumps(dati, ensure_ascii=False, indent=1)};\n")


def anteprima():
    css = (QUI / "scintilla-motion.css").read_text()
    figure = [("Robot Ruggine", robot("ar")), ("Tartaruga Turbo", tartaruga("at")), ("Professor Pasticcio", pasticcio("ap"))]
    figure += [(f"Eroe · {n} · {s}", eroe(f"ae{n}", c, s)) for (n, c), s in zip(MANTELLI.items(), SIMBOLI)]
    schede = "".join(f'<figure><div class="stage">{s}</div><figcaption>{n}</figcaption></figure>' for n, s in figure)
    return f"""<!doctype html><html lang="it"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Squadra Scintilla - personaggi (LUC-231, LUC-230)</title>
<style>
body{{margin:0;font:18px/1.6 Lexend,Verdana,system-ui,sans-serif;background:#FFF4D6;color:#1C2340}}
header,main{{max-width:1100px;margin:0 auto;padding:24px 16px}}
h1,h2{{font-family:"Bricolage Grotesque","Trebuchet MS",sans-serif;line-height:1.1}}
.griglia{{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px}}
figure{{margin:0;background:#fff;border:2px solid #1C2340;border-radius:22px;padding:12px;text-align:center}}
.notte figure{{background:#10163A;color:#FFEDB5;border-color:#26305C}}
.stage svg{{width:100%;height:auto;overflow:visible}}
figcaption{{font-weight:600}}
.piccoli svg{{width:64px;height:auto}}
{css}
</style></head><body>
<header><h1>Squadra Scintilla: personaggi</h1>
<p>Anteprima interna (LUC-231, LUC-230). Stile della nuova Lu. Per la prova con le famiglie: Robot Ruggine e il supereroe del bambino (scheda-prova.md). Da far vedere a Elena prima.</p></header>
<main><h2>Su crema</h2><div class="griglia">{schede}</div>
<h2>Sul cielo di notte</h2><div class="griglia notte">{schede.replace('id="a', 'id="n').replace('url(#a', 'url(#n')}</div>
<h2>A 64 px (mappa, gettoni)</h2><div class="piccoli">{robot("sr")}{tartaruga("st")}{pasticcio("sp")}{eroe("se")}</div>
</main></body></html>"""


if __name__ == "__main__":
    (QUI / "robot-ruggine.svg").write_text(robot() + "\n")
    (QUI / "tartaruga-turbo.svg").write_text(tartaruga() + "\n")
    (QUI / "professor-pasticcio.svg").write_text(pasticcio() + "\n")
    (QUI / "eroe-base.svg").write_text(eroe() + "\n")
    (QUI / "scintilla-disegni.js").write_text(modulo_js())
    (QUI / "anteprima.html").write_text(anteprima() + "\n")
    for f in sorted(QUI.glob("*.svg")):
        print(f"{f.name:26} {f.stat().st_size / 1024:.1f} KB")
