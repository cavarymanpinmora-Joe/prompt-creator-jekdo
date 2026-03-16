# 🤖 AI HANDOFF DOCUMENT — Phase 2: VAS Suite (studio-web)

> **สำหรับ AI ที่อ่านเอกสารนี้:** เอกสารนี้เขียนขึ้นเพื่อให้คุณเข้าใจบริบทของโปรเจกต์และดำเนินงาน Phase 2 ต่อได้ทันที  
> โปรเจกต์นี้คือ **Video Automation Studio (VAS)** – Web App สร้างคลิปวิดีโออัตโนมัติด้วย AI

---

## 📦 โครงสร้างโปรเจกต์

```
prompt-creator-jekdo/           ← Root
├── index.html + main.js        ← แอปเดิม (HTML/JS) — ยังใช้งานได้ปกติ
└── studio-web/                 ← ⭐ Next.js 15 App (ตัวใหม่ที่กำลังพัฒนา)
    └── src/
        ├── app/
        │   ├── page.tsx            ✅ Landing page
        │   ├── layout.tsx          ✅ Root layout (Sidebar + Background)
        │   ├── globals.css         ✅ Global styles
        │   ├── studio/             ✅ 5-Step AI Studio Workflow
        │   │   ├── layout.tsx      ✅ Studio header + stepper nav
        │   │   ├── page.tsx        ✅ Step 1: Ideator
        │   │   ├── script/         ✅ Step 2: Script Engine
        │   │   ├── voice/          ✅ Step 3: TTS Voice
        │   │   ├── visuals/        ✅ Step 4: Image Generation
        │   │   └── export/         ✅ Step 5: Export ZIP
        │   ├── assistant/          ✅ System Factory (chat UI + 3-box parser)
        │   ├── story/              ✅ Story Engine + Packaging Engine
        │   └── fashion/            ⚠️ STUB — ยังไม่ได้ implement จริง
        ├── components/
        │   ├── Sidebar.tsx         ✅ Collapsible sidebar navigation
        │   ├── Navbar.tsx          ✅ Top navbar
        │   └── SettingsModal.tsx   ✅ Settings (API Keys, TTS, Image Provider)
        └── lib/
            ├── store.ts            ✅ Zustand state management (all stores)
            └── api.ts              ✅ API abstraction (Gemini/OpenAI/TTS/Image)
```

---

## ✅ สิ่งที่ทำเสร็จแล้ว (Phase 1)

| หน้า / ฟีเจอร์ | สถานะ | หมายเหตุ |
|---|---|---|
| Landing Page (`/`) | ✅ เสร็จ | Dark glassmorphism design |
| Sidebar Navigation | ✅ เสร็จ | Collapsible, Active state |
| Settings Modal | ✅ เสร็จ | Gemini/OpenAI, TTS, Image Provider (Flux, Kie.ai, Google AI) |
| AI Studio Step 1-5 | ✅ เสร็จ | Ideator → Script → Voice → Visuals → Export |
| System Factory (`/assistant`) | ✅ เสร็จ | Chat UI, 3-box parser, Copy button |
| Story Engine (`/story`) | ✅ เสร็จ | Persona CRUD, Story Gen, Packaging Gen |
| API Layer (`api.ts`) | ✅ เสร็จ | Gemini, OpenAI, Gemini TTS, Kie TTS, Flux/Kie/Google Image |
| Zustand Store (`store.ts`) | ✅ เสร็จ | Persona, Assistant, Story, Studio stores |
| Fashion Engine (`/fashion`) | ⚠️ STUB | ต้องทำต่อ |

---

## 🚨 สิ่งที่ต้องทำต่อ (Phase 2)

### Task 1 — Port Fashion Engine [priority: HIGH]

**ไฟล์ต้องแก้:** `studio-web/src/app/fashion/page.tsx`

Fashion Engine ใน `main.js` เดิม (ไฟล์ `f:\8.Project prompt\prompt-creator-jekdo\main.js`) ทำงานดังนี้:

1. **Input:** เลือก Persona (Fashion persona) + อัพโหลดรูปสินค้า + รูปนางแบบ
2. **Generation:** AI สร้าง **3 Prompt** พร้อมกัน:
   - Video Prompt 1: มุมกล้องเดิน (Camera Walk)
   - Video Prompt 2: ซูมสินค้า (Product Zoom)
   - Image Prompt: ภาพ Fashion
3. **Output:** แสดงผล prompt ทั้ง 3 พร้อมปุ่ม Copy

**หน้าตาที่ต้องการ:**
```
┌─────────────────────────────────────┐
│ 👗 Fashion Engine                    │
├─────────────────────────────────────┤
│ [เลือก Persona ▼]  [➕ แก้ไข บทบาท] │
│                                      │
│ 📸 อัพโหลดรูปสินค้า  📸 รูปนางแบบ    │
│ [Drop zone]         [Drop zone]      │
│                                      │
│ [✨ สร้าง Prompt 3 แบบ]               │
├─────────────────────────────────────┤
│ 🎥 Video Prompt 1    [Copy]          │
│ ─────────────────────────────────── │
│ 🎥 Video Prompt 2    [Copy]          │
│ ─────────────────────────────────── │
│ 🖼️ Image Prompt      [Copy]          │
└─────────────────────────────────────┘
```

