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

## 📝 บันทึกความคืบหน้าล่าสุด (Last Update: 2026-03-19)
- **สถานะ:** ✅ เสร็จสิ้นการจัดวาง UI หน้า **Step 5: Export** ระดับโปรแกรมตัดต่อวิดีโอ (Unified Editor) และแก้บั๊ก API เรียบร้อยแล้ว ตอนนี้กำลังเตรียมพร้อมเต็มที่เพื่อเข้าสู่ **Phase 3: Cloud Rendering Engine**
- **สรุปไฟล์ที่แก้ไขล่าสุด (Session นี้):**
    - `studio-web/src/app/studio/export/page.tsx`: รีดีไซน์หน้าจอใหม่ทั้งหมด จัดกลุ่ม Subtitle และ Media Assets ไว้ Sidebar ซ้าย, เพิ่มระบบ Multi-line สำหรับ On-Screen Title, และ **ออกแบบ Timeline ใหม่** โดยเชื่อมรวม B-Roll เข้าไปซ้อนเป็น Layer 1 ภายใต้กล่อง Scene เดียวกันกับ DNA Cover
    - `studio-web/src/lib/api.ts`: แก้ไขบั๊ก Error 500 ของ Flux / Phoenix โดยเติมพาธ `/api/phoenix` ให้เรียกใช้งาน Cloudflare Worker ได้ถูกต้อง
    - `studio-web/src/lib/store.ts`: เพิ่มตัวแปร `selectedBrollIndex` สำหรับควบคุมการพรีวิวเลเยอร์ย่อยบน Canvas
- **ตัวแปรสำคัญสำหรับงานถัดไป (Phase 3: Cloud Rendering):**
    - `dnaCoverUrl` และ `parsedChunks` (ที่มี `visualCues` ซ้อนอยู่ด้านใน): โครงสร้างตัวแปรเหล่านี้ต้องเตรียมถูกส่งเข้าไปพร้อมกับ `script.json` ใน ZIP เพื่อยิงไปหา GCP Backend
    - `script.json`: ใบสั่งงานมาตรฐานที่จะถูกส่งเข้า Backend เพื่อประมวลผลวิดีโอ
- **สิ่งที่ Agent ต้องทำต่อ:** เริ่มเตรียมโครงสร้างสำหรับ **Phase 3: Cloud Rendering Engine** โดยโฟกัสไปที่ระบบ BullMQ บน GCP และระบบประมวลผลวิดีโอจากไฟล์ ZIP

