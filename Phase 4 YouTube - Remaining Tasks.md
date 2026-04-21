# Phase 4 YouTube Intelligence Hub — Remaining Tasks

> Last updated: 2026-04-21
> Status: Core UI & Data Workflow เสร็จครบ — เหลือ Integration, Enhancement, และ Polish

---

## สถานะ Features ที่เสร็จแล้ว

| # | Feature | Route | Status |
|---|---------|-------|--------|
| 1 | Channels (Workspace Hub) | `/youtube/channels` | ✅ Done |
| 2 | Strategy Canvas | `/youtube/strategy` | ✅ Done |
| 3 | Content Planner (Pipeline) | `/youtube/planner` | ✅ Done |
| 4 | AI Content Coach | `/youtube/coach` | ✅ Done |
| 5 | Competitor & Channel Analyzer | `/youtube/analyzer` | ✅ Done (upgraded) |
| 6 | Video Performance Log | `/youtube/performance` | ✅ Done |
| 7 | Uploader (Draft + Queue) | `/youtube/uploader` | ✅ Done (offline mode) |
| 8 | Overview Dashboard | `/youtube` | ✅ Done |

---

## สิ่งที่เหลือต้องทำ

### 🔴 Priority: High

#### 1. YouTube Data API v3 + OAuth 2.0
- [ ] ต่อ Google OAuth 2.0 login flow (consent screen → token exchange)
- [ ] เก็บ access token + refresh token อย่างปลอดภัย
- [ ] ดึง channel info อัตโนมัติ (subscribers, total views, video count)
- [ ] ดึง video list + analytics per video (views, CTR, retention, likes)
- [ ] ดึง YouTube Analytics API สำหรับ Performance Log (auto-fill metrics)
- [ ] อัปโหลดวิดีโอจริงผ่าน YouTube Upload API
- [ ] Scheduled publish ผ่าน API

#### 2. Overview Dashboard Enhancement
- [ ] แสดง Planner pipeline summary (กี่ idea, กี่ script, กี่ filmed...)
- [ ] แสดง Performance highlights (top performing video, worst CTR)
- [ ] แสดง Strategy Canvas completion % per workspace
- [ ] Quick actions (สร้าง idea ใหม่, log video, new analysis session)

#### 3. Data Integrity & Cross-feature Sync
- [ ] เมื่อ Planner item ถึง "published" → prompt ให้สร้าง Performance Log entry
- [ ] เมื่อ Performance Log มีข้อมูล → AI Coach ดึง historical performance เป็น context
- [ ] Analyzer "What to Steal" → suggest เป็น Planner ideas ได้

---

### 🟡 Priority: Medium

#### 4. AI Coach Enhancements
- [ ] Streaming response (แสดงผล AI ทีละบรรทัด)
- [ ] Save AI results เป็น history / bookmark ได้
- [ ] เพิ่มโหมด "Script Outline Generator" — ใส่ title → ได้โครงสร้าง script
- [ ] เพิ่มโหมด "Thumbnail Copywriter" — ใส่ title → ได้ text สำหรับ thumbnail
- [ ] เพิ่มโหมด "Description + Tags Generator"
- [ ] ใช้ Performance data เป็น context: "คลิปที่ CTR สูงสุดมี title แบบนี้..."

#### 5. Content Calendar View
- [ ] เพิ่ม Calendar UI (month/week view) ใน Planner
- [ ] Drag & drop เลื่อน target date
- [ ] Color-code ตาม Content Pillar
- [ ] แสดง published videos จาก Performance Log ใน calendar ด้วย

#### 6. Analyzer + AI Auto-analysis
- [ ] ใส่ YouTube channel URL → AI วิเคราะห์ช่องอัตโนมัติ (ดึง public data)
- [ ] สรุป top 10 videos, title patterns, upload frequency
- [ ] Auto-fill Topic Clusters, Title Patterns, Thumbnail Patterns จาก AI
- [ ] Compare 2 channels side-by-side

#### 7. Performance Analytics Dashboard
- [ ] Chart: views trend over time (line chart)
- [ ] Chart: CTR distribution (bar chart)
- [ ] Chart: performance by Content Pillar (radar/bar)
- [ ] Chart: best posting day/time heatmap
- [ ] Top 5 / Bottom 5 videos table

---

### 🟢 Priority: Low

#### 8. Export & Sharing
- [ ] Export Strategy Canvas เป็น PDF / image
- [ ] Export Planner เป็น CSV / Google Sheets
- [ ] Export Performance data เป็น CSV
- [ ] Share Analyzer session เป็น link (read-only)

#### 9. Multi-user & Cloud Sync
- [ ] ย้ายจาก localStorage → database (Supabase / Firebase)
- [ ] Multi-user access control
- [ ] Real-time sync ระหว่างอุปกรณ์

#### 10. Notification & Reminders
- [ ] เตือนเมื่อถึง target date ของ Planner item
- [ ] เตือนเมื่อยังไม่ log performance หลังจาก publish 48 ชม.
- [ ] Weekly summary: กี่คลิปลง, avg views, pipeline progress

#### 11. Template Library
- [ ] Template สำหรับ Strategy Canvas (ช่อง education, entertainment, business)
- [ ] Template สำหรับ Analyzer (pre-filled questions for different niches)
- [ ] Title formula library (50+ proven patterns)

---

## Architecture Notes

### Stores (Zustand + localStorage persist)
| Store | File | Key |
|-------|------|-----|
| Workspaces | `youtube-store.ts` | `youtube-workspaces` |
| Strategy | `youtube-strategy-store.ts` | `youtube-strategy` |
| Planner | `youtube-planner-store.ts` | `youtube-planner` |
| Uploader | `youtube-uploader-store.ts` | `youtube-uploader` |
| Analyzer | `youtube-analyzer-store.ts` | `youtube-analyzer` |
| Performance | `youtube-performance-store.ts` | `youtube-performance` |

### AI Integration
- ใช้ `callAI()` จาก `src/lib/api.ts`
- รองรับ: **Gemini**, **OpenAI**, **WaveSpeed**, **KIE (Claude)**
- Provider ถูกเลือกจาก Settings page (`aiProvider` field)
- ถ้าไม่มี API key → fallback เป็น copy prompt mode

### Isolation
- ทุกไฟล์ YouTube อยู่ใน `/app/youtube/*` และ `/lib/youtube-*`
- ไม่แตะ Studio / Fashion code เดิมเลย
- Navigation ผ่าน `YoutubeModuleNav.tsx` component เท่านั้น

---

## Recommended Next Steps (ลำดับแนะนำ)

1. **ทดสอบ UI ทุกหน้า** บน port 3001 — กรอกข้อมูลจริง ดูว่า flow ลื่นมั้ย
2. **ต่อ YouTube OAuth** — เริ่มจาก read-only (ดึง channel info + video list)
3. **เพิ่ม Calendar View** ใน Planner — เพราะจะเห็น pipeline ชัดขึ้นมาก
4. **เพิ่ม AI Coach modes** — Script Outline + Description Generator
5. **Dashboard charts** — เริ่มจาก simple bar chart ของ views by pillar
