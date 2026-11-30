"""
Música de fondo de los vídeos mágicos: «Noche de paz» (Franz X. Gruber, 1818, dominio público)
interpretada por síntesis propia (celesta + cuerdas suaves). Al ser composición de dominio público
y grabación generada aquí, REGALUMO tiene todos los derechos para usarla comercialmente.

Uso: python3 scripts/video-musica.py  ->  assets/video/musica-noche-de-paz.wav (luego se pasa a MP3 con ffmpeg)
Solo necesita numpy.
"""
import wave
import numpy as np

SR = 44100
EIGHTH = 0.34  # segundos por corchea (tempo tranquilo, 6/8)

# Melodía en Do mayor: (nota, corcheas). None = silencio.
MELODY = [
    ("G4", 3), ("A4", 1), ("G4", 2), ("E4", 6),
    ("G4", 3), ("A4", 1), ("G4", 2), ("E4", 6),
    ("D5", 4), ("D5", 2), ("B4", 6),
    ("C5", 4), ("C5", 2), ("G4", 6),
    ("A4", 4), ("A4", 2), ("C5", 3), ("B4", 1), ("A4", 2),
    ("G4", 3), ("A4", 1), ("G4", 2), ("E4", 6),
    ("A4", 4), ("A4", 2), ("C5", 3), ("B4", 1), ("A4", 2),
    ("G4", 3), ("A4", 1), ("G4", 2), ("E4", 6),
    ("D5", 4), ("D5", 2), ("F5", 3), ("D5", 1), ("B4", 2),
    ("C5", 6), ("E5", 6),
    ("C5", 3), ("G4", 1), ("E4", 2), ("G4", 3), ("F4", 1), ("D4", 2),
    ("C4", 12),
]
# Un acorde por compás (6 corcheas).
CHORDS = ["C", "C", "C", "C", "G", "G", "C", "C", "F", "F", "C", "C", "F", "F", "C", "C", "G7", "G7", "C", "C", "C", "G7", "C", "C"]
CHORD_NOTES = {"C": ["C3", "G3", "C4", "E4"], "G": ["G2", "D3", "G3", "B3"], "G7": ["G2", "D3", "F3", "B3"], "F": ["F2", "C3", "F3", "A3"]}

NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def freq(n: str) -> float:
    midi = 12 * (int(n[-1]) + 1) + NAMES[n[0]]
    return 440.0 * 2 ** ((midi - 69) / 12)


def celesta(f: float, dur: float) -> np.ndarray:
    t = np.arange(int(SR * (dur + 2.5))) / SR
    env = np.exp(-t * 2.2) * (1 - np.exp(-t * 300))
    tone = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3) + 0.12 * np.sin(2 * np.pi * 4.01 * f * t) * np.exp(-t * 6)
    return tone * env


def pad(notes: list[str], dur: float) -> np.ndarray:
    n = int(SR * (dur + 1.2))
    t = np.arange(n) / SR
    out = np.zeros(n)
    for note in notes:
        f = freq(note)
        for det in (-0.12, 0.0, 0.12):  # ligera desafinación = cuerdas cálidas
            out += np.sin(2 * np.pi * (f + det) * t + np.sin(2 * np.pi * 0.2 * t) * 0.3)
    att = np.minimum(1, t / 0.8)
    rel = np.clip((dur + 1.2 - t) / 1.2, 0, 1)
    return out * att * rel / (len(notes) * 3)


def render(repeats: int = 2) -> np.ndarray:
    measure = 6 * EIGHTH
    total = repeats * len(CHORDS) * measure + 6
    out = np.zeros(int(SR * total))

    def add(sig: np.ndarray, start: float, gain: float):
        i = int(start * SR)
        j = min(len(out), i + len(sig))
        out[i:j] += sig[: j - i] * gain

    for r in range(repeats):
        base = r * len(CHORDS) * measure
        pos = base
        for note, eighths in MELODY:
            dur = eighths * EIGHTH
            if note:
                add(celesta(freq(note), dur), pos, 0.30)
                add(celesta(freq(note) * 2, dur), pos + 0.004, 0.06)  # brillo de caja de música
            pos += dur
        for k, ch in enumerate(CHORDS):
            add(pad(CHORD_NOTES[ch], measure), base + k * measure, 0.22)
            # Arpegio suave en la segunda mitad del compás
            for m, note in enumerate(CHORD_NOTES[ch][1:]):
                add(celesta(freq(note) * 2, EIGHTH), base + k * measure + (3 + m) * EIGHTH, 0.05)

    # Reverberación: convolución con una cola de ruido que decae (sala amplia).
    ir_t = np.arange(int(SR * 2.8)) / SR
    rng = np.random.default_rng(7)
    ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 2.4)
    ir[0] = 0
    n = len(out) + len(ir)
    size = 1 << (n - 1).bit_length()
    wet = np.fft.irfft(np.fft.rfft(out, size) * np.fft.rfft(ir, size), size)[: len(out)]
    wet /= np.max(np.abs(wet)) + 1e-9
    dry = out / (np.max(np.abs(out)) + 1e-9)
    mix = 0.72 * dry + 0.45 * wet
    # Fundido final
    fade = int(SR * 4)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.85


def main():
    import os

    os.makedirs("assets/video", exist_ok=True)
    data = render()
    stereo = np.stack([data, np.roll(data, 300)], axis=1)  # pequeña apertura estéreo
    pcm = (stereo * 32767).astype("<i2")
    with wave.open("assets/video/musica-noche-de-paz.wav", "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print("ok", len(data) / SR, "s")


if __name__ == "__main__":
    main()
