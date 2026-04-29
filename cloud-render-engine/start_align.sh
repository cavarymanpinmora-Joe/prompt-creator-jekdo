#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

export ALIGN_MODEL_ID="${ALIGN_MODEL_ID:-airesearch/wav2vec2-large-xlsr-53-th}"
export ALIGN_SAMPLE_RATE="${ALIGN_SAMPLE_RATE:-16000}"
export PORT="${PORT:-8765}"

python3 -m uvicorn align_server:app --host 0.0.0.0 --port "$PORT"
