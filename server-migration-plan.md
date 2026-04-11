# Server Migration Plan — VAS Suite (Video Automation Studio)

> **เป้าหมาย:** ย้ายทุก service ไปยัง account ใหม่ โดยใช้ spec เดิม ทุกอย่างต้องทำงานได้ 100% เหมือนเดิม
> **สำคัญที่สุด:** Cloud Render Engine ต้อง render video ได้ถูกต้องทุกกรณี

---

## สถาปัตยกรรมปัจจุบัน (Current Architecture)

```
┌─────────────┐       ┌──────────────────┐       ┌─────────────────────────────────┐
│  Frontend   │──────▶│   Vercel          │──────▶│  Cloud Render VM (GCP)          │
│  (Next.js)  │       │   (Hosting)       │ proxy │  Ubuntu 24.04                   │
│  studio-web │       │                   │ ────▶ │  IP: 136.110.57.246:3001        │
└─────────────┘       └──────────────────┘       │  Node.js 22 + FFmpeg + Redis     │
                              │                   │  server.js (API) + worker.js     │
                              │                   │  engine.js (FFmpeg render logic)  │
                              ▼                   │  fonts/ (151 ไฟล์)               │
                      ┌──────────────────┐       │  gdrive.js → Google Drive Upload │
                      │   Supabase       │       └─────────────────────────────────┘
                      │   (Auth + DB)    │                     │
                      │   Tables:        │                     ▼
                      │   - user_profiles│              ┌──────────────┐
                      │   - user_personas│              │ Google Drive │
                      │   - notes        │              │ (Video/ZIP)  │
                      └──────────────────┘              └──────────────┘
```

---

## Services ที่ต้องย้าย (5 รายการ)

| # | Service | Platform | ความสำคัญ |
|---|---------|----------|-----------|
| 1 | Frontend (studio-web) | Vercel | สูง |
| 2 | Cloud Render Engine | GCP VM | **สูงสุด** |
| 3 | Supabase (Auth + DB) | Supabase | สูง |
| 4 | GitHub Repository | GitHub | กลาง |
| 5 | Google Drive Upload | Google Cloud | กลาง |

---

## STEP 1: สร้าง Supabase Project ใหม่

### 1.1 สร้าง Project
1. ไปที่ https://supabase.com → Login ด้วย account ใหม่
2. สร้าง New Project → เลือก Region ใกล้ที่สุด (Singapore แนะนำ)
3. ตั้ง Database Password → **บันทึกไว้ให้ดี**
4. รอ project พร้อม → จด **Project URL** และ **Anon Key** ไว้

### 1.2 สร้าง Database Tables
ไปที่ SQL Editor → รัน SQL ทีละ block:

```sql
-- Table 1: user_profiles (เก็บ settings ของ user)
create table if not exists user_profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  settings jsonb default '{}',
  "updatedAt" timestamptz default now()
);

alter table user_profiles enable row level security;

create policy "Users can read own profile"
  on user_profiles for select using (auth.uid() = id);

create policy "Users can upsert own profile"
  on user_profiles for insert with check (auth.uid() = id);

create policy "Users can update own profile"
  on user_profiles for update using (auth.uid() = id);
```

```sql
-- Table 2: user_personas (เก็บ persona configs)
create table if not exists user_personas (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  personas jsonb default '{}',
  "updatedAt" timestamptz default now()
);

alter table user_personas enable row level security;

create policy "Users can read own personas"
  on user_personas for select using (auth.uid() = user_id);

create policy "Users can insert own personas"
  on user_personas for insert with check (auth.uid() = user_id);

create policy "Users can update own personas"
  on user_personas for update using (auth.uid() = user_id);
```

```sql
-- Table 3: notes (Note Panel)
create table if not exists notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  title text default '',
  content text default '',
  tags text[] default '{}',
  "createdAt" timestamptz default now(),
  "updatedAt" timestamptz default now()
);

alter table notes enable row level security;

create policy "Users can read own notes"
  on notes for select using (auth.uid() = user_id);

create policy "Users can insert own notes"
  on notes for insert with check (auth.uid() = user_id);

create policy "Users can update own notes"
  on notes for update using (auth.uid() = user_id);

create policy "Users can delete own notes"
  on notes for delete using (auth.uid() = user_id);
```

### 1.3 ตั้งค่า Auth
1. ไปที่ Authentication → Providers
2. เปิด Email Provider (ตามที่ใช้อยู่)
3. ถ้ามี OAuth (Google, GitHub) → ตั้งค่า Client ID/Secret ใหม่ตาม account ใหม่

