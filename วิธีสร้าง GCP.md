
รับทราบครับ สามารถใช้ Account ใหม่สร้างเครื่อง `n2d-standard-16` (16 vCPU, 64GB RAM) ได้เลยครับ

ขั้นตอนต่อไปที่คุณต้องทำใน Google Cloud Console (Account ใหม่) คือ:

### 1. สร้าง VM Instance
1. ไปที่ **Compute Engine** -> **VM Instances**
2. กด **Create Instance**
3. **Name:** `render-cpu-server`
4. **Region:** `asia-southeast1` (Singapore)
5. **Machine Configuration:**
   - เลือก **General-purpose** -> **N2D**
   - เลือก **n2d-standard-16** (16 vCPU, 64 GB memory)
6. **Boot Disk:**
   - เปลี่ยน OS เป็น **Ubuntu**
   - Version เป็น **24.04 LTS** (สำคัญมาก)
   - Size เปลี่ยนเป็น **100 GB** (Balanced Persistent Disk)
7. **Firewall:**
   - ติ๊กถูกที่ **Allow HTTP traffic**
   - ติ๊กถูกที่ **Allow HTTPS traffic**
8. กด **Create**

### 2. เปิด Port 3001
1. ค้นหาในช่อง Search ด้านบนว่า **Firewall** (เลือกเมนู VPC network / Firewall)
2. กด **Create Firewall Rule**
3. **Name:** `allow-render-api`
4. **Targets:** `All instances in the network`
5. **Source IPv4 ranges:** `0.0.0.0/0`
6. **Protocols and ports:** ติ๊กที่ `Specified protocols and ports`, เลือก `tcp`, แล้วพิมพ์ `3001`
7. กด **Create**

เมื่อสร้าง VM เสร็จแล้ว รบกวนแจ้ง **External IP** ของเครื่องใหม่ให้ผมทราบครับ เพื่อที่ผมจะเตรียมชุดคำสั่งสำหรับติดตั้งระบบให้ทั้งหมดเลยครับ