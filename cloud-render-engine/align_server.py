import os
import re
import tempfile
import time
from typing import List, Optional

import torch
import torchaudio
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import AutoModelForCTC, AutoProcessor


MODEL_ID = os.getenv("ALIGN_MODEL_ID", "airesearch/wav2vec2-large-xlsr-53-th")
TARGET_SAMPLE_RATE = int(os.getenv("ALIGN_SAMPLE_RATE", "16000"))

app = FastAPI(title="Force Alignment API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

processor: Optional[AutoProcessor] = None
model: Optional[AutoModelForCTC] = None


class TimedWord(BaseModel):
    word: str
    start: float
    end: float


class TimedSegment(BaseModel):
    text: str
    start: float
    end: float


class AlignResponse(BaseModel):
    words: List[TimedWord]
    segments: List[TimedSegment]
    duration: float
    method: str
    elapsed: float


def get_model():
    global processor, model
    if processor is None or model is None:
        processor = AutoProcessor.from_pretrained(MODEL_ID)
        model = AutoModelForCTC.from_pretrained(MODEL_ID)
        model.eval()
    return processor, model


def clean_script(script: str) -> str:
    script = re.sub(r"\[[^\]]+\]", " ", script)
    script = re.sub(r"\s+", " ", script)
    return script.strip()


def split_phrases(script: str, max_chars: int = 46) -> List[str]:
    parts = [p.strip() for p in re.split(r"[\n\r]+|(?<=[.!?\u2026])\s+|[,;]\s*", script) if p.strip()]
    phrases: List[str] = []
    for part in parts:
        current = ""
        for token in part.split():
            candidate = f"{current} {token}".strip()
            if current and len(candidate.replace(" ", "")) > max_chars:
                phrases.append(current)
                current = token
            else:
                current = candidate
        if current:
            phrases.append(current)
    return phrases or ([script] if script else [])


def load_audio(path: str):
    waveform, sample_rate = torchaudio.load(path)
    if waveform.shape[0] > 1:
        waveform = waveform.mean(dim=0, keepdim=True)
    if sample_rate != TARGET_SAMPLE_RATE:
        waveform = torchaudio.functional.resample(waveform, sample_rate, TARGET_SAMPLE_RATE)
    duration = waveform.shape[-1] / TARGET_SAMPLE_RATE
    return waveform.squeeze(0), duration


def proportional_segments(script: str, duration: float) -> List[TimedSegment]:
    phrases = split_phrases(script)
    total_chars = sum(max(1, len(p.replace(" ", ""))) for p in phrases) or 1
    cursor = 0.0
    segments: List[TimedSegment] = []
    for index, phrase in enumerate(phrases):
        weight = max(1, len(phrase.replace(" ", ""))) / total_chars
        end = duration if index == len(phrases) - 1 else min(duration, cursor + duration * weight)
        segments.append(TimedSegment(text=phrase, start=round(cursor, 3), end=round(max(cursor + 0.25, end), 3)))
        cursor = end
    return segments


def segment_to_words(segments: List[TimedSegment]) -> List[TimedWord]:
    words: List[TimedWord] = []
    for segment in segments:
        tokens = [t for t in segment.text.split() if t]
        if not tokens:
            continue
        span = max(0.01, segment.end - segment.start)
        for index, token in enumerate(tokens):
            start = segment.start + span * index / len(tokens)
            end = segment.start + span * (index + 1) / len(tokens)
            words.append(TimedWord(word=token, start=round(start, 3), end=round(end, 3)))
    return words


def try_ctc_align(audio_path: str, script: str, duration: float) -> Optional[List[TimedWord]]:
    proc, ctc_model = get_model()
    tokenizer = getattr(proc, "tokenizer", None)
    if tokenizer is None:
        return None

    vocab = tokenizer.get_vocab()
    delimiter = getattr(tokenizer, "word_delimiter_token", "|") or "|"
    blank_id = getattr(tokenizer, "pad_token_id", 0) or 0

    transcript = clean_script(script).lower().replace(" ", delimiter)
    token_ids = [vocab[ch] for ch in transcript if ch in vocab and vocab[ch] != blank_id]
    if not token_ids:
        return None

    waveform, _ = load_audio(audio_path)
    with torch.inference_mode():
        inputs = proc(waveform.numpy(), sampling_rate=TARGET_SAMPLE_RATE, return_tensors="pt")
        logits = ctc_model(**inputs).logits
        emissions = torch.log_softmax(logits, dim=-1)

    try:
        aligned_tokens, _ = torchaudio.functional.forced_align(
            emissions,
            torch.tensor([token_ids], dtype=torch.long),
            blank=blank_id,
        )
    except Exception:
        return None

    frame_count = emissions.shape[1]
    seconds_per_frame = duration / max(1, frame_count)
    spans = []
    last_token = None
    span_start = 0
    for frame_index, token_id in enumerate(aligned_tokens[0].tolist()):
        if token_id == blank_id:
            continue
        if token_id != last_token:
            if last_token is not None:
                spans.append((last_token, span_start, frame_index))
            last_token = token_id
            span_start = frame_index
    if last_token is not None:
        spans.append((last_token, span_start, frame_count - 1))

    id_to_token = {v: k for k, v in vocab.items()}
    timed_chars = [
        (id_to_token.get(token_id, ""), start * seconds_per_frame, max(end + 1, start + 1) * seconds_per_frame)
        for token_id, start, end in spans
    ]

    words: List[TimedWord] = []
    current = ""
    start_time = None
    end_time = None
    for token, start, end in timed_chars:
        if token == delimiter:
            if current and start_time is not None and end_time is not None:
                words.append(TimedWord(word=current, start=round(start_time, 3), end=round(end_time, 3)))
            current = ""
            start_time = None
            end_time = None
            continue
        if start_time is None:
            start_time = start
        current += token
        end_time = end
    if current and start_time is not None and end_time is not None:
        words.append(TimedWord(word=current, start=round(start_time, 3), end=round(end_time, 3)))

    return words or None


def words_to_segments(script: str, words: List[TimedWord], duration: float) -> List[TimedSegment]:
    phrases = split_phrases(script)
    if not words:
        return proportional_segments(script, duration)

    total_chars = sum(max(1, len(p.replace(" ", ""))) for p in phrases) or 1
    total_words = len(words)
    cursor = 0
    segments: List[TimedSegment] = []
    for index, phrase in enumerate(phrases):
        weight = max(1, len(phrase.replace(" ", ""))) / total_chars
        count = total_words - cursor if index == len(phrases) - 1 else max(1, round(total_words * weight))
        slice_words = words[cursor : min(total_words, cursor + count)]
        cursor += count
        if not slice_words:
            continue
        segments.append(TimedSegment(text=phrase, start=slice_words[0].start, end=slice_words[-1].end))
    return segments or proportional_segments(script, duration)


@app.get("/health")
def health():
    return {"ok": True, "model": MODEL_ID}


@app.post("/api/align", response_model=AlignResponse)
async def align(audio: UploadFile = File(...), script: str = Form(...), language: str = Form("th")):
    started = time.time()
    cleaned = clean_script(script)
    if not cleaned:
        raise HTTPException(status_code=400, detail="script is empty")

    suffix = os.path.splitext(audio.filename or "")[1] or ".wav"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await audio.read())
        audio_path = tmp.name

    try:
        _, duration = load_audio(audio_path)
        words = try_ctc_align(audio_path, cleaned, duration)
        method = "ctc"
        if not words:
            segments = proportional_segments(cleaned, duration)
            words = segment_to_words(segments)
            method = "proportional_fallback"
        else:
            segments = words_to_segments(cleaned, words, duration)

        return AlignResponse(
            words=words,
            segments=segments,
            duration=round(duration, 3),
            method=method,
            elapsed=round(time.time() - started, 3),
        )
    finally:
        try:
            os.unlink(audio_path)
        except OSError:
            pass
