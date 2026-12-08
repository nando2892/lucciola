#!/usr/bin/env python3
"""Controlla le figure di img/fig/ e fa l'anteprima (LUC-238, Sofia).

Uso:  python3 -I design/figure/controlla.py [chiave ...]
Regole (design/figure/STILE.md): viewBox 0 0 120 120, nessun <text>, nessuna immagine
esterna, solo i colori dei token, <title> = testo alternativo di dati/figure.json.
Scrive design/figure/anteprima.html (tutte le figure pronte, con le coppie da distinguere).
"""
import json
import os
import re
import sys

QUI = os.path.dirname(os.path.abspath(__file__))
RADICE = os.path.normpath(os.path.join(QUI, "..", ".."))
FIG = os.path.join(RADICE, "img", "fig")

COLORI = {c.upper() for c in (
    "#1C2340 #26305C #FFC83D #FFEDB5 #9FE3CF #C9D3FF #FFB4A6 #F0604A #24876F #4D6CF0 "
    "#FFF4D6 #FFFFFF #D7E0D4 #5B6280 #D49A6A #9C6640 #C3C9D6 #A8DBF5 #F7CDAE #B97A55 #E2483B"
).split()}

COPPIE = [("pala", "palla"), ("note", "notte"), ("torri", "tori"), ("cappello", "capello"),
          ("pesce", "pesche"), ("lago", "ago"), ("volpe", "polpo", "pollo"),
          ("treno", "trono", "freno"), ("vela", "mela", "vaso", "naso"), ("lana", "rana"),
          ("letto", "tetto"), ("torta", "porta"), ("foto", "moto"), ("palla", "pallone"),
          ("casa", "cassa"), ("sera", "serra"), ("scala", "scarpa", "sciarpa"), ("spada", "spugna"),
          ("piuma", "puma")]


def controlla(k, alt):
    s = open(os.path.join(FIG, k + ".svg"), encoding="utf-8").read()
    err = []
    if 'viewBox="0 0 120 120"' not in s:
        err.append("viewBox")
    if re.search(r"<text|<image|href=\"http|@import|url\(http", s):
        err.append("testo o file esterno")
    for c in re.findall(r"#[0-9A-Fa-f]{6}\b", s):
        if c.upper() not in COLORI:
            err.append(f"colore {c}")
    if re.search(r"#[0-9A-Fa-f]{3}\b(?![0-9A-Fa-f])", s):
        err.append("colore a 3 cifre")
    t = re.search(r"<title>(.*?)</title>", s)
    if not t or t.group(1) != alt:
        err.append(f"title deve essere {alt!r}")
    if len(s) > 6000:
        err.append(f"pesa {len(s)} byte (max 6000)")
    return sorted(set(err))


def main():
    dati = json.load(open(os.path.join(RADICE, "dati", "figure.json"), encoding="utf-8"))["figure"]
    solo = sys.argv[1:]
    errori = 0
    pronte = []
    for k, v in dati.items():
        if not os.path.exists(os.path.join(FIG, k + ".svg")):
            continue
        pronte.append(k)
        if solo and k not in solo:
            continue
        e = controlla(k, v["alt"])
        if e:
            errori += 1
            print(f"{k}: " + "; ".join(e))
    extra = sorted(f[:-4] for f in os.listdir(FIG) if f.endswith(".svg") and f[:-4] not in dati) \
        if os.path.isdir(FIG) else []
    for k in extra:
        print(f"{k}: non è in dati/figure.json")
        errori += 1
    anteprima(dati, pronte)
    print(f"{len(pronte)} figure pronte su {len(dati)}, {errori} con errori")
    return 1 if errori else 0


def anteprima(dati, pronte):
    def carta(k):
        v = dati[k]
        flag = " ⚑" if v.get("da_provare") else ""
        return (f'<figure><img src="../../img/fig/{k}.svg" alt="{v["alt"]}" width="120" height="120">'
                f'<img class=p src="../../img/fig/{k}.svg" alt="" width="56" height="56">'
                f'<figcaption><b>{k}</b>{flag}<br>{v["cosa"]}</figcaption></figure>')
    gruppi = []
    for uso, tit in (("prototipo", "Prototipo LUC-231 (18)"), ("completa", "Completa la parola"),
                     ("pesca", "Pesca il suono"), ("alfabetiere", "Alfabetiere: lettere"),
                     ("suoni", "Alfabetiere: suoni difficili")):
        ks = [k for k in pronte if uso in dati[k]["usi"]]
        tot = sum(uso in v["usi"] for v in dati.values())
        gruppi.append(f"<h2>{tit} · {len(ks)} su {tot}</h2><div class=g>{''.join(carta(k) for k in ks)}</div>")
    cop = []
    for c in COPPIE:
        if all(k in pronte for k in c):
            cop.append(f"<div class=g>{''.join(carta(k) for k in c)}</div>")
    html = f"""<!doctype html><html lang="it"><meta charset="utf-8">
<title>Figure di giochi e Alfabetiere (LUC-238)</title>
<style>body{{font-family:Lexend,Verdana,sans-serif;background:#F2F6F0;color:#1C2340;margin:24px;line-height:1.5}}
.g{{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:16px}}
figure{{margin:0;width:150px;background:#fff;border:2px solid #D7E0D4;border-radius:16px;padding:8px;font-size:12px}}
figure:nth-child(even){{background:#FFF4D6}} img{{display:block;margin:auto}} img.p{{margin-top:4px}}</style>
<h1>Figure di giochi e Alfabetiere · {len(pronte)} su {len(dati)}</h1>
<p>Stile: <a href="STILE.md">STILE.md</a>. Ogni figura a 120 px e a 56 px (come in una carta piccola). ⚑ = da provare con i bambini prima di usarla (Pesca il suono).
Si rigenera con <code>python3 -I design/figure/controlla.py</code>.</p>
<h2>Coppie da distinguere a colpo d'occhio</h2>{''.join(cop) or '<p>Ancora nessuna coppia completa.</p>'}
{''.join(gruppi)}
</html>
"""
    with open(os.path.join(QUI, "anteprima.html"), "w", encoding="utf-8") as f:
        f.write(html)


if __name__ == "__main__":
    sys.exit(main())
