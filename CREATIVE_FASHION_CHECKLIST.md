# Creative Fashion Mode — System Spec & Implementation Checklist

## Overview

Creative Fashion คือ mode ที่ให้ผู้ใช้ถ่ายทำภาพแฟชั่นและวิดีโอแฟชั่นแบบ end-to-end โดยอ้างอิงจากภาพสินค้าจริง (Ref1) และนางแบบจริง (Ref2) โดยไม่ต้องพิมพ์ prompt ด้วยตัวเอง

### Workflow สรุป

```
[Ref1: สินค้า] + [Ref2: นางแบบ]
+ [Structured Form: ประเภทสินค้า, ฉาก, อารมณ์, accessories, extra details]
↓
Build Prompt (Auto)
↓
Image Generation via nano-banana-2 (WaveSpeed / Kie.ai / Google)
↓
เลือกภาพที่ดีที่สุด
↓
Image-to-Video via Grok 720p (Kie.ai / WaveSpeed)
↓
ได้วิดีโอพร้อมใช้
```

---

## ไฟล์ที่เกี่ยวข้อง

| ไฟล์ | บทบาท |
|---|---|
| `studio-web/src/app/fashion/page.tsx` | หน้าหลัก Fashion mode |
| `studio-web/src/lib/store.ts` | State: settings, fashionStore |
| `studio-web/src/lib/api.ts` | API helpers: image, video generation |
| `studio-web/src/lib/fashion-types.ts` | *(ใหม่)* Types สำหรับ Fashion mode |

---

## ข้อตกลงสำคัญ (Locked Decisions)

- **Model สำหรับ Image Generation**: `nano-banana-2` เท่านั้น (ไม่มี model selector)
- **Reference Images**: ส่ง Ref1 + Ref2 เป็น images โดยตรงไปยัง API ไม่ใช้ analysis-first
- **Provider options**: Google, Kie.ai, WaveSpeed (เลือกได้บน Fashion page)
- **API Keys**: อ่านจาก `useSettingsStore` + แก้ไข inline บนหน้า Fashion ได้เลย
- **Image-to-Video model**: Grok 720p ผ่าน Kie.ai หรือ WaveSpeed

---

## Phase 1 — UI Restructure

### เป้าหมาย
ปรับหน้า `fashion/page.tsx` ให้มี Provider selector + Structured input form ครบ

### Checklist

#### Section A: Provider Panel (ด้านบนสุดของ form)

- [ ] เพิ่ม `imageProvider` state local ที่อ่านค่าเริ่มต้นจาก `useSettingsStore().imageProvider`
- [ ] เพิ่ม Provider dropdown: `google | kie | wavespeed`
- [ ] แสดง label model เป็น `nano-banana-2` แบบ static text (ไม่ใช่ dropdown)
- [ ] เพิ่ม inline API key field รูปแบบเดียวกับ TTS box ใน AI Studio:
  - แสดง masked key (`••••••bafe`)
  - ปุ่ม `แก้ไข Key` → เปิด input field + `Save` + `ยกเลิก`
  - กด Save → เรียก `setSettings({ kieApiKey / wavespeedApiKey / geminiApiKey })`
- [ ] Key ที่แสดงต้องตรงกับ provider ที่เลือก:
  - `google` → แสดง/แก้ `geminiApiKey`
  - `kie` → แสดง/แก้ `kieApiKey`
  - `wavespeed` → แสดง/แก้ `wavespeedApiKey`

#### Section B: Reference Image Upload

- [ ] ยังคงใช้ upload logic เดิมจาก `useFashionStore`:
  - `productImageDataUrl` / `setProductImage` (Ref1)
  - `modelImageDataUrl` / `setModelImage` (Ref2)
- [ ] ทั้ง 2 ช่อง required ก่อน generate ได้

#### Section C: Structured Input Form

- [ ] **Product Category** (บังคับเลือก 1 อย่าง):

  ```
  เสื้อตัวเดียว | ชุดเซ็ตขาสั้น | ชุดเซ็ตขายาว | กางเกง | กระโปรง | ชุดเดรส
  ```

- [ ] **Bottom Pairing** (แสดงเฉพาะเมื่อ productCategory === `เสื้อตัวเดียว`):

  ```
  กางเกงยีนขาว | กางเกงขาสั้นสีดำ | กระโปรงมินิ | กางเกงสีครีม | Auto (AI เลือก)
  ```

