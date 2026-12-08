#!/usr/bin/env python3
"""Elenco unico delle figure di giochi e Alfabetiere (LUC-238, Sofia).

Uso:  python3 -I design/figure/elenco.py      -> scrive dati/figure.json e dice cosa manca

Chiave = nome del file in img/fig/<chiave>.svg = campo "fig" degli item.
Fonti: docs/spec-giochi-v2.md §1.8, §1.11, §2.6 e docs/spec-strumenti-v2.md §8.4, §8.5.
"""
import json
import os

QUI = os.path.dirname(os.path.abspath(__file__))
RADICE = os.path.normpath(os.path.join(QUI, "..", ".."))

# chiave: (parola che dice Lu / testo alternativo, cosa si vede)
DESCR = {
    # --- Completa la parola · D1
    "palla": ("palla", "palla da gioco a spicchi"),
    "pala": ("pala", "pala da giardino con il manico"),
    "notte": ("notte", "luna e stelle sopra una casa"),
    "note": ("note", "due note musicali"),
    "torri": ("torri", "due torri di un castello"),
    "tori": ("tori", "due tori in un prato"),
    "gatto": ("gatto", "gatto seduto"),
    "gallo": ("gallo", "gallo"),
    "latte": ("latte", "bicchiere di latte"),
    "tazza": ("tazza", "tazza"),
    "sasso": ("sasso", "sasso"),
    "penna": ("penna", "penna"),
    "mucca": ("mucca", "mucca"),
    "mela": ("mela", "mela rossa con la foglia"),
    "luna": ("luna", "luna a falce"),
    "cane": ("cane", "cane seduto"),
    "topo": ("topo", "topo"),
    "rosa": ("rosa", "rosa, il fiore"),
    # --- D2
    "cavallo": ("cavallo", "cavallo"),
    "cappello": ("cappello", "cappello"),
    "ombrello": ("ombrello", "ombrello aperto"),
    "farfalla": ("farfalla", "farfalla"),
    "pallone": ("pallone", "pallone da calcio, più grande della palla"),
    "bottone": ("bottone", "bottone con 4 buchi"),
    "gallina": ("gallina", "gallina"),
    "cammello": ("cammello", "cammello con due gobbe"),
    "occhiali": ("occhiali", "occhiali"),
    "pattini": ("pattini", "pattini a rotelle"),
    "patata": ("patata", "patata"),
    "matita": ("matita", "matita"),
    "gelato": ("gelato", "cono gelato"),
    "carota": ("carota", "carota"),
    "finestra": ("finestra", "finestra con le tende"),
    # --- D3
    "capello": ("capello", "un capello lungo su un pettine"),
    "bottiglia": ("bottiglia", "bottiglia d'acqua"),
    "mozzarella": ("mozzarella", "mozzarella in un piatto"),
    "spazzolino": ("spazzolino", "spazzolino da denti con il dentifricio"),
    "pappagallo": ("pappagallo", "pappagallo"),
    "coccodrillo": ("coccodrillo", "coccodrillo"),
    "ippopotamo": ("ippopotamo", "ippopotamo"),
    "scoiattolo": ("scoiattolo", "scoiattolo"),
    "accappatoio": ("accappatoio", "accappatoio appeso"),
    "giraffa": ("giraffa", "giraffa"),
    "elefante": ("elefante", "elefante"),
    "galassia": ("galassia", "galassia a spirale con le stelle"),
    "piramide": ("piramide", "piramide nel deserto"),
    "stazione": ("stazione", "stazione dei treni con il treno e l'orologio"),
    "lezione": ("lezione", "lavagna con i banchi di un'aula"),
    "pozione": ("pozione", "ampolla con liquido colorato"),
    # --- S1
    "ragno": ("ragno", "ragno simpatico, tondo, appeso al suo filo"),
    "cigno": ("cigno", "cigno sull'acqua"),
    "legno": ("legno", "ceppo di legno"),
    "lavagna": ("lavagna", "lavagna di scuola"),
    "castagna": ("castagna", "castagna"),
    "montagna": ("montagna", "montagna con la neve"),
    "foglia": ("foglia", "foglia"),
    "coniglio": ("coniglio", "coniglio"),
    "aglio": ("aglio", "testa d'aglio"),
    "olio": ("olio", "bottiglia d'olio"),
    "italia": ("Italia", "cartina dell'Italia"),
    "pesce": ("pesce", "pesce"),
    "pesche": ("pesche", "due pesche"),
    "sciarpa": ("sciarpa", "sciarpa a righe"),
    "piscina": ("piscina", "piscina con la scaletta"),
    "cuscino": ("cuscino", "cuscino"),
    "maschera": ("maschera", "maschera di carnevale"),
    # --- S2
    "chiave": ("chiave", "chiave"),
    "chitarra": ("chitarra", "chitarra"),
    "forchetta": ("forchetta", "forchetta"),
    "lumache": ("lumache", "due lumache"),
    "cipolla": ("cipolla", "cipolla"),
    "ciliegia": ("ciliegia", "ciliegia"),
    "funghi": ("funghi", "funghi"),
    "spaghetti": ("spaghetti", "piatto di spaghetti"),
    "ghianda": ("ghianda", "ghianda"),
    "quadro": ("quadro", "quadro con la cornice"),
    "quaderno": ("quaderno", "quaderno a righe"),
    "squalo": ("squalo", "squalo, non cattivo"),
    "cuore": ("cuore", "cuore"),
    "cuoco": ("cuoco", "cuoco con il cappello"),
    "scuola": ("scuola", "edificio della scuola"),
    # --- S3
    "acqua": ("acqua", "bicchiere d'acqua"),
    "acquario": ("acquario", "acquario con i pesci"),
    "subacqueo": ("subacqueo", "subacqueo con la maschera e le pinne"),
    "aquilone": ("aquilone", "aquilone"),
    "aquila": ("aquila", "aquila"),
    "geranio": ("geranio", "vaso di gerani"),
    "scienziata": ("scienziata", "scienziata al microscopio"),
    "ascensore": ("ascensore", "ascensore con le porte aperte"),
    "conchiglia": ("conchiglia", "conchiglia"),
    "cuoio": ("cuoio", "borsa di cuoio"),
    "squadra": ("squadra", "squadra con le maglie uguali"),
    "ingegnere": ("ingegnere", "ingegnere con il casco"),
    "medaglia": ("medaglia", "medaglia"),
    # --- AP
    "ape": ("ape", "ape"),
    "orso": ("orso", "orso"),
    "arancia": ("arancia", "arancia"),
    "albero": ("albero", "albero"),
    "amica": ("amica", "due bambine che si salutano"),
    "sole": ("sole", "sole"),
    "salita": ("ce l'ho fatta", "bambino in cima a una salita"),
    "aereo": ("aereo", "aereo"),
    "ago": ("ago", "ago e filo"),
    "lago": ("lago", "lago"),
    # --- AC
    "citta": ("città", "città con i palazzi"),
    "caffe": ("caffè", "tazzina di caffè"),
    "colibri": ("colibrì", "colibrì"),
    "venerdi": ("venerdì", "calendario della settimana con un giorno segnato"),
    "te": ("tè", "tazza di tè con la bustina"),
    # --- prototipo LUC-231 (H)
    "bambino-cane": ("io ho un cane", "bambino con un cane"),
    "zaino": ("zaino", "zaino di scuola"),
    "gatti-ciotole": ("i gatti hanno fame", "due gatti con le ciotole"),
    # --- Pesca il suono
    "casa": ("casa", "casa"),
    "nave": ("nave", "nave"),
    "lupo": ("lupo", "lupo"),
    "pane": ("pane", "pagnotta di pane"),
    "mare": ("mare", "mare con le onde"),
    "vela": ("vela", "barca a vela"),
    "torta": ("torta", "torta"),
    "sedia": ("sedia", "sedia"),
    "rana": ("rana", "rana"),
    "lana": ("lana", "gomitolo di lana"),
    "vaso": ("vaso", "vaso di fiori"),
    "naso": ("naso", "naso, di profilo"),
    "pera": ("pera", "pera"),
    "tetto": ("tetto", "tetto di una casa con il camino"),
    "fata": ("fata", "fata con la bacchetta"),
    "foca": ("foca", "foca"),
    "formica": ("formica", "formica"),
    "limone": ("limone", "limone"),
    "mano": ("mano", "mano aperta"),
    "sale": ("sale", "saliera"),
    "uva": ("uva", "grappolo d'uva"),
    "oca": ("oca", "oca"),
    "treno": ("treno", "treno"),
    "trono": ("trono", "trono del re"),
    "prato": ("prato", "prato con i fiori"),
    "porta": ("porta", "porta"),
    "piatto": ("piatto", "piatto vuoto"),
    "bruco": ("bruco", "bruco"),
    "barca": ("barca", "barca a remi"),
    "bosco": ("bosco", "bosco: tre alberi insieme"),
    "palma": ("palma", "palma su un'isoletta"),
    "lama": ("lama", "lama, l'animale"),
    "fiore": ("fiore", "fiore"),
    "fiume": ("fiume", "fiume tra due rive"),
    "fieno": ("fieno", "balla di fieno"),
    "volpe": ("volpe", "volpe"),
    "polpo": ("polpo", "polpo"),
    "pollo": ("pollo", "pollo, il pulcino grande"),
    "drago": ("drago", "drago simpatico"),
    "spada": ("spada", "spada"),
    "spago": ("spago", "gomitolo di spago"),
    "casco": ("casco", "casco da bici"),
    "cesto": ("cesto", "cesto"),
    "tasca": ("tasca", "pantaloni con la tasca in evidenza"),
    "freno": ("freno", "manubrio della bici con il freno in evidenza"),
    "strada": ("strada", "strada con le strisce"),
    "stella": ("stella", "stella"),
    "letto": ("letto", "letto"),
    "botte": ("botte", "botte di legno"),
    "bocca": ("bocca", "bocca che sorride"),
    "moto": ("moto", "moto"),
    "foto": ("foto", "fotografia con la cornice bianca"),
    # --- Alfabetiere §8.4 (oltre a quelle dei giochi)
    "dado": ("dado", "dado"),
    "erba": ("erba", "ciuffo d'erba"),
    "gufo": ("gufo", "gufo"),
    "hotel": ("hotel", "albergo con l'insegna senza lettere"),
    "isola": ("isola", "isola con la palma"),
    "jeans": ("jeans", "jeans"),
    "koala": ("koala", "koala"),
    "wafer": ("wafer", "wafer"),
    "xilofono": ("xilofono", "xilofono"),
    "yogurt": ("yogurt", "vasetto di yogurt"),
    # --- Suoni difficili §8.5 (oltre a quelle già sopra)
    "cono": ("cono", "cono stradale"),
    "cubo": ("cubo", "cubo"),
    "chiodo": ("chiodo", "chiodo"),
    "oche": ("oche", "due oche"),
    "cena": ("cena", "tavola apparecchiata la sera"),
    "ciabatta": ("ciabatta", "ciabatta"),
    "ciondolo": ("ciondolo", "collana con il ciondolo"),
    "ciuffo": ("ciuffo", "bambino con il ciuffo"),
    "gomma": ("gomma", "gomma per cancellare"),
    "ghiro": ("ghiro", "ghiro che dorme"),
    "ghepardo": ("ghepardo", "ghepardo"),
    "giacca": ("giacca", "giacca"),
    "giostra": ("giostra", "giostra con i cavalli"),
    "giubbotto": ("giubbotto", "giubbotto imbottito"),
    "castagne": ("castagne", "castagne nel riccio"),
    "ragni": ("ragni", "due ragni simpatici"),
    "gnomo": ("gnomo", "gnomo con il cappello a punta"),
    "scala": ("scala", "scala a pioli"),
    "scopa": ("scopa", "scopa"),
    "scudo": ("scudo", "scudo"),
    "fischio": ("fischio", "fischietto"),
    "sci": ("sci", "un paio di sci"),
    "asciugamano": ("asciugamano", "asciugamano piegato"),
    "quindici": ("quindici", "quindici lucciole: una cornice da dieci piena e cinque accanto, senza cifre"),
    # --- decisioni di Paolo (LUC-240): Alfabetiere §8.5
    "gnu": ("gnu", "gnu, l'animale con le corna e la barba"),
    "biglietto": ("biglietto", "biglietto del treno"),
    "conigli": ("conigli", "due conigli"),
    "quercia": ("quercia", "quercia con le ghiande"),
    "cassa": ("cassa", "cassa del supermercato"),
    "sera": ("sera", "cielo di sera con il sole che tramonta"),
    "serra": ("serra", "serra di vetro con le piantine"),
    # --- decisioni di Paolo (LUC-240): Pesca il suono B1 e riserve
    "tromba": ("tromba", "tromba"),
    "gamba": ("gamba", "gamba con il ginocchio e il piede"),
    "ruota": ("ruota", "ruota di bicicletta"),
    "panda": ("panda", "panda"),
    "tenda": ("tenda", "tenda da campeggio"),
    "fiamma": ("fiamma", "fiamma di una candela"),
    "spugna": ("spugna", "spugna gialla con i buchi"),
    "mosca": ("mosca", "mosca"),
    "flauto": ("flauto", "flauto dolce"),
    "scarpa": ("scarpa", "scarpa da ginnastica"),
    "piuma": ("piuma", "piuma"),
    "piede": ("piede", "piede"),
    "puma": ("puma", "puma"),
    "tigre": ("tigre", "tigre"),
    "capra": ("capra", "capra"),
    "bambino": ("bambino", "bambino"),
    "campo": ("campo", "campo coltivato a righe"),
    "lampada": ("lampada", "lampada da scrivania"),
    "nonno": ("nonno", "nonno con gli occhiali"),
    "carro": ("carro", "carro di legno"),
    "coppia": ("coppia", "due bambini che si tengono per mano"),
}
DESCR = {k: v for k, v in DESCR.items() if v}