### 1.4 สร้าง User Account ใหม่
1. Authentication → Users → Invite User
2. สร้าง user สำหรับตัวเองและ user อื่นที่ต้องใช้

---

## STEP 2: ย้าย GitHub Repository

### 2.1 Transfer หรือ Fork
**วิธี A — Transfer Ownership (แนะนำ):**
1. GitHub → Repository Settings → Danger Zone → Transfer Repository
2. ใส่ username ของ account ใหม่
3. Accept transfer ใน account ใหม่

**วิธี B — สร้างใหม่:**
1. สร้าง repo ใหม่ใน account ใหม่
2. เปลี่ยน remote:
```bash
git remote set-url origin https://github.com/NEW_ACCOUNT/prompt-creator-jekdo.git
git push --all
```

---

## STEP 3: ย้าย Vercel Frontend

### 3.1 สร้าง Vercel Project ใหม่
1. Login Vercel ด้วย account ใหม่
2. Import Git Repository (จาก Step 2)
3. Root Directory: `studio-web`
4. Framework: Next.js

### 3.2 ตั้ง Environment Variables ใน Vercel
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co     ← จาก Step 1
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...               ← จาก Step 1
```

### 3.3 ตรวจสอบ Domain
- ถ้ามี custom domain → ย้าย DNS มาชี้ Vercel project ใหม่
- ถ้าใช้ .vercel.app → จดชื่อ URL ใหม่

### 3.4 Deploy ทดสอบ
1. Push code หรือกด Redeploy ใน Vercel Dashboard
2. เปิด URL → ต้องเห็นหน้า Login
3. Login → ต้องเข้า Studio ได้ปกติ

---

## STEP 4: ย้าย Cloud Render Engine (⚠️ สำคัญที่สุด)

### 4.1 สร้าง VM ใหม่บน GCP (Account ใหม่)

**Spec ที่ต้องตรงกัน:**
```
OS:       Ubuntu 24.04 LTS
vCPU:     ขั้นต่ำ 2 cores (แนะนำ 4)
RAM:      ขั้นต่ำ 8 GB (แนะนำ 16)
Disk:     ขั้นต่ำ 50 GB SSD
Network:  Static External IP (จดไว้ → NEW_IP)
Firewall: เปิด port 3001 (TCP) สำหรับ render API
```

### 4.2 ติดตั้ง Dependencies บน VM ใหม่

SSH เข้า VM แล้วรันทีละ block:

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Install FFmpeg (ต้องมี libass สำหรับ subtitle)
sudo apt install -y ffmpeg

# Install Redis
sudo apt install -y redis-server
sudo systemctl enable redis-server
sudo systemctl start redis-server

# ตรวจสอบ
node -v      # ต้องได้ v22.x.x
ffmpeg -version   # ต้องมี --enable-libass
redis-cli ping    # ต้องได้ PONG
```

### 4.3 Clone Repository และ Setup

```bash
# Clone repo
cd ~
git clone https://github.com/NEW_ACCOUNT/prompt-creator-jekdo.git
cd prompt-creator-jekdo/cloud-render-engine

# Install dependencies
npm install
```

### 4.4 สร้าง .env บน VM ใหม่

```bash
nano .env
```

ใส่เนื้อหา:
```env
# Server
PORT=3001

# Redis (local)
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

# Directories (เปลี่ยน username ตาม VM ใหม่)
OUTPUT_DIR=/home/NEW_USERNAME/prompt-creator-jekdo/cloud-render-engine/outputs
WORK_DIR=/home/NEW_USERNAME/prompt-creator-jekdo/cloud-render-engine/workdirs

# Google Drive Upload (OAuth2 — ดู Step 5)
GDRIVE_CLIENT_ID=xxxxxxxx
GDRIVE_CLIENT_SECRET=xxxxxxxx
GDRIVE_REFRESH_TOKEN=xxxxxxxx
```

### 4.5 คัดลอก Fonts

**⚠️ สำคัญมาก — ฟอนต์ต้องครบ 100% ไม่งั้น subtitle จะพัง**

วิธีที่ 1 — Copy จาก VM เก่า:
```bash
# บน VM เก่า
cd ~/prompt-creator-jekdo/cloud-render-engine
tar czf fonts-backup.tar.gz fonts/

# Upload ไป VM ใหม่ (ใช้ scp หรือ gsutil)
scp fonts-backup.tar.gz NEW_USER@NEW_IP:~/prompt-creator-jekdo/cloud-render-engine/

# บน VM ใหม่
cd ~/prompt-creator-jekdo/cloud-render-engine
tar xzf fonts-backup.tar.gz
```