**System Prompt format สำหรับ Fashion (ดูจาก main.js บรรทัด 1-200):**
```
[INPUT]
สินค้า: [ชื่อ/รายละเอียด]
นางแบบ: [คำอธิบาย]
[ROLE]
${fashionPersona}

ตอบเป็น JSON: {"videoPrompt1": "...", "videoPrompt2": "...", "imagePrompt": "..."}
```

**Stores ที่ต้องเพิ่มใน `store.ts`:**
```typescript
// ใน usePersonaStore เพิ่ม:
fashionPersonas: Record<string, string>  // name → prompt
activeFashionPersona: string
upsertFashionPersona: (name: string, prompt: string) => void
deleteFashionPersona: (name: string) => void
setActiveFashionPersona: (name: string) => void

// Store แยกสำหรับ Fashion state:
interface UseFashionStore {
  productImageDataUrl: string | null
  modelImageDataUrl: string | null
  setProductImage: (url: string | null) => void
  setModelImage: (url: string | null) => void
  result: { videoPrompt1: string; videoPrompt2: string; imagePrompt: string } | null
  setResult: (r: ...) => void
}
```

---

### Task 2 — Packaging Persona Manager [priority: MEDIUM]

**ปัญหา:** ใน `story/page.tsx` ใช้ `packagingPersonas` จาก store แต่ยังไม่มี UI ให้สร้าง/แก้ไข Packaging Persona

**สิ่งที่ต้องทำ:** เพิ่ม Persona Form Modal สำหรับ Packaging Persona ใน `story/page.tsx`

Structure ของ PackagingPersona ใน store:
```typescript
interface PackagingPersona {
  name: string
  system: string  // System prompt สำหรับ Packaging AI
}
```

เพิ่ม `upsertPackagingPersona` และ `deletePackagingPersona` ใน `usePersonaStore`

---

### Task 3 — Studio Voice Page (Step 3) Improvements [priority: MEDIUM]

**ไฟล์:** `studio-web/src/app/studio/voice/page.tsx`

ตรวจสอบว่า voice page รองรับ:
- [ ] แสดง Voice chunks ตาม `[ON-SCREEN TEXT]` markers จาก script
- [ ] ปุ่ม Generate ทีละ chunk
- [ ] ปุ่ม Generate ทั้งหมด
- [ ] Preview ฟังเสียงแต่ละ chunk
- [ ] เก็บ audio blobs ไว้ใน studio store สำหรับ export

**Store ที่ต้องมีใน `useStudioStore`:**
```typescript
audioChunks: Record<number, ArrayBuffer>  // chunkIndex → audio data
setAudioChunk: (index: number, data: ArrayBuffer) => void
```

---

### Task 4 — Studio Visuals Page (Step 4) Improvements [priority: MEDIUM]

**ไฟล์:** `studio-web/src/app/studio/visuals/page.tsx`

ตรวจสอบว่า visuals page รองรับ:
- [ ] แสดง Scene cards ตาม `[ON-SCREEN TEXT]` markers
- [ ] สร้างภาพรายฉาก (เรียก `generateImage()` จาก `api.ts`)
- [ ] Preview ภาพที่สร้างได้
- [ ] เก็บ image URLs/data URLs ไว้ใน studio store
- [ ] รองรับ Aspect Ratio: 1:1, 9:16, 16:9
- [ ] Image Model selector: Nano Banana 2, Imagen 4, Flux, Phoenix

**API call สำหรับ Image Generation** (พร้อมแล้วใน `api.ts`):
```typescript
import { generateImage } from '@/lib/api'
const url = await generateImage(prompt, aspectRatio)
// Returns: data URL (base64) หรือ object URL
```

---

### Task 5 — Export Page (Step 5) [priority: LOW]

**ไฟล์:** `studio-web/src/app/studio/export/page.tsx`

ต้องใช้ `JSZip` เพื่อ bundle:
- `script.txt` — สคริปต์จาก Step 2
- `audio_0.wav`, `audio_1.wav`, ... — จาก Step 3
- `scene_0.png`, `scene_1.png`, ... — จาก Step 4
- `metadata.json` — ข้อมูล aspect ratio, voice, model

```bash
# ติดตั้ง JSZip ก่อนถ้ายังไม่มี
cd studio-web
npm install jszip
```

---

## 🛠️ วิธี Setup บนเครื่องใหม่