# dove si usa ogni figura (per l'ordine di lavoro e per Luca)
USO = {
    "prototipo": "palla gatto mela tazza luna cavallo ragno foglia pesce chiave funghi cipolla "
                 "bambino-cane zaino gatti-ciotole ape sole citta",
    "completa": "palla pala notte note torri tori gatto gallo latte tazza sasso penna mucca mela luna cane "
                "topo rosa cavallo cappello ombrello farfalla pallone bottone gallina cammello occhiali "
                "pattini patata matita gelato carota finestra capello bottiglia mozzarella spazzolino "
                "pappagallo coccodrillo ippopotamo scoiattolo accappatoio giraffa elefante galassia "
                "piramide stazione lezione pozione ragno cigno legno lavagna castagna montagna foglia "
                "coniglio aglio olio italia pesce pesche sciarpa piscina cuscino maschera chiave "
                "chitarra forchetta lumache cipolla ciliegia funghi spaghetti ghianda quadro quaderno "
                "squalo cuore cuoco scuola acqua acquario subacqueo aquilone aquila geranio scienziata "
                "ascensore conchiglia cuoio squadra ingegnere medaglia ape orso arancia albero amica sole "
                "salita aereo ago lago citta caffe colibri venerdi te",
    # figure di spec-giochi-v2 §2.6 (A1, A2, A3, B1, B3) dopo LUC-240: 70
    "pesca": "ape barca bocca botte bruco cane casa casco cesto cuore drago farfalla fata fiamma fiore "
             "flauto foca formica foto gallo gamba gatto lana letto limone luna lupo mano mare mela "
             "mosca moto mucca naso nave notte oca pala palla pallone panda pane patata pera pollo "
             "polpo porta ragno rana rosa ruota sale scala scarpa sciarpa sedia sole spada spugna "
             "tenda tetto topo torta treno tromba trono uva vaso vela volpe",
    # le 2 riserve di B1 (R1, R2): entrano solo se un item non passa la prova
    "riserve": "piuma piede puma tigre topo capra",
    "alfabetiere": "ape barca casa dado erba foca gufo hotel isola luna mela nave oca pera quadro rana "
                   "sole topo uva vaso zaino jeans koala wafer xilofono yogurt",
    "suoni": "casa cono cubo chiodo oche cipolla cena ciabatta ciondolo ciuffo gatto gomma gufo ghiro "
             "ghepardo giraffa gelato giacca giostra giubbotto lavagna castagne ragni gnomo gnu foglia "
             "biglietto conigli aglio scala scopa scudo fischio maschera sci pesce sciarpa asciugamano "
             "quaderno quercia quindici quota cuore cuoco scuola acqua bambino ombrello campo lampada "
             "pala palla note notte tori torri capello cappello casa cassa sera serra",
}
# Prova delle figure (spec-giochi-v2 §2.6, LUC-240): le giuste di A1, A3, B1, le incerte di A2 e B3
# (sale, botte, lana) e le riserve. Passa se almeno 3 bambini su 4 la indicano subito.
DA_PROVARE = ("cane luna mela topo sole rana vaso pera gatto fata farfalla pallone patata nave "
              "naso mare ape uva oca lupo "
              "treno tromba bruco panda fiore volpe polpo drago spada casco flauto scarpa "
              "sale botte lana piuma tigre").split()
