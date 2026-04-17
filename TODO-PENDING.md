# TODO: งานที่ค้างอยู่ — ทำต่อที่บ้าน

## ✅ สิ่งที่ทำเสร็จแล้ว (ไม่ต้องทำซ้ำ)
- Auto-shutdown: Web app countdown 8 นาที + toggle UI ในหน้า Status
- Auto-shutdown: GCP cron script (`studio-web/scripts/gcp-auto-shutdown.sh`)
- Fix: subtitle ขึ้นโดยที่ไม่ได้กดสร้าง (`enableSubs` hardcoded → แก้แล้ว)
- Fix: B-roll ใน DNA loop mode ไม่ follow trigger → เพิ่ม text-position fallback
- Fix: story_flow mode burn subtitle ทุกครั้งโดยไม่เช็ค `enableSubs` → แก้แล้ว
- Organization Policy: ปลดล็อก `iam.disableServiceAccountKeyCreation` สำเร็จแล้ว

---

## 🔴 สิ่งที่ยังค้างอยู่ — ต้องทำที่บ้าน

### ขั้นตอนที่ 1: สร้าง Service Account Key (ไฟล์ JSON)

1. ไปที่ [GCP Console](https://console.cloud.google.com)
2. เข้าโปรเจกต์ **"My First Project"** (project-id: `project-cdd26669-218a-4976-b68`)
3. เมนูซ้าย → **IAM & Admin** → **Service Accounts**
4. คลิกที่อีเมลของ **`render-controller`**
5. ไปที่แท็บ **`KEYS`**
6. กด **`ADD KEY`** → **`Create new key`** → เลือก **`JSON`** → กด **`CREATE`**
7. ไฟล์ JSON จะถูกดาวน์โหลดลงเครื่อง → เก็บไว้ในที่ปลอดภัย

### ขั้นตอนที่ 2: สร้างไฟล์ `.env.local`

สร้างไฟล์ใหม่ที่: `studio-web/.env.local`

```env
GCP_PROJECT_ID=project-cdd26669-218a-4976-b68
GCP_ZONE=asia-southeast1-b
GCP_INSTANCE_NAME=<ชื่อเครื่อง GCP ที่ใช้ render เช่น render-server-1>
GCP_SERVICE_ACCOUNT_KEY=<เนื้อหาทั้งหมดของไฟล์ JSON ที่ดาวน์โหลด วางใน 1 บรรทัด>
```

> ⚠️ `GCP_INSTANCE_NAME`: เช็คชื่อเครื่องที่ GCP Console → **Compute Engine** → **VM Instances**
> ⚠️ `GCP_SERVICE_ACCOUNT_KEY`: เปิดไฟล์ JSON ด้วย Notepad → ก๊อปปี้ทั้งก้อน (ตั้งแต่ `{` ถึง `}`) วางในบรรทัดเดียว

> 🔒 `.env.local` อยู่ใน `.gitignore` อยู่แล้ว ไม่ต้อง commit ไฟล์นี้

### ขั้นตอนที่ 3: ทดสอบ Auto-Shutdown

1. รัน dev server: `cd studio-web && npm run dev`
2. เปิดหน้า **/studio/status**
3. กดปุ่ม **"Auto Off"** ให้สว่าง (สีเหลือง)
4. เมื่อ render job เสร็จทุกงาน → จะขึ้น banner นับถอยหลัง 8 นาที
5. ครบ 8 นาที → ส่งคำสั่งปิดเครื่อง GCP อัตโนมัติ

---

## 🔵 Optional: ติดตั้ง GCP Cron Script (Safety Net บนเครื่อง GCP)

ทำขั้นตอนนี้หลังจาก SSH เข้าเครื่อง GCP render server:

```bash
# 1. คัดลอกเนื้อหาจาก studio-web/scripts/gcp-auto-shutdown.sh แล้ว:
sudo nano /opt/auto-shutdown.sh
# (วางเนื้อหา → Ctrl+X → Y → Enter)

# 2. ให้สิทธิ์รัน
sudo chmod +x /opt/auto-shutdown.sh

# 3. ตั้ง cron (เช็คทุก 2 นาที)
sudo crontab -e
# เพิ่มบรรทัด:
# */2 * * * * /opt/auto-shutdown.sh >> /var/log/auto-shutdown.log 2>&1

# 4. ดู log ว่าทำงานมั้ย
tail -f /var/log/auto-shutdown.log
```

---

## 📋 ของที่ยังค้าง (Medium Priority)
- Export DNA / Import DNA buttons ถูกเอาออก → เช็คว่าต้องย้ายไปไว้ที่ไหน

---

## หมายเหตุ
- ไฟล์ที่แก้แล้ว ใน session นี้ต้อง **git pull** บนเครื่องที่บ้านก่อนทำต่อ
- render engine (`cloud-render-engine/engine.js`) แก้แล้ว → ต้อง **git pull บน GCP** ด้วย
