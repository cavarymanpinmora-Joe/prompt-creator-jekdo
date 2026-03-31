# CPU Server Migration Checklist

## Goal

ย้ายระบบ render จากเครื่องที่มี `L4 GPU` ไปยังเครื่องที่เน้น `CPU แรง` โดยใช้โค้ดและ render settings ปัจจุบันต่อให้ได้มากที่สุด และลดงานซ้ำซ้อนก่อนเครดิต GPU หมด

## Current Conclusion

- งาน render ปัจจุบันของโปรเจกต์นี้ยัง `CPU-bound` เป็นหลัก
- GPU มีประโยชน์หลัก ๆ ตอน `encode` ผ่าน `h264_nvenc`
- optimization ที่ทำไปแล้ว เช่น `overlay.webm`, skip `colorkey`, preserve overlay extension ยังใช้ต่อได้บน CPU server
- ไม่จำเป็นต้องรื้อ render pipeline ใหม่เพื่อย้ายไป CPU server

## Pricing Reference (Need Re-check Before Purchase)

หมายเหตุ: ราคาด้านล่างเป็นราคาอ้างอิงที่ค้นได้จากเว็บเปรียบเทียบราคา/หน้า pricing ที่พบระหว่างงานนี้ และอาจเปลี่ยนตาม region, sustained use, committed use, disk, egress, และเวลาที่ตรวจราคา

### Reference numbers found

- `g2-standard-4` (1x NVIDIA L4, 4 vCPU, 16 GB RAM): ประมาณ `$515.99/month`
- `g2-standard-8` (1x NVIDIA L4, 8 vCPU, 32 GB RAM): ประมาณ `$623.15/month`
- `n2-standard-8` (8 vCPU, 32 GB RAM): ประมาณ `$283.58/month`
- `n2d-standard-8` (8 vCPU, 32 GB RAM): ประมาณ `$246.72/month`
- `n2-highcpu-8` (8 vCPU, 8 GB RAM): ประมาณ `$209.35/month`

## Recommended Direction

### Best practical direction now

เลือก `CPU server` ก่อน เพราะ:

- filter chain ปัจจุบันกิน CPU มากกว่า GPU
- roadmap ใกล้ ๆ ยังไม่ได้รัน AI video generation บนเครื่องเอง
- short mode ในอนาคตจะยาวแค่ประมาณ `1-2 นาที`
- งาน creative fashion ที่วางไว้เป็นการต่อคลิปมากกว่า inferencing บน GPU

### Selected Server For Migration

- เครื่องที่เลือกใช้: `n2d-standard-16`
- เหตุผลหลัก: workload ปัจจุบันของโปรเจกต์เป็น `CPU-bound` และตัวนี้ให้ `16 vCPU / 64 GB RAM` ในราคาที่เหมาะกับการย้ายจริง
- เป้าหมาย: ใช้เครื่องนี้เป็น baseline ใหม่สำหรับการ render หลังจากลดการพึ่งพา GPU

### Recommended instance shape

#### Minimum usable

- `8 vCPU`
- `16 GB RAM`
- `SSD/NVMe`

#### Better balance

- `8 vCPU`
- `32 GB RAM`
- `SSD/NVMe`

#### Safer growth option

- `12-16 vCPU`
- `32 GB RAM`
- `SSD/NVMe`

## Important Answer: Do We Need To Rebuild Render Settings?

คำตอบคือ `ไม่ต้อง`

สิ่งที่ใช้ต่อได้เลย:

- overlay optimization ที่ทำไปแล้ว
- `.webm` alpha overlay flow
- filter order ที่ optimize แล้ว
- frontend ที่ preserve overlay extension
- render behavior ของ `story_flow` และ `dna_cover_loop`

สิ่งที่เปลี่ยนหลัก ๆ มีแค่ encoder path:

- ถ้ามี GPU: ใช้ `h264_nvenc`
- ถ้าไม่มี GPU: ใช้ `libx264`