- [ ] **Scene Preset** (optional แต่แนะนำ):

  ```
  คาเฟ่ balcony | ริมทะเล | ในบ้านมินิมอล | สตูดิโอขาว | ตลาดนัดสาย | Custom...
  ```
  - ถ้าเลือก `Custom...` → เปิด text input ให้พิมพ์

- [ ] **Mood** (optional):

  ```
  สนุก/มีความสุข | มั่นใจ | สบายๆ ธรรมชาติ | Professional | Auto
  ```

- [ ] **Accessories** (optional, multi-select chip):

  ```
  Minimal Jewelry | Smartwatch | Bag | Auto match
  ```

- [ ] **Extra Details** (optional, textarea):
  - placeholder: `เช่น: ให้นางแบบสวมเสื้อฮาวายเป็นตัวคลุม ด้านในเป็นเสื้อเกาะอกสีขาว`

---

## Phase 2 — Image Generation with Reference Images

### เป้าหมาย
เพิ่ม function ใน `api.ts` ที่รับ reference images + prompt แล้วส่งไป generate จริง

### Checklist

#### A: เพิ่ม Type ใหม่ใน `fashion-types.ts` (สร้างไฟล์ใหม่)

- [ ] สร้างไฟล์ `studio-web/src/lib/fashion-types.ts`
- [ ] กำหนด type ต่อไปนี้:

```typescript
export type FashionImageProvider = 'google' | 'kie' | 'wavespeed';

export interface FashionRefImage {
  base64: string;
  mimeType: string;
}

export interface FashionGenerationInput {
  prompt: string;
  aspect: string;               // '9:16' default
  refImages: FashionRefImage[]; // [ref1, ref2]
  provider: FashionImageProvider;
  apiKey: string;
}

export interface FashionJobState {
  status: 'idle' | 'building_prompt' | 'generating' | 'done' | 'failed';
  resultUrl: string | null;
  error: string | null;
}
```

#### B: Build Prompt Function

- [ ] เพิ่มใน `api.ts` (หรือ `fashion-types.ts`):

```typescript
export function buildFashionPrompt(params: {
  productCategory: string;
  bottomPairing?: string;
  scene?: string;
  mood?: string;
  accessories?: string[];
  extraDetails?: string;
  persona: string; // Master Role or UGC
}): string
```

โครงสร้าง prompt ที่ build ออกมา:
```
{persona system rules}
The female model from Reference Image 2 wearing the outfit from Reference Image 1.
Product category: {productCategory}.
{bottomPairing ? `Paired with: ${bottomPairing}.` : ''}
Location: {scene}.
Mood: {mood}.
{accessories.length > 0 ? `Accessories: ${accessories.join(', ')}.` : ''}
Framing: {productCategory includes 'ขาสั้น' or 'เสื้อ' ? 'mid-shot (above knee)' : 'full-body shot head to toe'}.
Product lock: exact outfit from Reference Image 1. Identity lock: exact face from Reference Image 2.
{extraDetails ? `Additional styling: ${extraDetails}` : ''}
```

#### C: เพิ่ม `generateFashionImage()` ใน `api.ts`

- [ ] เพิ่ม export function:

```typescript
export async function generateFashionImage(
  input: FashionGenerationInput
): Promise<string>
```

- [ ] Route ตาม provider:
  - `google` → `callGoogleFashionImage()`
  - `kie` → `callKieFashionImage()`
  - `wavespeed` → `callWavespeedFashionImage()`

#### D: WaveSpeed nano-banana-2 + Reference Images

- [ ] เพิ่ม `callWavespeedFashionImage()`:

```typescript
async function callWavespeedFashionImage(
  prompt: string,
  apiKey: string,
  refImages: FashionRefImage[]
): Promise<string>
```

- [ ] **⚠️ ต้องยืนยัน format ก่อน implement**: ตรวจสอบ WaveSpeed API docs สำหรับ nano-banana-2 reference image parameter
  - สันนิษฐาน payload format:
    ```json
    {
      "prompt": "...",
      "size": "576*1024",
      "seed": -1,
      "reference_images": [
        { "url": "...", "weight": 1.0 },
        { "url": "...", "weight": 1.0 }
      ]
    }
    ```
  - หรืออาจรับ base64 โดยตรง — ต้องเช็ค docs หรือ inspect network request บนเว็บ WaveSpeed
