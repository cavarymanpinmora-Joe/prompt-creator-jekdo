# Short Mode V2 Checklist

## Goal

ออกแบบ `Short Mode` ใหม่เฉพาะส่วน script format เพื่อแก้ปัญหา `บทพูดเนิฟ`, `subtitle ล้นจอ`, และความสับสนที่เกิดจากการให้ข้อความก้อนเดียวทำหน้าที่หลายอย่างพร้อมกัน

เป้าหมายของ V2 คือแยกหน้าที่ของข้อมูลออกเป็น 4 ชั้น:

- `VOICE` สำหรับ TTS / narration จริง
- `SUB` สำหรับ subtitle ที่แสดงบนจอ
- `BROLL` สำหรับ visual prompt / visual cue
- `TEXT` สำหรับ punch text / trigger text / on-screen emphasis

เอกสารนี้ใช้เป็น checklist และ handoff doc สำหรับ agent หรือ developer ที่จะทำงานต่อได้ทันที

เป้าหมายเพิ่มเติมของเอกสารฉบับนี้:

- ย้ายกฎการสร้าง `Short Script` กลับไปอยู่ใน `กล่อง 3` (`packagingPrompt`) ให้เป็น source of truth
- ให้ user สามารถปรับ logic ของ short 1 นาทีได้จาก `System Factory` โดยไม่ต้องแก้โค้ด
- ให้โค้ดยังทำหน้าที่เป็น output contract, fallback, และ validation เพื่อกัน parser พัง

## Problem Summary

ปัญหาหลักไม่ใช่แค่ prompt เขียนไม่ดี แต่เป็นเพราะ `Short Mode` format ปัจจุบันบังคับให้ข้อความหนึ่งก้อนทำหลายหน้าที่พร้อมกัน

ปัญหาหลักไม่ใช่แค่ prompt เขียนไม่ดี แต่รวมถึงการที่ short rules ไปอยู่ใน hardcoded prompt แทนที่จะอยู่ใน `กล่อง 3` ที่ user แก้เองได้

## Desired Outcome

หลังทำ V2 แล้ว `Short Mode` ควรมีคุณสมบัติแบบนี้:

- narration ฟังลื่นและมีพลังมากขึ้น
- subtitle ไม่ล้นจอ
- `story_flow` ยังใช้ `triggerText` หรือข้อความนำทางภาพได้
- โครงสร้าง script อ่านง่าย แก้ไขง่าย และ prompt คุมได้ง่ายกว่าเดิม
- กระทบ `Main Mode` ให้น้อยที่สุด
- user แก้กฎของ short 1 นาทีได้จาก `System Factory` เอง
- agent เครื่องอื่นสามารถอ่าน `.md` นี้แล้วเริ่มงานต่อได้ทันทีโดยไม่ต้องตีความใหม่

## New Direction: Box 3 as Source of Truth

ทิศทางใหม่ของระบบ:

- ให้ `กล่อง 3` หรือ `packagingPrompt` เป็น `source of truth` สำหรับ `Short Script Strategy`
- ให้ `Short Mode` ดึงกฎการวิเคราะห์จาก section short mode ภายใน `กล่อง 3`
- ให้โค้ดเก็บเพียง `technical contract` ที่จำเป็น เช่น output tags, fallback, validation, และ backward compatibility

ความหมายในทาง implementation:

- สิ่งที่ user ควรแก้เองได้ ต้องอยู่ใน `กล่อง 3`
- สิ่งที่ parser ต้องพึ่งเพื่อไม่ให้พัง ควรถูกล็อกไว้ในโค้ด
- ห้ามผูก short strategy ไว้กับ hardcoded prompt เพียงจุดเดียวอีก

## Recommended Box 3 Structure

แนะนำให้เพิ่ม section นี้ใน `กล่อง 3`:

```text
[Short Mode Rules]
- Purpose: ดึงคนไปดูคลิปเต็มด้วย pain point ที่แรงที่สุด
- Structure: Hook -> Tension Build -> CTA
- Hook Style: เปิดด้วยความจริงที่คนไม่อยากยอมรับ หรือคำถามแทงใจทันที
- Tension Style: ค่อย ๆ เปิดแผล, ขยาย pain, ทิ้ง open loop
- CTA Style: ชวนไปดูคลิปเต็มแบบไม่ hard sell
- Narration Rule: บทพูดต้องลื่น เร็ว คม มีแรงกดดันทางอารมณ์
- Subtitle Rule: subtitle ต้องสั้น อ่านง่าย เหมาะกับจอ 9:16
- Visual Direction: cinematic, symbolic, emotional tension
- Output Goal: ทำให้คนหยุดดูและอยากไปดูคลิปเต็ม
```

