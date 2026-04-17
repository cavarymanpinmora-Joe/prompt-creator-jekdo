# TODO: งานที่ค้างอยู่ — ทำต่อที่บ้าน

_อัปเดตล่าสุด: 17 เมษายน 2026_

---

## ✅ สิ่งที่ทำเสร็จแล้วทั้งหมด (ไม่ต้องทำซ้ำ)

- **Auto-shutdown Web App**: ปุ่ม "Auto Off" ในหน้า Status, นับถอยหลัง 8 นาทีหลัง render เสร็จ
- **Auto-shutdown GCP Cron**: สคริปต์ `studio-web/scripts/gcp-auto-shutdown.sh` สำหรับติดตั้งบน GCP
- **Fix Subtitle**: แก้ปัญหาบทพูดขึ้นเป็น subtitle โดยที่ไม่ได้กดสร้าง
- **Fix B-roll Trigger**: เพิ่ม text-position fallback ใน DNA loop mode
- **Fix Story Flow**: `story_flow` mode ตอนนี้เช็ค `enableSubs` ก่อน burn subtitle
- **GCP Service Account Key**: สร้างสำเร็จแล้ว (render-controller)
- **`.env.local` เครื่องทำงาน**: ตั้งค่าครบถ้วนแล้ว (Supabase + GCP)

---

## 🔴 สิ่งที่ต้องทำที่บ้าน (เครื่องใหม่)

### ขั้นตอนที่ 1: git pull โค้ดล่าสุด

```bash
cd "f:\8.Project prompt\prompt-creator-jekdo"
git pull
```

### ขั้นตอนที่ 2: สร้างไฟล์ `.env.local` ที่เครื่องบ้าน

สร้างไฟล์ใหม่ที่: `studio-web/.env.local` (ไฟล์นี้ไม่ได้ push ขึ้น GitHub ต้องสร้างเองทุกเครื่อง)

```env
NEXT_PUBLIC_SUPABASE_URL=https://jqkgaarcqtooviqvzagf.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<ดูจากไฟล์ .env.local เครื่องทำงาน หรือ Supabase Dashboard>
GCP_PROJECT_ID=project-cdd26669-218a-4976-b68
GCP_ZONE=asia-southeast1-b
GCP_INSTANCE_NAME=render-server-1
GCP_SERVICE_ACCOUNT_KEY=<เปิดไฟล์ JSON ที่ดาวน์โหลดจาก GCP แล้ว ก๊อปปี้ทั้งก้อนวางใน 1 บรรทัด>
```

> 🔑 ไฟล์ JSON ของ GCP Service Account อยู่ที่: `f:\0.1.Downloader\Ref Image to video\ต้นแแบบ น้อยแหน่\project-cdd26669-218a-4976-b68-c05f7455bc04.json`

> ⚠️ `GCP_INSTANCE_NAME=render-server-1` → เช็คชื่อจริงที่ GCP Console → Compute Engine → VM Instances แล้วแก้ถ้าต่างกัน

### ขั้นตอนที่ 3: รัน Dev Server

```bash
cd studio-web
npm run dev
```

---

## 🔵 ต้องทำบน GCP Render Server (SSH เข้าเครื่อง)

### git pull render engine ที่แก้ไข B-roll + Subtitle

```bash
cd /path/to/cloud-render-engine
git pull
pm2 restart all
```

### Optional: ติดตั้ง Auto-Shutdown Cron

```bash
sudo nano /opt/auto-shutdown.sh
# วางเนื้อหาจาก studio-web/scripts/gcp-auto-shutdown.sh
sudo chmod +x /opt/auto-shutdown.sh
sudo crontab -e
# เพิ่ม: */2 * * * * /opt/auto-shutdown.sh >> /var/log/auto-shutdown.log 2>&1
```

---

## 📋 ค้างอีก (Medium Priority)
- ~~Export DNA / Import DNA buttons ถูกเอาออก → เช็คว่าต้องย้ายไปไว้ที่ไหน~~ (ยกเลิก ไม่ได้ใช้แล้ว)