- [ ] Poll ผล (ใช้ pattern เดิมจาก `callWavespeedImage()`)

#### E: Kie.ai nano-banana-2 + Reference Images

- [ ] เพิ่ม `callKieFashionImage()`:

- [ ] **⚠️ ต้องยืนยัน format ก่อน implement**: ตรวจสอบ Kie.ai API docs สำหรับ nano-banana-2 reference image
  - สันนิษฐาน payload format:
    ```json
    {
      "model": "nano-banana-2",
      "input": {
        "prompt": "...",
        "aspect_ratio": "9:16",
        "reference_image_list": [
          { "data": "base64...", "mime_type": "image/jpeg" }
        ]
      }
    }
    ```
- [ ] Poll ผล (ใช้ pattern เดิมจาก `callKieImage()`)

#### F: Google Gemini Image + Reference Images

- [ ] เพิ่ม `callGoogleFashionImage()`:

- [ ] Format payload (Gemini รองรับ multipart contents):
  ```json
  {
    "contents": [{
      "parts": [
        { "text": "prompt here" },
        { "inlineData": { "data": "base64ref1", "mimeType": "image/jpeg" } },
        { "inlineData": { "data": "base64ref2", "mimeType": "image/jpeg" } }
      ]
    }],
    "generationConfig": { "responseModalities": ["IMAGE", "TEXT"] }
  }
  ```

#### G: เชื่อม Fashion page กับ `generateFashionImage()`

- [ ] เพิ่ม `fashionJob` state บนหน้า (`FashionJobState`)
- [ ] เมื่อกด `สร้างภาพ`:
  1. validate: ต้อง upload Ref1 + Ref2 + เลือก productCategory
  2. parse ref images จาก dataUrl เป็น `{ base64, mimeType }`
  3. build prompt จาก `buildFashionPrompt()`
  4. เรียก `generateFashionImage()`
  5. อัปเดต `fashionJob.status` ตาม flow
- [ ] แสดง loading spinner พร้อม status text:
  - `กำลังสร้างภาพ... (nano-banana-2)`

---

## Phase 3 — Image Preview & Selection

### เป้าหมาย
แสดงผลภาพ และให้ผู้ใช้เลือกภาพที่ดีที่สุดก่อน generate video

### Checklist

- [ ] แสดงภาพที่ได้ใน result section
- [ ] ปุ่ม `สร้างใหม่` → generate ซ้ำ (overwrite ผล)
- [ ] ปุ่ม `ดาวน์โหลดภาพ` → download image URL
- [ ] เก็บ `selectedImageUrl` ใน state เพื่อส่งต่อ Phase 4

---

## Phase 4 — Image-to-Video

### เป้าหมาย
เอาภาพที่เลือก + video prompt → สร้างวิดีโอ 720p

### Key Decisions

- **Model**: Grok 720p ผ่าน Kie.ai หรือ WaveSpeed
- **Video Prompts**: ใช้ template เดิมจาก `main.js` (MASTER_ROLE video prompts):
  - Walk Video Prompt (`VIDEO_PROMPT_WALK`)
  - Detail Zoom Prompt (`VIDEO_PROMPT_ZOOM`)
  - UGC Mirror Prompt (`UGC_VIDEO_PROMPT_STATIC`, `UGC_VIDEO_PROMPT_ZOOM`)

### Checklist

- [ ] เพิ่ม video section บน Fashion page (แสดงหลังจาก Phase 3 มีภาพแล้ว)
- [ ] เพิ่ม Video Motion selector:
  ```
  Walk (มุมเดิน) | Zoom/Detail (ซูมสินค้า)
  ```
  - ถ้า persona = UGC → แสดง: `Mirror Focus | Mirror Zoom` แทน
- [ ] Video prompt ดึงจาก constants ตาม persona + motion type
- [ ] เพิ่ม `callFashionVideo()` ใน `api.ts`:
  - input: `selectedImageUrl`, `videoPrompt`, `apiKey`, `provider`
  - model: Grok 720p
  - output: video URL

