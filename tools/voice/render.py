"""
Records every spoken line (tools/voice/lines.json) with Kokoro, a neural
text-to-speech model, in each character's voice, and writes the clips the
game plays: public/voice/<voice>/<id>.mp3 plus public/voice/manifest.json.

Each character is cast by personality: a blend of Kokoro voices for the
timbre, a speaking speed, and a pitch shift in semitones (applied after
synthesis, keeping the speed). The Sovereign is two voices layered.

Run from the repo root (see tools/voice/README.md):
    npx jest --config tools/voice/jest.config.js     # 1. export the lines
    tools/voice/.venv/Scripts/python -I tools/voice/render.py   # 2. record them
Options: --only pip,nyx   re-record some voices   --report   print pitch/speed only
"""

import argparse
import hashlib
import json
import os
import re
import sys

import numpy as np
import soundfile as sf
import onnxruntime
from kokoro_onnx import Kokoro

onnxruntime.set_default_logger_severity(3)  # errors only

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "public", "voice")
MODEL = os.path.join(HERE, "models", "kokoro-v1.0.fp16.onnx")
VOICES = os.path.join(HERE, "models", "voices-v1.0.bin")

# voice: {"blend": {kokoro voice: weight}, "speed": tempo, "pitch": semitones,
#         "lang": "en-gb" | "en-us", "layer": a second voice under the first (optional)}
CAST = {
    # The story's voices
    "narrator": {"blend": {"bm_george": 0.7, "bm_fable": 0.3}, "speed": 0.82, "pitch": -1, "lang": "en-gb"},  # warm, poetic, unhurried
    "sel": {"blend": {"bm_lewis": 0.6, "bm_daniel": 0.4}, "speed": 0.84, "pitch": -1.5, "lang": "en-gb"},  # old, dry, careful
    "player": {"blend": {"am_michael": 0.5, "af_heart": 0.5}, "speed": 1.0, "pitch": 0, "lang": "en-us"},  # steady challenger
    # The rivals
    "pip": {"blend": {"af_sky": 0.7, "am_puck": 0.3}, "speed": 1.15, "pitch": 5.5, "lang": "en-us"},  # bright, breathless, all excitement
    "mara": {"blend": {"bf_emma": 0.7, "af_heart": 0.3}, "speed": 0.86, "pitch": 0, "lang": "en-gb"},  # calm healer, soft, unhurried
    "brakk": {"blend": {"am_fenrir": 0.6, "am_onyx": 0.4}, "speed": 0.88, "pitch": -4, "lang": "en-us"},  # hill troll: loud, slow, gravel
    "zephyra": {"blend": {"af_bella": 0.5, "bf_lily": 0.5}, "speed": 1.1, "pitch": -1, "lang": "en-us"},  # sky-thief: quick, sly, laughing
    "ignis": {"blend": {"bm_daniel": 0.5, "am_onyx": 0.5}, "speed": 0.74, "pitch": -2.5, "lang": "en-gb"},  # ancient drake: proud, smouldering
    "nyx": {"blend": {"bf_isabella": 0.6, "af_nicole": 0.4}, "speed": 0.8, "pitch": -2.5, "lang": "en-gb"},  # cold, flat, controlled
    "sovereign": {  # vast, ancient, many voices at once
        "blend": {"am_onyx": 1.0}, "speed": 0.78, "pitch": -5, "lang": "en-us",
        "layer": {"blend": {"bm_lewis": 1.0}, "pitch": -3, "lang": "en-gb", "gain": 0.55, "delay": 0.03},
    },
    # Road foes, by species (golems are machines and beasts make noises: neither is recorded)
    "species:bandit": {"blend": {"am_eric": 1.0}, "speed": 1.02, "pitch": -0.5, "lang": "en-us"},  # rough and quick
    "species:cultist": {"blend": {"am_puck": 0.7, "am_echo": 0.3}, "speed": 0.98, "pitch": 1, "lang": "en-us"},  # fervent, a little unhinged
    "species:deserter": {"blend": {"am_liam": 1.0}, "speed": 0.9, "pitch": -1, "lang": "en-us"},  # tired and wary
    "species:witchhunter": {"blend": {"bm_daniel": 1.0}, "speed": 0.95, "pitch": -1.5, "lang": "en-gb"},  # stern zealot
    "species:sellsword": {"blend": {"am_adam": 1.0}, "speed": 1.0, "pitch": -1, "lang": "en-us"},  # flat and businesslike
    "species:troll": {"blend": {"am_fenrir": 1.0}, "speed": 0.85, "pitch": -4.5, "lang": "en-us"},  # deep and dull
    "species:ghoul": {"blend": {"am_echo": 1.0}, "speed": 1.05, "pitch": -2, "lang": "en-us"},  # wet rasp
    "species:wraith": {"blend": {"af_nicole": 1.0}, "speed": 0.85, "pitch": 0, "lang": "en-us"},  # whisper on the wind
    "species:lich": {"blend": {"bm_lewis": 1.0}, "speed": 0.86, "pitch": -2.5, "lang": "en-gb"},  # dry and dead
}