ถ้าต้องการแตกละเอียดขึ้น สามารถแยกเป็นหลาย section ได้ เช่น:

```text
[Short 1 Min Strategy]
[Short Hook Rules]
[Short CTA Rules]
[Short Visual Direction]
[Short Subtitle Rules]
```

แต่สำหรับ phase แรก แนะนำให้เริ่มจาก section เดียวก่อนเพื่อให้ง่ายต่อการ extract

## Recommended Prompt Composition

ตอน generate short script ให้ประกอบ prompt จาก 3 ส่วน:

1. `Short Mode Rules` จาก `กล่อง 3`
2. `scriptText` ที่เป็น source content หลัก
3. `system contract` ในโค้ดที่บังคับ output format ให้ parse ได้

สรุปคือ:

- `กล่อง 3` คุม style และ reasoning
- โค้ดคุม format และ safety

## New Recommended Format

### Proposed block structure

```text
[VOICE] คุณไม่ได้จนเพราะรายได้น้อย คุณจนเพราะพยายามใช้เงินให้คนอื่นเชื่อว่าคุณสำเร็จ
[SUB] คุณไม่ได้จนเพราะรายได้น้อย
[SUB] คุณจนเพราะพยายามดูสำเร็จ
[BROLL] Luxury lifestyle facade cracking under debt pressure, moody cinematic lighting, emotional tension.
[TEXT] หยุดใช้เงินซื้อภาพลวง
```

## Role of each field

- `VOICE`
  - ใช้สำหรับ TTS โดยตรง
  - ต้องเป็น spoken block ที่ลื่นและมี emotional momentum
  - ไม่ควรถูกบังคับให้สั้นแบบ subtitle

- `SUB`
  - ใช้สำหรับข้อความ subtitle ที่ขึ้นจอ
  - หนึ่ง block อาจมี `1-2` บรรทัด
  - แต่ละบรรทัดควรสั้นพอสำหรับจอ 9:16

- `BROLL`
  - ใช้เป็น prompt ภาพ / visual cue
  - 1 block ต่อ 1 visual cue เป็น baseline ก่อน

- `TEXT`
  - ใช้เป็น punch text หรือ trigger text
  - ใช้กับ `story_flow` หรือ on-screen emphasis ได้
  - ควรสั้น ชัด จำง่าย

## Important Design Rule

ห้ามใช้ field เดียวทำหลายหน้าที่พร้อมกันอีก

- `VOICE` ไม่ใช่ subtitle
- `SUB` ไม่ใช่ narration เต็ม
- `TEXT` ไม่ใช่บทพูดยาว
- `BROLL` ไม่ควรปนกับ narration

## Backward Compatibility Plan

ต้องรองรับ 2 format ชั่วคราวในช่วง migration:

### Legacy format

```text
[LINE] ...
[BROLL] ...
[TEXT] ...
```

### New V2 format

```text
[VOICE] ...
[SUB] ...
[SUB] ...
[BROLL] ...
[TEXT] ...
```

หลักการ migration:

- ถ้าเจอ `VOICE` ให้ parse เป็น V2
- ถ้าไม่เจอ `VOICE` แต่เจอ `LINE` ให้ parse แบบเดิม
- ห้ามทำให้ project เก่า render พัง

## Data Model Proposal

ใน `parsedChunks` หรือ scene model ของ short mode ควรแยก field แบบนี้:

```ts
{
  voiceText: string;
  subtitleLines: string[];
  imagePrompt: string;
  triggerText: string;
  visualCues: [{ prompt?: string; imageFile?: string; triggerText?: string }];
}
```

## Implementation Checklist

### Phase 1: Freeze V2 behavior spec

