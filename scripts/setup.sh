#!/usr/bin/env bash
# Prepares the environment on macOS. Safe to run repeatedly.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"

command -v brew >/dev/null || { echo "Homebrew is required: https://brew.sh"; exit 1; }
command -v whisper-server >/dev/null || brew install whisper-cpp
command -v ffmpeg >/dev/null || brew install ffmpeg
command -v claude >/dev/null || echo "WARNING: Claude Code CLI is missing. Install it then run 'claude auth login'."

MODELS="$ROOT/resources/whisper/models"
mkdir -p "$MODELS"
fetch() { [ -s "$MODELS/$1" ] || { echo "Downloading $1"; curl -fL -o "$MODELS/$1.part" "$2" && mv "$MODELS/$1.part" "$MODELS/$1"; }; }
HF=https://huggingface.co/ggerganov/whisper.cpp/resolve/main
fetch ggml-small.bin "$HF/ggml-small.bin"
fetch silero_vad.onnx https://github.com/snakers4/silero-vad/raw/v5.1.2/src/silero_vad/data/silero_vad.onnx

[ -d node_modules ] || npm install
npx prisma generate
npm run db:migrate
echo "Done. Run: npm run app   (or npm run dev)"
