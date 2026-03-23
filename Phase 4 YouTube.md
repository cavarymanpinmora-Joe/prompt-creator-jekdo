# 🎬 Phase 4: YouTube Integration — One-Click Upload

> **เป้าหมาย:** Render เสร็จ → กดปุ่มเดียว → วิดีโอขึ้น YouTube อัตโนมัติ  
> **กลยุทธ์:** Copy `youtubeService.js` จาก Shorty V61 มาใช้ ลดเวลาจาก ~12 ชม. เหลือ ~3 ชม.  
> **ไฟล์อ้างอิง:** `Shorty_V61_windows/resources/app_extracted/src/services/youtubeService.js`

---

## ✅ Checklist ภาพรวม

- [ ] **Step 1:** ตั้งค่า Google Cloud Console (OAuth Credentials)
- [ ] **Step 2:** Copy & ปรับ `youtubeService.js` ลง GCP Backend
- [ ] **Step 3:** สร้าง OAuth Callback Endpoint บน GCP
- [ ] **Step 4:** สร้าง Tab ใหม่ "Channel Manager" ใน Web Studio
- [ ] **Step 5:** เชื่อม Export Page → Upload Button
- [ ] **Step 6:** ทดสอบ Upload + Schedule จริง

---

## 📋 Step 1 — Google Cloud Console Setup
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~30 นาที**

