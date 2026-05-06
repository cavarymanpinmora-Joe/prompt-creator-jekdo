# 🎬 Phase 4: YouTube Integration — One-Click Upload (Personal Use)

> **เป้าหมาย:** Render เสร็จ → กดปุ่มเดียว → วิดีโอขึ้น YouTube อัตโนมัติ  
> **กลยุทธ์:** Standalone mini web app แยกจาก Web Studio หลัก — ใช้คนเดียว ไม่ต้อง multi-user  
> **ไฟล์อ้างอิง:** `Shorty_V61_windows/resources/app_extracted/src/services/youtubeService.js`

### 🏗️ Architecture

```
cloud-render-engine/
  youtube-uploader/         ← standalone folder แยกจาก main
    server.js               ← Express เล็กๆ รัน port :3002
    public/
      index.html            ← Single HTML upload page
    youtubeService.js       ← copy จาก Shorty V61
    tokens.json             ← เก็บ refresh token (gitignore)
    .env
```

---

## ✅ Checklist ภาพรวม

- [ ] **Step 0:** สร้าง `youtube-uploader/` folder structure (standalone)
- [ ] **Step 1:** ตั้งค่า Google Cloud Console (OAuth Credentials)
- [ ] **Step 2:** Copy & ปรับ `youtubeService.js` ลง `youtube-uploader/`
- [ ] **Step 3:** One-Time OAuth Setup (ทำครั้งเดียวจบ)
- [ ] **Step 4:** สร้าง Simple HTML Upload Page
- [ ] **Step 5:** ทดสอบ Upload + Schedule จริง

---

## 📋 Step 0 — สร้าง Standalone Folder Structure
**ความยาก: ⭐☆☆☆☆ | เวลา: ~15 นาที**

- [ ] สร้าง folder `cloud-render-engine/youtube-uploader/`
- [ ] สร้าง `package.json` และติดตั้ง dependencies:
  ```bash
  npm init -y
  npm install express googleapis dotenv multer
  ```
- [ ] สร้างไฟล์โครงสร้างเริ่มต้น:
  ```
  youtube-uploader/
    server.js
    youtubeService.js
    tokens.json          ← สร้างเป็น {} ว่างๆ
    .env
    .gitignore           ← ใส่ tokens.json, .env
    public/
      index.html
  ```
- [ ] เพิ่ม `tokens.json` และ `.env` ใน `.gitignore`

---

## 📋 Step 1 — Google Cloud Console Setup
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~30 นาที**

