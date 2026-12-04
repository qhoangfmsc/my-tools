#!/usr/bin/env bash
# Chuẩn bị môi trường trên macOS. Chạy lại nhiều lần vẫn an toàn.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"

command -v brew >/dev/null || { echo "Cần cài Homebrew: https://brew.sh"; exit 1; }
command -v whisper-server >/dev/null || brew install whisper-cpp
command -v ffmpeg >/dev/null || brew install ffmpeg
command -v claude >/dev/null || echo "CẢNH BÁO: chưa có Claude Code CLI. Cài rồi chạy 'claude auth login'."

MODELS="$ROOT/resources/whisper/models"
mkdir -p "$MODELS"
fetch() { [ -s "$MODELS/$1" ] || { echo "Tải $1"; curl -fL -o "$MODELS/$1.part" "$2" && mv "$MODELS/$1.part" "$MODELS/$1"; }; }
HF=https://huggingface.co/ggerganov/whisper.cpp/resolve/main
fetch ggml-small.bin "$HF/ggml-small.bin"
fetch ggml-large-v3-turbo-q5_0.bin "$HF/ggml-large-v3-turbo-q5_0.bin"
fetch silero_vad.onnx https://github.com/snakers4/silero-vad/raw/v5.1.2/src/silero_vad/data/silero_vad.onnx

[ -d node_modules ] || npm install
npx prisma generate
npm run db:migrate
echo "Xong. Chạy: npm run app   (hoặc npm run dev)"
