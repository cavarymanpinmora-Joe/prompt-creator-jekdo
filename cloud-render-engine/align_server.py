import os
import re
import tempfile
import time
from typing import List, Optional, Tuple

import torch
import torchaudio
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import AutoModelForCTC, AutoProcessor


MODEL_ID = os.getenv("ALIGN_MODEL_ID", "airesearch/wav2vec2-large-xlsr-53-th")
TARGET_SAMPLE_RATE = int(os.getenv("ALIGN_SAMPLE_RATE", "16000"))
SUBTITLE_OFFSET_SECONDS = float(os.getenv("ALIGN_SUBTITLE_OFFSET", "-0.20"))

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
    # Keep commas that are part of numbers like 1,000 or 1,100 inside the same phrase.
    parts = [
        p.strip()
        for p in re.split(r"[\n\r]+|(?<=[.!?\u2026])\s+|(?<!\d),(?!\d)\s*|;\s*", script)
        if p.strip()
    ]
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


def normalize_symbols(text: str, vocab: dict, delimiter: str) -> List[str]:
    normalized = clean_script(text).lower().replace(" ", delimiter)
    return [ch for ch in normalized if ch in vocab]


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


def apply_timing_offset(
    segments: List[TimedSegment],
    words: List[TimedWord],
    duration: float,
    offset: float = SUBTITLE_OFFSET_SECONDS,
) -> Tuple[List[TimedSegment], List[TimedWord]]:
    if abs(offset) < 0.001:
        return segments, words

    def shift(start: float, end: float) -> Tuple[float, float]:
        shifted_start = min(duration, max(0.0, start + offset))
        shifted_end = min(duration, max(shifted_start + 0.05, end + offset))
        return round(shifted_start, 3), round(shifted_end, 3)

    shifted_segments: List[TimedSegment] = []
    for segment in segments:
        start, end = shift(segment.start, segment.end)
        shifted_segments.append(TimedSegment(text=segment.text, start=start, end=end))

    shifted_words: List[TimedWord] = []
    for word in words:
        start, end = shift(word.start, word.end)
        shifted_words.append(TimedWord(word=word.word, start=start, end=end))

    return shifted_segments, shifted_words


def build_words_from_char_spans(script: str, char_spans: List[Tuple[str, float, float]], vocab: dict, delimiter: str) -> List[TimedWord]:
    words: List[TimedWord] = []
    tokens = [token for token in clean_script(script).split() if token.strip()]
    cursor = 0
    for token in tokens:
        symbol_count = len([ch for ch in normalize_symbols(token, vocab, delimiter) if ch != delimiter])
        if symbol_count <= 0:
            continue
        token_spans = char_spans[cursor : cursor + symbol_count]
        cursor += symbol_count
        if not token_spans:
            continue
        words.append(
            TimedWord(
                word=token,
                start=round(token_spans[0][1], 3),
                end=round(token_spans[-1][2], 3),
            )
        )
    return words


def char_spans_to_segments(script: str, char_spans: List[Tuple[str, float, float]], duration: float, vocab: dict, delimiter: str) -> List[TimedSegment]:
    phrases = split_phrases(script)
    if not char_spans or not phrases:
        return proportional_segments(script, duration)

    phrase_counts = [
        len([ch for ch in normalize_symbols(phrase, vocab, delimiter) if ch != delimiter])
        for phrase in phrases
    ]
    plain_counts = [max(1, len(phrase.replace(" ", ""))) for phrase in phrases]
    total_count = sum(phrase_counts)
    if total_count <= 0:
        return proportional_segments(script, duration)

    supported_plain_total = sum(
        plain_counts[index]
        for index, count in enumerate(phrase_counts)
        if count > 0
    )
    fallback_scale = (total_count / supported_plain_total) if supported_plain_total > 0 else 1.0
    effective_counts = [
        count if count > 0 else max(1.0, plain_counts[index] * fallback_scale)
        for index, count in enumerate(phrase_counts)
    ]
    effective_total = sum(effective_counts)
    if effective_total <= 0:
        return proportional_segments(script, duration)

    total_spans = len(char_spans)
    consumed = 0.0
    segments: List[TimedSegment] = []
    for index, phrase in enumerate(phrases):
        count = effective_counts[index]
        start_idx = min(total_spans - 1, int(consumed))
        if index == len(phrases) - 1:
            end_idx = total_spans - 1
        else:
            consumed += count
            end_idx = min(total_spans - 1, max(start_idx, int(consumed) - 1))

        segments.append(
            TimedSegment(
                text=phrase,
                start=round(char_spans[start_idx][1], 3),
                end=round(max(char_spans[start_idx][1] + 0.25, char_spans[end_idx][2]), 3),
            )
        )
        if index != len(phrases) - 1:
            consumed = max(consumed, end_idx + 1)

    return segments or proportional_segments(script, duration)


def try_ctc_align(audio_path: str, script: str, duration: float) -> Optional[Tuple[List[TimedWord], List[Tuple[str, float, float]]]]:
    proc, ctc_model = get_model()
    tokenizer = getattr(proc, "tokenizer", None)
    if tokenizer is None:
        return None

    vocab = tokenizer.get_vocab()
    delimiter = getattr(tokenizer, "word_delimiter_token", "|") or "|"
    blank_id = getattr(tokenizer, "pad_token_id", 0) or 0

    transcript_symbols = normalize_symbols(script, vocab, delimiter)
    token_ids = [vocab[ch] for ch in transcript_symbols if vocab[ch] != blank_id]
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
    char_spans = [item for item in timed_chars if item[0] and item[0] != delimiter]
    words = build_words_from_char_spans(script, char_spans, vocab, delimiter)
    return (words, char_spans) if char_spans else None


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
        aligned = try_ctc_align(audio_path, cleaned, duration)
        method = "ctc"
        if not aligned:
            segments = proportional_segments(cleaned, duration)
            words = segment_to_words(segments)
            method = "proportional_fallback"
        else:
            words, char_spans = aligned
            proc, _ = get_model()
            tokenizer = getattr(proc, "tokenizer", None)
            vocab = tokenizer.get_vocab() if tokenizer is not None else {}
            delimiter = getattr(tokenizer, "word_delimiter_token", "|") or "|"
            segments = char_spans_to_segments(cleaned, char_spans, duration, vocab, delimiter)
        segments, words = apply_timing_offset(segments, words, duration)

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
