"""Misura durata, velocità e peso delle prove; stima il peso di tutte le frasi di Lu.

Uso: python misura.py
"""
import json
from pathlib import Path

import soundfile as sf

QUI = Path(__file__).parent
FRASI = json.loads((QUI / "frasi.json").read_text())

# Da testi/app.it.json (chat, giochi, saluti) e testi/giochi.it.json, 7 dicembre 2026.
CARATTERI_FRASI_LU = 7353   # 126 frasi
PAROLE_GIOCHI = 100         # parole e sillabe dei giochi, un file ciascuna

for prova in "ABC":
    file = [QUI / "audio" / f"{prova}-{f['id']}.mp3" for f in FRASI]
    if not all(p.exists() for p in file):
        continue
    byte = sum(p.stat().st_size for p in file)
    sec = sum(sf.info(p).duration - 0.5 for p in file)  # senza i silenzi aggiunti
    parole = sum(len(f["testo"].split()) for f in FRASI)
    car = sum(len(f["testo"]) for f in FRASI)
    kbps = byte * 8 / 1000 / sum(sf.info(p).duration for p in file)
    stima = byte / car * CARATTERI_FRASI_LU + PAROLE_GIOCHI * kbps * 1000 / 8 * 1.2
    stima32 = (sec / car * CARATTERI_FRASI_LU + PAROLE_GIOCHI * 1.2) * 32000 / 8
    print(f"{prova}: {sec:.1f} s di voce, {parole / sec * 60:.0f} parole/min, "
          f"{kbps:.0f} kbps, 5 frasi = {byte / 1024:.0f} KB, "
          f"tutte le frasi di Lu = {stima / 1e6:.1f} MB (a 32 kbps: {stima32 / 1e6:.1f} MB)")