- [x] ยืนยันว่า `Short Mode V2` ใช้เฉพาะกับ short mode เท่านั้น
- [x] ยืนยันว่า `Main Mode` และ `DNA Cover Loop` ห้ามโดนผลกระทบ
- [x] ยืนยันว่า 1 block ใน V2 มีขั้นต่ำ `VOICE + BROLL + TEXT`
- [x] ยืนยันว่า `SUB` มีได้มากกว่า 1 บรรทัดต่อ block
- [x] ยืนยันว่า `TEXT` จะเป็นตัวหลักสำหรับ trigger / emphasis ใน short mode
- [x] ยืนยันว่า `กล่อง 3` (`packagingPrompt`) คือ source of truth ของ short strategy
- [x] ยืนยันว่าโค้ดจะคุมเฉพาะ `output contract`, `fallback`, `validation` และ `backward compatibility`
- [x] ยืนยันชื่อ section สำหรับ phase แรก เช่น `[Short Mode Rules]`
- [x] ยืนยันว่า phase แรกจะให้ `กล่อง 3` คุม strategy ไม่คุม tag format แบบอิสระทั้งหมด
- [x] ยืนยัน fallback behavior เมื่อ persona ไม่มี short rules

#### Phase 1 Deliverables

เมื่อจบ phase 1 แล้ว agent ควรได้ผลลัพธ์เหล่านี้:

- [x] มีชื่อ section short mode ใน `กล่อง 3` ที่ตกลงร่วมกันแล้ว
- [x] มี contract ชัดเจนว่า `Box 3 controls strategy / Code controls format`
- [x] มีตัวอย่างข้อความ `Short Mode Rules` ที่พร้อมใส่ใน persona template
- [x] มี fallback rule เมื่อไม่มี persona หรือไม่มี short rules
- [x] มีขอบเขตชัดเจนว่าอะไรไม่ควรถูกแตะใน phase นี้

### Phase 2: Update Short Script prompt

- [x] เปลี่ยน prompt จาก `[LINE]` ไปเป็น `[VOICE]`
- [x] สั่ง AI ให้เขียน `VOICE` เป็น spoken block ที่ลื่น ไม่ใช่ subtitle fragment
- [x] จำกัด `SUB` ให้เป็นบรรทัดสั้นสำหรับ 9:16 เท่านั้น
- [x] ให้ AI สร้าง `TEXT` แบบ punchy และแยกจาก `VOICE`
- [x] ลดข้อบังคับที่ทำให้ TTS ฟังช้า เช่น line-break ถี่และ `...` เกินจำเป็น
- [x] กำหนดจำนวน block ที่เหมาะสม เช่น `6-8 blocks` สำหรับ short 1 นาที
- [x] เปลี่ยนจาก hardcoded `shortPrompt` ไปเป็น prompt composition จาก `packagingPrompt + scriptText + system contract`
- [x] extract short rules จาก section ใน `กล่อง 3`

### Phase 3: Update parser in `studio-web`

- [x] ปรับ parser ใน `studio-web/src/app/studio/export/page.tsx` ให้รองรับ `[VOICE]`
- [x] รองรับ `[SUB]` หลายบรรทัดต่อ block
- [x] map `VOICE -> voiceText` (ผ่าน `chunk.text`)
- [x] map `SUB[] -> subtitleLines`
- [x] map `TEXT -> triggerText / cue`
- [x] map `BROLL -> imagePrompt / visualCues`
- [x] ถ้าเป็น legacy `[LINE]` ให้ parse ได้เหมือนเดิม
- [x] เพิ่ม validation error ที่ชัดขึ้นเมื่อ format ไม่ครบ block

### Phase 4: Update UI behavior for Short Mode

- [x] ปรับ banner ใน `voice/page.tsx` แจ้งข้อมูล V2
- [ ] ปรับ preview ให้แสดงว่า block นี้มี `VOICE`, `SUB`, `BROLL`, `TEXT` (UI Phase)
- [ ] ให้ user แก้ `VOICE` กับ `SUB` แยกกันได้ (UI Phase)
- [ ] ให้ user เห็นชัดว่า subtitle ที่ขึ้นจอไม่จำเป็นต้องเท่ากับ narration เต็ม

### Phase 5: Update voice generation flow

