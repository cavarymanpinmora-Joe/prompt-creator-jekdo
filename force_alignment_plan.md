# 📋 Force Alignment Implementation Plan

> **สถานะ:** 📝 Plan เท่านั้น — ยังไม่เริ่มทำ
> **วันที่สร้าง:** 2026-04-29
> **Branch:** `feature/force-alignment` (สร้างจาก main/current branch)
> **เป้าหมาย:** Subtitle timing แม่นยำ ~97-99% โดยไม่ต้องเช็คทุกครั้ง

---

## 💬 คำตอบคำถาม

### Q2: แบบไหนดีและเสถียรสุด แก้น้อยสุด?

**แนะนำ: ทาง 1 — เพิ่ม Alignment API บน Cloud Render Server**

เหตุผล:
- **แก้ frontend น้อยมาก** — เพิ่มแค่ 1 function ใหม่ใน `api.ts` + toggle ใน Settings
- **ไม่แก้ logic เดิมเลย** — Whisper flow ยังอยู่ครบ เพิ่ม path ใหม่ข้างๆ
- **Server แยกอิสระ** — ถ้า alignment server พัง ก็ fallback กลับ Whisper ได้ทันที
- **Test ง่าย** — test server แยก ไม่ต้องกลัวพัง production

### Q4: GPU L4 vs n2d-16?

> ⚠️ **ผลจากเช็คโค้ดจริง:** Render Engine (`engine.js` L972) ใช้ **CPU 100%**
> - Video encoding: `libx264` (CPU) — default `useGpu: false`
> - FFmpeg filters ทั้งหมด (scale, overlay, fade, subtitle burn): CPU
> - Audio processing: CPU
> - **ไม่ได้ใช้ GPU เลยในการ render**

| | GPU L4 | n2d-16 (CPU) |
|---|---|---|
| **Video Render (งานหลัก)** | ⭐⭐ ต้องแก้ engine ก่อน (useGpu: true) | ⭐⭐⭐⭐⭐ **ดีกว่า — 2x CPU cores = render เร็วขึ้นทันที** |
| **FFmpeg encoding** | ต้องเปิด h264_nvenc ถึงจะใช้ได้ | ✅ ใช้ได้เลย ไม่ต้องแก้โค้ด |
| **Force Alignment** | ⭐⭐⭐⭐⭐ เร็ว 5-10x | ⭐⭐⭐ ช้ากว่าแต่ทำได้ |
| **ราคา/ชม.** | ~$0.7-1.0/hr | ~$0.5-0.7/hr |
| **Alignment 25 นาที** | ~1-3 นาที | ~5-10 นาที |
| **Alignment 60 นาที** | ~3-7 นาที | ~15-25 นาที |
| **Render 25 นาที (ไม่รวม alignment)** | ~50 นาที (ถ้าไม่แก้ engine) | **~30-40 นาที (เร็วขึ้นจาก CPU)** |
| **ต้องแก้โค้ดเพิ่ม?** | ✅ ต้องแก้ engine + install NVIDIA driver | ❌ ไม่ต้องแก้อะไร |

> **แนะนำ: n2d-16** — เหมาะกว่าสำหรับตอนนี้ เพราะ:
> - Render engine ใช้ CPU 100% → **เพิ่ม CPU cores = render เร็วขึ้นทันที** ไม่ต้องแก้โค้ด
> - Force Alignment บน 16 cores = เร็วพอใช้ (~5-10 นาทีต่อคลิป 25 นาที)
> - ราคาถูกกว่า L4
>
> **L4 เหมาะเมื่อ:** อยากแก้ engine ให้ใช้ GPU encoding ด้วย (render เร็วขึ้น 3-5x)
> + alignment เร็วขึ้น — แต่ต้องแก้โค้ด engine + install NVIDIA driver
>
> **n2d-8 ปัจจุบัน** → ก็ทำ Force Alignment ได้ แค่ช้าหน่อย (~8-15 นาทีต่อคลิป 25 นาที)

### Q6: ใช้งานตัวเดิมระหว่างทำ

**ใช้ Toggle Switch:**
```
Settings → Subtitle Provider:
  ○ Whisper (Groq/OpenAI)  ← default, ตัวเดิม
  ○ Force Alignment         ← ตัวใหม่
```
- เลือก Whisper = ทำงานเหมือนเดิมทุกอย่าง
- เลือก Force Alignment = ใช้ server ใหม่
- **โค้ดเดิมไม่ถูกแก้แม้แต่บรรทัดเดียว** แค่เพิ่ม path ใหม่ข้างๆ

