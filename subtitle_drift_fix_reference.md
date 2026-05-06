# 📋 Subtitle Drift Fix — แนวทางแก้ไขสำหรับอนาคต

> **สถานะ:** ยังไม่ต้องแก้ — ระบบปัจจุบันทำงานได้ดี (25 นาที drift น้อย)
> **บันทึกไว้เผื่อ:** คลิปยาว 40+ นาที หรือ scene ที่ drift หนัก
> **วันที่บันทึก:** 2026-04-29

---

## 📁 ตำแหน่งโค้ดที่เกี่ยวข้อง

| ไฟล์ | ฟังก์ชัน | หน้าที่ |
|------|---------|---------|
| `studio-web/src/lib/api.ts` | `splitAudioAtSilence()` L1495 | ตัด audio เป็น chunk ≤8s ที่จุดเงียบ |
| `studio-web/src/lib/api.ts` | `transcribeAudio()` L1854 | ส่ง chunk ไป Whisper + รวม segments |
| `studio-web/src/lib/api.ts` | `alignScriptWithWords()` L1974 | Char-level alignment (ใช้ word timing) |
| `studio-web/src/lib/api.ts` | `alignSegmentProportional()` L2133 | Segment-proportional alignment |
| `studio-web/src/lib/api.ts` | `generateSubtitlesWithFallback()` L2422 | เลือก method ที่ดีที่สุด |
| `studio-web/src/lib/api.ts` | `_assessSubtitleTimingQuality()` L2371 | ประเมินคุณภาพ subtitle |
| `studio-web/src/app/studio/export/page.tsx` | `handleGenerateSubtitles()` L310 | UI flow สร้าง subtitle per-scene |

---

## 🔧 แนวทาง 1: Post-Processing (ง่าย, ผลเร็ว)

### 1A. Max Duration Clamp ⭐⭐⭐

**ปัญหา:** Whisper ให้ end time ยาวเกินจริง → subtitle อาจยาว 5-8 วินาที

**วิธีแก้:** จำกัด duration สูงสุดของแต่ละ subtitle

```typescript
// ใส่หลังสร้าง subtitles ใน alignScriptWithWords() (หลัง L2039)
// และ alignSegmentProportional() (หลัง L2218)

const MAX_SUBTITLE_DURATION = 3.0; // วินาที

for (const sub of subtitles) {
    if (sub.end - sub.start > MAX_SUBTITLE_DURATION) {
        sub.end = sub.start + MAX_SUBTITLE_DURATION;
    }
}
```

**ตำแหน่งที่ต้องแก้:**
- `alignScriptWithWords()` — หลัง L2039 (หลัง push subtitle)
- `alignSegmentProportional()` — หลัง L2218 (หลัง push subtitle)

**ผลที่ได้:** ลด drift ~40-50%

---

### 1B. End Time Correction (ใช้ Next Start แทน End) ⭐⭐⭐

**ปัญหา:** `alignScriptWithWords()` L2037 ใช้ `words[endWordIdx].end` ตรงจาก Whisper

**วิธีแก้:** ใช้ start ของ word ถัดไปแทน end (ถ้ามี)

```typescript
// แก้ L2034-2038 ใน alignScriptWithWords()

const whisperEnd = words[endWordIdx].end;
const nextStart = (endWordIdx + 1 < words.length) 
    ? words[endWordIdx + 1].start 
    : whisperEnd;

// ใช้ค่าที่น้อยกว่า = ตัด tail ที่ยาวเกิน
const correctedEnd = Math.min(whisperEnd, nextStart);

subtitles.push({
    text: phrase,
    start: words[startWordIdx].start,
    end: correctedEnd,
});
```

**ตำแหน่งที่ต้องแก้:**
- `alignScriptWithWords()` L2034-2038

**ผลที่ได้:** ลด drift ~30-40%

---

### 1C. ขยาย Gap Fill Threshold ⭐⭐

**ปัญหา:** L2043 fill gap ก็ต่อเมื่อ gap < 0.5s → gap 0.6s ขึ้นไปไม่ถูก fill

