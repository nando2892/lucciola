"""Scrive figure SVG da un file di sorgenti: blocchi '== chiave' seguiti dal corpo."""
import json, os, sys
W = sys.argv[1]; src = open(sys.argv[2], encoding="utf-8").read()
alt = {k: v["alt"] for k, v in json.load(open(os.path.join(W, "dati/figure.json")))["figure"].items()}
for blocco in src.split("== ")[1:]:
    k, corpo = blocco.split("\n", 1)
    k = k.strip()
    corpo = "\n".join(l.strip() for l in corpo.strip().splitlines() if l.strip())
    s = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" role="img">'
         f'<title>{alt[k]}</title>\n<g fill="none" stroke="#1C2340" stroke-width="3" stroke-linecap="round" '
         f'stroke-linejoin="round">\n{corpo}\n</g></svg>\n')
    open(os.path.join(W, "img/fig", k + ".svg"), "w", encoding="utf-8").write(s)
    print(k, end=" ")
print()
