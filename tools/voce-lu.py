#!/usr/bin/env python3
"""Voce di Lu: Carlotta di ElevenLabs (LUC-155).

Le frasi fisse che Lu dice ad alta voce diventano mp3 in web/app/voce/, generati una volta sola in fase di sviluppo.
L'app non contatta mai ElevenLabs: suona gli mp3 e, se una frase non c'è, usa la voce del telefono.
A ElevenLabs vanno solo testi scritti da noi (testi/app.it.json, testi/giochi.it.json), mai quello che scrive un bambino.

Uso:
  python3 tools/voce-lu.py frasi            rifà design/voce-lu-carlotta/frasi.json dai testi dell'app
  python3 tools/voce-lu.py genera --prova 5 genera le prime 5 frasi che mancano (oppure --prova id1,id2,...)
  python3 tools/voce-lu.py genera           genera tutte le frasi che mancano (salta gli mp3 già fatti)
  python3 tools/voce-lu.py genera --lotti gioco.parola,gioco.linea --tetto 14000
                                            solo i lotti indicati (prefisso dell'id); si ferma prima di cominciare se i caratteri superano il tetto
  python3 tools/voce-lu.py indice           rifà web/app/voce/indice.json (lo fa anche "genera")
  python3 tools/voce-lu.py conta            caratteri ancora da generare, per lotto (prima di generare, ok del Titolare)

La chiave sta solo in ~/.config/lucciola/elevenlabs.env (ELEVENLABS_API_KEY): non va mai nel repo, nei log o nell'app.
Tetto: 30.000 caratteri in tutto (frasi.json). Se le frasi superano il tetto lo script si ferma.

Le frasi composte dall'app (consegna + parola, "Contiamo insieme: 5, 6, 7") non si generano intere: l'app le
ricompone con i pezzi. Per questo l'indice usa il testo "normalizzato": minuscole, senza punteggiatura né emoji.
La stessa regola sta in app.html (voceChiave): se cambia qui, cambia anche lì.

Nell'indice ogni mp3 porta l'impronta del contenuto (chat.aiuto.mp3?v=3f9a12bc): se un mp3 viene rigenerato
cambia l'indirizzo, e chi ha già l'app scarica quello nuovo invece di sentire la frase vecchia dalla cache (LUC-158).
"""
import hashlib, json, os, re, subprocess, sys, unicodedata, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CARTELLA = ROOT / 'design/voce-lu-carlotta'
FRASI, VOCE = CARTELLA / 'frasi.json', CARTELLA / 'voce.json'
OUT = ROOT / 'web/app/voce'
CHIAVE = Path.home() / '.config/lucciola/elevenlabs.env'
TETTO = 30000
FORMATO = 'mp3_22050_32'  # 32 kbps mono: per la voce basta, e l'app resta leggera offline


def chiave_norm(s):
    """Stessa regola di voceChiave() in app.html."""
    s = unicodedata.normalize('NFC', s).lower()
    return re.sub(r'[\W_]+', ' ', s).strip()


NUMERI = ('uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici '
          'sedici diciassette diciotto diciannove venti').split()


