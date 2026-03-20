# 🔧 VAS Render Engine — Bug Fix Handoff Document
> **วันที่:** 2026-03-20 | **Context:** สำหรับ AI Agent เครื่องอื่นที่จะมาแก้ต่อ
> **อ่านอันนี้ก่อนทำงาน ห้ามข้าม!**

---

## 📁 โครงสร้างโปรเจค (Project Structure)

```
prompt-creator-jekdo/
├── studio-web/                          ← Next.js Frontend
│   └── src/
│       ├── app/studio/
│       │   ├── layout.tsx               ← Header + Stepper Nav
│       │   ├── page.tsx                 ← Step 1: Ideator
│       │   ├── script/page.tsx          ← Step 2: Script
│       │   ├── voice/page.tsx           ← Step 3: Voice (TTS)
│       │   ├── visuals/page.tsx         ← Step 4: B-Roll Images
│       │   ├── export/page.tsx          ← Step 5: Director Mode + ZIP Build + Cloud Render
│       │   └── status/page.tsx          ← Step 6: Job Queue
│       └── lib/
│           ├── store.ts                 ← Zustand global state (all chunk data)
│           └── api.ts                   ← AI API calls
│
└── cloud-render-engine/                 ← Node.js Backend (runs on GCP)
    ├── server.js                        ← Express API (/render, /status, /download)
    ├── worker.js                        ← BullMQ worker (processes render jobs)
    └── engine.js                        ← Core FFmpeg render engine ← แก้หลักที่นี่
```

---

## 🎬 สถาปัตยกรรมการ Render (Layer System)

เมื่อกด Render, ระบบทำงานตามลำดับนี้:

```
[frontend export/page.tsx]
  → สร้าง ZIP file (script.json + audioFiles + imageFiles + cover_dna + overlay + bgm)
  → ส่ง FormData (ZIP + renderConfig JSON) ไปที่ POST /render ของ GCP server
  
[GCP server.js]
  → รับ ZIP, บันทึก, ส่งงานเข้า BullMQ queue

[GCP worker.js]
  → รับงาน, แตก ZIP, อ่าน script.json
  → เรียก engine.render(outputPath, progressCb, renderConfig)

[GCP engine.js — FFmpeg layer order]
  Layer 0: DNA Cover (cover_dna.png) → พื้นหลังตลอดคลิป
  Layer 1: Subtitles (.ass file) → burn-in บน base layer ทันที  ← มีบั๊กทั้ง font field และ data missing
  Layer 2: B-Roll Images (per scene, with fade in/out)
  Layer 3: Ambient Overlay (smoke/dust video)
  Audio: Voiceover concat + BGM ducking
```

---

## 🐛 รายการบั๊กทั้งหมด (5 บั๊ก)

### บั๊ก #1 — HOOK Scene ไม่แสดงในวิดีโอ [CRITICAL]

**อาการ:** ฉากแรก (Hook) ที่มีเสียงพากย์ + On-Screen Text แต่ไม่มี B-Roll Image → วิดีโอเริ่มจากฉาก 2 ทันที

**จุดที่สงสัย (ต้องตรวจสอบก่อน):**

1. ดาวน์โหลด ZIP จากหน้า Export แล้วเปิด `script.json` ดู scene 1 ว่ามีข้อมูลครบไหม:
   - ต้องมี `duration > 0`
   - ต้องมี `audioFile`
   - ต้องมี `onScreenText.text` ที่ไม่ว่าง
   
2. ถ้า `onScreenText.text` = `""` หรือ null → **Bug อยู่ที่ `export/page.tsx` บรรทัด 412:**
   ```js
   // ปัจจุบัน (อาจมีปัญหา):
   onScreenText: { text: chunk.cue, ... }
   // chunk.cue อาจเป็น "" ถ้า parseScript ไม่พบ [ON-SCREEN TEXT] marker
   ```

3. ถ้าข้อมูล scene 1 ครบ แต่ไม่แสดง → Bug อยู่ใน `engine.js` ฟังก์ชัน `generateAssFile`

**Fix ที่ต้องทำ (เพิ่ม debug log ใน worker.js ก่อน):**

**ไฟล์: `cloud-render-engine/worker.js`** (เพิ่ม log line เดียว)
```js
// หาบรรทัดที่มี engine.loadScript(scriptData)
engine.loadScript(scriptData);
console.log('[Debug] Scene 1 data:', JSON.stringify(scriptData.scenes[0], null, 2)); // ← เพิ่มบรรทัดนี้
```
แล้ว pm2 restart → ลอง render → ดู log → จะรู้ว่า scene 1 มีข้อมูลอะไรบ้าง