- [ ] ไปที่ [console.cloud.google.com](https://console.cloud.google.com)
- [ ] เปิดใช้งาน **YouTube Data API v3** (APIs & Services → Library)
- [ ] สร้าง **OAuth 2.0 Client ID** (Web Application)
  - Redirect URI: `http://localhost:3002/auth/callback`
- [ ] กำหนด **OAuth Consent Screen**
  - Scope: `youtube.upload` + `youtube`
  - Mode: **Testing** (ใช้ส่วนตัว ไม่ต้อง verify)
  - เพิ่ม email ตัวเองเป็น Test User
- [ ] บันทึก **Client ID** และ **Client Secret** ไว้ใช้ Step ถัดไป

> ⚠️ YouTube ต้องใช้ OAuth 2.0 เท่านั้น — ใช้ Service Account ไม่ได้

---

## 📋 Step 2 — Copy & ปรับ youtubeService.js
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~30 นาที**

- [ ] Copy `youtubeService.js` จาก Shorty V61 ไปไว้ที่:
  ```
  cloud-render-engine/youtube-uploader/youtubeService.js
  ```
- [ ] ปรับ token storage ให้อ่าน/เขียนจาก `tokens.json` ในเครื่องเดียวกัน (ไม่ต้องแยกตาม user)
- [ ] ใส่ Client ID / Client Secret ใน `.env`:
  ```
  YOUTUBE_CLIENT_ID=xxx
  YOUTUBE_CLIENT_SECRET=xxx
  YOUTUBE_REDIRECT_URI=http://localhost:3002/auth/callback
  PORT=3002
  ```

> 💡 **Personal Use:** ไม่ต้องทำ multi-channel token management — เก็บ token เดียวใน `tokens.json` พอ

---

## 📋 Step 3 — One-Time OAuth Setup
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~30 นาที**

> 💡 **ทำครั้งเดียวจบ** — Refresh Token ไม่หมดอายุ ตราบใดที่ไม่ revoke

- [ ] สร้าง Routes ใน `server.js` (เฉพาะที่จำเป็น):
  ```
  GET  /auth/setup      → เปิด browser ไป Google Auth URL (ทำครั้งแรกครั้งเดียว)
  GET  /auth/callback   → รับ code → แลก token → บันทึกลง tokens.json
  POST /upload          → รับ videoPath + metadata → upload ไป YouTube
  POST /upload/schedule → upload + ตั้งเวลา publish
  ```
- [ ] หลัง setup สำเร็จ → `tokens.json` จะมี `refresh_token` → ใช้ได้ถาวร
- [ ] ทดสอบ Refresh Token อัตโนมัติ (googleapis จัดการให้อัตโนมัติ)

---

## 📋 Step 4 — Simple HTML Upload Page
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~45 นาที**

> 💡 **ไม่ต้องใช้ Next.js** — plain HTML + fetch เพียงพอสำหรับใช้คนเดียว

- [ ] สร้าง `public/index.html` — UI อย่างง่าย:
  ```
  ┌─────────────────────────────────────┐
  │  🎬 YouTube Uploader                │
  │─────────────────────────────────────│
  │  Video File:  [เลือกไฟล์ / Path]   │
  │  Title:       [________________]   │
  │  Description: [________________]   │
  │  Tags:        [________________]   │
  │  Privacy:     [Private ▼]          │
  │  Schedule:    [ ] วันที่/เวลา      │
  │  Thumbnail:   [เลือกรูป]           │
  │                                     │
  │  [████████░░░░░░] 60% uploading...  │
  │                                     │
  │        [ 🚀 Upload to YouTube ]     │
  └─────────────────────────────────────┘
  ```
- [ ] ใช้ `fetch` POST ไปที่ `/upload` บน Express server
- [ ] แสดง Progress Bar ระหว่าง Upload (ใช้ Server-Sent Events หรือ polling)
- [ ] Auto-fill metadata จากไฟล์ `render-output/metadata.json` ถ้ามี

---

## 📋 Step 5 — ทดสอบ Upload จริง
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~30 นาที**

- [ ] ทดสอบ Upload วิดีโอแบบ **Private** (ปลอดภัยที่สุดสำหรับ test)
- [ ] ทดสอบ Schedule Upload ล่วงหน้า
- [ ] ทดสอบ Thumbnail อัปโหลดพร้อมวิดีโอ
- [ ] ทดสอบ Retry อัตโนมัติเมื่อ Internet หลุด
- [ ] ตรวจสอบ Token Refresh ทำงานถูกต้อง (ทดสอบโดยลบ access_token ออกจาก tokens.json)

---

## 📊 สรุปเวลาทั้งหมด

| Step | งาน | เวลา |
|---|---|---|
| 0 | สร้าง Standalone Folder Structure | ~15 นาที |
| 1 | Google Cloud Console | ~30 นาที |
| 2 | Copy & ปรับ youtubeService.js | ~30 นาที |
| 3 | One-Time OAuth Setup | ~30 นาที |
| 4 | Simple HTML Upload Page | ~45 นาที |
| 5 | ทดสอบ | ~30 นาที |
| **รวม** | | **~2 ชั่วโมง 20 นาที** |

---

## ⚠️ ข้อควรระวัง

- **YouTube API Quota:** 10,000 units/วัน → upload 1 วิดีโอ ≈ 1,600 units → ได้ ~6 วิดีโอ/วัน (ฟรี)
- **OAuth Testing Mode:** รองรับ 100 test users — ใช้คนเดียวพอครับ ไม่ต้อง verify
- **Refresh Token:** อย่า revoke หรือเปลี่ยน password Google — token จะหมดอายุทันที
- **tokens.json:** ห้าม commit ขึ้น Git เด็ดขาด — ใส่ใน `.gitignore` ตั้งแต่ต้น
- **Security:** เนื่องจากใช้ส่วนตัว ไม่ต้องทำ authentication layer — แต่ถ้า deploy บน GCP ให้ bind localhost เท่านั้น

---

*อัปเดต: 2026-03-25 | Phase 3 ✅ → Phase 4 🔜 | ปรับเป็น Personal Use / Standalone App*
