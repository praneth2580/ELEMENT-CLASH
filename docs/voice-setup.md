# Setting up the voice recorder on a new device

The character voiceovers are recorded with Kokoro, a neural text-to-speech model. The recorder needs two things that are **not in git**, because they're large and only used on a developer's machine:

| Not in git | What it is | Size |
| --- | --- | --- |
| `tools/voice/.venv/` | The recorder's Python environment | about 40 MB |
| `tools/voice/models/` | The Kokoro model and its voice set | about 183 MB |

The finished clips in `public/voice/` **are** in git, so the game plays its voices without any of this. You only need the recorder to change a line of dialogue, add a character, or recast a voice.

## Quick setup

You need **Python 3.10 or newer** (3.12 was used).

**Windows (PowerShell):**

```powershell
powershell -ExecutionPolicy Bypass -File tools\voice\setup.ps1
```

**macOS, Linux, or Git Bash on Windows:**

```bash
bash tools/voice/setup.sh
```

The script does four things:

1. Creates `tools/voice/.venv`.
2. Installs the pinned packages from [`tools/voice/requirements.txt`](../tools/voice/requirements.txt).
3. Downloads the two model files and checks each one's SHA-256 checksum.
4. Confirms everything loads. It ends with `Voice recorder ready.`

It's safe to run again: it skips anything already in place.

## What it downloads

From the [kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1), into `tools/voice/models/`:

| File | Size | SHA-256 |
| --- | --- | --- |
| `kokoro-v1.0.fp16.onnx` | 156 MB | `f3a290d384fbb27966d462905c71a46cef9e5fd00516b40df32a0b4afe77ac96` |
| `voices-v1.0.bin` | 27 MB | `bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d` |

Licences: the model is [Apache 2.0](https://huggingface.co/hexgrad/Kokoro-82M) and the kokoro-onnx package is MIT. Only the finished MP3 clips ship with the game.

## Setting it up by hand

Use this if the script can't run. Replace `.venv/Scripts/python` with `.venv/bin/python` on macOS and Linux.

```bash
cd tools/voice
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt
mkdir models
curl -L -o models/kokoro-v1.0.fp16.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.fp16.onnx
curl -L -o models/voices-v1.0.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/voices-v1.0.bin
```

Then compare each file's checksum with the table above:
- **macOS or Linux:** `sha256sum`, or `shasum -a 256`.
- **Windows:** `Get-FileHash <file> -Algorithm SHA256`.

## Re-recording voices

Run these from the repo root after changing dialogue or casting. The casting lives in [`tools/voice/render.py`](../tools/voice/render.py), and the commands are explained in [`tools/voice/README.md`](../tools/voice/README.md).

```bash
npx jest --config tools/voice/jest.config.js                  # export every spoken line
tools/voice/.venv/Scripts/python -I tools/voice/render.py      # record them (about 6 minutes)
```

Commit the changed files in `public/voice/`.

## Troubleshooting

- **`python` not found (Windows):** install Python from python.org and tick **Add python.exe to PATH**. Or run the script with the full path to `python.exe`.
- **Checksum mismatch:** the download was cut short, or the release changed. Delete the file in `tools/voice/models/` and run the script again. If it still fails, check the release page for a new file.
- **Lots of `onnxruntime` warnings while recording:** these are harmless. `render.py` silences most of them.