วิธีที่ 2 — ถ้า fonts อยู่ใน git:
```bash
# fonts จะมาพร้อม git clone อยู่แล้ว — ตรวจสอบจำนวน:
ls fonts/ | wc -l
# ต้องได้ ~151 ไฟล์
```

### 4.6 คัดลอก service-account.json (สำหรับ GDrive)

```bash
# Copy จาก VM เก่า
scp OLD_USER@OLD_IP:~/prompt-creator-jekdo/cloud-render-engine/service-account.json \
    ~/prompt-creator-jekdo/cloud-render-engine/service-account.json
```

> **หมายเหตุ:** ถ้าต้องการ GDrive account ใหม่ ต้องสร้าง Service Account ใหม่ใน Google Cloud Console → ดู Step 5

### 4.7 สร้าง Directories

```bash
mkdir -p outputs uploads workdirs
```

### 4.8 ทดสอบ Render Engine

```bash
# Terminal 1: Start API Server
node server.js
# ต้องเห็น: 🚀 Cloud Render API running on port 3001

# Terminal 2: Start Worker
node worker.js
# ต้องเห็น: 🎬 Cloud Render Worker started. Waiting for jobs...

# Terminal 3: Health Check
curl http://localhost:3001/health
# ต้องได้: {"status":"ok","time":"..."}
```

### 4.9 ตั้ง Process Manager (pm2)

```bash
# Install pm2
sudo npm install -g pm2

# Start services
pm2 start server.js --name "render-api"
pm2 start worker.js --name "render-worker"

# Auto-restart on reboot
pm2 startup
pm2 save

# ตรวจสอบ
pm2 list
pm2 logs
```

---

## STEP 5: ย้าย Google Drive Upload

### วิธี A — ใช้ OAuth2 เดิม (ง่ายสุด)
ถ้ายังใช้ Google account เดิม → แค่ copy credentials เดิมลง .env ของ VM ใหม่ (ทำไปแล้วใน Step 4.4)

### วิธี B — ใช้ Google Account ใหม่
1. ไปที่ https://console.cloud.google.com → Login ด้วย account ใหม่
2. สร้าง Project ใหม่
3. เปิด Google Drive API
4. สร้าง OAuth2 Credentials:
   - Application type: Web application
   - Authorized redirect URIs: `https://developers.google.com/oauthplayground`
5. ไปที่ https://developers.google.com/oauthplayground
   - ใส่ Client ID + Secret
   - Authorize Drive API scope: `https://www.googleapis.com/auth/drive.file`
   - Exchange code → ได้ Refresh Token
6. ใส่ค่าทั้ง 3 ลง .env:
   ```
   GDRIVE_CLIENT_ID=xxxxx
   GDRIVE_CLIENT_SECRET=xxxxx
   GDRIVE_REFRESH_TOKEN=xxxxx
   ```
7. แก้ **FOLDER_ID** ใน `gdrive.js` (line 7):
   ```javascript
   const FOLDER_ID = 'NEW_FOLDER_ID_HERE';
   ```
   - สร้าง folder ใหม่ใน Google Drive
   - Copy folder ID จาก URL: `drive.google.com/drive/folders/XXXXXXXXXX`

---

## STEP 6: อัปเดต IP ใน Code (⚠️ ขั้นตอนสำคัญ)

หลังได้ **NEW_IP** จาก VM ใหม่ ต้องแก้ 3 จุด:

### 6.1 next.config.ts
```
ไฟล์: studio-web/next.config.ts (line 9)
เปลี่ยน: "http://136.110.57.246:3001/:path*"
เป็น:    "http://NEW_IP:3001/:path*"
```

### 6.2 vercel.json
```
ไฟล์: vercel.json (line 5)
เปลี่ยน: "http://136.110.57.246:3001/:path*"
เป็น:    "http://NEW_IP:3001/:path*"
```

### 6.3 store.ts (default value)
```
ไฟล์: studio-web/src/lib/store.ts (line 189)
เปลี่ยน: cloudRenderApi: 'http://136.110.57.246:3001'
เป็น:    cloudRenderApi: 'http://NEW_IP:3001'
```

### 6.4 Commit & Deploy
```bash
git add .
git commit -m "chore: update render server IP to new VM"
git push
```
→ Vercel จะ auto-deploy

---

## STEP 7: End-to-End Verification Checklist

### 7.1 Frontend
- [ ] เปิด Vercel URL → เห็นหน้า Login
- [ ] Login สำเร็จ → เข้า Studio
- [ ] Settings Modal → บันทึก API keys → refresh แล้วค่ายังอยู่
- [ ] Note Panel → สร้าง/แก้/ลบ note ได้ปกติ
- [ ] Persona → สร้าง/ลบ persona ได้ปกติ