- [ ] ไปที่ [console.cloud.google.com](https://console.cloud.google.com)
- [ ] เปิดใช้งาน **YouTube Data API v3** (APIs & Services → Library)
- [ ] สร้าง **OAuth 2.0 Client ID** (Web Application)
  - Redirect URI: `http://YOUR_GCP_IP:3001/auth/youtube/callback`
- [ ] กำหนด **OAuth Consent Screen**
  - Scope: `youtube.upload` + `youtube`
  - Mode: Testing (ใช้ส่วนตัว ไม่ต้อง verify)
- [ ] บันทึก **Client ID** และ **Client Secret** ไว้ใช้ Step ถัดไป

> ⚠️ YouTube ต้องใช้ OAuth 2.0 เท่านั้น — ใช้ Service Account ไม่ได้

---

## 📋 Step 2 — Copy & ปรับ youtubeService.js ลง GCP Backend
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~30 นาที**

- [ ] Copy `youtubeService.js` จาก Shorty V61 ไปไว้ที่:
  ```
  cloud-render-engine/youtube/youtubeService.js
  ```
- [ ] เพิ่ม `googleapis` ใน `package.json`:
  ```bash
  npm install googleapis
  ```
- [ ] สร้างไฟล์ `cloud-render-engine/youtube/token-store.js`
  - เก็บ Refresh Token แยกตาม Channel ID
  - เขียน/อ่านจากไฟล์ `channels.json` (เหมือน Shorty)
- [ ] ใส่ Client ID / Client Secret ใน `.env`:
  ```
  YOUTUBE_CLIENT_ID=xxx
  YOUTUBE_CLIENT_SECRET=xxx
  YOUTUBE_REDIRECT_URI=http://YOUR_GCP_IP:3001/auth/youtube/callback
  ```
- [ ] รองรับ **หลาย Channel** ได้ทันที (ใช้ `setActiveChannel(channelId)` จาก Shorty)

---

## 📋 Step 3 — OAuth Callback Endpoint บน GCP
**ความยาก: ⭐⭐⭐☆☆ | เวลา: ~1 ชั่วโมง**

- [ ] เพิ่ม Routes ใน `server.js` ของ GCP Backend:
  ```
  GET  /auth/youtube/connect     → redirect ไป Google Auth URL
  GET  /auth/youtube/callback    → รับ code → แลก token → บันทึก
  POST /youtube/upload           → รับ videoPath + metadata → upload
  POST /youtube/schedule         → upload + ตั้งเวลา publish
  GET  /youtube/channels         → ดึงรายการ Channel ที่ connect แล้ว
  ```
- [ ] บันทึก Refresh Token ลง `channels.json` หลัง Connect สำเร็จ
- [ ] ทดสอบ Connect Channel ทีละ Channel
- [ ] ทดสอบ Refresh Token อัตโนมัติ

---

## 📋 Step 4 — Tab ใหม่ "Channel Manager" ใน Web Studio
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~1 ชั่วโมง**

> 💡 **ทำไมต้อง Tab ใหม่?** เพื่อแยก Channel แนวต่างๆ (Finance, Lifestyle, Podcast ฯลฯ) ออกจากกัน ไม่ให้ปนกับ AI Studio

- [ ] เพิ่ม Menu "Channel Manager" ใน Sidebar (ใต้ AI Studio / System Factory)
- [ ] สร้างหน้า `/channel-manager` ใน Next.js
- [ ] UI ภายในหน้า:
  ```
  [ + เพิ่ม YouTube Channel ]
  ────────────────────────────
  ✅ @FinanceThailand  [Default] [Upload] [ลบ]
  ✅ @LifestyleChannel           [Upload] [ลบ]
  ⬜ @PodcastChannel  [Connect YouTube]
  ```
- [ ] ปุ่ม "Connect YouTube" → เปิด OAuth flow ใหม่แต่ละ Channel
- [ ] แสดง Channel Name, Icon, จำนวน Subscriber หลัง Connect

---

## 📋 Step 5 — เชื่อม Export Page → Upload Button
**ความยาก: ⭐⭐☆☆☆ | เวลา: ~30 นาที**

- [ ] เพิ่ม Section "📺 Upload to YouTube" ในหน้า Export (ใต้ Cloud Render)
- [ ] UI ใน Export:
  ```
  [ Select Channel: @FinanceThailand ▼ ]
  Title:       [auto-filled จาก AI Packaging]
  Description: [auto-filled]
  Tags:        [auto-filled]
  Privacy:     [Private ▼]
  Schedule:    [ ] วันที่/เวลา
  Thumbnail:   [auto = DNA Cover Image]
  
  [ 🚀 Upload to YouTube ]
  ```
- [ ] ดึง Title/Description/Tags จาก AI Packaging Store อัตโนมัติ
- [ ] ใช้ DNA Cover Image เป็น Thumbnail อัตโนมัติ
- [ ] แสดง Progress Bar ระหว่าง Upload

---

## 📋 Step 6 — ทดสอบ Upload จริง
**ความยาก: ⭐⭐⭐☆☆ | เวลา: ~30 นาที**

- [ ] ทดสอบ Upload วิดีโอแบบ Private
- [ ] ทดสอบ Schedule Upload ล่วงหน้า
- [ ] ทดสอบ Thumbnail อัปโหลดพร้อมวิดีโอ
- [ ] ทดสอบ Retry อัตโนมัติเมื่อ Internet หลุด
- [ ] ทดสอบสลับ Channel (Multi-Channel)
- [ ] ตรวจสอบ Token Refresh ทำงานถูกต้อง

---

## 📊 สรุปเวลาทั้งหมด

| Step | งาน | เวลา |
|---|---|---|
| 1 | Google Cloud Console | ~30 นาที |
| 2 | Copy & ปรับ youtubeService.js | ~30 นาที |
| 3 | OAuth Callback Endpoint | ~1 ชั่วโมง |
| 4 | Tab Channel Manager | ~1 ชั่วโมง |
| 5 | Export Page Upload Button | ~30 นาที |
| 6 | ทดสอบ | ~30 นาที |
| **รวม** | | **~4 ชั่วโมง** |

---

## ⚠️ ข้อควรระวัง

- **YouTube API Quota:** 10,000 units/วัน → upload ได้ ~6 วิดีโอ/วัน (ฟรี)
- **OAuth Testing Mode:** รองรับ 100 users — สำหรับใช้คนเดียวพอครับ
- **Multi-Channel:** แต่ละ Channel ต้อง Connect OAuth แยก 1 ครั้งต่อ Channel

---

*อัปเดต: 2026-03-23 | Phase 3 ✅ → Phase 4 🔜*
