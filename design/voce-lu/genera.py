"""Genera le prove A (Kokoro) e B (Piper) della voce di Lu (LUC-153).

Uso: python genera.py <cartella_modelli>
Modelli: kokoro-v1.0.onnx, voices-v1.0.bin, it_IT-paola-medium.onnx(.json).

Trucco "voce da bambina": si genera più lento del normale, poi si alza
tutto lo spettro (tono e formanti) di un fattore K con un ricampionamento.
Il risultato: voce più alta e più "piccola", alla velocità giusta.
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

QUI = Path(__file__).parent
FRASI = json.loads((QUI / "frasi.json").read_text())
MOD = Path(sys.argv[1])

K = (9, 8)  # 9/8 = 1,125: circa 2 semitoni più alto, formanti +12%


def bambina(y):
    # Leggere y a sr*K e riportarlo a sr equivale a togliere campioni:
    # tono e formanti salgono di K, la durata scende di K.
    return resample_poly(y, K[1], K[0])


def salva(y, sr, nome):
    y = y / max(1e-9, np.abs(y).max()) * 0.89
    silenzio = np.zeros(int(sr * 0.25))
    y = np.concatenate([silenzio, y, silenzio])
    sf.write(QUI / "audio" / nome, y, sr, format="MP3")


(QUI / "audio").mkdir(exist_ok=True)

# A — Kokoro, if_sara
from kokoro_onnx import Kokoro

k = Kokoro(str(MOD / "kokoro-v1.0.onnx"), str(MOD / "voices-v1.0.bin"))
for f in FRASI:
    y, sr = k.create(f["testo"], voice="if_sara", speed=0.7, lang="it")
    salva(bambina(y), sr, f"A-{f['id']}.mp3")

# B — Piper, it_IT-paola-medium
from piper import PiperVoice, SynthesisConfig

v = PiperVoice.load(str(MOD / "it_IT-paola-medium.onnx"))
cfg = SynthesisConfig(length_scale=1.5, noise_scale=0.5, noise_w_scale=0.333)
for f in FRASI:
    pezzi = list(v.synthesize(f["testo"], syn_config=cfg))
    y = np.concatenate([p.audio_float_array for p in pezzi])
    salva(bambina(y), pezzi[0].sample_rate, f"B-{f['id']}.mp3")

print("ok")
