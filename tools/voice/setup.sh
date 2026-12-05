#!/usr/bin/env bash
# Sets up the voice recorder on a new machine (macOS, Linux, or Git Bash on Windows):
# a Python virtual environment with the pinned packages, and the Kokoro model files,
# checked against their SHA-256. Safe to run again: it skips what's already there.
#
#   bash tools/voice/setup.sh
set -euo pipefail
cd "$(dirname "$0")"

RELEASE="https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1"
MODEL="kokoro-v1.0.fp16.onnx"
MODEL_SHA="f3a290d384fbb27966d462905c71a46cef9e5fd00516b40df32a0b4afe77ac96"
VOICES="voices-v1.0.bin"
VOICES_SHA="bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d"

PY=$(command -v python3 || command -v python || true)
[ -n "$PY" ] || { echo "Python 3.10+ is needed (3.12 was used)."; exit 1; }

if [ ! -d .venv ]; then
  echo "Creating .venv with $("$PY" --version)…"
  "$PY" -m venv .venv
fi
VPY=.venv/bin/python
[ -x "$VPY" ] || VPY=.venv/Scripts/python   # Git Bash on Windows
"$VPY" -m pip install --quiet --upgrade pip
"$VPY" -m pip install --quiet -r requirements.txt
echo "Packages installed."

sha256() { if command -v sha256sum >/dev/null; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi; }

fetch() { # file, expected sha
  local file="models/$1" want="$2"
  mkdir -p models
  if [ -f "$file" ] && [ "$(sha256 "$file")" = "$want" ]; then echo "$1 already downloaded."; return; fi
  echo "Downloading $1…"
  curl -L --fail --progress-bar -o "$file.part" "$RELEASE/$1"
  local got; got=$(sha256 "$file.part")
  if [ "$got" != "$want" ]; then rm -f "$file.part"; echo "Checksum mismatch for $1 (got $got)."; exit 1; fi
  mv "$file.part" "$file"
  echo "$1 verified."
}
fetch "$MODEL" "$MODEL_SHA"     # 156 MB
fetch "$VOICES" "$VOICES_SHA"   # 27 MB

"$VPY" -I -c "import kokoro_onnx, soundfile; assert 'MP3' in soundfile.available_formats(); print('Voice recorder ready.')"