---

### บั๊ก #2 — Subtitle ไม่แบ่งเป็นท่อน ขึ้นพร้อมกันทั้งฉาก [CRITICAL]

**อาการ:** ซับไตเติ้ลแสดงทั้งเนื้อหาของฉากพร้อมกัน แทนที่จะแสดงทีละวลีตาม Whisper timestamps

**Root Cause:** ในไฟล์ `engine.js` ฟังก์ชัน `render()` ไม่ได้ส่ง subtitles data เข้าไปใน `generateAssFile()`

**ไฟล์: `cloud-render-engine/engine.js`**

หาบรรทัดนี้ (ประมาณบรรทัด 220-230):
```js
// ปัจจุบัน (ผิด):
if (renderConfig.enableSubs) {
    const tempAssPath = path.join(this.workDir, 'temp_subs.ass');
    try {
        this.generateAssFile(tempAssPath, renderConfig, subtitles, SCENE_GAP_SECONDS);
```

`subtitles` ตัวแปรนี้ถูกส่งมาเป็น parameter ของ `render(outputPath, onProgressCallback, config = {}, subtitles = null)` แต่ใน `worker.js` ไม่ได้ส่ง subtitles ไป!

**ไฟล์: `cloud-render-engine/worker.js`**

หาบรรทัดที่เรียก `engine.render(...)` (ประมาณ 60-80):
```js
// ปัจจุบัน (ผิด):
const result = await engine.render(outputPath, (pct) => {
    job.updateProgress(Math.round(pct));
}, renderConfig);

// แก้เป็น (ถูก):
// สร้าง subtitlesData array จาก scriptData.scenes
const subtitlesData = scriptData.scenes.map(scene => scene.subtitles || []);

const result = await engine.render(outputPath, (pct) => {
    job.updateProgress(Math.round(pct));
}, renderConfig, subtitlesData);  // ← เพิ่ม subtitlesData
```

**ผลลัพธ์:** ซับไตเติ้ลจะแสดงทีละวลีตาม Whisper timestamps ที่บันทึกไว้ใน `chunk.subtitles` array

---

### บั๊ก #3 — Font Size ใน Preview ≠ ใน Video จริง [MAJOR]

**อาการ:** ตั้งค่า fontSize = 48px ใน Director Mode Preview → วิดีโอจริงตัวอักษรใหญ่หรือเล็กกว่ามาก

**Root Cause:** Preview canvas ใน Next.js มีขนาดประมาณ **640px กว้าง × 360px สูง** (9:16 = 360×640) แต่วิดีโอจริงคือ **1080p** → scale factor ต่างกัน

**สูตรที่ถูกต้อง:**
```
fontSize ใน video = fontSize ใน canvas × (videoHeight / canvasHeight)
```

ตัวอย่าง: canvas สูง 640px (9:16), video สูง 1080px → scale = 1080/640 = 1.6875
ถ้าตั้ง 48px ใน canvas → จะได้ 48 × 1.6875 = **81px ใน video** (ใหญ่กว่าที่เห็นมาก)

**Fix มี 2 ทาง (เลือกทางใดทางหนึ่ง):**

**ทาง A (แนะนำ) - แก้ใน `export/page.tsx`:**
ส่ง canvas dimensions ไปด้วยใน script.json แล้วให้ engine คำนวณเอง

**ไฟล์: `studio-web/src/app/studio/export/page.tsx`** ประมาณบรรทัด 410-415:
```js
// หา canvasRef.current ขนาดจริง  
const canvasHeight = canvasRef.current?.offsetHeight || 640;
const canvasWidth = canvasRef.current?.offsetWidth || 360;

// แล้วส่งไปใน scriptJson.projectInfo:
scriptJson.projectInfo.canvasWidth = canvasWidth;
scriptJson.projectInfo.canvasHeight = canvasHeight;
```

**ไฟล์: `cloud-render-engine/engine.js`** ในฟังก์ชัน `generateAssFile()`:
```js
// เพิ่มการ scale fontSize ก่อนใช้งาน
const canvasH = /* this.script.projectInfo.canvasHeight || */ 640; // fallback 640
const scaleFont = resHeight / canvasH;

// แล้วเวลาใช้ fontSize ของ OST:
const fontSize = Math.round((ost.fontSize || 48) * scaleFont * resScale);
```

