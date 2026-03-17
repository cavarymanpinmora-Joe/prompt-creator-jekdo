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
- **สถานะ:** จบงานส่วน "ตั้งค่า (Settings)" และ "ระบบเสียง (TTS)" ครบทุกค่ายตามดีไซน์ใหม่
- **สิ่งที่ Agent ต้องทำต่อ:** พอลูกค้าเปิดหัวข้อใหม่ ให้ AI อ่านไฟล์ `AI_PROJECT_CONTEXT.md` นี้เป็นอย่างแรกเพื่อต่องานที่ **"Step 4: Visuals"**
