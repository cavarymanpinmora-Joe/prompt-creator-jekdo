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
- **สถานะ:** ✅ เสร็จสิ้น **Step 1-4 Performance & Logic Refinement**, อัปเกรดระบบ **Auto Persona Generation** ด้วยกลไก **Static Rule Injection** เพื่อป้องกัน AI รวบเนื้อหากฎกติกา (B-Roll, TTS, On-Screen Text) พร้อมเริ่ม Step 5: Export อย่างเต็มรูปแบบ
- **สรุปไฟล์ที่แก้ไข:**
    - `studio-web/src/lib/api.ts`: สั่งทำลายกลไกการสรุปความของ AI โดยการฝัง `[STRICT VERBATIM RULE]` และล็อคกฎสำคัญแบบคำต่อคำ 100% ครบทั้ง 3 Persona Boxes
    - `AI_PROJECT_CONTEXT.md`: อัปเดตบันทึกเทคนิคและการวิเคราะห์ปัญหา AI Summarization
- **ตัวแปรสำคัญสำหรับ Phase ถัดไป:**
    - `rolePrompt` (Box 1): เก็บกฎ B-Roll และ TTS ที่สมบูรณ์ (หัวใจของ Step 2-3)
    - `packagingPrompt` (Box 3): แหล่งข้อมูล Image Prompt Template และ YouTube Metadata (หัวใจของ Step 4-5)
    - `parsedChunks`: ข้อมูลรวมบทพูดและ Image URLs ที่จะนำไปบรรจุลง `script.json` ใน Step 5
- **สิ่งที่ Agent ต้องทำต่อ:** เริ่มงานที่ **"Step 5: Export (Asset Packaging)"** โดยการนำโครงสร้างจาก Box 3 มาคิดชื่อคลิป/Description และแพ็กไฟล์ Asset (Voice + Image + Script) ลง ZIP เพื่อส่งให้ Cloud Engine ใน Phase 3
