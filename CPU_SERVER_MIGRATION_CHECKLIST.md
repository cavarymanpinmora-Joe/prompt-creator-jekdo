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
- เป้าหมาย: ใช้เครื่องนี้เป็นbaseline ใหม่สำหรับการ render หลังจากลดการพึ่งพา GPU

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
- ถ้าไม่มี GPU: ใช้ `libx264` ← **ใช้ตัวนี้แล้ว (2026-03-31)**

## Step-by-Step Migration Checklist

### Phase 1: Decide the target server

- [x] เลือก provider ที่เช่า CPU server ได้ในงบที่รับได้
- [x] เลือกเครื่องเป้าหมายเป็น `n2d-standard-16`
- [x] ยืนยันสเปก `16 vCPU / 64 GB RAM`
- [x] ถ้าต้องใช้ provider อื่น ให้หาสเปกเทียบเท่า `n2d-standard-16`
- [x] เช็คว่าเครื่องเป็น Linux และมีสิทธิ์ติดตั้ง package
- [x] จด IP, username, SSH key, password ให้พร้อม

### Phase 2: Collect all required project secrets and files

- [x] เตรียม `.env` ของ backend
- [x] เตรียม `.env` ของ frontend ถ้ามี
- [x] เตรียม Google Drive service account / credential files
- [x] เตรียม queue / Redis / database connection info
- [x] เตรียม domain หรือ endpoint ที่ใช้เรียก render API
- [x] เตรียม fonts หรือไฟล์ประกอบที่ subtitle ต้องใช้

### Phase 3: Install runtime on the new server

- [x] `node` ใช้งานได้
- [x] `npm` ใช้งานได้
- [x] `ffmpeg` ใช้งานได้
- [x] `pm2` ใช้งานได้
- [x] `redis` ติดตั้งและรันแล้ว

### Phase 4: Clone project and pull correct branch

- [x] clone สำเร็จ
- [x] อยู่ branch `feature/story-flow`
- [x] pull ล่าสุดสำเร็จ

### Phase 5: Install dependencies

- [x] backend `npm install` ผ่าน
- [ ] frontend `npm install` ผ่าน (ไม่จำเป็น — frontend รันบน localhost)
- [ ] frontend `npm run build` ผ่าน (ไม่จำเป็น — frontend รันบน localhost)

### Phase 6: Copy environment files

- [x] วาง `.env` backend ให้ถูกที่
- [x] วาง `service-account.json` credential file ให้ path ตรงกับ `.env`
- [x] เช็ค permission ของไฟล์สำคัญ

### Phase 7: Prepare runtime folders

- [x] มี `workdirs` (PM2 สร้างให้อัตโนมัติเมื่อรับงาน)
- [x] มี `outputs` (PM2 สร้างให้อัตโนมัติเมื่อรับงาน)
- [x] process มีสิทธิ์เขียนไฟล์ได้

### Phase 8: Start services

- [x] `render-worker` start ได้ (PM2 online)
- [x] `render-api` start ได้ (PM2 online, port 3001)
- [x] pm2 logs ไม่มี error สำคัญ

### Phase 9: Smoke test after migration

#### Test A: Horizontal mode (ทดสอบแรก 2026-03-31)

- [x] ffmpeg ใช้ `libx264` (CPU encoder) ถูกต้อง
- [/] render กำลังดำเนินการ — รอผลลัพธ์พรุ่งนี้
- [ ] subtitle ถูกต้อง
- [ ] audio ถูกต้อง
- [ ] สามารถดาวน์โหลด MP4 ได้

#### Test B: overlay

- [ ] render ผ่าน
- [ ] overlay ยังทำงาน

#### Test C: Short Mode (9:16)

- [ ] render ผ่าน
- [ ] B-roll + triggerText ทำงานถูกต้อง

### Phase 10: Cutover to production

- [x] เปลี่ยน endpoint/render API ไปเครื่องใหม่ (`34.143.255.138:3001`)
- [x] แก้ IP ใน `store.ts`, `SettingsModal.tsx`, `main.js`, `index.html`
- [x] แก้ `engine.js` → `useGpu` default เป็น `false` (ใช้ `libx264`)
- [x] ทดสอบจาก frontend จริง — งานวิ่งเข้าเครื่องใหม่สำเร็จ
- [/] รอยืนยันผลลัพธ์วิดีโอ (render กำลังทำงาน)
- [ ] ทดสอบ download output จริง
- [ ] เฝ้า log ช่วงแรกหลัง cutover