- **✅ ยืนยัน Model ID แล้ว**:
  - **Kie.ai**: `grok-imagine/image-to-video` · field: `image_urls[]` · `resolution: "720p"` · `duration: "6"`
  - **WaveSpeed**: endpoint `xai/grok-imagine-image-to-video` · field: `image` · `size: "576*1024"`
  - ⚠️ **ข้อสำคัญ**: Grok ต้องการ public URL (https://) — ไม่รับข้อมูล base64 หรือ data URI
- [ ] Poll สถานะงานจนเสร็จ (pattern เดิมจาก image polling)
- [ ] แสดง video player inline หลัง generate เสร็จ
- [ ] ปุ่ม `ดาวน์โหลดวิดีโอ`

---

## Status Tracking (FashionJobState)

| status | ความหมาย | แสดงบน UI |
|---|---|---|
| `idle` | รอ user input | ปุ่ม สร้างภาพ active |
| `building_prompt` | กำลัง build prompt | — |
| `generating` | กำลังส่ง API + รอผล | Spinner + "กำลังสร้างภาพ..." |
| `done` | ได้ผลลัพธ์แล้ว | แสดงภาพ/วิดีโอ |
| `failed` | เกิดข้อผิดพลาด | แสดง error + ปุ่มลองใหม่ |

---

## Store Changes ที่ต้องทำใน `store.ts`

- [ ] เพิ่ม `imageProvider: 'kie' | 'wavespeed' | 'google'` ใน `FashionState` (แยกจาก global `imageProvider` ใน Settings)
- [ ] เพิ่ม `setImageProvider()` setter
- [ ] หมายเหตุ: API keys ยังคงอ่านจาก `useSettingsStore` (kieApiKey, wavespeedApiKey, geminiApiKey)

---

## จุดที่ต้องยืนยันก่อน Implement (⚠️ Blockers)

| จุด | วิธียืนยัน |
|---|---|
| WaveSpeed nano-banana-2 reference image parameter name | สันนิษฐานว่า `reference_images[].image_data` — ต้องทดสอบ |
| Kie.ai nano-banana-2 reference image parameter name | สันนิษฐานว่า `reference_image_list[].data` — ต้องทดสอบ |
| Grok 720p model ID บน Kie.ai | ✅ **ยืนยันแล้ว**: `grok-imagine/image-to-video` |
| Grok 720p model ID บน WaveSpeed | ✅ **ยืนยันแล้ว**: `xai/grok-imagine-image-to-video` |

---

## Rollout Order

```
Phase 1 (UI) → Phase 2 (Image Gen) → Phase 3 (Preview) → Phase 4 (Video)
```

Phase 1 และ 2 ทำควบคู่กันได้ เพราะ UI และ API helper ไม่ขึ้นต่อกัน
Phase 3 ขึ้นกับ Phase 2 เสร็จก่อน
Phase 4 ขึ้นกับ Phase 3 เสร็จก่อน + ยืนยัน Grok 720p API format

---

## ของที่มีในระบบแล้ว (ไม่ต้องสร้างใหม่)

- `callAIWithImages()` — multimodal text AI (ยังคงใช้สำหรับ persona generation)
- `callKieImage()` — Kie image text-only (ปรับเป็น `callKieFashionImage()` แทน)
- `callWavespeedImage()` — WaveSpeed image text-only (ปรับเป็น `callWavespeedFashionImage()` แทน)
- `callGoogleImage()` — Google image text-only (ปรับเป็น `callGoogleFashionImage()` แทน)
- `useFashionStore` — state สำหรับ productImageDataUrl, modelImageDataUrl
- `usePersonaStore` — fashionPersonas, activeFashionPersona
- `useSettingsStore` — kieApiKey, wavespeedApiKey, geminiApiKey
- **MASTER_ROLE**, **UGC_ROLE** system prompts (อยู่ใน `main.js` → ต้อง migrate มาไว้ใน `fashion/page.tsx` หรือ constants file)
- **VIDEO_PROMPT_WALK**, **VIDEO_PROMPT_ZOOM**, **UGC_VIDEO_PROMPT_STATIC**, **UGC_VIDEO_PROMPT_ZOOM** (อยู่ใน `main.js` → ต้อง migrate)