def frasi():
    T = json.loads((ROOT / 'testi/app.it.json').read_text())
    G = json.loads((ROOT / 'testi/giochi.it.json').read_text())
    out, visti = [], {}

    def add(id, testo, dire=None, per_chiave=False):
        k = chiave_norm(testo)
        if not k or (k in visti and not per_chiave):
            return
        if not per_chiave:
            visti[k] = id
        f = {'id': id, 'testo': testo}
        if dire and dire != testo:
            f['dire'] = dire
        if per_chiave:  # voce per chiave (LUC-237): l'app la cerca per id, non per testo ("gatto" e "gatto" detto piano)
            f['chiave'] = True
        out.append(f)

    # chat a pulsanti: l'app legge luVoce(testo), cioè i numeri di aiuto cifra per cifra ("1 9 6 9 6")
    numeri_aiuto = ['19696', '112']
    def lu_voce(s):
        for n in numeri_aiuto:
            s = re.sub(r'\b%s\b' % n, ' '.join(n), s)
        return s
    for k, v in T.items():
        if k.startswith('chat.') and not re.search(r'\.aria$|^chat\.(campo|azione|rapido)', k):
            add(k, lu_voce(v))
    # saluti, avvio, fine partita, riepilogo per i grandi
    for k in ['avvio.bambino', 'avvio.conferma', 'home.saluto', 'home.saluto.fatto', 'feedback.grazie',
              'gioco.comune.fine', 'gioco.comune.dopo', 'gioco.comune.sfida',
              'legame.cosa.titolo', 'legame.cosa.1', 'legame.cosa.2', 'legame.cosa.3', 'legame.cosa.4',
              'legame.mai.titolo', 'legame.mai.1', 'legame.mai.2', 'legame.mai.3',
              # LUC-208: Respira con Lu e missione di oggi (finché non sono registrate parla la voce del telefono)
              'respiro.spiega', 'respiro.dentro', 'respiro.fuori', 'respiro.aiuto.risposta',
              'home.missione.titolo', 'home.missione.bdpq', 'home.missione.syl', 'home.missione.ten']:
        add(k, T[k])
    # pareri: domanda e risposte in una frase sola, come le dice l'app
    for k, opz in [('feedback.domanda.piaciuto', ['si', 'cosi', 'no']),
                   ('feedback.domanda.piaciuto.strumento', ['si', 'cosi', 'no']),
                   ('feedback.domanda.facile', ['facile', 'vabene', 'difficile'])]:
        add(k, T[k] + ' ' + ', '.join(T['feedback.' + o] for o in opz))
    # Specchio
    for k in ['consegna.forma', 'consegna.parola', 'consegna.intera', 'consegna.suono', 'aiuto3']:
        add('gioco.bdpq.' + k, T['gioco.bdpq.' + k])
    for l in 'bdpq':
        suono = T['gioco.bdpq.suono.' + l]
        add('gioco.bdpq.suono.' + l, suono)
        add('gioco.bdpq.quasi.' + l, T['gioco.bdpq.quasi'].replace('{indizio}', T['gioco.bdpq.indizio.' + l]))
        add('gioco.bdpq.aiuto2.' + l, T['gioco.bdpq.aiuto2'].replace('{suono}', suono))
    # "Ascolta ancora, piano: {parola}." → pezzo fisso + parola
    add('gioco.bdpq.aiuto2.parola', T['gioco.bdpq.aiuto2.parola'].split('{parola}')[0].strip())
    # Treno e Cornice
    for k in ['consegna', 'consegna.frase', 'aiuto1', 'aiuto2', 'aiuto3', 'frase.aiuto1', 'frase.aiuto2']:
        add('gioco.syl.' + k, T['gioco.syl.' + k])
    for k in ['consegna', 'consegna.due', 'consegna.amici', 'aiuto1.grande', 'aiuto1.piccolo', 'aiuto2.grande',
              'aiuto2.piccolo', 'amici.aiuto1', 'amici.aiuto2', 'via.due']:
        add('gioco.ten.' + k, T['gioco.ten.' + k])
    add('gioco.ten.aiuto3', T['gioco.ten.aiuto3'].split('{sequenza}')[0].strip())  # + i numeri
    # parole dei giochi (giochi.it.json)
    for it in G['bdpq']['parola']:
        add('parola.' + it['w'], it['w'])
    for it in G['bdpq']['intera']:
        add('parola.' + it[0], it[0])
    for liv in 'abc':
        for it in G['syl'][liv]:
            add('parola.' + ''.join(it[1:]), ''.join(it[1:]))
    for i, fr in enumerate(G['syl']['frasi']):
        add('frase.%d' % (i + 1), ' '.join(fr))
    for fr in G['syl']['frasi']:
        for w in fr:
            add('parola.' + chiave_norm(w), w.strip('.'))
    for liv in 'abc':
        for it in G['syl'][liv]:
            for s in it[1:]:
                add('sillaba.' + s, s)
    # Squadra Scintilla, prototipo (LUC-231), dopo le parole dei giochi così gli mp3 che già c'erano tengono il loro nome.
    # LUC-245: nell'avventura parla solo Carlotta, quindi tutto quello che Lu dice ha l'mp3 (la voce del telefono resta a "Leggi per me")
    # LUC-272: l'mp3 di prima di gioco.parola.aiuto1.H («ci vuole la h») resta al prototipo con il suo testo; quello del gioco si rifà
    add('avv.parola.aiuto1.H', T['avv.parola.aiuto1.H'])
    for k in ['avv.crea.nome', 'avv.mappa.voce', 'avv.t3.offerta', 'avv.aiuto2', 'avv.nome.1',
              'avv.mantello.menta', 'avv.simbolo.stella', 'avv.simbolo.cuore', 'avv.simbolo.foglia', 'avv.simbolo.goccia',
              'avv.apertura.1', 'avv.apertura.2', 'avv.nonora.risposta', 'avv.t3.arrivo', 'avv.t3.torchio',
              'avv.t3.consegna', 'avv.t3.consegna.frase', 'avv.t3.fine', 'avv.t3.fine.scintilla']:
        add(k, T[k])
    for k in sorted((k for k in T if re.match(r'avv\.(nome|mantello|simbolo)\.', k)), key=lambda k: (k.rsplit('.', 1)[0], int(k.rsplit('.', 1)[1]) if k[-1].isdigit() else k)):
        add(k, T[k])
    # aiuto 1 per famiglia (spec giochi §1.5): D e S finiscono con "Ascolta piano:" e poi l'app dice la parola
    # solo quelli del prototipo (AP_un, AC_finale…): i trucchi del gioco (AP.un, D.zione…) hanno lo stesso testo e vanno per chiave (LUC-272)
    for k in sorted(k for k in T if re.fullmatch(r'gioco\.parola\.aiuto1\.[A-Za-z_]+', k) and k != 'gioco.parola.aiuto1.D'):
        add(k, T[k].rstrip(':'))
    # "Che forza, {nome}! Adesso fai parte…", "Sì! Ascolta: {parola}.", "Ci sei: {parola}.", "Lo metto io. Ascolta con me: {parola}.",
    # "C'è un suono lungo? Ascolta piano:" + parola: pezzo fisso + nome o parola
    for k, id in [('avv.crea.benvenuto', 'avv.crea.benvenuto'), ('gioco.parola.giusto.1', 'avv.giusto'),
                  ('gioco.parola.giusto.2', 'gioco.parola.giusto.2'), ('gioco.parola.aiuto3', 'gioco.parola.aiuto3'),
                  ('gioco.parola.aiuto1.D', 'gioco.parola.aiuto1.D')]:
        for i, pezzo in enumerate(re.split(r'[!:]?\s*\{\w+\}[.!]?\s*', T[k])):
            for j, p in enumerate(re.split(r'(?<=!)\s+', pezzo.strip(' ,!')) if k == 'gioco.parola.giusto.1' else [pezzo.strip(' ,!:')]):
                add('%s.%d' % (id, i + j + 1), p.strip(' ,!:'))
    for liv in 'abc':
        for it in G['ortografia'][liv]:
            add('parola.' + chiave_norm(it['leggi']).replace(' ', '_'), it['leggi'])
    # numeri da soli (Cornice, Tavola): in lettere, così Carlotta non li legge come cifre
    for n in range(1, 21):
        add('numero.%d' % n, str(n), NUMERI[n - 1])
    # Tavola pitagorica: "3 per 4 fa 12" e il trucco "Lo sai? 3 per 4 è uguale a 4 per 3!"
    for a in range(1, 11):
        for b in range(1, 11):
            add('pita.%dx%d' % (a, b), T['strumento.pita.risultato.voce'].format(a=a, b=b, ris=a * b))
    for a in range(1, 11):
        for b in range(1, 11):
            if a != b:
                add('pita.trucco.%dx%d' % (a, b), T['strumento.pita.trucco'].format(a=a, b=b))
    # 4 giochi v2 (LUC-272): l'elenco lo fa tools/voce-giochi.mjs dai modelli dei giochi, tutte frasi per chiave.
    # Un id che c'è già sopra (gli aiuti 1 di Completa la parola) resta quello di sopra: il file è lo stesso.
    ids = {f['id'] for f in out}
    giochi = json.loads(subprocess.run(['node', str(ROOT / 'tools/voce-giochi.mjs')], check=True, capture_output=True, text=True).stdout)
    for f in giochi:
        if f['id'] not in ids:
            add(f['id'], f['testo'], f.get('dire'), per_chiave=True)
    return out