**วิธีแก้:** ขยาย threshold

```typescript
// แก้ L2043 ใน alignScriptWithWords()
// เดิม:
if (subtitles[i].start - subtitles[i - 1].end < 0.5) {

// ใหม่:
if (subtitles[i].start - subtitles[i - 1].end < 1.5) {
```

**ตำแหน่งที่ต้องแก้:**
- `alignScriptWithWords()` L2043
- `alignSegmentProportional()` L2228 (ปัจจุบัน threshold = 0.3)

**ผลที่ได้:** ลด gap-induced drift ~15-20%

---

### 1D. Proportional End Correction ⭐⭐

**ปัญหา:** end จาก Whisper ไม่แม่น → ใช้การคำนวณจากจำนวนตัวอักษรแทน

**วิธีแก้:** คำนวณ duration จากความยาวข้อความ

```typescript
// ค่าเฉลี่ยภาษาไทย: ~15-20 ตัวอักษร/วินาที (TTS speed)
const AVG_CHARS_PER_SEC = 16;

for (const sub of subtitles) {
    const charCount = sub.text.replace(/\s/g, '').length;
    const estimatedDuration = charCount / AVG_CHARS_PER_SEC;
    const maxEnd = sub.start + Math.max(0.5, estimatedDuration * 1.2); // +20% buffer
    
    // ใช้ค่าที่น้อยกว่าระหว่าง Whisper end กับ estimated end
    sub.end = Math.min(sub.end, maxEnd);
}
```

**ตำแหน่งที่ต้องแก้:** เพิ่มเป็น post-processing step ใน `generateSubtitlesWithFallback()`

**ผลที่ได้:** ลด drift ~25-30%

---

## 🔧 แนวทาง 2: Chunking Pipeline (ซับซ้อนกว่า, แก้ที่ต้นเหตุ)

### 2A. Overlap Window ⭐⭐⭐

**ปัญหา:** chunk ตัดแบบ non-overlap → ขาดการเชื่อมต่อระหว่าง chunk

**วิธีแก้:** เพิ่ม overlap 1-2 วินาทีระหว่าง chunk

```typescript
// แก้ splitAudioAtSilence() — เพิ่ม overlap

const OVERLAP_SEC = 1.5;

// เมื่อสร้าง chunk ให้ขยาย startSec ย้อนกลับ overlap
for (let i = 1; i < cutPoints.length - 1; i++) {
    const startSec = Math.max(0, cutPoints[i] - OVERLAP_SEC);
    const endSec = cutPoints[i + 1];
    // ... สร้าง chunk จาก startSec → endSec
    // เก็บ overlapOffset ไว้ใช้ตอน merge
}

// ตอน merge ใน transcribeAudio():
// - ตัดส่วน overlap ออกจาก segments ของ chunk ถัดไป
// - ใช้ timing จาก chunk แรก (ซึ่งมี context ก่อนหน้า)
```

**ข้อควรระวัง:**
- เพิ่ม API calls ~15-25%
- ต้องทำ de-duplication ส่วนที่ overlap (ภาษาไทยยาก)
- เพิ่ม rate limit risk

**ตำแหน่งที่ต้องแก้:**
- `splitAudioAtSilence()` L1495
- `transcribeAudio()` L1893 (loop ที่รวม segments)

**ผลที่ได้:** ลด drift ~30-40%

---

### 2B. Sliding Offset Correction ⭐⭐

**ปัญหา:** error จาก chunk ก่อนไม่ได้ถูกชดเชยใน chunk ถัดไป

**วิธีแก้:** คำนวณ error แล้วชดเชย

