# Recorded voices

Every line a character says is recorded once with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M)
(Apache 2.0), a neural text-to-speech model. The recordings ship as MP3 clips in `public/voice/`, and
the game plays them in "Spoken" voice mode (`src/audio/voice/recorded.js`). Golems are machines, so
they keep the synthesised voice; beasts make noises.

The casting lives in `render.py` (`CAST`): each character gets a blend of Kokoro voices, a speaking
speed and a pitch shift, chosen to fit their personality.

## Setup (once per machine)

`.venv/` and `models/` are git-ignored, so set them up with:

```sh
powershell -ExecutionPolicy Bypass -File tools\voice\setup.ps1    # Windows
bash tools/voice/setup.sh                                         # macOS / Linux / Git Bash
```

This installs the pinned packages from `requirements.txt` and downloads the model files with checksums.
Manual steps and troubleshooting are in [docs/voice-setup.md](../../docs/voice-setup.md).

## After changing lines or casting

From the repo root (on macOS/Linux use `.venv/bin/python` instead of `.venv/Scripts/python`):

```sh
npx jest --config tools/voice/jest.config.js                 # export every line to tools/voice/lines.json
tools/voice/.venv/Scripts/python -I tools/voice/render.py     # record (about 6 minutes for all lines)
tools/voice/.venv/Scripts/python -I tools/voice/render.py --report   # measured pitch and speed per voice
tools/voice/.venv/Scripts/python -I tools/voice/render.py --only pip,nyx   # re-record some voices
```

Lines that use the player's name are recorded without it (`Then the tide goes with you, {name}.` →
`Then the tide goes with you.`).
