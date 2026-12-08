#!/usr/bin/env python3
"""Prove di voce per i personaggi della Squadra Scintilla (LUC-245).

Legge personaggi.json, genera con ElevenLabs le battute di ogni personaggio con le 2 voci proposte
(audio/<personaggio>-<n voce>-<n battuta>.mp3) e scrive dati.js per prove.html.
Solo sintesi con le voci della libreria pubblica: nessuna voce viene aggiunta all'account.

Uso: python3 design/voci-personaggi/genera.py         genera gli mp3 che mancano e rifà dati.js
     python3 design/voci-personaggi/genera.py conta   solo il conto dei caratteri

La chiave sta solo in ~/.config/lucciola/elevenlabs.env (ELEVENLABS_API_KEY), mai nel repo.
Tetto di queste prove: 6.000 caratteri (il task LUC-245 ha 10.000 in tutto, 1.478 già usati per Lu).
"""
import json, sys, urllib.request, urllib.error
from pathlib import Path

QUI = Path(__file__).resolve().parent
AUDIO = QUI / 'audio'
CHIAVE = Path.home() / '.config/lucciola/elevenlabs.env'
TETTO = 6000


def leggi_chiave():
    for riga in CHIAVE.read_text().splitlines():
        if riga.startswith('ELEVENLABS_API_KEY='):
            return riga.split('=', 1)[1].strip().strip('"\'')
    sys.exit('manca ELEVENLABS_API_KEY in ' + str(CHIAVE))


def tts(chiave, cfg, voice_id, testo):
    corpo = {'text': testo, 'model_id': cfg['model_id'], 'language_code': cfg['language_code'],
             'voice_settings': cfg['voice_settings']}
    req = urllib.request.Request(
        'https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=mp3_44100_64' % voice_id,
        data=json.dumps(corpo).encode(), method='POST',
        headers={'xi-api-key': chiave, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        sys.exit('ElevenLabs %d: %s' % (e.code, e.read().decode(errors='replace')[:300]))


def main():
    cfg = json.loads((QUI / 'personaggi.json').read_text())
    lavori = [(p, iv, v, ib, b) for p in cfg['personaggi'] for iv, v in enumerate(p['voci'], 1)
              for ib, b in enumerate(p['battute'], 1)]
    totale = sum(len(b) for *_, b in lavori)
    print('%d audio, %d caratteri (tetto %d)' % (len(lavori), totale, TETTO))
    if totale > TETTO:
        sys.exit('oltre il tetto: fermarsi e chiedere')
    if sys.argv[1:] == ['conta']:
        return
    AUDIO.mkdir(exist_ok=True)
    chiave, spesi = None, 0
    for p, iv, v, ib, b in lavori:
        mp3 = AUDIO / ('%s-%d-%d.mp3' % (p['id'], iv, ib))
        if mp3.exists():
            continue
        chiave = chiave or leggi_chiave()
        mp3.write_bytes(tts(chiave, cfg, v['voice_id'], b))
        spesi += len(b)
        print(mp3.name)
    print('caratteri spesi ora: %d' % spesi)
    dati = [{'id': p['id'], 'nome': p['nome'], 'chi': p['chi'], 'battute': p['battute'],
             'voci': [{'nome': v['nome'], 'perche': v['perche']} for v in p['voci']]} for p in cfg['personaggi']]
    (QUI / 'dati.js').write_text('/* generato da genera.py: non modificare a mano */\nconst PERSONAGGI = '
                                 + json.dumps(dati, ensure_ascii=False, indent=1) + ';\n')


if __name__ == '__main__':
    main()
