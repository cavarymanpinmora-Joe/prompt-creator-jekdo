# 🎬 Phase 5: Short System — 1-Minute Short Automation

> **เป้าหมาย:** สร้าง Short 1 นาทีจาก Main Video อัตโนมัติ — script → b-roll → render → upload  
> **กลยุทธ์:** แยกปุ่ม "สร้าง Short Script" ออกจาก Packaging + ใช้ pipeline render เดิมทั้งหมด  
> **Workflow:** สร้าง Main Video → Upload → กลับมากด Short Script → อัพ .zip → Render

### 🏗️ Architecture

```
[Packaging Engine - กล่อง 3]
    ↓ กด "🎬 สร้าง Short Script" (ปุ่มใหม่)
    ↓
[short_script.txt] ← structured format [LINE]/[BROLL]/[TEXT]
    ↓ รวมใน .zip หรือ download แยก
    ↓
[Shorts Queue] ← อัพ .zip จาก GDrive
    ↓
[TTS] → [Whisper Timestamp] → [Image Gen] → [Render 9:16]
         (ใช้ pipeline เดิมทั้งหมด)
```

---

## ✅ Checklist ภาพรวม

- [x] **Step 1:** แก้ Packaging — ตัด [1-Minute Short Script] ออก
- [x] **Step 2:** เพิ่มปุ่ม "🎬 สร้าง Short Script" แยก
- [ ] **Step 3:** แก้ Prompt กล่อง 3 → output `[LINE]` / `[BROLL]` / `[TEXT]`
- [ ] **Step 4:** สร้าง Shorts Queue UI (รับ .zip → parse → แสดงรายการ)
- [ ] **Step 5:** เพิ่ม Shorts Render Profile (1080×1920 vertical)
- [ ] **Step 6:** ทดสอบ End-to-End

---

## 📋 Step 1 — แก้ Packaging ตัด Short Script ออก
**ความยาก: ⭐☆☆☆☆ | เวลา: ~15 นาที**

- [x] เปิดไฟล์ prompt ของ Packaging Engine (พบใน `store.ts` และ `api.ts`)
- [x] หาส่วนที่ generate `[1-Minute Short Script]`
- [x] ตัดออกจาก prompt ทั้งสองไฟล์ เปลี่ยนเลขข้อ 6 → 5
- [ ] ทดสอบว่า Packaging ยัง output ส่วนอื่นครบ (titles, description, thumbnail, voice guide)

> ✅ ผลลัพธ์: ปุ่ม "สร้าง Packaging" ไม่มี Short Script ใน output อีกต่อไป

---

## 📋 Step 2 — เพิ่มปุ่ม "สร้าง Short Script"
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~30 นาที**

- [x] เพิ่มปุ่ม `🎬 สร้าง Short Script` ข้างปุ่ม "สร้าง Packaging" ใน UI (pink theme)
- [x] ปุ่มนี้ call AI ด้วย short script prompt + format [LINE]/[BROLL]/[TEXT]
- [x] Output เป็นไฟล์ `short_script.txt` — ปุ่ม download ใน UI
- [x] แสดง preview โดย output section สี pink (bg-pink-900/10)

> ✅ ผลลัพธ์: กดปุ่มได้ → ได้ `short_script.txt` พร้อมใช้

---

## 📋 Step 3 — แก้ Prompt กล่อง 3 (Short Script Prompt ใหม่)
**ความยาก: ⭐⭐⭐☆☆ | เวลา: ~1 ชั่วโมง**

> 💡 **นี่คือหัวใจหลัก** — prompt ต้องสร้าง structured output ที่ render engine อ่านได้

- [ ] ออกแบบ prompt ให้ output format นี้ต่อทุกบรรทัด:
  ```
  [LINE] คุณกำลังทำตัวเป็นคนดีหรือแค่เป็นคนขี้ขลาดกันแน่...
  [BROLL] person standing at crossroads, dramatic cinematic lighting, dark tone
  [TEXT] คนดี vs ขี้ขลาด?

  [LINE] คุณยอมให้ญาติพี่น้องยืมเงินทั้งที่รู้ว่าจะไม่ได้คืน...
  [BROLL] money exchanging hands reluctantly, sad expression, dark moody
  [TEXT] ยืมแล้วไม่คืน
  ```
- [ ] กำหนด rules ใน prompt:
  - `[BROLL]`: ภาษาอังกฤษ, สำหรับ image generation, ≤15 คำ
  - `[TEXT]`: ภาษาไทย, trigger text overlay, ≤5 คำ, กระชับ punchy
- [ ] ทดสอบ quality ของ broll prompts กับ image gen จริง
- [ ] ทดสอบว่า trigger text สื่อความหมายได้ดี

> ✅ ผลลัพธ์: `short_script.txt` พร้อม structured data ครบทุกบรรทัด

---