# §8.5, Nota 3 (LUC-240): solo quota resta senza figura (sola parola, stessa cornice)
SENZA_FIGURA = ["quota"]


def main():
    cartella = os.path.join(RADICE, "img", "fig")
    usi = {k: [] for k in DESCR}
    for uso, parole in USO.items():
        for p in parole.split():
            if p in SENZA_FIGURA:
                continue
            if p not in DESCR:
                raise SystemExit(f"manca la descrizione di {p!r} ({uso})")
            usi[p].append(uso)
    figure = {}
    for k, (parola, cosa) in sorted(DESCR.items()):
        if not usi[k]:
            continue
        figure[k] = {"alt": parola, "cosa": cosa, "usi": usi[k],
                     "file": f"img/fig/{k}.svg",
                     "pronta": os.path.exists(os.path.join(cartella, k + ".svg"))}
        if k in DA_PROVARE:
            figure[k]["da_provare"] = True
    pesca = {p for p in USO["pesca"].split()}
    comp = {p for p in USO["completa"].split()}
    dati = {"versione": 1, "fonte": "design/figure/elenco.py (LUC-238)",
            "regole": "SVG 120 x 120, nessun testo dentro; testo alternativo = alt",
            "senza_figura": SENZA_FIGURA, "figure": figure}
    with open(os.path.join(RADICE, "dati", "figure.json"), "w", encoding="utf-8") as f:
        json.dump(dati, f, ensure_ascii=False, indent=1)
        f.write("\n")
    pronte = sum(v["pronta"] for v in figure.values())
    print(f"figure: {len(figure)} · pronte {pronte} · Completa {len(comp)} · Pesca {len(pesca)}")
    for uso in USO:
        mancano = [k for k, v in figure.items() if uso in v["usi"] and not v["pronta"]]
        print(f"  {uso}: mancano {len(mancano)}", " ".join(mancano[:200]))


if __name__ == "__main__":
    main()