```typescript
// แก้ใน transcribeAudio() — หลัง merge แต่ละ chunk

let cumulativeError = 0;

for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const segments = await _callWhisperApi(chunk.blob, ...);
    
    // Adjust timestamps
    for (const seg of segments) {
        seg.start = +(seg.start + chunk.offsetSec - cumulativeError).toFixed(3);
        seg.end = +(seg.end + chunk.offsetSec - cumulativeError).toFixed(3);
    }
    
    // คำนวณ error: Whisper คิดว่า chunk จบตรงไหน vs จบจริงตรงไหน
    if (segments.length > 0) {
        const whisperEnd = segments[segments.length - 1].end;
        const expectedEnd = chunk.offsetSec + chunk.durationSec;
        const error = whisperEnd - expectedEnd;
        cumulativeError += error * 0.5; // ชดเชย 50% ของ error
    }
}
```

**ข้อควรระวัง:**
- ต้อง tune ค่า correction factor (0.5) ให้เหมาะ
- over-correction อาจทำให้แย่กว่าเดิม

**ตำแหน่งที่ต้องแก้:**
- `transcribeAudio()` L1893-1951

**ผลที่ได้:** ลด drift ~20-30%

---

### 2C. Periodic Re-sync ⭐⭐

**ปัญหา:** drift สะสมเมื่อมีหลาย chunk

**วิธีแก้:** ทุก 3-4 chunk ให้ re-align กับ timeline

```typescript
// หลัง merge ทุก 3 chunks:
const RESYNC_EVERY = 3;

if ((i + 1) % RESYNC_EVERY === 0 && allSegments.length > 0) {
    // หา expected position จาก audio duration ที่ผ่านมา
    const expectedTime = chunks.slice(0, i + 1)
        .reduce((sum, c) => sum + c.durationSec, 0);
    const actualTime = allSegments[allSegments.length - 1].end;
    
    const drift = actualTime - expectedTime;
    if (Math.abs(drift) > 0.3) {
        // Shift segments ที่เหลือ
        // ...apply correction to subsequent chunks
    }
}
```

**ตำแหน่งที่ต้องแก้:**
- `transcribeAudio()` — เพิ่มหลัง chunk loop

**ผลที่ได้:** ลด drift ~15-20%

---

### 2D. Anchor Word Lock ⭐

**ปัญหา:** ไม่มีจุดยึดที่แน่นอนใน timeline

**วิธีแก้:** หาคำสำคัญใน script แล้วล็อก timing

```typescript
// หลัง Whisper transcribe:
// 1. หา keywords ที่ตรงกันระหว่าง script และ Whisper
// 2. ล็อก timing ของ keywords เหล่านั้น
// 3. Interpolate timing ระหว่าง anchors

// ⚠️ ยากมากกับภาษาไทย (ไม่มีเว้นวรรค)
// แนะนำใช้ตัวเลข, ชื่อเฉพาะ, คำทับศัพท์ เป็น anchor
```

**ข้อควรระวัง:** ภาษาไทยหา anchor ยาก — ได้ผลน้อยกว่าภาษาอังกฤษมาก

**ผลที่ได้:** ลด drift ~10-15%

---

## 🎯 แนวทาง 3: Force Alignment (ระดับโปร)

### Force Alignment คืออะไร?

Force Alignment คือการ **บังคับจับคู่** ข้อความ (transcript) กับเสียง (audio) ในระดับ **phoneme/คำ** โดยใช้ acoustic model

```
┌─────────────────────────────────────────────────────┐
│                  วิธีทำงาน                           │
│                                                     │
│  Input:  Audio + Text (ที่รู้อยู่แล้วว่าพูดอะไร)      │
│                                                     │
│  ขั้นตอน:                                            │
│  1. แปลง text → phoneme sequence                    │
│     "สวัสดี" → /s a w a t d iː/                     │
│                                                     │
│  2. แปลง audio → acoustic features                  │
│     Audio → mel spectrogram / MFCC                  │
│                                                     │
│  3. ใช้ Viterbi algorithm หรือ CTC alignment         │
│     จับคู่ phoneme กับ audio frame ทีละ frame        │
│     (10ms ต่อ frame = ความแม่น ±10ms)               │
│                                                     │
│  4. Output: timing ระดับคำ/phoneme ที่แม่นยำมาก       │
│     "สวัสดี" → 0.210s - 0.680s                      │
│     "ครับ"   → 0.690s - 0.920s                      │
└─────────────────────────────────────────────────────┘
```

