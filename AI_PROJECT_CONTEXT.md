# 🚀 Project Roadmap: AI Video Automation Studio (Cloud Edition)

ไฟล์นี้ใช้สำหรับ "ส่งไม้ออก" (Handoff) ระหว่างเครื่องบ้านและที่ทำงาน เพื่อให้ AI Agent ลำดับขั้นตอนการทำงานได้ต่อเนื่อง

---

## 🛠️ Phase 2: Finalize Studio Steps (เป้าหมายคืนนี้)
- [x] **Step 1: Ideator & Persona** (เสร็จแล้ว)
- [x] **Step 2: Script Generator** (เสร็จแล้ว)
- [x] **Step 3: Voice (TTS)** (เสร็จแล้ว - แก้ปัญหา Kie.ai taskId และ State Persistence)
- [x] **Step 4: Visuals (Image Generation)** (เสร็จแล้ว)
    - [x] เชื่อม Logic คิด Prompt ภาพกับ Persona Box 3 (Image Prompt Index)
    - [x] ตรวจสอบระบบ Generate All และภาพลง State ให้ครบ
- [ ] **Step 5: Export (Asset Packaging)**
    - [ ] ปรับโครงสร้าง `script.json` ให้ตรงตาม Engine Render
    - [ ] ระบบคิดชื่อคลิป/Description (Packaging Box 3)
    - [ ] รวมไฟล์ DNA Cover ลง ZIP

---

## ☁️ Phase 3: Cloud Rendering Engine (GCP Backend)
- [ ] **Infrastructure Setup (GCP)**
    - [ ] เตรียม Server: Ubuntu 24.04 (IP: 34.87.54.169)
    - [ ] ติดตั้ง Node.js 22 + FFmpeg
    - [ ] ตั้งค่า Redis (BullMQ Queue) สำหรับจัดการงาน Render
- [ ] **Rendering Backend Development**
    - [ ] Port logic จาก `engine.js` (Desktop) มาเป็น Node.js Backend
    - [ ] ระบบประมวลผลวิดีโอจากไฟล์ ZIP (Assets)
- [ ] **Web Integration**
    - [ ] ปรับหน้า Export ให้ส่ง ZIP ไปยัง Server แทนการดาวน์โหลด
    - [ ] ระบบเช็ค Status และรับ Link Download วิดีโอ (MP4)

---

## 🌍 Phase 4: Production & Scaling
- [ ] Deploy Frontend ขึ้น Vercel
- [ ] เชื่อม Domain จริง
- [ ] ระบบจัดการ Storage สำหรับเก็บวิดีโอที่ Render เสร็จ

---

## 📝 บันทึกความคืบหน้าล่าสุด (Last Update: 2026-03-18)
- **สถานะ:** ✅ เสร็จสิ้น **Step 4: Visuals** พร้อมระบบ **DNA Cover Upload** และแก้ปัญหา **State Persistence** ในหน้า Voice เรียบร้อยแล้ว กำลังเตรียมตัวเข้าสู่ Step 5: Export
- **สรุปไฟล์ที่แก้ไขวันนี้:**
    - `studio-web/src/lib/store.ts`: เพิ่ม `dnaCoverUrl`, แก้ไข Logic Persistence ของเสียง และอัปเดตโมเดล Google Image
    - `studio-web/src/lib/api.ts`: เสริมความแกร่งให้ `STRICT VERBATIM RULE` และปรับปรุง Kie.ai taskId Rendering
    - `studio-web/src/app/studio/visuals/page.tsx`: ระบบอัปโหลด DNA Cover และเชื่อม Logic คิด Image Prompt จาก Persona
    - `studio-web/src/app/studio/voice/page.tsx`: แก้ไขปัญหาเสียงหายเมื่อเปลี่ยนหน้า (State Persistence) และปรับปรุง UI
- **ตัวแปรสำคัญสำหรับงานถัดไป (Step 5: Export):**
    - `parsedChunks`: อาร์เรย์หลักที่เก็บทั้ง Script, AudioUrl และ ImageUrl (หัวใจของการ Export)
    - `packagingPrompt` (Box 3): เทมเพลตสำหรับสร้างชื่อคลิป (Titles) และคำบรรยาย (Description)
    - `dnaCoverUrl`: ภาพพื้นหลังสำหรับ Layer 0 ของ Engine Render
- **สิ่งที่ Agent ต้องทำต่อ:** เริ่มพัฒนา **Step 5: Export** โดยสร้างระบบรวบรวมข้อมูลจาก `parsedChunks` และ `packagingPrompt` เพื่อแพ็กเป็น ZIP ไฟล์ พร้อม `script.json` สำหรับ Cloud Engine