**ทาง B - แก้โดยปรับ Preview canvas size ให้ match video resolution:**
ใน `export/page.tsx` ให้ canvas element แสดง preview ที่ขนาด 1080p แล้ว scale down ด้วย CSS transform เพื่อให้ pixel-perfect

---

### บั๊ก #4 — BGM ไม่ดัง [MAJOR]

**อาการ:** อัปโหลด BGM ไฟล์ใน UI แต่วิดีโอที่ render ออกมาไม่มีเสียงเพลงพื้นหลัง

**Root Cause:** `bgmFile` ถูกใส่ใน ZIP (`bgm.mp3`) แต่ `engine.js` หาไฟล์ด้วย:
```js
// engine.js ประมาณบรรทัด 390:
bgmPath = path.join(this.workDir, this.script.projectInfo.bgMusic);
```
แต่ `bgMusic` field ใน `script.json → projectInfo` **ไม่ได้ถูกเซ็ต!** ใน `export/page.tsx` มีแค่ `zip.file('bgm.mp3', bgmFile)` แต่ไม่ได้เพิ่ม `bgMusic: 'bgm.mp3'` ใน projectInfo

**ไฟล์: `studio-web/src/app/studio/export/page.tsx`** ประมาณบรรทัด 443-450:

```js
// ปัจจุบัน (ขาด bgMusic field):
const scriptJson: Record<string, unknown> = {
    projectInfo: {
        title: ..., subtitleFont, subtitleFontSize, ...
    },
    scenes,
};
// ...
if (bgmFile) zip.file(`bgm.${bgmFile.name.split('.').pop() || 'mp3'}`, bgmFile);

// แก้เป็น (เพิ่ม bgMusic ใน projectInfo):
const bgmExt = bgmFile ? bgmFile.name.split('.').pop() || 'mp3' : null;
const scriptJson: Record<string, unknown> = {
    projectInfo: {
        title: ..., subtitleFont, subtitleFontSize, ...,
        bgMusic: bgmExt ? `bgm.${bgmExt}` : undefined,   // ← เพิ่มบรรทัดนี้
    },
    scenes,
};
```

---

### บั๊ก #5 — Overlay (Smoke/Dust) ไม่แสดง [MAJOR]

**อาการ:** เปิด Overlay toggle + อัปโหลดไฟล์ `overlay.mp4` ใน UI แต่วิดีโอไม่มีเอฟเฟกต์

**Root Cause:** `overlay.mp4` ถูกใส่ใน ZIP แต่ `customOverlayPath` ใน `renderConfig` ไม่ได้ถูกเซ็ต → engine ไม่รู้ว่ามีไฟล์นี้

**ไฟล์: `studio-web/src/app/studio/export/page.tsx`** ประมาณบรรทัด 468-474:

```js
// ปัจจุบัน (ขาด overlay config):
formData.append('renderConfig', JSON.stringify({
    enableFade: fadeEnabled,
    fadeDuration: fadeDuration,
    resolutionHeight: resolutionHeight,
    enableZoom: false,
    orientation: orientation,
}));

// แก้เป็น (เพิ่ม overlay + bgm + intro/outro):
formData.append('renderConfig', JSON.stringify({
    enableFade: fadeEnabled,
    fadeDuration: fadeDuration,
    resolutionHeight: resolutionHeight,
    enableZoom: false,
    orientation: orientation,
    enableBgm: !!bgmFile,                                    // ← เพิ่ม
    bgmDuckingVolume: bgmVolume !== undefined ? bgmVolume : 0.15, // ← เพิ่ม
    bgmIntroDelay: introDuration || 0,                      // ← เพิ่ม
    bgmOutroDelay: outroDuration || 0,                      // ← เพิ่ม
    overlayOpacity: overlayEnabled ? (overlayOpacity || 0.5) : 0,  // ← เพิ่ม
    // NOTE: customOverlayPath จะถูก set โดย worker.js จาก ZIP เอง
}));
```

**ไฟล์: `cloud-render-engine/worker.js`** ต้องเพิ่มการตั้งค่า path หลังแตก ZIP:
```js
// หาจุดที่ engine.loadScript(scriptData) อยู่ แล้วเพิ่มก่อนหน้านั้น:
const overlayPath = path.join(workDir, 'overlay.mp4');
if (fs.existsSync(overlayPath)) {
    renderConfig.customOverlayPath = overlayPath;
    renderConfig.enableBgm = true; // จะตรวจ bgm ด้วย
}
const bgmPath = path.join(workDir, scriptData.projectInfo?.bgMusic || 'bgm.mp3');
if (fs.existsSync(bgmPath)) {
    renderConfig.customBgmPath = bgmPath;
}
```

