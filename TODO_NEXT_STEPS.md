# AI Studio & Video Automation Studio - แผนงาน

## ✅ สิ่งที่ทำสำเร็จแล้ว (Completed)
1. **AI Studio (Web App)**:
    - แก้ไขให้ระบบจำไฟล์เสียง (Audio Persistence) ในกล่องที่ 3 ไม่หายเวลาเปลี่ยนหน้า
    - ปรับปรุงการสร้าง `script.json` ใน ZIP ให้มีโครงสร้าง `projectInfo` และ `scenes` ที่ถูกต้อง
2. **Video Automation Studio (Desktop App)**:
    - แก้ไข Bug การถอดความ (Transcription) ของ Groq API ให้รองรับ Node v24 (ใช้ Native Fetch + Blob)
    - แก้ไข Bug "The file name is not valid" (Sanitization) โดยการลบอักขระพิเศษออกจากชื่อไฟล์ตอนบันทึกวิดีโอ
3. **✅ DNA Cover + B-Roll Overlay System (ใหม่ - 14 มีนาคม 2026)**:
    - อัปเกรด `engine.js` ให้ใช้ระบบ DNA Base Image + B-Roll Overlay
    - **Layer 0:** ภาพปก DNA (`cover_dna.png/jpg`) แสดงตลอดคลิป
    - **Layer 1:** ข้อความ Title / Subtitle (เปลี่ยนตามฉาก)
    - **Layer 2 (บนสุด):** ภาพ B-Roll ทับมิดทั้งจอ (ทับทั้งภาพ DNA และข้อความ)
    - เพิ่ม UI "B-Roll Duration" ให้กำหนดเวลาได้ (Default: 30 วินาที)
    - แก้ Bug `subtitles is not defined` ใน `generateAssFile`
    - ส่ง `subtitles` object ผ่าน IPC ไปยัง engine อย่างถูกต้อง

---

## ✅ แก้ไขเสร็จแล้ว (14 มีนาคม 2026 — Session 2)
4. **DNA Cover Upload ใน Web App (Box 4)**:
    - เพิ่ม UI Upload + Preview + Remove ภาพปก DNA ใน `index.html` (Box 4)
    - เพิ่มฟังก์ชัน `studioUploadDnaCover()` และ `studioRemoveDnaCover()` ใน `main.js`
    - เก็บภาพใน `studioState.dnaCoverImage` (url, filename, originalName)
    - แก้ `studioDownloadZip()` ให้ใส่ `cover_dna.png/jpg` ลง ZIP อัตโนมัติ + เพิ่ม `dnaCover` field ใน `script.json`
5. **Audio Duration จริง (แก้ปัญหาวิดีโอสั้นเกินไป)**:
    - เพิ่ม `getAudioDuration()` helper ใน `studioDownloadZip()` ใช้ Web Audio API (`decodeAudioData`)
    - คำนวณความยาวเสียงจริงของแต่ละท่อน แล้วใส่ค่า `duration` จริงลง `script.json` (แทน hardcode `5`)
    - อัพเดต `renderExportSummary()` ให้แสดงสถานะ DNA Cover ใน Box 5
6. **อัพเดตเอกสาร**: ปรับปรุง `AI_PROJECT_CONTEXT.md` และ `TODO_NEXT_STEPS.md`

---

## 🚧 สิ่งที่ควรทำต่อ (Next Task)
### ทดสอบ End-to-End
- สร้าง ZIP จาก Web App แล้วนำเข้า Desktop App เพื่อตรวจสอบว่า:
    1. ภาพ `cover_dna` ถูกนำไปใช้เป็น Layer 0 ได้ถูกต้อง
    2. `duration` ใน `script.json` ตรงกับความยาวเสียงจริง
    3. วิดีโอเรนเดอร์ออกมาความยาวถูกต้อง

### ปรับปรุงเพิ่มเติม (Optional)
- เพิ่ม Drag & Drop สำหรับ DNA Cover Upload
- แสดง Audio Duration แต่ละท่อนใน UI ก่อน Export

---

**บันทึกเพิ่มเติม:**
- โค้ดล่าสุดอยู่ที่กิ่ง (Branch): `feature/tts-tone-control`
- แนะนำให้ดึงโค้ดล่าสุดด้วยคำสั่ง `git pull` ก่อนเริ่มงานที่เครื่องอื่นครับ
- ระบบ DNA Cover ต้องวางไฟล์ `cover_dna.png` หรือ `cover_dna.jpg` ไว้ใน ZIP ที่สร้างจาก Web App

*ลงชื่อ: Antigravity AI (14 มีนาคม 2026)*
