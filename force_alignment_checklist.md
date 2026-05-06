# Force Alignment Checklist

## Completed

- [x] Confirmed working branch: `feature/force-alignment`
- [x] Confirmed clean worktree before implementation
- [x] Added persisted settings:
  - `subtitleProvider`: `whisper` or `force-align`
  - `alignmentServerUrl`
- [x] Added Settings UI controls:
  - Subtitle Provider selector
  - Alignment Server URL input
- [x] Added frontend Force Alignment API client:
  - Calls `POST /api/align`
  - Sends `audio`, `script`, and `language`
  - Applies 60-second timeout per scene
  - Cleans and validates returned subtitles
- [x] Updated subtitle generation flow:
  - Uses Force Alignment when selected
  - Falls back to existing Whisper path on error
  - Keeps existing Whisper behavior as default
- [x] Added cloud alignment server files:
  - `cloud-render-engine/align_server.py`
  - `cloud-render-engine/requirements-align.txt`
  - `cloud-render-engine/start_align.sh`
- [x] Ran frontend TypeScript check: `npx.cmd tsc --noEmit`

## Needs Server/Test Environment

- [ ] Install Python dependencies on Cloud Render Server:
  - `pip install -r requirements-align.txt`
- [ ] Start alignment server:
  - `./start_align.sh`
- [ ] Test health endpoint:
  - `curl http://localhost:8765/health`
- [ ] Test alignment endpoint with a real TTS WAV:
  - `curl -X POST http://localhost:8765/api/align -F "audio=@test.wav" -F "script=..."`
- [ ] Compare Force Alignment output against Whisper timing
- [ ] Test browser flow with Settings -> Subtitle Provider -> Force Alignment
- [ ] Test fallback by stopping alignment server and generating subtitles again

## Current Verification Notes

- `npm.cmd run build` compiled successfully, then failed during the TypeScript worker phase with `spawn EPERM` in this Windows/sandbox environment.
- Direct TypeScript check passed with `npx.cmd tsc --noEmit`.
- Python is not available in local PATH, so `python -m py_compile cloud-render-engine/align_server.py` could not be run locally.