### Q7: สร้าง branch แยก?

**ใช่ แนะนำ:**
```bash
git checkout -b feature/force-alignment
```
- ทำทั้งหมดบน branch นี้
- test เสร็จ → merge กลับ
- ถ้ามีปัญหา → switch กลับ main ได้ทันที

---

## 🏗️ Architecture

### ภาพรวม

```
┌─────────────────────────────────────────────────────────┐
│                    Studio Web (Browser)                  │
│                                                         │
│  Settings: [Subtitle Provider: Whisper / ForceAlign]    │
│                                                         │
│  ┌─────────────────┐    ┌─────────────────────────┐     │
│  │  Whisper Path    │    │  Force Alignment Path   │     │
│  │  (เหมือนเดิม)    │    │  (ใหม่)                  │     │
│  │                  │    │                          │     │
│  │  audio           │    │  audio + script          │     │
│  │    ↓             │    │    ↓                     │     │
│  │  Groq/OpenAI API │    │  Cloud Server API        │     │
│  │    ↓             │    │    ↓                     │     │
│  │  segments        │    │  word-level timing       │     │
│  │    ↓             │    │    ↓                     │     │
│  │  alignment       │    │  สร้าง subtitle          │     │
│  │  (char/segment)  │    │  (ตรงจาก timing)         │     │
│  └─────────────────┘    └─────────────────────────┘     │
│                    ↓                ↓                    │
│              subtitles[] → pack ลง ZIP → ส่ง render     │
└─────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────┐
│         Cloud Render Server (GCP n2d-8 → n2d-16)        │
│                                                         │
│  ┌──────────────────────────────────┐                   │
│  │  /api/align  (FastAPI)          │ ← ใหม่             │
│  │                                  │                   │
│  │  - รับ: audio (WAV) + script     │                   │
│  │  - wav2vec2 Thai model           │                   │
│  │  - ctc-forced-aligner            │                   │
│  │  - คืน: word-level timestamps    │                   │
│  └──────────────────────────────────┘                   │
│                                                         │
│  ┌──────────────────────────────────┐                   │
│  │  Render Engine (เดิม)            │ ← ไม่แก้           │
│  └──────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────┘
```

### API Spec

```
POST /api/align
Content-Type: multipart/form-data

Body:
  - audio: WAV file (audio blob ของ 1 scene)
  - script: string (ข้อความ script ของ scene นั้น)
  - language: "th" (default)

Response: 200 OK
{
  "words": [
    { "word": "สวัสดี", "start": 0.21, "end": 0.68 },
    { "word": "ครับ",   "start": 0.70, "end": 0.92 },
    ...
  ],
  "segments": [
    { "text": "สวัสดีครับ", "start": 0.21, "end": 0.92 },
    ...
  ],
  "duration": 25.4
}
```

---

## 📁 ไฟล์ที่ต้องสร้าง/แก้

### ฝั่ง Server (สร้างใหม่ทั้งหมด)

| ไฟล์ | หน้าที่ | สถานะ |
|------|---------|-------|
| `cloud-render-engine/align_server.py` | FastAPI server สำหรับ alignment | สร้างใหม่ |
| `cloud-render-engine/requirements-align.txt` | Python dependencies | สร้างใหม่ |
| `cloud-render-engine/start_align.sh` | Script สำหรับ start server | สร้างใหม่ |

### ฝั่ง Frontend (แก้น้อยมาก)

| ไฟล์ | สิ่งที่แก้ | ผลกระทบ |
|------|----------|---------|
| `studio-web/src/lib/store.ts` | เพิ่ม `subtitleProvider` setting ('whisper' / 'force-align') | ไม่กระทบเดิม |
| `studio-web/src/lib/api.ts` | เพิ่ม function `forceAlignSubtitles()` ใหม่ | ไม่แก้ function เดิม |
| `studio-web/src/lib/api.ts` | แก้ `generateSubtitlesWithFallback()` เพิ่ม if/else เลือก path | แก้ 5-10 บรรทัด |
| `studio-web/src/app/studio/export/page.tsx` | ไม่ต้องแก้ (ใช้ `generateSubtitlesWithFallback` เดิม) | ไม่กระทบ |
| Settings UI (page หรือ component) | เพิ่ม dropdown เลือก provider | เพิ่ม UI element |