### เปรียบเทียบ Whisper vs Force Alignment

| ด้าน | Whisper | Force Alignment |
|------|---------|-----------------|
| **Input** | Audio เท่านั้น (ถอดเสียง+จับเวลา) | Audio + Text ที่รู้แล้ว |
| **ความแม่นยำ timing** | ±200-500ms (segment level) | **±10-30ms (phoneme level)** |
| **end time** | ❌ overestimate บ่อย | ✅ แม่นยำมาก |
| **drift สะสม** | ❌ มี | ✅ แทบไม่มี |
| **ภาษาไทย** | ดี (transcription) แต่ timing เพี้ยน | ⚠️ ต้องมี Thai phoneme model |
| **ต้องการ text ล่วงหน้า?** | ❌ ไม่ต้อง | ✅ ต้องมี script |
| **ทำงานที่ไหน** | API (cloud) | ส่วนใหญ่ต้อง run local/server |

### ทำไม Force Alignment แม่นกว่า?

```
Whisper:
  "ฟังเสียง → เดาว่าพูดอะไร → ประมาณเวลา"
  ↳ ต้องทำ 2 งานพร้อมกัน (transcribe + timing) → timing ไม่ precise

Force Alignment:
  "รู้อยู่แล้วว่าพูดอะไร → หาว่าพูดตรงไหนในเสียง"
  ↳ ทำแค่ 1 งาน (timing) → แม่นมาก
```

> **เหมือนการหาคำในหนังสือ:**
> - Whisper = อ่านหนังสือทั้งเล่มแล้วจดว่าเจอคำนี้หน้าไหน (ประมาณ)
> - Force Alignment = รู้อยู่แล้วว่าหาคำอะไร → หาตำแหน่งเป๊ะๆ

### เครื่องมือ Force Alignment ที่ใช้ได้

| เครื่องมือ | ภาษาไทย | วิธีใช้ | ความยาก |
|-----------|---------|--------|---------|
| **WhisperX** | ✅ รองรับ | Python library, ใช้ Whisper + wav2vec2 alignment | ⭐⭐ ปานกลาง |
| **MFA (Montreal Forced Aligner)** | ⚠️ ต้อง train model | CLI tool, ต้องมี phoneme dictionary | ⭐⭐⭐ ยาก |
| **wav2vec2-based** | ✅ มี pretrained Thai | Python, ใช้ HuggingFace model | ⭐⭐ ปานกลาง |
| **Gentle** | ❌ ไม่รองรับไทย | Docker-based | ไม่เหมาะ |

### WhisperX — ตัวเลือกที่เหมาะที่สุด

```
Pipeline แนะนำ:
  1. ใช้ Whisper ถอดเสียง (transcription) — เหมือนเดิม
  2. ใช้ wav2vec2 alignment จับ timing — แม่นกว่า Whisper timing มาก
  3. ได้ word-level timing ±20ms
```

```python
# ตัวอย่าง WhisperX (Python)
import whisperx

model = whisperx.load_model("large-v3", device="cuda")
audio = whisperx.load_audio("scene.wav")

# Step 1: Transcribe
result = model.transcribe(audio, language="th")

# Step 2: Align (Force Alignment) — จุดสำคัญ!
align_model, metadata = whisperx.load_align_model(
    language_code="th", device="cuda"
)
result = whisperx.align(
    result["segments"], align_model, metadata, audio, device="cuda"
)

# result["word_segments"] → timing ระดับคำที่แม่นยำมาก
# [{"word": "สวัสดี", "start": 0.21, "end": 0.68}, ...]
```

### จะ integrate กับระบบเราได้ไหม?

