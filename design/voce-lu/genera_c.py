"""Genera la prova C della voce di Lu (LUC-153) con Qwen3-TTS (Apache 2.0).

Flusso consigliato da Qwen per un personaggio stabile:
1. VoiceDesign crea UNA voce da una descrizione scritta (nessuna persona reale);
2. il modello Base ridice tutte le frasi con quella voce sintetica,
   così la voce resta uguale da una frase all'altra.

Uso: python genera_c.py
"""
import json
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

QUI = Path(__file__).parent
FRASI = json.loads((QUI / "frasi.json").read_text())
DEV = "mps" if torch.backends.mps.is_available() else "cpu"

DESCRIZIONE = (
    "A sweet, warm 9-year-old girl speaking Italian. Gentle, cheerful and calm, "
    "like a kind friend helping a younger child with homework. Speaks slowly and "
    "very clearly, with clean articulation and short pauses between sentences. "
    "Soft and natural, not shrill, not exaggerated, not cartoonish."
)
RIF = "Ciao! Sono Lu, una lucciola. Ti faccio luce mentre leggi, scrivi e conti."


def salva(y, sr, nome):
    y = np.asarray(y, dtype=np.float32)
    y = y / max(1e-9, np.abs(y).max()) * 0.89
    silenzio = np.zeros(int(sr * 0.25), dtype=np.float32)
    sf.write(QUI / "audio" / nome, np.concatenate([silenzio, y, silenzio]), sr, format="MP3")


torch.manual_seed(9)
design = Qwen3TTSModel.from_pretrained(
    "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map=DEV, dtype=torch.float32)
wavs, sr = design.generate_voice_design(text=RIF, language="Italian", instruct=DESCRIZIONE)
rif = np.asarray(wavs[0], dtype=np.float32)
sf.write(QUI / "audio" / "C-riferimento.wav", rif, sr)
del design

base = Qwen3TTSModel.from_pretrained(
    "Qwen/Qwen3-TTS-12Hz-0.6B-Base", device_map=DEV, dtype=torch.float32)
prompt = base.create_voice_clone_prompt(ref_audio=(rif, sr), ref_text=RIF)
for f in FRASI:
    torch.manual_seed(9)
    wavs, sr = base.generate_voice_clone(
        text=f["testo"], language="Italian", voice_clone_prompt=prompt)
    salva(wavs[0], sr, f"C-{f['id']}.mp3")
print("ok")