### 7.2 Script Generation
- [ ] สร้าง script → AI generate สำเร็จ
- [ ] B-ROLL ปรากฏในสคริปต์ถูกต้อง
- [ ] TTS generate เสียงได้ปกติ

### 7.3 Cloud Render (⚠️ ทดสอบทุกข้อ)
- [ ] Health check: `curl http://NEW_IP:3001/health` → `{"status":"ok"}`
- [ ] Export page → กดส่ง Render → ขึ้นสถานะ "waiting"
- [ ] Worker ประมวลผล → progress ขึ้นเรื่อยๆ
- [ ] Render เสร็จ → Download MP4 ได้
- [ ] **ตรวจสอบคุณภาพ MP4:**
  - [ ] DNA Cover แสดงถูกต้อง
  - [ ] B-Roll ภาพแทรกถูกตำแหน่ง
  - [ ] Subtitle แสดงถูกต้อง (ฟอนต์ไม่หาย)
  - [ ] เสียง TTS sync กับภาพ
  - [ ] BGM (ถ้ามี) เล่นถูกต้อง
- [ ] Google Drive → ไฟล์ MP4 + ZIP ถูก upload เข้า folder

### 7.4 Shorts Render
- [ ] ส่ง render-shorts → ได้ vertical video 1080×1920
- [ ] Subtitle + overlay ถูกต้อง

### 7.5 Fashion Studio
- [ ] สร้างภาพ Fashion ได้ปกติ
- [ ] สร้าง Video จากภาพได้ปกติ
- [ ] Download ภาพ/วิดีโอ ได้ปกติ

---

## Rollback Plan (ถ้ามีปัญหา)

1. **เปลี่ยน IP กลับ** → แก้ next.config.ts, vercel.json, store.ts กลับเป็น 136.110.57.246
2. **Supabase เก่า** → เปลี่ยน env vars ใน Vercel กลับเป็น project เก่า
3. **VM เก่ายังไม่ต้องลบ** → เก็บไว้อย่างน้อย 7 วัน หลังย้ายเสร็จสมบูรณ์

---

## สรุป Environment Variables ทั้งหมด

### Vercel (studio-web)
| Variable | ค่า | แหล่งที่มา |
|----------|-----|------------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxxx.supabase.co` | Supabase Dashboard → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGciOi...` | Supabase Dashboard → Settings → API |

### GCP VM (.env)
| Variable | ค่า | แหล่งที่มา |
|----------|-----|------------|
| `PORT` | `3001` | คงเดิม |
| `REDIS_HOST` | `127.0.0.1` | คงเดิม (local Redis) |
| `REDIS_PORT` | `6379` | คงเดิม |
| `OUTPUT_DIR` | `/home/NEW_USER/.../outputs` | เปลี่ยน path ตาม VM ใหม่ |
| `WORK_DIR` | `/home/NEW_USER/.../workdirs` | เปลี่ยน path ตาม VM ใหม่ |
| `GDRIVE_CLIENT_ID` | `xxxxx` | Google Cloud Console |
| `GDRIVE_CLIENT_SECRET` | `xxxxx` | Google Cloud Console |
| `GDRIVE_REFRESH_TOKEN` | `xxxxx` | OAuth Playground |

### ไฟล์ที่ต้อง Copy แยก (ไม่อยู่ใน Git)
| ไฟล์ | ตำแหน่ง | หมายเหตุ |
|------|---------|----------|
| `service-account.json` | `cloud-render-engine/` | GDrive Service Account key |
| `fonts/` (151 ไฟล์) | `cloud-render-engine/fonts/` | **ขาดไม่ได้ — subtitle จะพัง** |
| `.env` | `cloud-render-engine/` | Render engine config |

---

## ลำดับดำเนินการแนะนำ

```
Day 1:  Step 1 (Supabase) + Step 2 (GitHub)
Day 1:  Step 3 (Vercel) → ทดสอบ frontend
Day 2:  Step 4 (Cloud Render VM) → ติดตั้ง + ทดสอบ render
Day 2:  Step 5 (GDrive) → ทดสอบ upload
Day 2:  Step 6 (อัปเดต IP) → commit + deploy
Day 2:  Step 7 (Full verification) → ทดสอบทุก checklist
Day 3-9: เก็บ VM เก่าไว้เผื่อ rollback
Day 10: ลบ VM เก่า + ปิด project เก่า
```