---

### บั๊ก #6 — Field Name Mismatch: `font` vs `fontFamily` [MINOR]

**อาการ:** Font ที่แสดงในวิดีโออาจไม่ตรงกับที่เลือก (แต่ default เป็น Kanit ทำให้ไม่ค่อยสังเกต)

**Root Cause:**
- `export/page.tsx` บรรทัด 412: ส่ง `font: sceneOst.font`
- `engine.js` บรรทัด 74: อ่าน `ost.fontFamily || 'Kanit'`

Field ชื่อไม่ตรงกัน → `fontFamily` จะ undefined → ใช้ default Kanit เสมอ

**Fix (เลือก 1 วิธี):**

Option A - แก้ใน engine.js:
```js
// เปลี่ยนจาก:
const fontFamily = ost.fontFamily || 'Kanit';
// เป็น:
const fontFamily = ost.fontFamily || ost.font || 'Kanit';
```

Option B - แก้ใน export/page.tsx บรรทัด 412:
```js
// เปลี่ยนจาก:
onScreenText: { text: chunk.cue, x: sceneOst.x, y: sceneOst.y, fontSize: sceneOst.fontSize, font: sceneOst.font, glowEffect: sceneOst.glowEffect }
// เป็น:
onScreenText: { text: chunk.cue, x: sceneOst.x, y: sceneOst.y, fontSize: sceneOst.fontSize, fontFamily: sceneOst.font, glowEffect: sceneOst.glowEffect }
```

---

## 📋 ลำดับการแก้ที่แนะนำ

```
1. แก้ บั๊ก #6 (1 บรรทัด, ง่าย, ทำก่อน)
2. แก้ บั๊ก #2 (subtitle split, สำคัญที่สุด)
   → แก้ worker.js ส่ง subtitlesData เข้า engine.render()
3. แก้ บั๊ก #4 (BGM) + บั๊ก #5 (Overlay) พร้อมกัน
   → แก้ export/page.tsx เพิ่ม fields ใน projectInfo + renderConfig
   → แก้ worker.js ตั้ง customOverlayPath/customBgmPath
4. แก้ บั๊ก #3 (Font Size)
   → ต้องวัด canvas size จริงก่อนแล้วค่อย implement
5. Debug บั๊ก #1 (Hook scene)
   → เพิ่ม log ใน worker.js ก่อน แล้วดู output
```

---

## 🚀 วิธี Deploy หลังแก้โค้ด

**สำหรับ Frontend (studio-web):**
```bash
cd studio-web
npm run build
pm2 restart studio-web
```

**สำหรับ Backend (cloud-render-engine) บน GCP:**
```bash
# Push โค้ดขึ้น GitHub ก่อน
git add .
git commit -m "fix: render engine bugs"
git push origin feature/Automation-Studio

# แล้ว SSH เข้า GCP แล้วรัน:
cd ~/video-render-engine
git pull origin feature/Automation-Studio
cd cloud-render-engine
pm2 restart all
pm2 logs --lines 30
```

---

## 🏗️ Context เพิ่มเติม

- **GCP Server IP:** `136.110.23.3`
- **Render API Port:** `3001`
- **PM2 Services:** `render-api` (server.js) + `render-worker` (worker.js)
- **Branch:** `feature/Automation-Studio`
- **Repo:** `https://github.com/JekdoTH/prompt-creator-jekdo.git`
- **Font Directory บน GCP:** `~/video-render-engine/cloud-render-engine/fonts/`
- **ฟอนต์ที่ติดตั้งแล้ว:** Kanit, Sarabun, NotoSansThai, Inter, Prompt, Mitr (Regular + Bold ทุกตัว)

---

## ❓ คำถามที่ต้องถามผู้ใช้ก่อนแก้

1. **Hook scene debug:** หลังเพิ่ม log ใน worker.js แล้วลอง render → ส่ง log output มาให้ดู
2. **Canvas size:** ใน Director Mode Preview, canvas แสดงที่ขนาดกี่ px? (ดูได้จาก Browser DevTools → Inspect canvas element)
3. **BGM Volume:** ค่า `bgmVolume` ที่ใช้ควรเป็น 0-1 (0.15 = 15%) หรือ 0-100%?
