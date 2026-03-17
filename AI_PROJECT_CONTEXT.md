# 🚀 Project Roadmap: AI Video Automation Studio (Cloud Edition)

ไฟล์นี้ใช้สำหรับ "ส่งไม้ออก" (Handoff) ระหว่างเครื่องบ้านและที่ทำงาน เพื่อให้ AI Agent ลำดับขั้นตอนการทำงานได้ต่อเนื่อง

---

## 🛠️ Phase 2: Finalize Studio Steps (เป้าหมายคืนนี้)
- [x] **Step 1: Ideator & Persona** (เสร็จแล้ว)
- [x] **Step 2: Script Generator** (เสร็จแล้ว)
- [x] **Step 3: Voice (TTS)** (เสร็จแล้ว - กู้ Kie/ElevenLabs คืนชีพแล้ว)
- [ ] **Step 4: Visuals (Image Generation)**
    - [ ] เชื่อม Logic คิด Prompt ภาพกับ Persona Box 3 (Image Prompt Index)
    - [ ] ตรวจสอบระบบ Generate All และภาพลง State ให้ครบ
- [ ] **Step 5: Export (Asset Packaging)**
    - [ ] ปรับโครงสร้าง `script.json` ให้ตรงตาม Engine Render
    - [ ] ระบบคิดชื่อคลิป/Description (Packaging Box 3)
    - [ ] รวมไฟล์ DNA Cover ลง ZIP

---

## ☁️ Phase 3: Cloud Rendering Engine (แผนพรุ่งนี้)
- [ ] **GCP Server Setup**
    - [ ] ติดตั้ง Express.js + Node.js 22 บน Server
    - [ ] ลง FFmpeg และ Redis
- [ ] **Rendering API Development**
    - [ ] Port โค้ด `engine.js` จาก Desktop มาเป็น Cloud Engine
    - [ ] เซตระบบ Queue (Bull/Redis) รับงาน Render
- [ ] **Full Integration**
    - [ ] ปรับ Web ให้ส่ง ZIP ไปที่ Server แทนการโหลดลงเครื่อง
    - [ ] ระบบเช็ค Status (Rendering... 50%... Done)
    - [ ] ระบบรับ Link Download วิดีโอ MP4

---

## 🌍 Phase 4: Production & Scaling
- [ ] Deploy Frontend ขึ้น Vercel
- [ ] เชื่อม Domain จริง
- [ ] ระบบจัดการ Storage สำหรับเก็บวิดีโอที่ Render เสร็จ

---

## 📝 บันทึกความคืบหน้าล่าสุด (Last Update: 2026-03-17)
- **สถานะ:** 🛠️ แก้ไขปัญหา Gemini 404 Error, ระบบ JSON Persona และแก้ Syntax Error ใน `api.ts` เรียบร้อยแล้ว (Web กลับมาใช้งานได้ปกติ)
- **สรุปไฟล์ที่แก้ไข:**
    - `api.ts` (studio-web): เพิ่มระบบ Retry 3 ครั้ง, แก้ Prompt Conflict เรื่องชื่อช่อง และ **แก้ไข Syntax Error** จากการ Inject Code ผิดตำแหน่ง
    - `store.ts` (studio-web): แก้ Default Model IDs และระบบ Migrate LocalStorage อัตโนมัติ
    - `SettingsModal.tsx`: อัปเดต UI Dropdown และค่า Value ให้ตรงกับ API ล่าสุด
    - `main.js` (Root): อัปเดต Model ID เริ่มต้นและระบบ Fallback
    - `api.js` (Video-Automation-Studio): อัปเดต Model ID ให้ใช้งานได้จริง
- **ตัวแปรสำคัญสำหรับ Phase ถัดไป:**
    - `geminiModel`: ต้องใช้ `gemini-3-flash-preview` หรือ `gemini-3.1-pro-exp-03-25` เท่านั้น (ห้ามใช้ชื่อสั้น)
    - `geminiTtsModel`: `gemini-2.5-flash-preview-tts`
- **สิ่งที่ Agent ต้องทำต่อ:** เริ่มงานที่ **"Step 4: Visuals"** เชื่อมต่อการคิด Prompt ภาพจาก Persona ให้เข้ากับระบบ Image Generation