> **รวมแก้ frontend: ~30-50 บรรทัด เพิ่มใหม่ ไม่แก้เดิม**

---

## 📦 Phase Plan

### Phase 1: Setup Server (ไม่กระทบ frontend เลย)

```
เวลาที่ใช้: ~2-3 ชั่วโมง
ต้องการ: SSH เข้า Cloud Render Server
```

- [ ] SSH เข้า GCP server
- [ ] เช็คว่ามี Docker หรือไม่ (`docker --version`)
- [ ] เช็ค Python version (`python3 --version`)
- [ ] Install dependencies:
  ```bash
  pip install torch torchaudio transformers
  pip install ctc-forced-aligner
  pip install fastapi uvicorn python-multipart
  ```
- [ ] Download Thai wav2vec2 model (ครั้งเดียว ~1-2GB):
  ```python
  # จะ download อัตโนมัติตอน run ครั้งแรก
  # Model: "facebook/wav2vec2-large-xlsr-53" หรือ Thai-specific model
  ```
- [ ] สร้าง `align_server.py`:
  ```python
  # FastAPI server
  # POST /api/align → รับ audio + script → คืน word timing
  ```
- [ ] ทดสอบ server ด้วย curl:
  ```bash
  curl -X POST http://localhost:8765/api/align \
    -F "audio=@test.wav" \
    -F "script=สวัสดีครับ ทดสอบระบบ"
  ```

### Phase 2: ทดสอบ Server (ไม่กระทบ frontend เลย)

```
เวลาที่ใช้: ~1-2 ชั่วโมง
```

- [ ] ทดสอบกับ audio จริงจาก project (WAV จาก TTS)
- [ ] ทดสอบกับ script ภาษาไทยยาวๆ
- [ ] วัด accuracy: เทียบ timing กับ Whisper
- [ ] วัด performance: จับเวลาต่อ scene
- [ ] ทดสอบ edge cases:
  - [ ] Script สั้นมาก (5 วินาที)
  - [ ] Script ยาว (2-3 นาที)
  - [ ] Script มีตัวเลข/คำทับศัพท์

### Phase 3: เพิ่ม Toggle ใน Frontend

```
เวลาที่ใช้: ~1-2 ชั่วโมง
แก้ไฟล์: 2-3 ไฟล์ (store.ts, api.ts, settings UI)
```

- [ ] เพิ่ม `subtitleProvider` ใน store.ts:
  ```typescript
  subtitleProvider: 'whisper' | 'force-align';
  setSubtitleProvider: (v: 'whisper' | 'force-align') => void;
  ```
- [ ] เพิ่ม function `forceAlignSubtitles()` ใน api.ts:
  ```typescript
  // ส่ง audio + script ไป Cloud Server
  // รับ word-level timing กลับ
  // สร้าง subtitle phrases จาก timing
  ```
- [ ] แก้ `generateSubtitlesWithFallback()`:
  ```typescript
  // เพิ่ม if/else ตรงต้น function
  if (subtitleProvider === 'force-align') {
      return await forceAlignSubtitles(audioBlob, script, ...);
  }
  // ... โค้ดเดิมทั้งหมดยังอยู่ (Whisper path)
  ```
- [ ] เพิ่ม dropdown ใน Settings UI
- [ ] เพิ่ม input สำหรับ Alignment Server URL

### Phase 4: Integration Testing

```
เวลาที่ใช้: ~2-3 ชั่วโมง
```

- [ ] ทดสอบ Toggle: Whisper → ทำงานเหมือนเดิม 100%
- [ ] ทดสอบ Toggle: Force Alignment → subtitle ตรง
- [ ] ทดสอบ fallback: ถ้า server ไม่ตอบ → auto fallback เป็น Whisper
- [ ] ทดสอบกับคลิป 20-25 นาที → เช็ค timing + render
- [ ] เปรียบเทียบผลลัพธ์ Whisper vs Force Alignment
- [ ] ทดสอบ ZIP export → render → ดูวิดีโอจริง

### Phase 5: Merge & Deploy

```
เวลาที่ใช้: ~30 นาที
```

- [ ] Review code changes
- [ ] Merge `feature/force-alignment` → main
- [ ] Deploy frontend (Vercel)
- [ ] ตั้ง default เป็น Force Alignment (หรือยังเป็น Whisper ก่อนก็ได้)

