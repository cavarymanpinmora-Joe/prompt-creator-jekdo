#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

export ALIGN_MODEL_ID="${ALIGN_MODEL_ID:-airesearch/wav2vec2-large-xlsr-53-th}"
export ALIGN_SAMPLE_RATE="${ALIGN_SAMPLE_RATE:-16000}"
export ALIGN_SUBTITLE_OFFSET="${ALIGN_SUBTITLE_OFFSET:--0.20}"
export PORT="${PORT:-8765}"

PYTHON_BIN="python3"
if [ -x ".venv/bin/python3" ]; then
  PYTHON_BIN=".venv/bin/python3"
fi

exec "$PYTHON_BIN" -m uvicorn align_server:app --host 0.0.0.0 --port "$PORT"