## Step-by-Step Migration Checklist

### Phase 1: Decide the target server

- [ ] เลือก provider ที่เช่า CPU server ได้ในงบที่รับได้
- [ ] เลือกเครื่องเป้าหมายเป็น `n2d-standard-16`
- [ ] ยืนยันสเปก `16 vCPU / 64 GB RAM`
- [ ] ถ้าต้องใช้ provider อื่น ให้หาสเปกเทียบเท่า `n2d-standard-16`
- [ ] เช็คว่าเครื่องเป็น Linux และมีสิทธิ์ติดตั้ง package
- [ ] จด IP, username, SSH key, password ให้พร้อม

### Phase 2: Collect all required project secrets and files

- [ ] เตรียม `.env` ของ backend
- [ ] เตรียม `.env` ของ frontend ถ้ามี
- [ ] เตรียม Google Drive service account / credential files
- [ ] เตรียม queue / Redis / database connection info
- [ ] เตรียม domain หรือ endpoint ที่ใช้เรียก render API
- [ ] เตรียม fonts หรือไฟล์ประกอบที่ subtitle ต้องใช้

### Phase 3: Install runtime on the new server

รันตามนี้บนเครื่องใหม่

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ffmpeg build-essential
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
node -v
npm -v
ffmpeg -version
pm2 -v
```

Checklist:

- [ ] `node` ใช้งานได้
- [ ] `npm` ใช้งานได้
- [ ] `ffmpeg` ใช้งานได้
- [ ] `pm2` ใช้งานได้

### Phase 4: Clone project and pull correct branch

```bash
git clone https://github.com/JekdoTH/prompt-creator-jekdo.git
cd prompt-creator-jekdo
git checkout feature/story-flow
git pull --ff-only origin feature/story-flow
```

Checklist:

- [ ] clone สำเร็จ
- [ ] อยู่ branch `feature/story-flow`
- [ ] pull ล่าสุดสำเร็จ

### Phase 5: Install dependencies

#### Backend

```bash
cd cloud-render-engine
npm install
```

#### Frontend (ถ้าจะรันเครื่องนี้ด้วย)

```bash
cd ../studio-web
npm install
npm run build
```

Checklist:

- [ ] backend `npm install` ผ่าน
- [ ] frontend `npm install` ผ่าน
- [ ] frontend `npm run build` ผ่าน (ถ้าต้องใช้)

### Phase 6: Copy environment files

Checklist:

- [ ] วาง `.env` backend ให้ถูกที่
- [ ] วาง `.env` frontend ให้ถูกที่ (ถ้ามี)
- [ ] วาง credential files ให้ path ตรงกับ `.env`
- [ ] เช็ค permission ของไฟล์สำคัญ

### Phase 7: Prepare runtime folders

ถ้าโฟลเดอร์ยังไม่มี ให้สร้าง

```bash
cd ~/prompt-creator-jekdo/cloud-render-engine
mkdir -p workdirs outputs logs
```

Checklist:

- [ ] มี `workdirs`
- [ ] มี `outputs`
- [ ] มี `logs`
- [ ] process มีสิทธิ์เขียนไฟล์ได้

### Phase 8: Start services

#### Backend / worker

ให้ใช้วิธี start เดิมของโปรเจกต์ ถ้ามี `ecosystem.config.js` หรือคำสั่งเดิมจากเครื่องเก่า ให้ใช้แบบเดียวกัน

ตัวอย่างทั่วไป:

```bash
cd ~/prompt-creator-jekdo/cloud-render-engine
pm2 start worker.js --name render-worker
pm2 save
pm2 logs render-worker
```

#### Frontend (ถ้ารันเครื่องเดียวกัน)

```bash
cd ~/prompt-creator-jekdo/studio-web
pm2 start pm2-start.js --name studio-web
pm2 save
pm2 logs studio-web
```

Checklist:

- [ ] backend start ได้
- [ ] worker start ได้
- [ ] frontend start ได้ (ถ้าต้องใช้)
- [ ] pm2 logs ไม่มี error สำคัญ

### Phase 9: Smoke test after migration

ทดสอบอย่างน้อย 3 งาน

#### Test A: no overlay

- [ ] render ผ่าน
- [ ] subtitle ผ่าน
- [ ] audio ผ่าน

#### Test B: `overlay.mp4`

- [ ] render ผ่าน
- [ ] overlay ยังทำงาน
- [ ] ยอมรับได้แม้จะช้ากว่า `.webm`

#### Test C: `overlay.webm`

- [ ] worker เจอ `overlay.webm`
- [ ] log ขึ้น `alpha=true`
- [ ] ffmpeg command ไม่มี `colorkey=black`
- [ ] render time ดีขึ้นตามที่คาด

### Phase 10: Cutover to production

- [ ] เปลี่ยน endpoint/render API ไปเครื่องใหม่
- [ ] ทดสอบจาก frontend จริง 1 งาน
- [ ] ทดสอบ queue จริง 1 งาน
- [ ] ทดสอบ download output จริง
- [ ] เฝ้า log ช่วงแรกหลัง cutover

### Phase 11: Rollback plan

ต้องเตรียม rollback ก่อนใช้งานจริง

- [ ] เก็บเครื่องเก่าไว้ก่อนจนกว่าจะมั่นใจ
- [ ] ยังไม่ลบ env/pm2/config จากเครื่องเก่า
- [ ] ถ้ามีปัญหา ให้สลับ endpoint กลับเครื่องเก่าทันที
- [ ] ทดสอบงานเดิมบนเครื่องเก่าให้พร้อมใช้เสมอในช่วงแรก

## Checklist for the Agent Who Will Execute the Migration

### What the agent should NOT change

- [ ] ห้ามแก้ render logic เองถ้าไม่จำเป็น
- [ ] ห้ามรื้อ overlay optimization ที่ทำไปแล้ว
- [ ] ห้ามเปลี่ยน branch ไป branch อื่น
- [ ] ห้าม deploy stable environment ถ้าไม่ได้ตั้งใจ

### What the agent must verify

- [ ] backend ใช้ branch `feature/story-flow`
- [ ] overlay `.webm` ยังทำงาน
- [ ] `alpha=true` ยังขึ้นใน worker log
- [ ] ไม่มี `colorkey=black` ใน ffmpeg command เมื่อใช้ `.webm`
- [ ] render ปกติทั้ง `story_flow` และ `dna_cover_loop`

## Open Code Task Still Remaining

ยังเหลืองานโค้ดหลักอีก 1 เรื่อง:

- [ ] แก้ `triggerText` ใน `Short Mode` ให้ preserve ถูกต้อง เพื่อให้ `story_flow` สมบูรณ์ตาม checklist เดิม

## Final Recommendation

ถ้าต้องคุมงบและไม่อยากทำงานซ้ำซ้อน:

- [ ] ย้ายไป `CPU server` ได้เลย
- [ ] ใช้ `n2d-standard-16` เป็นเครื่องหลักในการย้ายรอบนี้
- [ ] ใช้โค้ดและ render settings ปัจจุบันต่อ
- [ ] ค่อยวัด benchmark บนเครื่องใหม่
- [ ] ยังไม่ต้องลงทุนเวลาไปทาง CUDA/GPU pipeline ตอนนี้

## Notes for Pricing Validation

ก่อนซื้อจริง ให้ agent เปิดเช็คราคาซ้ำใน:

- Google Cloud Pricing Calculator
- หน้า pricing ของ provider ที่จะใช้จริง
- ราคา disk / bandwidth / static IP / backup

ห้ามตัดสินใจจากตัวเลขอ้างอิงในเอกสารนี้เพียงอย่างเดียว เพราะราคา cloud เปลี่ยนได้