- [x] ให้ TTS ใช้ `voiceText` เท่านั้น
- [x] ห้ามใช้ `subtitleLines` เป็น input หลักของ TTS
- [x] ตรวจว่าเสียงที่ได้ยัง map กลับไป subtitle timing ได้
- [x] ตรวจว่า short mode banner / flow เดิมยังใช้งานได้

### Phase 6: Update subtitle generation strategy

- [x] ตัดสินใจว่า subtitle จะใช้จาก `SUB` โดยตรง หรือใช้ whisper timing แล้ว map กลับ
- [x] ถ้าใช้ `SUB` โดยตรง ให้กำหนดกติกาความยาวต่อบรรทัด
- [x] ถ้าใช้ whisper timing ให้กำหนดวิธี match `subtitleLines` กับ spoken audio
- [x] ยืนยันว่า subtitle ไม่ล้นจอ 9:16
- [x] ทดสอบทั้งกรณี text สั้นและ text ที่ emotional มากขึ้น

### Phase 7: Update export / ZIP / cloud payload

- [x] ยืนยันว่า format ใหม่ถูกเก็บลง `short_script.txt` หรือ format ที่เลือกใช้
- [x] ยืนยันว่า `script.json` ที่สร้างจาก short mode มี field ใหม่ครบ
- [x] ยืนยันว่า `subtitles.json` ยังทำงานร่วมกับ flow ใหม่ได้
- [x] ยืนยันว่า `triggerText` ยังถูกส่งต่อไป backend

### Phase 8: Update backend / worker compatibility

- [x] ปรับ `cloud-render-engine/worker.js` ให้ parse V2 format ได้
- [x] รองรับ `VOICE` และ `SUB` โดยไม่ทำให้ short queue เดิมพัง
- [x] ยืนยันว่า `buildShortsScriptJson` ยัง fallback ได้เมื่อไม่มี V2 field บางตัว
- [x] ยืนยันว่า `visualCues.triggerText` ยังถูกสร้างถูกต้อง

### Phase 9: Update render behavior

- [x] ยืนยันว่า `story_flow` ใช้ `triggerText` ได้เหมือนเดิม
- [x] ยืนยันว่า `dna_cover_loop` ไม่โดนผลกระทบ
- [x] ตรวจว่า short mode render path ยังเป็น `/render-shorts`
- [x] ตรวจว่า subtitle layer ยังเป็น top layer ตาม contract เดิม

### Phase 10: Testing checklist

#### Test A: Parser

- [ ] parse V2 block เดียวได้ถูกต้อง
- [ ] parse หลาย block ได้ถูกต้อง
- [ ] parse multiple `SUB` lines ได้ถูกต้อง
- [ ] legacy `[LINE]` format ยัง parse ได้
- [ ] format ผิดแล้วขึ้น error ที่เข้าใจง่าย

#### Test B: Voice

- [ ] TTS จาก `VOICE` ฟังลื่นขึ้นกว่าระบบเดิม
- [ ] ไม่เกิดเสียงหยุดถี่แบบ subtitle fragment
- [ ] hook 10 วินาทีแรกยังฟังแรงและเร็วพอ

#### Test C: Subtitle

- [ ] subtitle ไม่ล้นจอ 9:16
- [ ] subtitle อ่านทัน
- [ ] subtitle ไม่ยาวเกินไปต่อบรรทัด
- [ ] subtitle ยัง sync กับเสียงได้ดี

#### Test D: Story Flow

- [ ] `TEXT` หรือ `triggerText` ยังพา B-roll switch ได้
- [ ] short mode story flow ยังสลับภาพถูกจังหวะ
- [ ] backend log ยังแสดงการ match ได้ตามคาด

#### Test E: Backward compatibility

- [ ] project short mode เก่ายังเปิดได้
- [ ] format เก่ายัง render ได้
- [ ] ไม่กระทบ flow หลักของ main studio

## Recommended Rollout Order

- [ ] freeze phase 1 spec ก่อน
- [ ] เพิ่ม short section กลับเข้า `กล่อง 3` template ก่อน
- [ ] ทำ extraction + prompt composition ใน `export/page.tsx`
- [ ] ทำ parser / validation ใน short mode ต่อ
- [ ] ทำ worker compatibility ต่อ
- [ ] ทดสอบ local ก่อน cloud
- [ ] ทดสอบ `story_flow` และ subtitle เต็ม flow เป็นขั้นสุดท้าย

