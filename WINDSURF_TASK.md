# WINDSURF TASK: TTS Provider Dropdown + 2-Round Script Generation

## ภาพรวม
ต้องการเพิ่ม 2 feature ใน **Web Studio เท่านั้น** (`studio-web/`) ห้ามแตะ `cloud-render-engine/`

---

## Feature A: TTS Provider Dropdown

### A1 — `studio-web/src/lib/store.ts`

**หา** ส่วน `useSettingsStore` ที่มี `hostGender` อยู่ แล้วเพิ่ม field ใหม่:

```ts
// เพิ่ม field นี้ใน interface ของ SettingsStore
ttsProvider: 'elevenlabs' | 'gemini';
setTtsProvider: (v: 'elevenlabs' | 'gemini') => void;
```

**และใน initialState** เพิ่ม:
```ts
ttsProvider: 'elevenlabs',
setTtsProvider: (v) => set({ ttsProvider: v }),
```

---

### A2 — `studio-web/src/app/studio/page.tsx`

**ขั้นตอน 1:** ดึง `ttsProvider` และ `setTtsProvider` จาก `useSettingsStore()` เหมือนกับที่ดึง `hostGender`

```ts
const { geminiApiKey, hostGender, ttsProvider, setSettings } = useSettingsStore();
```

**ขั้นตอน 2:** หา `LENGTH_MAP` ที่อยู่ในฟังก์ชัน AI Generate Script (ประมาณบรรทัด 300) แล้วแทนที่ด้วย:

```ts
// LENGTH_MAP แยกตาม TTS Provider
const LENGTH_MAP_ELEVENLABS: Record<string, { min: number, max: number, label: string }> = {
    '5-8':   { min: 3500, max: 5500,  label: '5-8 นาที' },
    '8-10':  { min: 5500, max: 7000,  label: '8-10 นาที' },
    '16-20': { min: 11000, max: 14000, label: '16-20 นาที' },
    '20-30': { min: 14000, max: 21000, label: '20-30 นาที' }
};
const LENGTH_MAP_GEMINI: Record<string, { min: number, max: number, label: string }> = {
    '5-8':   { min: 2500, max: 4000,  label: '5-8 นาที' },
    '8-10':  { min: 4000, max: 5000,  label: '8-10 นาที' },
    '16-20': { min: 8000, max: 10000, label: '16-20 นาที' },
    '20-30': { min: 13000, max: 16000, label: '20-30 นาที' }
};
const LENGTH_MAP = ttsProvider === 'elevenlabs' ? LENGTH_MAP_ELEVENLABS : LENGTH_MAP_GEMINI;
```

**ขั้นตอน 3:** หา Dropdown เลือกความยาวคลิป (มี `<select>` หรือ `<option>` สำหรับความยาว) แล้วเพิ่ม Dropdown TTS ไว้ใต้มัน:

```tsx
{/* TTS Provider Selector */}
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>TTS Engine</label>
    <select
        value={ttsProvider}
        onChange={(e) => setTtsProvider(e.target.value as 'elevenlabs' | 'gemini')}
        style={{
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: 8,
            color: 'white',
            padding: '8px 12px',
            fontSize: 13,
        }}
    >
        <option value="elevenlabs">ElevenLabs</option>
        <option value="gemini">Gemini TTS</option>
    </select>
</div>
```

---

### A3 — `studio-web/src/app/studio/script/page.tsx`

ทำเหมือน A2 ขั้นตอน 1-2 (ดึง `ttsProvider` + แยก LENGTH_MAP) แต่ **ไม่ต้องเพิ่ม UI Dropdown** เพราะอ่านค่าจาก store ตัวเดียวกันได้เลย

---

---

## Feature B: 2-Round Script Generation (เฉพาะ 20-30 นาที)

### B1 — `studio-web/src/app/studio/page.tsx` (ส่วนหลัก)

**ขั้นตอน 1:** เพิ่ม state ใหม่สำหรับ progress:

```ts
const [scriptGenProgress, setScriptGenProgress] = useState<string>('');
```

**ขั้นตอน 2:** หาฟังก์ชัน `handleGenerateScript` (หรือชื่อคล้ายกัน) แล้วเพิ่ม logic แบ่ง 2 รอบ:

```ts
const handleGenerateScript = async () => {
    // ... โค้ดเดิมตรวจสอบ Persona/API key ...

    if (length === '20-30') {
        // ====== 2-ROUND MODE ======
        await generateScriptTwoRounds();
    } else {
        // ====== NORMAL MODE (1 round เหมือนเดิม) ======
        await generateScriptSingleRound();
    }
};
```

**ขั้นตอน 3:** เพิ่มฟังก์ชัน `generateScriptTwoRounds()`:

```ts
const generateScriptTwoRounds = async () => {
    setIsGeneratingScript(true);
    setError('');

    try {
        // -------- ROUND 1 --------
        setScriptGenProgress('🔄 กำลังสร้างสคริปต์ท่อนแรก (1/2)...');

        const round1UserPrompt = buildScriptPrompt() + `

=== [ROUND 1 OF 2 — FIRST HALF ONLY] ===
สร้างเฉพาะส่วนต่อไปนี้เท่านั้น ห้ามเขียน Summary หรือ Outro:
1. The Hook (15 วิแรก)
2. The Promise & Channel Intro
3. เนื้อหาหลัก ข้อ 1 ถึงข้อ 5 เท่านั้น (แต่ละข้อต้องยาวอย่างน้อย 1,400 ตัวอักษร)
4. Mid-Roll Engagement ครั้งที่ 1
จบด้วยการเล่าข้อ 5 แล้วหยุด ยังไม่ต้องปิดคลิป
=== จบคำสั่ง Round 1 ===`;

        const finalPrompt1 = systemPrompt ? `${systemPrompt}\n\n---\n\n${round1UserPrompt}` : round1UserPrompt;
        const result1 = await callAI(finalPrompt1);

        // -------- ROUND 2 --------
        setScriptGenProgress('🔄 กำลังสร้างสคริปต์ท่อนที่สอง (2/2)...');

        const round2UserPrompt = buildScriptPrompt() + `

=== [ROUND 2 OF 2 — SECOND HALF CONTINUATION] ===
นี่คือสคริปต์ท่อนแรกที่สร้างไปแล้ว (ห้ามซ้ำ ห้าม Recap):
---
${result1.substring(result1.length - 800)}
---
ให้เขียนต่อจากจุดที่ค้างไว้โดย:
1. เนื้อหาหลัก ข้อ 6 ถึงข้อ 11 (แต่ละข้อต้องยาวอย่างน้อย 1,400 ตัวอักษร)
2. Mid-Roll Engagement ครั้งที่ 2
3. Summary, Engagement & Outro (ปิดคลิปให้สมบูรณ์)
ห้ามซ้ำเนื้อหาจาก Round 1 เด็ดขาด
=== จบคำสั่ง Round 2 ===`;

        const finalPrompt2 = systemPrompt ? `${systemPrompt}\n\n---\n\n${round2UserPrompt}` : round2UserPrompt;
        const result2 = await callAI(finalPrompt2);

        // -------- MERGE --------
        const mergedScript = result1.trim() + '\n\n' + result2.trim();
        setScriptGenProgress(`✅ สร้างเสร็จแล้ว! รวม ${mergedScript.length.toLocaleString()} ตัวอักษร`);
        setScriptText(mergedScript);

    } catch (err) {
        setError('เกิดข้อผิดพลาดในการสร้างสคริปต์: ' + String(err));
    } finally {
        setIsGeneratingScript(false);
        setTimeout(() => setScriptGenProgress(''), 5000);
    }
};
```

> **หมายเหตุ:** `callAI(systemPrompt, userPrompt)` = ฟังก์ชันเดิมที่ใช้ส่ง prompt ไป Gemini/OpenAI อยู่แล้ว (ดูชื่อฟังก์ชันในโค้ดเดิม อาจชื่อต่างกัน)

> **หมายเหตุ:** `buildScriptPrompt()` = ให้ extract โค้ด userPrompt เดิมออกมาเป็น function แยก เพื่อ reuse ใน 2 รอบ

---

### B2 — เพิ่ม Progress UI

หาบริเวณ Button "✨ AI สร้างให้" แล้วเพิ่ม progress text ใต้ปุ่ม:

```tsx
{scriptGenProgress && (
    <div style={{
        marginTop: 8,
        padding: '8px 12px',
        background: 'rgba(255,200,0,0.1)',
        border: '1px solid rgba(255,200,0,0.3)',
        borderRadius: 8,
        fontSize: 13,
        color: 'rgba(255,220,100,0.9)',
        textAlign: 'center',
    }}>
        {scriptGenProgress}
    </div>
)}
```

---

## สรุปไฟล์ที่แก้

| ลำดับ | ไฟล์ | สิ่งที่ทำ |
|---|---|---|
| 1 | `studio-web/src/lib/store.ts` | เพิ่ม `ttsProvider` field + setter |
| 2 | `studio-web/src/app/studio/page.tsx` | เพิ่ม TTS Dropdown UI + แยก LENGTH_MAP + 2-round logic |
| 3 | `studio-web/src/app/studio/script/page.tsx` | แยก LENGTH_MAP ตาม ttsProvider |

## ห้ามแตะ
- `cloud-render-engine/engine.js`
- `cloud-render-engine/worker.js`
- ไฟล์อื่นๆ นอก `studio-web/`