def spoken_text(text):
    """What Kokoro reads: shouted words (all capitals) in normal case, or they'd be spelled out."""
    def fix(m):
        w = m.group(0)
        return w if len(w) < 2 else w.capitalize()

    t = re.sub(r"\b[A-Z][A-Z']+\b", fix, text)
    # Sentence case after a shouted start ("Pass is shut." not "Pass Is Shut.")
    if text.upper() == text and re.search(r"[A-Z]{2}", text):
        t = t[:1].upper() + t[1:].lower()
        t = re.sub(r"\bi\b", "I", t)
        t = re.sub(r"(^|[.!?]\s+)([a-z])", lambda m: m.group(1) + m.group(2).upper(), t)
        t = re.sub(r"\bbrakk\b", "Brakk", t)
    return t


def style(kokoro, blend):
    """A voice from a weighted blend of Kokoro voices."""
    total = sum(blend.values())
    return sum(kokoro.get_voice_style(name) * (w / total) for name, w in blend.items())


def resample(audio, factor):
    """Plays `audio` `factor` times faster (pitch up by that ratio) by linear interpolation."""
    n = int(len(audio) / factor)
    return np.interp(np.arange(n) * factor, np.arange(len(audio)), audio).astype(np.float32)


def speak(kokoro, text, voice):
    """One voice saying `text`: synthesised at speed/pitch-ratio, then resampled so the pitch moves and the tempo stays."""
    ratio = 2 ** (voice.get("pitch", 0) / 12)
    speed = voice.get("speed", 1.0) / ratio
    speed = min(2.0, max(0.5, speed))
    audio, sr = kokoro.create(text, voice=style(kokoro, voice["blend"]), speed=speed, lang=voice.get("lang", "en-us"))
    return resample(np.asarray(audio, dtype=np.float32), ratio), sr


def trim(audio, sr, threshold=0.01, pad=0.08):
    loud = np.where(np.abs(audio) > threshold)[0]
    if len(loud) == 0:
        return audio
    a, b = max(0, loud[0] - int(pad * sr)), min(len(audio), loud[-1] + int(pad * sr))
    return audio[a:b]