## 📋 Step 4 — Shorts Queue UI
**ความยาก: ⭐⭐⭐☆☆ | เวลา: ~1.5 ชั่วโมง**

> 💡 ดึง .zip จาก GDrive → อัพเข้า Queue → กด Render

- [ ] สร้างหน้า Shorts Queue (tab ใหม่หรือ section ใหม่ใน Studio)
- [ ] UI รับ .zip upload:
  ```
  ┌───────────────────────────────────────────┐
  │  🎬 Shorts Queue                          │
  │───────────────────────────────────────────│
  │  [ + อัพโหลด .zip จาก GDrive ]           │
  │───────────────────────────────────────────│
  │  ✅ EP.45 กับดักจิตวิทยา    [Rendered]   │
  │  ⏳ EP.46 คนชั้นกลาง        [▶ Render]   │
  │  ⏳ EP.47 ความสัมพันธ์      [▶ Render]   │
  └───────────────────────────────────────────┘
  ```
- [ ] Parse `short_script.txt` จาก .zip → แสดง preview lines
- [ ] ปุ่ม `▶ Render` ต่อ EP → ส่งต่อ render pipeline
- [ ] แสดงสถานะ: pending / rendering / done

> ✅ ผลลัพธ์: สามารถ batch render Short หลาย EP ได้จากหน้าเดียว

---

## 📋 Step 5 — Shorts Render Profile (9:16 Vertical)
**ความยาก: ⭐⭐⭐⭐☆ | เวลา: ~2 ชั่วโมง**

> 💡 ส่วนนี้ยากที่สุด — ต้องแก้ render engine ให้รู้จัก Shorts format

- [ ] เพิ่ม render profile `shorts` ใน engine:
  ```
  resolution: 1080 × 1920 (vertical)
  max_duration: 60 วินาที
  fps: 30
  ```
- [ ] Trigger text style สำหรับ Shorts (ต่างจาก Main Video):
  - ตำแหน่ง: กลางจอ หรือ upper-center
  - ขนาด: ใหญ่กว่า Main (เต็มจอ readable)
  - สไตล์: bold, contrasting color
- [ ] Map Whisper timestamps → b-roll image timing:
  - แต่ละ `[LINE]` = 1 ภาพ, duration = ความยาวเสียงของบรรทัดนั้น
- [ ] ทดสอบ render ≤60 วิ (YouTube Shorts limit)
- [ ] ทดสอบ crop/fit ภาพ horizontal → vertical ไม่ให้ตัดส่วนสำคัญ

> ✅ ผลลัพธ์: render engine สร้าง .mp4 vertical 9:16 ได้

---

## 📋 Step 6 — ทดสอบ End-to-End
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~30 นาที**

- [ ] เลือก EP จริงที่มี Main Video อยู่แล้ว
- [ ] กด "🎬 สร้าง Short Script" → ตรวจสอบ output format ถูกต้อง
- [ ] อัพ .zip เข้า Shorts Queue
- [ ] กด Render → ตรวจสอบ timing, visuals, trigger text
- [ ] ตรวจสอบ duration ≤60 วิ
- [ ] Upload ไป YouTube Shorts → ตรวจสอบ format ถูกต้อง

---

## 📊 สรุปเวลาทั้งหมด

| Step | งาน | ความยาก | เวลา |
|---|---|---|---|
| 1 | ตัด Short Script จาก Packaging | ⭐☆☆☆☆ | ~15 นาที |
| 2 | ปุ่ม "สร้าง Short Script" ใหม่ | ⭐⭐☆☆☆ | ~30 นาที |
| 3 | Prompt กล่อง 3 (structured output) | ⭐⭐⭐☆☆ | ~1 ชั่วโมง |
| 4 | Shorts Queue UI | ⭐⭐⭐☆☆ | ~1.5 ชั่วโมง |
| 5 | Shorts Render Profile 9:16 | ⭐⭐⭐⭐☆ | ~2 ชั่วโมง |
| 6 | ทดสอบ End-to-End | ⭐⭐☆☆☆ | ~30 นาที |
| **รวม** | | | **~5 ชั่วโมง 45 นาที** |

---

## ⚠️ ข้อควรระวัง

- **Whisper timing:** Short script มีบรรทัดสั้นๆ หลายบรรทัด — ต้องแน่ใจว่า Whisper จับ timestamp ได้ครบ
- **Image crop:** ภาพที่ gen มาจาก ComfyUI เป็น horizontal — ต้องกำหนด crop strategy สำหรับ vertical
- **Duration limit:** YouTube Shorts ต้อง ≤60 วิ — ถ้า TTS อ่านนานกว่านั้นต้องตัดหรือเร่งความเร็ว
- **[BROLL] quality:** prompt ภาษาอังกฤษต้องชัดเจนพอให้ image gen สร้างภาพตรงกับบรรทัด script

---

*อัปเดต: 2026-03-25 | Phase 4 🔜 → Phase 5 📋*
