# Phase 3: Audio Spectrum Visualizer

> เพิ่ม Spectrum Animation (Line Wave + Bar) ที่ขยับตามเสียงพูด ลงใน Final MP4
> ผู้ใช้เลือกตำแหน่งได้บน Canvas Preview เหมือนการวาง Subtitle

**เวลาประมาณ: ~2 ชั่วโมง** | **ความยาก: ⭐⭐⭐☆☆**

---

## Architecture Overview

```
Export Page (UI)
  └── Spectrum Placeholder (drag วางตำแหน่ง)
        └── บันทึก { style, x, y, width, height, color } → store + script.json
              └── engine.js (GCP)
                    └── FFmpeg showwaves / showfreqs filter → ลงใน MP4
```

---

## Checklist

### Step 1 — Store & Types (`studio-web/src/lib/store.ts`)

- [ ] เพิ่ม interface `SpectrumConfig`:
```typescript
export interface SpectrumConfig {
  enabled: boolean;
  style: 'line' | 'bar';     // Line Wave หรือ Bar
  x: number;                 // % จากซ้าย
  y: number;                 // % จากบน
  width: number;             // % ของความกว้าง Canvas
  height: number;            // px
  color: string;             // hex เช่น #ffffff
  opacity: number;           // 0-100
}
```
- [ ] เพิ่ม `spectrumConfig: SpectrumConfig` และ `setSpectrumConfig` ใน `StudioState`
- [ ] กำหนด default value:
```typescript
spectrumConfig: {
  enabled: false,
  style: 'line',
  x: 10, y: 75,
  width: 80, height: 60,
  color: '#ffffff',
  opacity: 80,
}
```

---

### Step 2 — Export Page UI (`studio-web/src/app/studio/export/page.tsx`)

#### 2a. ดึง spectrumConfig จาก store
```typescript
const { spectrumConfig, setSpectrumConfig } = useStudioStore();
```

#### 2b. เพิ่ม Spectrum Control ใน Left Column (ใต้ Subtitle Engine)
```tsx
{/* Spectrum Visualizer */}
<div className="glass-card p-4 rounded-xl border border-white/5 bg-gradient-to-b from-purple-900/5 to-black/30">
  <div className="flex items-center justify-between mb-3">
    <h3 className="text-xs font-semibold text-white flex items-center gap-2">
      〰️ Spectrum Visualizer
    </h3>
    {/* Toggle on/off */}
    <button onClick={() => setSpectrumConfig({ ...spectrumConfig, enabled: !spectrumConfig.enabled })}
      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${spectrumConfig.enabled ? 'bg-purple-600' : 'bg-white/10'}`}>
      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${spectrumConfig.enabled ? 'translate-x-4' : 'translate-x-1'}`} />
    </button>
  </div>
  {spectrumConfig.enabled && (
    <>
      {/* Style selector */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <button onClick={() => setSpectrumConfig({ ...spectrumConfig, style: 'line' })}
          className={`py-1.5 text-xs rounded-lg border ${spectrumConfig.style === 'line' ? 'bg-purple-600/40 border-purple-400/60 text-purple-200' : 'bg-white/5 border-white/10 text-white/50'}`}>
          〰️ Line Wave
        </button>
        <button onClick={() => setSpectrumConfig({ ...spectrumConfig, style: 'bar' })}
          className={`py-1.5 text-xs rounded-lg border ${spectrumConfig.style === 'bar' ? 'bg-purple-600/40 border-purple-400/60 text-purple-200' : 'bg-white/5 border-white/10 text-white/50'}`}>
          📊 Bar
        </button>
      </div>
      {/* Color picker */}
      {/* Width slider */}
      {/* Height slider */}
      {/* Opacity slider */}
      <p className="text-[9px] text-purple-400/70 text-center mt-1">ลากกล่อง Spectrum บน Canvas เพื่อปรับตำแหน่ง</p>
    </>
  )}
</div>
```

#### 2c. Spectrum Placeholder บน Canvas (Draggable)
```tsx
{spectrumConfig.enabled && (
  <div
    onMouseDown={(e) => handleMouseDownSpectrum(e)}
    style={{
      position: 'absolute',
      left: `${spectrumConfig.x}%`,
      top: `${spectrumConfig.y}%`,
      width: `${spectrumConfig.width}%`,
      height: `${spectrumConfig.height}px`,
      cursor: 'grab',
      zIndex: 15,
    }}
    className="group border-2 border-dashed border-purple-400/60 rounded bg-purple-900/20 flex items-center justify-center"
  >
    {/* Static waveform preview (SVG) */}
    <svg width="100%" height="100%" viewBox="0 0 200 40">
      {spectrumConfig.style === 'line' ? (
        <polyline
          points="0,20 20,10 40,28 60,8 80,22 100,14 120,30 140,10 160,24 180,12 200,20"
          fill="none" stroke={spectrumConfig.color}
          strokeOpacity={spectrumConfig.opacity / 100}
          strokeWidth="2"
        />
      ) : (
        // Bar style: หลาย rect
        [10,25,15,30,20,12,18,28,8,22,16,30,10,25,20].map((h, i) => (
          <rect key={i} x={i * 14} y={40 - h} width="10" height={h}
            fill={spectrumConfig.color} opacity={spectrumConfig.opacity / 100} />
        ))
      )}
    </svg>
    <span className="absolute text-[8px] text-purple-300 top-0.5 left-1">Spectrum</span>
  </div>
)}
```