def finish(audio, sr):
    """Trim, level every line to the same loudness, and fade the ends."""
    audio = trim(audio, sr)
    rms = np.sqrt(np.mean(audio ** 2)) or 1
    audio = audio * (0.12 / rms)
    peak = np.max(np.abs(audio))
    if peak > 0.95:
        audio *= 0.95 / peak
    fade = min(len(audio) // 4, int(0.012 * sr))
    if fade:
        audio[:fade] *= np.linspace(0, 1, fade)
        audio[-fade:] *= np.linspace(1, 0, fade)
    return audio.astype(np.float32)


def record(kokoro, text, cast):
    audio, sr = speak(kokoro, text, cast)
    layer = cast.get("layer")
    if layer:
        under, _ = speak(kokoro, text, {**layer, "speed": cast["speed"]})
        offset = int(layer.get("delay", 0.03) * sr)
        length = max(len(audio), len(under) + offset)
        mix = np.zeros(length, dtype=np.float32)
        mix[: len(audio)] += audio
        mix[offset : offset + len(under)] += under * layer.get("gain", 0.5)
        audio = mix
    return finish(audio, sr), sr


def median_pitch(audio, sr):
    """Median fundamental frequency (Hz) over voiced frames, by autocorrelation — to check casting."""
    frame, hop = int(0.04 * sr), int(0.02 * sr)
    lo, hi = int(sr / 400), int(sr / 60)
    f0 = []
    for i in range(0, len(audio) - frame, hop):
        x = audio[i : i + frame] - np.mean(audio[i : i + frame])
        if np.sqrt(np.mean(x ** 2)) < 0.05:
            continue
        ac = np.correlate(x, x, "full")[frame - 1 :]
        if ac[0] <= 0:
            continue
        lag = lo + int(np.argmax(ac[lo:hi]))
        if ac[lag] / ac[0] > 0.4:
            f0.append(sr / lag)
    return float(np.median(f0)) if f0 else 0.0


def clip_id(key):
    return hashlib.sha1(key.encode("utf-8")).hexdigest()[:10]


def folder(voice):
    return voice.replace("species:", "foe-").replace(":", "-")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="", help="comma-separated voices to re-record")
    ap.add_argument("--report", action="store_true", help="record one line per voice and print its pitch and speed, writing nothing")
    args = ap.parse_args()

    with open(os.path.join(HERE, "lines.json"), encoding="utf-8") as f:
        lines = json.load(f)
    missing = sorted({l["voice"] for l in lines} - set(CAST))
    if missing:
        sys.exit(f"No casting for: {', '.join(missing)}")

    kokoro = Kokoro(MODEL, VOICES)
    only = {v for v in args.only.split(",") if v}

    if args.report:
        rows = []
        for voice, cast in CAST.items():
            sample = next((l for l in lines if l["voice"] == voice and len(l["record"]) > 30), None) or next(l for l in lines if l["voice"] == voice)
            audio, sr = record(kokoro, spoken_text(sample["record"]), cast)
            words = len(sample["record"].split())
            rows.append((median_pitch(audio, sr), voice, words / (len(audio) / sr) * 60))
        for f0, voice, wpm in sorted(rows):
            print(f"{voice:22s} {f0:6.0f} Hz  {wpm:5.0f} words/min")
        return

    manifest_path = os.path.join(OUT, "manifest.json")
    old = {}
    if os.path.exists(manifest_path):
        with open(manifest_path, encoding="utf-8") as f:
            old = json.load(f).get("lines", {})

    entries, templates = {}, []
    for n, line in enumerate(lines, 1):
        voice, key = line["voice"], line["key"]
        cid = clip_id(key)
        rel = f"{folder(voice)}/{cid}.mp3"
        path = os.path.join(OUT, rel)
        if (only and voice not in only) and key in old and os.path.exists(path):
            entries[key] = old[key]
        else:
            audio, sr = record(kokoro, spoken_text(line["record"]), CAST[voice])
            os.makedirs(os.path.dirname(path), exist_ok=True)
            sf.write(path, audio, sr, format="MP3", bitrate_mode="VARIABLE", compression_level=0.55)
            entries[key] = {"f": rel, "ms": int(len(audio) / sr * 1000)}
            print(f"[{n}/{len(lines)}] {voice}: {line['record'][:60]}")
        if line["template"]:
            templates.append(key)

    # Clips no line uses any more
    keep = {os.path.normpath(os.path.join(OUT, e["f"])) for e in entries.values()}
    for dirpath, _, files in os.walk(OUT):
        for name in files:
            p = os.path.normpath(os.path.join(dirpath, name))
            if name.endswith(".mp3") and p not in keep:
                os.remove(p)

    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump({"version": 1, "lines": entries, "templates": templates}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(entries)} clips, {len(templates)} templates -> {manifest_path}")


if __name__ == "__main__":
    main()