### Phase 11: Rollback plan

- [x] เก็บเครื่องเก่าไว้ (Stop ไว้ ยังไม่ Delete)
- [x] ยังไม่ลบ env/pm2/config จากเครื่องเก่า
- [ ] ถ้ามีปัญหา ให้สลับ endpoint กลับเครื่องเก่าทันที

## ⚠️ Static IP — สำคัญมากก่อนปิดเครื่อง!

> **ตอนนี้เครื่องใหม่ใช้ IP แบบ Ephemeral (`34.143.255.138`)**
> ถ้า Stop แล้ว Start ใหม่ IP จะเปลี่ยน → ต้องกลับมาแก้ Config ทุกที่อีกรอบ!
>
> **แนะนำ:** ก่อน Stop เครื่อง ให้ไปจอง **Static IP** ที่ GCP Console ก่อน:
> 1. ไปที่ **VPC Network → IP Addresses → Reserve External Static Address**
> 2. เลือก Region เดียวกับ VM (`asia-southeast1`)
> 3. Attach ไปที่ VM `render-cpu-server`
> 4. หลังจากนี้ Stop/Start กี่ครั้งก็ IP เดิม

## Checklist for the Agent Who Will Execute the Migration

### What the agent should NOT change

- [x] ห้ามแก้ render logic เองถ้าไม่จำเป็น (ไม่ได้แก้ — แค่เปลี่ยน encoder default)
- [x] ห้ามรื้อ overlay optimization ที่ทำไปแล้ว
- [x] ห้ามเปลี่ยน branch ไป branch อื่น
- [x] ห้าม deploy stable environment ถ้าไม่ได้ตั้งใจ

### What the agent must verify

- [x] backend ใช้ branch `feature/story-flow`
- [ ] overlay `.webm` ยังทำงาน
- [ ] `alpha=true` ยังขึ้นใน worker log
- [ ] ไม่มี `colorkey=black` ใน ffmpeg command เมื่อใช้ `.webm`
- [ ] render ปกติทั้ง `story_flow` และ `dna_cover_loop`

## Open Code Task Still Remaining

ยังเหลืองานโค้ดหลักอีก 1 เรื่อง:

- [ ] แก้ `triggerText` ใน `Short Mode` ให้ preserve ถูกต้อง เพื่อให้ `story_flow` สมบูรณ์ตาม checklist เดิม

## Migration Log (2026-03-31)

| เวลา | สิ่งที่ทำ |
|------|----------|
| ~15:00 | สร้าง VM `render-cpu-server` (n2d-standard-16) บน GCP |
| ~15:15 | ติดตั้ง Node.js, FFmpeg, PM2, Redis |
| ~15:25 | Clone repo, npm install, วาง .env + service-account.json + fonts |
| ~15:30 | Start `render-worker` + `render-api` ผ่าน PM2 |
| ~15:45 | แก้ IP ใน Frontend (store.ts, main.js, index.html, SettingsModal.tsx) |
| ~15:50 | ทดสอบ Render ครั้งแรก → **FAIL** (ใช้ `h264_nvenc` แต่ไม่มี GPU) |
| ~16:00 | แก้ `engine.js` → เปลี่ยน `useGpu` default เป็น `false` |
| ~16:03 | Commit + Push + git pull บนเซิร์ฟเวอร์ + pm2 restart |
| ~16:05 | ทดสอบ Render ครั้งที่ 2 → **ffmpeg กำลังรัน** ด้วย `libx264` ✅ |

## Final Recommendation

- [x] ย้ายไป `CPU server` ได้เลย
- [x] ใช้ `n2d-standard-16` เป็นเครื่องหลักในการย้ายรอบนี้
- [x] ใช้โค้ดและ render settings ปัจจุบันต่อ
- [ ] ค่อยวัด benchmark บนเครื่องใหม่
- [ ] ยังไม่ต้องลงทุนเวลาไปทาง CUDA/GPU pipeline ตอนนี้

## Notes for Pricing Validation

ก่อนซื้อจริง ให้ agent เปิดเช็คราคาซ้ำใน:

- Google Cloud Pricing Calculator
- หน้า pricing ของ provider ที่จะใช้จริง
- ราคา disk / bandwidth / static IP / backup

ห้ามตัดสินใจจากตัวเลขอ้างอิงในเอกสารนี้เพียงอย่างเดียว เพราะราคา cloud เปลี่ยนได้
