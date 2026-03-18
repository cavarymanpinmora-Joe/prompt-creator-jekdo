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
- [x] **Step 5: Export (Asset Packaging)** (เสร็จแล้ว)
    - [x] ปรับโครงสร้าง `script.json` ให้ตรงตาม Engine Render (รองรับ B-Roll Filter)
    - [x] ระบบคิดชื่อคลิป/Description (Packaging Box 3)
    - [x] รวมไฟล์ DNA Cover ลง ZIP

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

## 🎬 Phase 4: YouTube & Social Integration (One-Click Upload)
- [ ] **YouTube Data API Setup**
    - [ ] ตั้งค่า OAuth คัดกรองสิทธิ์อัปโหลดวิดีโอ
    - [ ] ระบบจัดการ Token (Refresh Token) สำหรับผู้ใช้แต่ละคน
- [ ] **Automated Uploading**
    - [ ] ส่งไฟล์วิดีโอจาก Cloud Storage ขึ้น YouTube โดยตรง
    - [ ] ตั้งค่า Title, Description, Tags ตามที่ AI Packaging คิดไว้ให้สอดคล้อง
    - [ ] ระบบเลือก Privacy (Private/Unlisted/Public) และการตั้งเวลา (Schedule)

---

## 🌍 Phase 5: Production & Scaling (เดิมคือ Phase 4)
- [ ] Deploy Frontend ขึ้น Vercel
- [ ] เชื่อม Domain จริง
- [ ] ระบบจัดการ Storage สำหรับเก็บวิดีโอที่ Render เสร็จ

---

## 📝 บันทึกความคืบหน้าล่าสุด (Last Update: 2026-03-18)
- **สถานะ:** ✅ เสร็จสิ้น **Step 5: Export** เรียบร้อยแล้ว ระบบสามารถแพ็กไฟล์ ZIP ที่แม่นยำตามการเลือกเปิด/ปิดฉากของผู้ใช้ พร้อมเข้าสู่ Phase 3: Cloud Rendering
- **สรุปไฟล์ที่แก้ไขล่าสุด (Session นี้):**
    - `studio-web/src/lib/store.ts`: เพิ่ม `activeChunks` และ `activeCues` เพื่อบันทึกสถานะการเปิด/ปิดฉากแบบข้ามหน้าได้
    - `studio-web/src/app/studio/visuals/page.tsx`: ปรับปรุงให้ใช้ State จาก Store แทน Local State เพื่อความต่อเนื่อง
    - `studio-web/src/app/studio/export/page.tsx`: ปรับปรุง Logic การสร้าง ZIP ให้กรองฉาก (Scene) และ B-Roll ที่ผู้ใช้ปิดไว้ออกโดยอัตโนมัติ
- **ตัวแปรสำคัญสำหรับงานถัดไป (Phase 3: Cloud Rendering):**
    - `script.json`: ใบสั่งงานมาตรฐานที่จะถูกส่งเข้า Backend
    - `packaging.txt`: ข้อมูล Metadata สำหรับเตรียมอัปโหลดใน Phase 4
- **สิ่งที่ Agent ต้องทำต่อ:** เริ่มเตรียมโครงสร้างสำหรับ **Phase 3: Cloud Rendering Engine** โดยโฟกัสไปที่ระบบ BullMQ และระบบประมวลผลวิดีโอจากไฟล์ ZIP