```bash
# 1. Clone repo
git clone https://github.com/JekdoTH/prompt-creator-jekdo.git
cd prompt-creator-jekdo

# 2. ติดตั้ง dependencies สำหรับ studio-web
cd studio-web
npm install

# 3. รัน dev server
npm run dev
# เปิด http://localhost:3000

# 4. ใส่ API Key
# เปิดเว็บ → กดไอคอน Settings
# ใส่ Gemini API Key (ได้จาก https://aistudio.google.com/api-keys)
```

**Technology Stack:**
- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS
- Zustand (state management)
- Lucide React (icons)

---

## 🏗️ Architecture ที่สำคัญ

### State Management (Zustand)
**ไฟล์:** `studio-web/src/lib/store.ts`

Stores ที่มีอยู่:
- `useSettingsStore` — API keys, TTS provider, Image provider, models
- `usePersonaStore` — Fashion/Story/Packaging/Assistant personas (localStorage)
- `useAssistantStore` — chat messages
- `useStudioStore` — studio workflow state (script, chunks, audio, images)
- `useStoryEngineStore` — story + packaging results

### API Abstraction
**ไฟล์:** `studio-web/src/lib/api.ts`

Functions พร้อมใช้:
```typescript
callAI(prompt: string): Promise<string>                    // Gemini หรือ OpenAI
generateTTS(text: string, voice: string): Promise<ArrayBuffer>  // Gemini, Kie.ai
generateImage(prompt: string, aspect: string): Promise<string>  // Flux, Kie, Google
```

### Navigation
- Sidebar: `/studio`, `/assistant`, `/story`, `/fashion`
- Studio stepper: `/studio` → `/studio/script` → `/studio/voice` → `/studio/visuals` → `/studio/export`

---

## ⏱️ เวลาที่ AI ใช้ในการทำ (ไม่ใช่เวลาจริงของมนุษย์)

| Phase | งาน | เวลา AI (คร่าวๆ) |
|---|---|---|
| Phase 1 (เสร็จแล้ว) | Setup + Core + Studio 5-step + Assistant + Story | ~3-4 ชม. AI |
| **Task 1** | Fashion Engine | ~30-45 นาที AI |
| **Task 2** | Packaging Persona Manager | ~15-20 นาที AI |
| **Task 3** | Voice Page (Chunk system) | ~30-45 นาที AI |
| **Task 4** | Visuals Page (Scene cards + Image gen) | ~30-45 นาที AI |
| **Task 5** | Export (JSZip bundle) | ~20-30 นาที AI |

**รวม Phase 2: ประมาณ 2-3 ชั่วโมง AI**

---

## 📋 คำสั่งต่อ AI (สำหรับ AI ที่อ่านเอกสารนี้)

เมื่อคุณอ่านเอกสารนี้ครบแล้ว ให้ทำตามขั้นตอนนี้:

1. **อ่านโค้ดที่มีอยู่ก่อน:**
   - `studio-web/src/lib/store.ts` — เข้าใจ state structure ปัจจุบัน
   - `studio-web/src/lib/api.ts` — เข้าใจ API functions ที่ใช้ได้
   - `studio-web/src/app/story/page.tsx` — ดูตัวอย่าง page ที่สมบูรณ์

2. **ถามผู้ใช้ว่าต้องการทำ Task ไหนก่อน** (แนะนำ Task 1 - Fashion Engine)

3. **ดำเนินการทีละ Task** อ่าน `main.js` บรรทัด 1-200 เพื่อดู system prompts ของ Fashion ก่อน

4. **หลังทำแต่ละ Task ให้ Git commit:**
   ```bash
   cd "f:\8.Project prompt\prompt-creator-jekdo"  # ปรับ path ตามเครื่อง
   git add -A
   git commit -m "feat: implement [task name]"
   git push
   ```

---

## 🔑 API Keys ที่ต้องใช้

> API Keys ไม่ได้เก็บใน Git (เก็บใน localStorage ของ browser)  
> ผู้ใช้ต้องใส่เองผ่าน Settings Modal

| Key | ใช้สำหรับ | ที่มา |
|---|---|---|
| Gemini API Key | Text AI, TTS, Image (Nano Banana 2) | https://aistudio.google.com/api-keys |
| OpenAI API Key | Text AI (ถ้าเลือก OpenAI) | https://platform.openai.com/api-keys |
| Kie.ai API Key | TTS, Image (nano-banana-2) | https://kie.ai/api-key |
| Flux Base URL | Image gen (Flux/Phoenix) | Cloudflare Worker URL ของผู้ใช้ |

---

## 🌐 GCP Server (สำหรับ Deploy อนาคต)

- **IP:** `34.87.54.169` (asia-southeast1, Singapore)
- **Spec:** e2-standard-4, Ubuntu 24.04, Node.js LTS, FFmpeg, Redis
- **Deploy:** `npm run build && npm start` (หรือ PM2)
- ยังไม่ได้ deploy — ทำ Phase 2 ให้เสร็จก่อน

---

*เอกสารนี้สร้างเมื่อ: 2026-03-16*