## What the agent should NOT do

- [ ] ห้ามแก้ logic ของ `Main Mode` โดยไม่จำเป็น
- [ ] ห้ามแก้ `DNA Cover Loop` เพื่อรองรับ short mode ถ้าไม่จำเป็น
- [ ] ห้ามบังคับให้ `VOICE` สั้นเท่า subtitle อีก
- [ ] ห้ามทำให้ project short แบบเก่าใช้งานไม่ได้

## Final Recommendation

สำหรับช่วงที่โปรเจกต์ยังอยู่ระหว่างพัฒนา:

- [ ] เลือกทำ `Short Mode V2` แบบแยก `VOICE / SUB / BROLL / TEXT`
- [ ] ย้าย `Short Script Strategy` กลับไปให้ `กล่อง 3` เป็นตัวคุมหลัก
- [ ] ให้ user ปรับ short rules ได้จาก `System Factory`
- [ ] ให้โค้ดยังคุม format, fallback, validation และ backward compatibility
- [ ] ทำแบบ backward compatible กับ format เดิมชั่วคราว
- [ ] โฟกัสการแก้ root cause ที่ชั้น script design ก่อน
- [ ] อย่าเพิ่งรีบ optimize ที่ TTS speed หรือ render speed เพื่อกลบปัญหา script structure

## Summary

ปัญหาหลักไม่ใช่แค่ prompt เขียนไม่ดี แต่เป็นเพราะ `Short Mode` format ปัจจุบันบังคับให้ข้อความหนึ่งก้อนทำหลายหน้าที่พร้อมกัน

ปัญหาหลักไม่ใช่แค่ prompt เขียนไม่ดี แต่รวมถึงการที่ short rules ไปอยู่ใน hardcoded prompt แทนที่จะอยู่ใน `กล่อง 3` ที่ user แก้เองได้

แนวทาง V2 ที่แยก `VOICE`, `SUB`, `BROLL`, และ `TEXT` จะช่วยให้:

- narration กลับมาลื่นและมีพลัง
- subtitle ไม่ล้นจอ
- story flow ยังใช้งานได้
- user คุม short strategy ได้จาก `System Factory`
- ระบบ short mode ขยายต่อในอนาคตได้ง่ายกว่าเดิม

## File-Level Implementation Plan

### 1) `studio-web/src/app/studio/export/page.tsx`

งานหลักของไฟล์นี้:

- [ ] แก้ `handleGenerateShortScript()`
- [ ] อ่าน `activeStudioPersona` และ `studioPersonas`
- [ ] ดึง `packagingPrompt` ของ persona ปัจจุบัน
- [ ] extract section `[Short Mode Rules]` หรือ section short mode ที่กำหนด
- [ ] ประกอบ prompt ใหม่จาก `box3 rules + scriptText + system contract`
- [ ] เปลี่ยน output contract จาก `[LINE]` เป็น `VOICE / SUB / BROLL / TEXT`
- [ ] ทำ fallback เมื่อไม่มี persona หรือไม่มี short rules
- [ ] ปรับ parser ของ short script ให้รองรับ V2 และ legacy พร้อมกัน
- [ ] เพิ่ม error message ที่ชัดเมื่อ short script format ไม่ครบ

### 2) `studio-web/src/lib/store.ts`

งานหลักของไฟล์นี้:

- [ ] ยืนยันว่า `studioPersonas` มี `packagingPrompt` ใช้งานเป็นมาตรฐาน
- [ ] ถ้าจำเป็น ให้เพิ่ม helper หรือ type ที่รองรับ short rules extraction ในอนาคต
- [ ] ห้ามทำ breaking change กับ persona data เก่า

### 3) `System Factory` UI / template ที่เกี่ยวข้องกับกล่อง 3

งานหลักของส่วนนี้:

- [ ] เพิ่มหรือคืน section short mode เข้าไปใน template ของ `กล่อง 3`
- [ ] ทำให้ user เห็นชัดว่า short mode จะอิงกฎจาก section นี้
- [ ] ใส่ตัวอย่าง `Short Mode Rules` ให้เข้าใจง่ายและแก้เองได้
- [ ] หลีกเลี่ยงการเขียน template ที่ยาวเกินจน user งง