#### 2d. handleMouseDownSpectrum function
```typescript
// คล้ายกับ handleMouseDownOst — track mouse drag แล้วอัปเดต x, y ใน spectrumConfig
const draggingSpectrum = useRef(false);
const spectrumStartPos = useRef({ mx: 0, my: 0, sx: 0, sy: 0 });

function handleMouseDownSpectrum(e: React.MouseEvent) {
  draggingSpectrum.current = true;
  spectrumStartPos.current = {
    mx: e.clientX, my: e.clientY,
    sx: spectrumConfig.x, sy: spectrumConfig.y
  };
}
// ใน handleMouseMove:
if (draggingSpectrum.current && canvasRef.current) {
  const rect = canvasRef.current.getBoundingClientRect();
  const dx = ((e.clientX - spectrumStartPos.current.mx) / (rect.width / previewScale)) * 100;
  const dy = ((e.clientY - spectrumStartPos.current.my) / (rect.height / previewScale)) * 100;
  setSpectrumConfig({
    ...spectrumConfig,
    x: Math.max(0, spectrumStartPos.current.sx + dx),
    y: Math.max(0, spectrumStartPos.current.sy + dy)
  });
}
// ใน handleMouseUp: draggingSpectrum.current = false
```

#### 2e. รวม spectrumConfig ใน script.json (export)
```typescript
// ใน scriptJson.projectInfo:
spectrum: spectrumConfig.enabled ? spectrumConfig : null,
```

---

### Step 3 — Render Engine (`cloud-render-engine/engine.js`)

#### 3a. อ่าน spectrumConfig จาก projectInfo
```javascript
const spectrum = projectInfo.spectrum || null;
```

#### 3b. สร้าง FFmpeg filter สำหรับ Spectrum
```javascript
function buildSpectrumFilter(spectrum, canvasWidth, canvasHeight, audioDuration) {
  if (!spectrum || !spectrum.enabled) return null;

  const x = Math.round((spectrum.x / 100) * canvasWidth);
  const y = Math.round((spectrum.y / 100) * canvasHeight);
  const w = Math.round((spectrum.width / 100) * canvasWidth);
  const h = spectrum.height;
  const color = spectrum.color.replace('#', '0x') + Math.round(spectrum.opacity / 100 * 255).toString(16).padStart(2, '0');

  if (spectrum.style === 'line') {
    // Line Wave
    return {
      filter: `showwaves=s=${w}x${h}:mode=line:colors=${color}:scale=sqrt`,
      overlay: `x=${x}:y=${y}`
    };
  } else {
    // Bar
    return {
      filter: `showfreqs=s=${w}x${h}:mode=bar:colors=${color}:fscale=log`,
      overlay: `x=${x}:y=${y}`
    };
  }
}
```

#### 3c. แทรก Spectrum filter เข้า FFmpeg buildArgs
```javascript
// ตรง filter_complex section เพิ่ม:
// [audio]showwaves=...[spectrum]
// [video_with_ost][spectrum]overlay=x=...:y=...[final]
const specFilter = buildSpectrumFilter(spectrum, canvasWidth, canvasHeight);
if (specFilter) {
  filterParts.push(`[0:a]${specFilter.filter}[spectrum]`);
  filterParts.push(`[current][spectrum]overlay=${specFilter.overlay}[current]`);
}
```

---

## ไฟล์ที่ต้องแก้ไข

| ไฟล์ | งาน |
|---|---|
| `studio-web/src/lib/store.ts` | เพิ่ม `SpectrumConfig` interface + state |
| `studio-web/src/app/studio/export/page.tsx` | UI controls + Placeholder บน Canvas |
| `cloud-render-engine/engine.js` | FFmpeg showwaves/showfreqs filter |

---

## Test Cases

- [ ] เปิด Spectrum → placeholder SVG ปรากฏบน Canvas
- [ ] Drag placeholder → ตำแหน่งอัปเดต real-time
- [ ] เลือก Line / Bar → preview SVG เปลี่ยน
- [ ] Cloud Render → MP4 มี Spectrum ตรงตำแหน่งที่กำหนด
- [ ] ปิด Spectrum → ไม่มี spectrum ใน MP4
- [ ] Export DNA → บันทึก spectrumConfig ลง JSON

---

## Notes

- FFmpeg `showwaves` และ `showfreqs` ทำงานกับ audio input โดยตรง ไม่ต้องมีไฟล์เพิ่ม
- เส้น Line Wave ใน Preview เป็น Static SVG (ไม่ขยับจริง) — animation จริงอยู่ใน MP4 เท่านั้น
- ถ้าต้องการ Real-time Preview ในอนาคต → ต้องใช้ Web Audio API (งานเพิ่มอีก ~2-3 ชั่วโมง)
