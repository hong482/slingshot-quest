"""生成三枚自制短音效（正弦波合成，无版权素材）。
运行：python tools/gen_audio.py
输出：assets/resources/audio/{shoot,hit,win}.wav
"""
import math
import os
import struct
import wave

SAMPLE_RATE = 22050
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "resources", "audio")


def write_wav(name, samples):
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, name)
    with wave.open(path, "w") as fp:
        fp.setnchannels(1)
        fp.setsampwidth(2)
        fp.setframerate(SAMPLE_RATE)
        data = b"".join(struct.pack("<h", max(-32767, min(32767, int(s * 32767)))) for s in samples)
        fp.writeframes(data)
    print("generated", path, len(samples) / SAMPLE_RATE, "s")


def shoot():
    duration = 0.16
    total = int(SAMPLE_RATE * duration)
    out = []
    phase = 0.0
    for i in range(total):
        t = i / SAMPLE_RATE
        progress = t / duration
        freq = 760 - 520 * progress
        phase += 2 * math.pi * freq / SAMPLE_RATE
        envelope = math.exp(-6.5 * progress)
        out.append(math.sin(phase) * 0.55 * envelope)
    return out


def hit():
    duration = 0.14
    total = int(SAMPLE_RATE * duration)
    out = []
    phase_a = 0.0
    phase_b = 0.0
    for i in range(total):
        t = i / SAMPLE_RATE
        progress = t / duration
        phase_a += 2 * math.pi * 420 / SAMPLE_RATE
        phase_b += 2 * math.pi * 630 / SAMPLE_RATE
        noise = math.sin(i * 12.9898) * 0.08
        envelope = math.exp(-9.0 * progress)
        out.append((math.sin(phase_a) * 0.35 + math.sin(phase_b) * 0.25 + noise) * envelope)
    return out


def win():
    duration = 0.62
    total = int(SAMPLE_RATE * duration)
    notes = [523.25, 659.25, 783.99]
    out = []
    for i in range(total):
        t = i / SAMPLE_RATE
        index = min(len(notes) - 1, int(t / 0.16))
        local = t - index * 0.16
        envelope = math.exp(-5.0 * local) * (0.55 if t < 0.48 else 0.35)
        out.append(math.sin(2 * math.pi * notes[index] * t) * 0.45 * envelope)
    return out


if __name__ == "__main__":
    write_wav("shoot.wav", shoot())
    write_wav("hit.wav", hit())
    write_wav("win.wav", win())