### 4) `studio-web/src/lib/api.ts`

งานหลักของไฟล์นี้:

- [ ] ไม่จำเป็นต้องเปลี่ยน `callAI()` หากใช้ได้ตามเดิม
- [ ] แต่ต้องยืนยันว่า system layer กลางไม่ขัดกับ short rules จาก `กล่อง 3`
- [ ] ถ้าพบว่ามีคำสั่งกลางชนกับ short mode ใหม่ ให้แก้เฉพาะเท่าที่จำเป็น

### 5) `cloud-render-engine/worker.js`

งานหลักของไฟล์นี้:

- [ ] รองรับ short script V2 format ตอน build `script.json`
- [ ] map `VOICE`, `SUB`, `TEXT`, `BROLL` ไปสู่ scene data model ใหม่
- [ ] ทำ fallback ให้ format เก่ายังทำงานได้
- [ ] ห้ามทำให้ short mode queue เดิมพัง

### 6) `cloud-render-engine/engine.js`

งานหลักของไฟล์นี้:

- [ ] ยืนยันว่า `triggerText` จาก `TEXT` ยังใช้กับ `story_flow` ได้
- [ ] ยืนยันว่า subtitle layer ยัง render ถูกต้อง
- [ ] ห้ามกระทบ render path ที่ไม่เกี่ยวกับ short mode

## Extraction Strategy for Box 3

วิธีที่แนะนำสำหรับ phase แรก:

- [ ] ใช้ simple section extraction จากข้อความใน `packagingPrompt`
- [ ] ค้นหาหัวข้อ `[Short Mode Rules]`
- [ ] อ่านเนื้อหาตั้งแต่หัวข้อนี้จนถึงหัวข้อถัดไป หรือจนจบข้อความ
- [ ] ถ้าไม่พบ section นี้ ให้ fallback ไปใช้ default short rules ในโค้ด

หลีกเลี่ยงใน phase แรก:

- [ ] อย่าใช้ parser ที่ซับซ้อนเกินจำเป็น
- [ ] อย่าพยายาม parse ทุกหัวข้อของกล่อง 3 พร้อมกัน
- [ ] อย่าให้ user ต้องแก้ syntax ยุ่งยากเกินไป

## Fallback and Validation Rules

### Fallback

- [ ] ถ้าไม่มี `activeStudioPersona` ให้ใช้ default short rules
- [ ] ถ้า persona ไม่มี `packagingPrompt` ให้ใช้ default short rules
- [ ] ถ้า `packagingPrompt` ไม่มี `[Short Mode Rules]` ให้ใช้ default short rules
- [ ] ถ้า AI ส่ง output format ผิด ให้แสดง error ชัดเจนและห้าม parse แบบเดาสุ่ม

### Validation

- [ ] short mode V2 ต้องมีอย่างน้อย `VOICE + BROLL + TEXT`
- [ ] `SUB` อาจมี 0 ถึงหลายบรรทัดตาม policy ที่ตกลง
- [ ] ทุก block ต้องปิดครบก่อนเริ่ม block ถัดไป
- [ ] ถ้า output ไม่ผ่าน validation ให้แจ้งว่าผิดตรง tag ไหน

## Suggested UX Copy

ข้อความที่ควรสื่อใน UI:

- [ ] `Short Script จะอิงจากกฎในกล่อง 3 ของ Persona ที่เลือกอยู่`
- [ ] `ถ้า Persona นี้ไม่มี [Short Mode Rules] ระบบจะใช้ค่าเริ่มต้นของระบบ`
- [ ] `คุณสามารถปรับ Hook / CTA / Visual Direction ของ Short ได้จากกล่อง 3`

## What Phase 1 should NOT do

- [ ] ยังไม่ต้องรีแฟคเตอร์ทุก persona template พร้อมกันทั้งหมด
- [ ] ยังไม่ต้องย้าย logic ของ `Main Mode`
- [ ] ยังไม่ต้องลบ fallback prompt เดิมจนกว่าระบบใหม่จะนิ่ง
- [ ] ยังไม่ต้องทำ parser ของ Box 3 ให้รองรับ syntax ซับซ้อนเกินจำเป็น
- [ ] ยังไม่ต้องแก้ render path ที่ไม่เกี่ยวกับ short mode