---

## ⏱️ ประมาณเวลา Subtitle Generation (ต่อคลิป)

### เปรียบเทียบ Whisper vs Force Alignment

| ความยาวคลิป | Whisper (ปัจจุบัน) | Force Align (n2d-8) | Force Align (n2d-16) |
|-------------|-------------------|---------------------|---------------------|
| 10 scenes, 20 นาที | ~3-5 นาที (+ delay 3s/chunk) | ~6-12 นาที | ~4-8 นาที |
| 12 scenes, 25 นาที | ~4-6 นาที | ~8-15 นาที | ~5-10 นาที |
| 15 scenes, 35 นาที | ~5-8 นาที | ~12-20 นาที | ~8-14 นาที |
| 20 scenes, 60 นาที | ~8-12 นาที | ~20-35 นาที | ~15-25 นาที |

> **หมายเหตุ:** Force Align บน CPU ช้ากว่า Whisper API เพราะทำ local
> แต่ได้แลกกับ: ✅ ไม่มี rate limit ✅ ไม่มีค่า API ✅ timing แม่นกว่า 10 เท่า
> **n2d-16** จะเร็วกว่า n2d-8 ~40-50% จาก CPU cores ที่เพิ่มขึ้น
>
> ### ผลต่อเวลา render รวม (subtitle + render)
>
> | ความยาวคลิป | ปัจจุบัน (Whisper + n2d-8) | Force Align + n2d-8 | Force Align + n2d-16 |
> |-------------|--------------------------|--------------------|-----------------------|
> | 25 นาที | subtitle 5 นาที + render 50 นาที = **55 นาที** | subtitle 10 นาที + render 50 นาที = **60 นาที** | subtitle 7 นาที + render 35 นาที = **42 นาที** |
> | 60 นาที | subtitle 10 นาที + render 120 นาที = **130 นาที** | subtitle 25 นาที + render 120 นาที = **145 นาที** | subtitle 18 นาที + render 80 นาที = **98 นาที** |

---

## 🔄 Fallback & Safety

```
กดสร้าง Subtitle
    ↓
เช็ค Setting: subtitleProvider
    ↓
┌─ force-align ──→ เรียก Cloud Server /api/align
│                     ↓
│                  สำเร็จ? ──→ ✅ ใช้ timing จาก server
│                     ↓ ไม่สำเร็จ (timeout/error)
│                  ⚠️ แจ้ง user: "Alignment server ไม่ตอบ"
│                     ↓
│                  Auto fallback → Whisper path เดิม
│
└─ whisper ──→ ทำงานเหมือนเดิม 100%
```

**กฎ Safety:**
- timeout 60 วินาทีต่อ scene → ถ้าไม่ตอบ = fallback Whisper
- ถ้า server error → แจ้ง user + fallback อัตโนมัติ
- **โค้ด Whisper เดิมไม่ถูกลบ/แก้ ทำงานได้ตลอด**

---

## 📝 หมายเหตุสำคัญ

### สิ่งที่ต้องรู้ก่อนเริ่ม

1. **Thai wav2vec2 model** — ต้อง test ว่า model ไหนเหมาะกับ TTS Thai ที่เราใช้
   - `facebook/wav2vec2-large-xlsr-53` (multilingual, รวม Thai)
   - อาจต้องหา Thai-specific fine-tuned model
   
2. **Audio format** — TTS ของเราส่ง WAV → ใช้ได้เลย ไม่ต้อง convert

3. **ctc-forced-aligner** — library ที่ทำ alignment โดยเฉพาะ
   - รองรับ Thai ผ่าน wav2vec2
   - ไม่ต้อง phoneme dictionary (ต่างจาก MFA)
   - ง่ายกว่า WhisperX สำหรับ alignment-only use case

4. **Network** — browser ต้องเข้าถึง Cloud Server ได้
   - ใช้ Cloud Render API URL ที่มีอยู่แล้วก็ได้
   - หรือเพิ่ม endpoint ใหม่บน server เดียวกัน

### Rollback Plan

ถ้า Force Alignment ไม่ work ตามที่คาด:
1. Switch toggle กลับเป็น Whisper → ใช้งานได้ทันที
2. ไม่ต้อง revert code (เป็นแค่ path เพิ่ม ไม่ได้แก้เดิม)
3. ลบ branch ทิ้งก็ได้ ไม่กระทบอะไร