| ด้าน | สถานะ | รายละเอียด |
|------|-------|-----------|
| **ระบบเราเป็น web app** | ⚠️ ต้องมี backend | Force Alignment ต้อง run Python server |
| **มี script อยู่แล้ว** | ✅ พร้อม | เรามี `chunk.text` ครบทุก scene |
| **มี audio อยู่แล้ว** | ✅ พร้อม | เรามี `chunk.audioBlob` ครบ |
| **ต้อง setup server** | ⚠️ เพิ่มงาน | ต้อง deploy Python API (FastAPI/Flask) |
| **ค่าใช้จ่าย** | ✅ ฟรี | run บน server เอง ไม่ต้องจ่าย API |
| **Thai model** | ⚠️ ต้อง test | wav2vec2 มี Thai model แต่ต้อง test คุณภาพ |

### ถ้าจะทำ — Architecture ที่แนะนำ

```
┌──────────────┐     ┌──────────────────────┐
│  Studio Web  │     │  Alignment Server    │
│  (Frontend)  │────>│  (Python FastAPI)    │
│              │     │                      │
│  ส่ง:         │     │  - WhisperX          │
│  - audio blob│     │  - wav2vec2 Thai     │
│  - script    │     │  - Return word timing│
│              │<────│                      │
│  รับ:         │     └──────────────────────┘
│  - word timing│     
│  (±20ms)     │     ใช้ Cloud Render Server
│              │     ที่มีอยู่แล้วก็ได้
└──────────────┘     
```

### Force Alignment: สรุป

| คำถาม | คำตอบ |
|-------|-------|
| **ทำให้เสถียรขึ้นไหม?** | ✅ **ใช่ มาก** — timing แม่น ±20ms แทน ±200-500ms |
| **ลด drift ได้เท่าไร?** | **~90-95%** — แทบไม่มี drift เลย |
| **คุ้มค่าตอนนี้ไหม?** | ❌ **ยังไม่คุ้ม** — ระบบปัจจุบันดีพออยู่แล้ว |
| **เหมาะเมื่อไร?** | เมื่อต้องการ subtitle "ระดับ Netflix" หรือคลิปยาว 1+ ชั่วโมง |
| **ข้อเสียหลัก?** | ต้อง setup Python server + test Thai model |

---

## 📊 Priority Matrix — เลือกแนวทางตามระดับปัญหา

| ระดับปัญหา | อาการ | แนวทางที่แนะนำ |
|-----------|-------|---------------|
| 🟢 **ไม่มี/น้อยมาก** | 25 นาที drift นิดหน่อย | ❌ ไม่ต้องแก้ (ปัจจุบัน) |
| 🟡 **ปานกลาง** | บาง scene drift 1-2 วินาที | ✅ แนวทาง 1A + 1B (Clamp + End Correction) |
| 🟠 **ค่อนข้างหนัก** | หลาย scene drift, คลิปยาว 40+ นาที | ✅ แนวทาง 1 ทั้งหมด + 2B (Sliding Offset) |
| 🔴 **หนักมาก** | subtitle เพี้ยนทั้งคลิป | ✅ แนวทาง 1 + 2 ทั้งหมด |
| 🟣 **ต้องการ Netflix-level** | ต้องแม่นระดับ ±30ms | ✅ Force Alignment (WhisperX) |

---

## 📝 Checklist เมื่อถึงเวลาต้องแก้

- [ ] ทำ 1A: Max Duration Clamp (3.0s)
- [ ] ทำ 1B: End Time Correction (ใช้ next start)
- [ ] ทำ 1C: ขยาย Gap Fill Threshold (0.5 → 1.5s)
- [ ] ทดสอบผล → ถ้ายังไม่พอ:
- [ ] ทำ 1D: Proportional End Correction
- [ ] ทำ 2B: Sliding Offset Correction
- [ ] ทดสอบผล → ถ้ายังไม่พอ:
- [ ] ทำ 2A: Overlap Window
- [ ] ทำ 2C: Periodic Re-sync
- [ ] ถ้าต้องการระดับโปร:
- [ ] Setup WhisperX Python server
- [ ] Integrate Force Alignment API