def leggi_chiave():
    for riga in CHIAVE.read_text().splitlines():
        if riga.startswith('ELEVENLABS_API_KEY='):
            return riga.split('=', 1)[1].strip().strip('"\'')
    sys.exit('manca ELEVENLABS_API_KEY in ' + str(CHIAVE))


def tts(chiave, voce, testo, con_lingua=True):
    corpo = {'text': testo, 'model_id': voce['model_id'], 'voice_settings': voce['voice_settings']}
    if con_lingua:
        corpo['language_code'] = voce['language_code']
    req = urllib.request.Request(
        'https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=%s' % (voce['voice_id'], FORMATO),
        data=json.dumps(corpo).encode(), method='POST',
        headers={'xi-api-key': chiave, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors='replace')[:300]
        if con_lingua and e.code in (400, 422) and 'language' in msg:
            return tts(chiave, voce, testo, False)
        sys.exit('ElevenLabs %d: %s' % (e.code, msg))


def indice(elenco):
    def url(f):
        mp3 = OUT / (f['id'] + '.mp3')
        return mp3.name + '?v=' + hashlib.sha1(mp3.read_bytes()).hexdigest()[:8]
    # le frasi per chiave stanno nell'indice come "#id": non si mescolano con quelle cercate per testo
    idx = {('#' + f['id']) if f.get('chiave') else chiave_norm(f['testo']): url(f)
           for f in elenco if (OUT / (f['id'] + '.mp3')).exists()}
    (OUT / 'indice.json').write_text(json.dumps(idx, ensure_ascii=False, separators=(',', ':'), sort_keys=True) + '\n')
    print('indice: %d frasi su %d' % (len(idx), len(elenco)))


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'frasi':
        el = frasi()
        car = sum(len(f.get('dire', f['testo'])) for f in el)
        FRASI.write_text(json.dumps(el, ensure_ascii=False, indent=1) + '\n')
        print('%d frasi, %d caratteri (tetto %d)' % (len(el), car, TETTO))
        if car > TETTO:
            sys.exit('oltre il tetto: fermarsi e chiedere prima di generare')
        return
    el = json.loads(FRASI.read_text())
    if cmd == 'conta':  # caratteri da generare per lotto (prefisso dell'id), da scrivere su LUC-219 prima di generare
        lotti = {}
        for f in el:
            if (OUT / (f['id'] + '.mp3')).exists():
                continue
            lotto = '.'.join(f['id'].split('.')[:2])
            n, c = lotti.get(lotto, (0, 0))
            lotti[lotto] = (n + 1, c + len(f.get('dire', f['testo'])))
        for lotto, (n, c) in sorted(lotti.items()):
            print('%-28s %5d file %7d caratteri' % (lotto, n, c))
        print('%-28s %5d file %7d caratteri' % ('totale', sum(n for n, c in lotti.values()), sum(c for n, c in lotti.values())))
        return
    if cmd == 'indice':
        return indice(el)
    if cmd != 'genera':
        sys.exit(__doc__)
    car = sum(len(f.get('dire', f['testo'])) for f in el)
    if car > TETTO:
        sys.exit('frasi.json ha %d caratteri, oltre il tetto di %d: fermarsi e chiedere' % (car, TETTO))
    opz = dict(zip(sys.argv[2::2], sys.argv[3::2]))
    prova, lotti, tetto = opz.get('--prova'), opz.get('--lotti'), opz.get('--tetto')
    mancano = [f for f in el if not (OUT / (f['id'] + '.mp3')).exists()]
    if lotti:  # --lotti gioco.parola,gioco.linea
        mancano = [f for f in mancano if '.'.join(f['id'].split('.')[:2]) in lotti.split(',')]
    if prova and prova.isdigit():
        mancano = mancano[:int(prova)]
    elif prova:  # --prova id1,id2,...
        mancano = [f for f in mancano if f['id'] in prova.split(',')]
    da_spendere = sum(len(f.get('dire', f['testo'])) for f in mancano)
    print('da generare: %d frasi, %d caratteri' % (len(mancano), da_spendere))
    if tetto and da_spendere > int(tetto):
        sys.exit('oltre il tetto di %s caratteri: fermarsi e chiedere' % tetto)
    voce, chiave = json.loads(VOCE.read_text()), leggi_chiave()
    OUT.mkdir(parents=True, exist_ok=True)
    spesi = 0
    for i, f in enumerate(mancano, 1):
        testo = f.get('dire', f['testo'])
        mp3 = tts(chiave, voce, testo)
        (OUT / (f['id'] + '.mp3')).write_bytes(mp3)
        spesi += len(testo)
        print('%d/%d %s (%d byte)' % (i, len(mancano), f['id'], len(mp3)))
    print('generate %d frasi, %d caratteri' % (len(mancano), spesi))
    indice(el)


if __name__ == '__main__':
    main()
