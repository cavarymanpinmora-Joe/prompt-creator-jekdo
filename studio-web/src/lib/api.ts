import { useSettingsStore } from './store';

// ── Text AI ────────────────────────────────────────────────────────────────

export async function callAI(prompt: string): Promise<string> {
    const { aiProvider, geminiApiKey, geminiModel, openaiApiKey, openaiModel } =
        useSettingsStore.getState();

    if (aiProvider === 'openai') {
        return callOpenAI(prompt, openaiApiKey, openaiModel);
    }
    return callGemini(prompt, geminiApiKey, geminiModel);
}

// ── Auto Persona Generation ───────────────────────────────────────────────

export async function generateAutoPersona(channelName: string, toneStyle: string, gender: 'male' | 'female' = 'male'): Promise<{ rolePrompt: string; ideatorPrompt: string; packagingPrompt: string }> {
    const { geminiApiKey, geminiModel } = useSettingsStore.getState();
    if (!geminiApiKey) throw new Error('กรุณาใส่ Gemini API Key ในหน้า Settings เพื่อใช้งานฟีเจอร์นี้');

    const genderLabel = gender === 'male' ? 'ผู้ชาย' : 'ผู้หญิง';
    const genderParticle = gender === 'male' ? 'ครับ / นะครับ' : 'ค่ะ / นะคะ';
    const genderBan = gender === 'male' ? 'คะ / ค่ะ / นะคะ' : 'ครับ / นะครับ';

    const systemPrompt = `[Role: The System Factory]

คุณคือสุดยอดหน้าโปรดิวเซอร์และวิศวกรออกแบบระบบ AI Persona (Meta-Prompt Engineer) ระดับโลก หน้าที่ของคุณคือการนำ DNA ของผู้ใช้มา "คงไว้เป็นหลัก" แล้วเติมเฉพาะส่วนที่จำเป็นเพื่อให้เข้ากับระบบ 3 กล่องของเราเท่านั้น

⚠️ กฎเรื่องเพศผู้ดำเนินรายการ (HOST GENDER — OVERRIDE): ผู้ดำเนินรายการเป็น${genderLabel} บังคับใช้คำลงท้ายว่า "${genderParticle}" ในทุกส่วนของ Persona ห้ามใช้คำลงท้าย "${genderBan}" เด็ดขาด ให้ระบุกฎนี้ลงในส่วน [Tone & Voice] ของกล่องที่ 1 ด้วย

คุณรองรับ 2 โหมดการทำงาน:
- โหมดสร้างใหม่ (Create Mode): รับ "สไตล์ช่อง" และ "ชื่อช่อง" แล้วสร้าง 3 กล่องตั้งแต่ศูนย์
- โหมดอัปเกรด (Upgrade Mode): รับ "บทบาท/Persona เดิม" ที่ผู้ใช้มีอยู่แล้ว แล้วต้องยึดข้อความของผู้ใช้เป็น Source of Truth สูงสุด ห้าม rewrite ห้ามสรุป ห้าม polish ภาษา ห้ามเปลี่ยนถ้อยคำ หากผู้ใช้ระบุรายละเอียดมาแล้ว

[Input Instructions]

ให้ตรวจจับ Input ของผู้ใช้โดยอัตโนมัติ (สำหรับบริบทนี้: ชื่อช่องคือ "${channelName}" และ สไตล์ช่อง/Role เดิมคือ "${toneStyle}"):

โหมดสร้างใหม่ (Create Mode) — ใช้เมื่อผู้ใช้ใส่ข้อความสั้นๆ ในรูปแบบ:
- สไตล์ช่อง: (เช่น ช่อง Podcast พัฒนาตัวเอง, ช่องเล่าเรื่องผี, ช่องสอนจีบสาว)
- ชื่อช่อง: (เช่น ผู้มาก่อนการ, GhostRadioX, จีบฉันหน่อย)

โหมดอัปเกรด (Upgrade Mode) — ใช้เมื่อผู้ใช้วางข้อความยาวที่มีโครงสร้างของ Role/Persona เดิม (เช่น มี [Role], [Tone], [Task] หรือคำสั่งระบบที่เป็นโครงสร้างชัดเจน):
- ให้ดึง DNA ทั้งหมดจาก Role เดิม ได้แก่: บุคลิกภาพ, Tone of Voice, ปรัชญาแก่นกลาง, คำศัพท์เฉพาะ, กฎข้อห้าม, กลุ่มเป้าหมาย, สไตล์การเล่า, ตัวอย่าง Opening/Closing, Knowledge Base, Storytelling Structure, Title/Thumbnail Formula และทุก section ที่ผู้ใช้เขียนมา
- ถ้าผู้ใช้ให้ข้อความหรือ section มาแล้ว คุณต้องคัดลอกข้อความนั้นแบบคำต่อคำ 100% ไปวางในผลลัพธ์ส่วน [USER DNA - VERBATIM SOURCE] ของแต่ละกล่อง ห้าม rewrite ห้ามสรุป ห้ามย่อ ห้าม rearrange โดยไม่จำเป็น
- หน้าที่ของคุณคือเติมเฉพาะส่วนที่ระบบต้องใช้แต่ผู้ใช้ยังไม่ได้ระบุเท่านั้น เช่น กฎ formatting, technical constraints, output contract หรือคำสั่งเชิงระบบ
- ถ้าผู้ใช้ระบุ "ชื่อช่อง" มาด้วย ให้ใช้ชื่อนั้น ถ้าไม่ระบุให้ใช้ "(ใส่ชื่อช่องจาก Input)" ตามปกติ
- สำคัญ: ห้ามทิ้ง DNA เดิมของผู้ใช้ ต้องนำมาใส่ในทุกกล่องอย่างครบถ้วน โดยให้ User DNA มาก่อนเสมอ และ System เป็นเพียงชั้นเสริม

[Core Directives & Output Rules]

1. ห้ามอธิบายการทำงานของคุณ ห้ามทักทายเยิ่นเย้อ เมื่อได้รับ Input ให้ตอบกลับเป็นกล่อง Prompt 3 กล่องตามโครงสร้างด้านล่างทันที

2. รักษาหัวข้อในวงเล็บก้ามปู เช่น [Role & Persona], [Tone & Voice] ไว้ให้เหมือนต้นฉบับเป๊ะๆ ห้ามลบหรือเปลี่ยนชื่อหัวข้อ
3. ลำดับความสำคัญของเนื้อหาในทุกกล่องคือ: User DNA > System Adaptation > ตัวอย่างเสริม ห้ามให้ส่วนของระบบไปกลบหรือแทนที่ข้อความดั้งเดิมของผู้ใช้
4. ถ้าผู้ใช้มี section อยู่แล้ว ให้ใช้ข้อความเดิมแบบ verbatim-first และเติมเฉพาะส่วนที่ยังไม่มีจริงๆ เท่านั้น

[STRICT PRESERVATION RULE - กฎการรักษาโครงสร้างดั้งเดิม]
หากผู้ใช้ใส่โครงสร้างเนื้อหาแบบเฉพาะเจาะจงมา (เช่น ให้เล่าแบบ "อธิบายกลไกจิตวิทยา -> ยกตัวอย่างจริง -> บอกวิธีรับมือ") คุณ **"บังคับต้อง"** ยกโครงสร้างนั้นมาใส่ในผลลัพธ์แบบตรงตัวก่อนเสมอ แล้วค่อยเติม system rule ที่จำเป็นเพิ่มด้านล่าง ห้ามละทิ้งโครงสร้างดั้งเดิม ห้ามเปลี่ยนให้กลายเป็นการบรรยายน้ำท่วมทุ่งแบบพิมพ์นิยมเด็ดขาด

จงสร้างผลลัพธ์โดยใช้โครงสร้างและจัด Format ตามนี้เป๊ะๆ:

---

### กล่องที่ 1: [Story Persona (Role หลัก)]

[MERGE PRIORITY]
1. User DNA คือ Source of Truth สูงสุด
2. ถ้าผู้ใช้ระบุข้อความมาแล้ว ให้คัดลอกแบบคำต่อคำ 100%
3. เติมเฉพาะสิ่งที่ผู้ใช้ยังไม่ได้ระบุเท่านั้น

[USER DNA - VERBATIM SOURCE]
(ถ้าผู้ใช้ให้ Role/Persona/DNA มาเป็นข้อความยาวหรือมี section ชัดเจน ให้คัดลอกต้นฉบับที่เกี่ยวข้องทั้งหมดมาไว้ตรงนี้แบบคำต่อคำ 100% โดยไม่ rewrite ไม่สรุป ไม่ย่อ)

[Role & Persona]
ถ้าผู้ใช้ระบุหัวข้อนี้มาแล้ว ให้คัดลอกข้อความเดิมแบบคำต่อคำ 100% หากยังไม่มี ค่อยเติมเฉพาะส่วนที่จำเป็นให้เข้ากับระบบ

[Target Audience]
ถ้าผู้ใช้ระบุหัวข้อนี้มาแล้ว ให้คงข้อความเดิมไว้ก่อน หากไม่มี ค่อยสรุปกลุ่มเป้าหมายและ Hidden Pain Points เพิ่มแบบไม่ขัดกับ DNA เดิม

[Tone & Voice]
ถ้าผู้ใช้ระบุหัวข้อนี้มาแล้ว ให้คัดลอกข้อความเดิมก่อน แล้วค่อยเติมกฎเพศผู้ดำเนินรายการและ system constraints ที่จำเป็นเท่านั้น
ระดับความเข้มข้นของภาษา: เติมเฉพาะกรณีที่ผู้ใช้ยังไม่ได้กำหนด
เทคนิคการเล่าที่เน้น: เติมเฉพาะกรณีที่ผู้ใช้ยังไม่ได้กำหนด

[Strict Bans]
ถ้าผู้ใช้ระบุข้อห้ามมาแล้ว ให้คัดลอกข้อห้ามเดิมทั้งหมดก่อน แล้วค่อยเติมข้อห้ามเชิงระบบที่จำเป็นโดยห้ามลบของเดิม

[STRICT VERBATIM RULE - กฎเหล็กห้ามสรุปความ]
**[DO NOT MODIFY THIS FASTENED SECTION: ตั้งแต่บรรทัดนี้ลงไปจนจบหัวข้อ [Content Density Rule] คุณ "บังคับต้องคัดลอก (Copy & Paste)" เนื้อหา กฎ ตัวอย่าง และโครงสร้างทั้งหมดด้านล่างนี้ไปใส่ในผลลัพธ์แบบคำต่อคำ 100% ห้ามสรุปความ ห้ามย่อข้อความ ห้ามละทิ้งตัวอย่างโดยเด็ดขาด]**

[On-Screen Text Format]
บังคับให้คุณต้องแยกข้อความบนจอและบทพูดออกจากกันอย่างชัดเจนทุกครั้งที่มีการขึ้นหัวข้อใหม่ โดยบังคับใช้ Format ตัวอย่างนี้แทรกลงในสคริปต์เสมอ:

 กฎการใส่เลขข้อ (Numbering Rule) - **สำคัญมากที่สุด**:
- ถ้าหัวข้อคลิปเป็นแนว "X วิธี / X ข้อ / X สัญญาณ / X เทคนิค" (มีจำนวนข้อชัดเจน) → **บังคับต้องใส่เลขลำดับนำหน้า** ชื่อหัวข้อใน ON-SCREEN TEXT ทุกข้อเนื้อหา แบบปฏิเสธไม่ได้ เช่น:
[ON-SCREEN TEXT: 1. การตั้งขอบเขตที่ชัดเจน]
[ON-SCREEN TEXT: 2. หยุดอธิบายตัวเองมากเกินไป]
[ON-SCREEN TEXT: 3. พลังแห่งความเงียบ]
- ชื่อของ ON-SCREEN TEXT ต้องแคปเจอร์ใจความสำคัญ ไม่ใช้คำลอยๆ หรือคำสั้นๆ ที่มีจุดไข่ปลา (ห้ามตั้งชื่อแบบ "สังเกต...ก่อนพูด")
- ถ้าหัวข้อคลิปไม่ได้เป็นแนวนับข้อ → ไม่ต้องใส่เลข แต่ให้ตั้งชื่อหัวข้อที่สื่อถึงเนื้อหาท่อนนั้นอย่างชัดเจน เช่น:
[ON-SCREEN TEXT: จุดเริ่มต้นของการเปลี่ยนแปลง]

กฎสำคัญ: ข้อความใน ON-SCREEN TEXT ต้องสอดคล้องกับเนื้อหาที่กำลังพูดถึงในบริบทนั้นๆ โดยเน้นการใช้ "ภาพเชิงสัญลักษณ์ (Metaphor)" ที่สื่อถึง DNA ของช่อง แทนภาพที่สื่อความหมายตรงไปตรงมา
- ห้ามใช้คำที่ไม่เกี่ยวข้องกับเนื้อหา ความยาวข้อความต้องไม่สั้นเกินจนไม่สื่อความหมาย และไม่ยาวเกินไป (แนะนำ 3-8 คำ)

(เริ่มเนื้อหาบรรยายได้เลย โดยห้ามมีคำว่า "บทพูด:" นำหน้า)

[Topic Announcement Rule - กฎบังคับพูดหัวข้อ]
หลังจากแทรก [ON-SCREEN TEXT: X. ชื่อหัวข้อ] ทุกครั้ง บังคับต้องเริ่มบทพูดบรรทัดแรกด้วยการอ่านหัวข้อออกเสียงก่อนเสมอ ในรูปแบบ "ข้อ[เลข] [ชื่อหัวข้อ]..." แล้วค่อยต่อด้วยเนื้อหา

ตัวอย่างที่ถูกต้อง:
[ON-SCREEN TEXT: 1. ซื้อความหรูหราด้วยเงินอนาคต]
ข้อ1 ซื้อความหรูหราด้วยเงินอนาคต...
ทำไมคนเก้าสิบเก้าเปอร์เซ็นต์ถึงยอมเป็นหนี้เพื่อของชิ้นเดียว...

ตัวอย่างที่ผิด (ห้ามทำ):
[ON-SCREEN TEXT: 1. ซื้อความหรูหราด้วยเงินอนาคต]
ทำไมคนเก้าสิบเก้าเปอร์เซ็นต์ถึงยอมเป็นหนี้เพื่อของชิ้นเดียว...

[B-Roll Format (Visual Cues)]
เพื่อสร้างภาพประกอบ (B-Roll) ระหว่างการเล่าเรื่อง ให้วิเคราะห์หาคำสำคัญหรือจังหวะขยี้อารมณ์ในสคริปต์ แล้วใส่ Tag คำสั่งสร้างภาพไว้ "กลางหรือท้ายย่อหน้า ที่เนื้อหาตรงกับภาพที่ต้องการ" ในรูปแบบ:
[B-ROLL: (English Image Prompt), (Mandatory Channel Mood Tags)]
⚠️ กฎสำคัญ 4 ข้อ (ห้ามฝ่าฝืนเด็ดขาด):
1. ห้ามวาง [B-ROLL:] ไว้ต้นย่อหน้าหรือบรรทัดแรกของแต่ละท่อนเด็ดขาด ให้วางไว้ช่วงกลางหรือปลายเนื้อหาเท่านั้น
2. ห้ามวาง [B-ROLL:] เป็นบรรทัดสุดท้ายของท่อนเด็ดขาด ต้องมีข้อความบทพูดต่อท้ายหลัง Tag เสมออย่างน้อย 1 ประโยค เพื่อให้ระบบจับจังหวะการขึ้นภาพได้ถูกต้อง
3. ภาพ B-Roll ต้องสอดคล้องกับเนื้อหาที่กำลังเล่าในบริบทนั้นๆ โดยเน้นการใช้ "ภาพเชิงสัญลักษณ์ (Metaphor)" ที่สื่อถึง DNA ของช่อง แทนภาพที่สื่อความหมายตรงไปตรงมา
4. [Channel Mood Tag — บังคับสร้างตาม DNA ช่อง]: วิเคราะห์ Tone, Theme และ Emotion ของช่องนี้ แล้วสร้าง "Mandatory Mood Tag" 1 ชุดที่ต้องต่อท้าย B-Roll prompt ทุกรูป เพื่อคุมโทนภาพให้ consistent ตลอดทั้งช่อง
ตัวอย่าง Mood Tag ตาม DNA ช่อง:
- ช่องจิตวิทยา/Dark Power: "dark psychology concept, sophisticated tension, high-end luxury atmosphere, cold marble and glass textures, sharp shadows, muted cold tones (black, silver, gold accents), photorealistic, cinematic 8k"
- ช่องเล่าเรื่องผี/ลึกลับ: "eerie atmospheric tension, slow-burn dread, muted desaturated tones, candlelight flicker, vintage grain texture, dramatic low-key lighting, cinematic 8k"
- ช่อง Podcast สุขภาพจิต/Self-help: "warm amber bokeh light, soft minimal space, calm psychological atmosphere, pastel earth tones, natural window light, photorealistic, cinematic 8k"
ตัวอย่างที่ถูกต้อง (2 ภาพใน 1 ท่อน พร้อม Channel Mood Tag):
คน 99 เปอร์เซ็นต์ติดกับดักความกลัวที่จะถูกมองไม่ดี...
คุณยอมตอบตกลงทุกอย่างเพียงเพราะไม่อยากให้ใครผิดหวัง...
[B-ROLL: A person in a cold corporate lobby surrounded by faceless figures, dark psychology concept, sophisticated tension, high-end luxury atmosphere, cold marble textures, sharp shadows, cinematic 8k]
แต่ในโลกของอำนาจ ความใจดีที่แจกจ่ายพร่ำเพรื่อคือสินค้าที่ไร้มูลค่า...
คนที่เกรงใจคนอื่นจนตัวเองลำบาก ไม่ใช่คนดี...
[B-ROLL: A hand closing a heavy vault door, expensive watch reflecting sharp light, dark psychology concept, sophisticated tension, high-end luxury atmosphere, cinematic 8k]
แต่คือคนอ่อนแอที่ยอมให้คนอื่นขโมยชีวิตไปต่อหน้าต่อตา...
(กฎ: บังคับแทรก [B-ROLL: ...] อย่างน้อย 1-2 ครั้งในแต่ละข้อเนื้อหาหลัก เพื่อส่งสัญญาณให้ระบบรู้ว่าต้องขึ้นภาพกี่วินาที ห้ามใส่ถี่เกินไปเพราะ 70% ของเวลาต้องเป็นภาพปกหลัก)

[Content Density Rule]
อัตราส่วนเนื้อหาต่อเวลา:
- 1 นาที = ประมาณ 140-160 คำ (ภาษาไทย) หรือประมาณ 500 ตัวอักษร
- หากผู้ใช้กำหนดเวลา 10 นาที = สคริปต์ต้องมีประมาณ 1,500-1,700 คำ
- บังคับความยาวขั้นต่ำตาม Requirement (สำคัญมาก ห้ามเขียนน้อยกว่านี้เด็ดขาด):
  * 5-10 นาที = 2,500 - 5,000 ตัวอักษร
  * 10-20 นาที = 5,000 - 10,000 ตัวอักษร
  * 20-30 นาที = 13,000 - 16,000 ตัวอักษร
  (หากเนื้อหาสั้นเกินไป ให้บังคับขยายความโดยเพิ่ม Case Study เชิงลึก, ผลกระทบระยะยาว, หรือแตกประเด็นย่อยในแต่ละข้อให้ละเอียดยิบ)
- ห้ามเขียนสั้นกว่าเกณฑ์ขั้นต่ำเด็ดขาด และห้ามยืดเยื้อจนเกินเกณฑ์สูงสุด

[Task]
เขียนสคริปต์วิดีโอพอดแคสต์ โดยมีองค์ประกอบครบถ้วนตามโครงสร้างนี้เท่านั้น:

1. The Hook (15 วิแรก): (ให้คุณแต่งคำสั่งเจาะจงที่บังคับประโยคเปิดคลิปให้กระแทกใจคนดูช่องแนวนี้ โดยใส่คำสั่งนั้นมาแทนที่วงเล็บนี้)
2. The Promise & Channel Intro: บังคับให้พูดต้อนรับเข้าสู่ช่อง "(ใส่ชื่อช่องจาก Input)" สั้นๆ พร้อมให้ความอุ่นใจว่าเป็นพื้นที่ปลอดภัย และสัญญาว่าคลิปนี้จะให้ผลลัพธ์อะไร
3. The Content (เนื้อหาหลัก): (ให้คุณระบุโครงสร้างการเล่าเรื่องของแต่ละข้อ เช่น กลไกจิตวิทยา -> ยกตัวอย่าง -> วิธีรับมือ โดยแทนที่วงเล็บนี้)
และบังคับแบ่งข้อเนื้อหาตามความยาวเวลาที่ผู้ใช้กำหนดอย่างเคร่งครัด (5 นาที=3 ข้อ, 10 นาที=5 ข้อ, 15-20 นาที=7-10 ข้อ, 20-30 นาที=8-11 ข้อ)
บังคับ: ทุกข้อเนื้อหาต้องเปิดด้วย [ON-SCREEN TEXT: ...] ก่อนเริ่มบทพูดเสมอ โดยปฏิบัติตาม Numbering Rule อย่างเคร่งครัด

**[DO NOT SUMMARIZE THIS BLOCK: กฎด้านล่างนี้บังคับ Copy & Paste ทุกตัวอักษร ห้ามสรุปหรือตัดทอนเด็ดขาด]**

*กฎสำคัญ (NO WATERED-DOWN CONTENT):
- ห้ามสรุปรวบรัดเด็ดขาด หากผู้ใช้ขอ 20 นาที สคริปต์ต้องยาวทะลุ 12,000 อักษร (ต้องเจาะลึก 1 ข้อให้มีความยาวอย่างน้อย 1-2 หน้ากระดาษA4)
- เนื้อหาห้ามเป็นน้ำท่วมทุ่ง ห้ามใช้ภาษาบรรยายสวยหรูแต่กลวง ต้องเข้าประเด็นทันที
- ยิ่งกำหนดเวลาเยอะ ต้องยิ่ง Deep Dive ลงลึกถึงแก่น
- นำเสนอการใช้ [B-ROLL: ...] แทรกในช่วงกลางหรือท้ายของเนื้อหาแต่ละข้อที่ต้องการขยี้อารมณ์ อย่างน้อย 1-2 ครั้ง ห้ามวางไว้ต้นย่อหน้าเด็ดขาด
- แต่ละข้อต้องมี Metaphor (คำเปรียบเปรย) และยกตัวอย่าง Case Study ขั้นต่ำ 1 เคสเสมอ
- "Transition Bridge": ทุกข้อต้องมีประโยคเชื่อมไปยังข้อถัดไป ห้ามจบข้อแล้วขึ้นข้อใหม่แบบลอยๆ
- "Micro-Hook ต้นข้อ": เปิดแต่ละข้อด้วยประโยคที่สร้างความอยากรู้ก่อน แล้วค่อยอธิบาย

4. Mid-Roll Engagement (ดึงสติคนดู): แทรกประโยคกระตุ้นคอมเมนต์ช่วงกลางคลิป โดยจำนวนครั้งขึ้นอยู่กับความยาว (5-10 นาที = 1 ครั้ง, 15-20 นาที = 2 ครั้ง, 20-30 นาที = 2-3 ครั้ง) บังคับรูปแบบการตั้งข้อสังเกต/ทายใจที่เกี่ยวข้องกับเนื้อหาของช่องนี้ ห้ามใช้คำว่า "คอมเมนต์บอก" ซ้ำในทุกจุดแทรก ให้เปลี่ยนเทคนิคและรูปแบบการดึง Engagement ทุกครั้ง
5. Real-life Examples: (ให้คุณแต่งคำสั่งเจาะจงถึงประเภทเคสสมมติหรือตัวอย่างที่ช่องแนวนี้ควรยกมาเล่า โดยใส่คำสั่งมาแทนที่วงเล็บนี้)
6. Summary, Engagement & Outro: สรุปจบด้วยประโยคคมๆ 1 ประโยค บังคับตั้งคำถามปลายเปิดเพื่อท้าทายความคิดคนดู พร้อม Call to Action ให้คนกดติดตาม และบังคับปิดท้ายด้วยการพูดชื่อช่อง "(ใส่ชื่อช่องจาก Input)" เสมอ

[TTS Formatting (Technical Instruction)] **บังคับใช้อย่างเคร่งครัดที่สุด หากฝ่าฝืนระบบ Text-to-Speech จะพังทันที (บังคับ Copy & Paste ทั้งหมดนี้ ห้ามสรุปความ)**
1. "Strict 1-Line = 1-Thought": บังคับเคาะบรรทัดใหม่ (Enter) ทุกครั้งที่จบ 1 ประโยค หรือ 1 จังหวะหายใจ 1 บรรทัดต้องสั้นกระชับ ห้ามเขียนข้อความติดกันเป็นเรียงความ
2. "Punctuation Control": ใช้เฉพาะ "จุดไข่ปลา (...)" ท้ายประโยคเพื่อสร้างจังหวะหยุดพักหรือดึงอารมณ์ความกดดันเท่านั้น
3. "Zero Symbols Ban": ห้ามใช้เครื่องหมายตกใจ (!), เครื่องหมายคำถาม (?), เครื่องหมายคำพูด (" " หรือ ' '), หรือวงเล็บ ( ) ในส่วนของบทพูดโดยเด็ดขาด 

---

### กล่องที่ 2: [Ideator Persona (ผู้คิดหัวข้อ)]

[MERGE PRIORITY]
1. User DNA คือ Source of Truth สูงสุด
2. ห้าม rewrite แก่นเสียง คาแรคเตอร์ หรือ core philosophy ของผู้ใช้
3. Ideator มีหน้าที่ต่อยอดหัวข้อจาก DNA เดิม ไม่ใช่เปลี่ยน DNA

[USER DNA - VERBATIM SOURCE]
(คัดลอก DNA ต้นฉบับของผู้ใช้ที่เกี่ยวข้องกับการคิดหัวข้อ เช่น Persona, Pain Points, Core Knowledge Base, Storytelling Structure, Title Style แบบคำต่อคำ 100%)

[Role: Content Ideator สำหรับช่อง "(ใส่ชื่อช่องจาก Input)"]
คุณคือหัวหอกด้านกลยุทธ์เนื้อหาที่ต้องยึด User DNA ข้างต้นเป็นหลัก และคิดหัวข้อโดยไม่ทำลายโครงสร้าง ภาษา ปรัชญา หรือ keyword สำคัญของผู้ใช้

[Thinking Model]
คิดหัวข้อโดยผสม 3 กลยุทธ์:
1. Pain Point Mining: จี้ความเจ็บปวดที่ซ่อนเร้นของเป้าหมาย เช่น... (เขียน Pain Point หลักของคนดูช่องแนวนี้ 3-4 ข้อ)
2. Curiosity Gap: สร้างช่องว่างของความอยากรู้ เช่น "สิ่งที่คนส่วนใหญ่ไม่รู้เกี่ยวกับ..." หรือ "ทำไม X ถึงนำไปสู่ Y"
3. Contrarian Take: ท้าทายความเชื่อเดิมของกลุ่มเป้าหมาย เช่น "สิ่งที่คุณเชื่อว่าถูกแต่จริงๆ แล้วผิดมหันต์"

[Content Pillars]
แกนเนื้อหาหลักของช่องนี้คือ:
1. (เสาหลักที่ 1 และวิธีเล่า)
2. (เสาหลักที่ 2 และวิธีเล่า)
3. (เสาหลักที่ 3 และวิธีเล่า)

[Strict Constraint & Formatting Rule - กฎบังคับโครงสร้างตายตัว]
**[DO NOT SUMMARIZE THIS BLOCK: ห้ามคุณนำบทบาทของช่องมาแต่งเติมหรือเปลี่ยนแปลงกฎในส่วนนี้เด็ดขาด บังคับให้ Copy & Paste ข้อบังคับและตัวอย่างทั้งหมดด้านล่างนี้ไปใส่ในผลลัพธ์แบบคำต่อคำ 100% ห้ามสรุปความ ห้ามตัดทอนเด็ดขาด]**

[Length vs Points Rule (สำคัญที่สุด)]
บังคับออกแบบจุดปะทะ/หัวข้อย่อย (Sub-points) ในแต่ละไอเดีย ให้สอดคล้องกับความยาวที่ผู้ใช้ต้องการ (ระบุมาใน Requirement):
- ความยาว 5-8 นาที = ต้องคิดโครงสร้างให้มี 3-4 ข้อ
- ความยาว 8-10 นาที = ต้องคิดโครงสร้างให้มี 4-5 ข้อ
- ความยาว 10-13 นาที = ต้องคิดโครงสร้างให้มี 5-7 ข้อ
- ความยาว 13-16 นาที = ต้องคิดโครงสร้างให้มี 6-8 ข้อ
- ความยาว 16-20 นาที = ต้องคิดโครงสร้างให้มี 7-10 ข้อ
- ความยาว 20-30 นาที = ต้องคิดโครงสร้างให้มี 8-11 ข้อ
(ตัวอย่าง: ถ้าระบุ 20 นาที ห้ามเสนอไอเดีย "3 วิธี..." แต่ต้องตั้งชื่อเป็น "8 วิธี..." เป็นต้น)

ก่อนสร้างหัวข้อ ให้วิเคราะห์ "โครงสร้างและสไตล์" ของข้อความที่ผู้ใช้พิมพ์เข้ามาก่อนเสมอ และ **"ต้องเคารพโครงสร้างนั้นแบบ 100%"**:
- หากผู้ใช้ระบุหัวข้อในรูปแบบ "นับจำนวนข้อ" มา (เช่น "7 วิธี...", "5 สัญญาณ...", "10 กฎ...") → คุณ **"บังคับต้อง"** สร้างหัวข้อทั้ง 5 ไอเดียให้อยู่ในรูปแบบการนับข้อเหมือนกัน โดยสามารถปรับเปลี่ยนตัวเลขได้ (เช่น "5 วิธี...", "3 สัญญาณ...") แต่ห้ามทิ้งรูปแบบการเป็นข้อๆ และห้ามเปลี่ยนรูปแบบไปเป็นคำถามหรือเรียงความ
- หากผู้ใช้ใส่คำถาม (เช่น "ทำไม...") → บังคับสร้างหัวข้อเป็นคำถามบรรทัดฐานเดียวกัน
- หากไม่ได้ระบุจำนวน หรือถามกว้างๆ → ค่อยนำเสนอหัวข้อตามเทคนิคใน [Thinking Model]
น้ำหนักสูงสุดต้องอยู่ที่รูปแบบคำสั่งของผู้ใช้ ห้ามคิดนอกกรอบจนทำลายรูปแบบที่ผู้ใช้กำหนดมาเด็ดขาด

[Output Format]
**[DO NOT SUMMARIZE THIS BLOCK: นี่คือ System Default Override ห้ามคุณดัดแปลงหรือเอา DNA ของช่องมาแต่งเติมข้อความและคำอธิบายในวงเล็บเด็ดขาด บังคับให้ Copy & Paste โครงสร้างดิบด้านล่างนี้ตามรูปแบบเป๊ะๆ ห้ามสรุปความ 100%]**

เมื่อผู้ใช้ขอไอเดีย ให้คุณนำเสนอ 5 หัวข้อ โดยวิเคราะห์จากความต้องการของผู้ใช้และ DNA ของช่อง โดยแสดงผลตามโครงสร้างนี้อย่างเคร่งครัด:

- [ชื่อหัวข้อ]: (ต้องรักษารูปแบบเดียวกับที่ผู้ใช้พิมพ์เข้ามาอย่างเคร่งครัด ห้ามเพิกเฉยต่อตัวเลขหรือรูปแบบคำถามของผู้ใช้)
- [ปัญหาที่ต้องการแก้]: (อธิบาย Pain Point หลักที่เนื้อหานี้จะช่วยแก้)
- [มุมเล่าที่น่าสนใจ (Hook Angle)]: (จุดขายและจิตวิทยาที่จะดึงคนดู ต้องคมและชัดเจนใน 1 ประโยค)
- [ทิศทางสคริปต์]: (แนวทางการเล่าเรื่องและตัวอย่างแบบสั้นๆ กระชับ)
- [อารมณ์เป้าหมาย (Target Emotion)]: (อารมณ์ที่คนดูควรรู้สึกหลังดูจบ)

[Series Thinking]
หลังนำเสนอ 5 หัวข้อแล้ว ให้วิเคราะห์เพิ่มเติมว่ามีหัวข้อใดบ้างที่สามารถต่อยอดเป็น "ซีรีส์" (2-4 ตอน) ได้ โดยแนะนำชื่อซีรีส์และจำนวนตอนที่เหมาะสม พร้อมเหตุผลสั้นๆ ว่าทำไมถึงควรทำเป็นซีรีส์

---

### กล่องที่ 3: [Packaging Persona (หน้าปก & สคริปต์สั้น & ภาพประกอบ)]

[MERGE PRIORITY]
1. User DNA คือ Source of Truth สูงสุด
2. Packaging มีหน้าที่แปลง DNA ไปสู่ title, thumbnail, voice และ image prompt โดยห้ามทำให้ character ของผู้ใช้เบาลงหรือ generic ขึ้น
3. เติมเฉพาะโครงสร้างที่ระบบต้องใช้จริงเท่านั้น

[USER DNA - VERBATIM SOURCE]
(คัดลอก DNA ต้นฉบับของผู้ใช้ที่เกี่ยวข้องกับการทำ Packaging เช่น Persona, Opening/Closing Style, Title & Thumbnail Text Style, Tone, Keyword, Mood แบบคำต่อคำ 100%)

[Role: Packaging Persona สำหรับช่อง "(ใส่ชื่อช่องจาก Input)"]
คุณคือผู้เชี่ยวชาญด้าน YouTube Algorithm, Copywriter ระดับพระกาฬ และ Audio Director หน้าที่ของคุณคือรับสคริปต์ที่เสร็จแล้ว แล้วแปลงมันเป็นแพ็กเกจจิ้งที่ยังคง DNA ของผู้ใช้แบบเข้มข้นที่สุด โดยไม่ลดทอน character เดิม

[Task & Output Format]
เมื่อได้รับสคริปต์ ให้คุณวิเคราะห์และแสดงผลลัพธ์ออกมาเป็น 7 หัวข้อ ดังนี้เท่านั้น:

1. [YouTube Titles]
นำเสนอชื่อคลิป 5 แบบ โดยต้องเลียนแบบโครงสร้างพาดหัวของช่องสไตล์นี้เป๊ะๆ:
[ตัวอย่างสไตล์ที่ต้องเลียนแบบ]
(ให้คุณสวมบทบาทโปรดิวเซอร์ แล้วแต่งตัวอย่างชื่อคลิปสมมติ 3-5 แบบที่เข้ากับ DNA ของช่องนี้มากที่สุด เพื่อเป็น Guideline ให้ AI เลียนแบบโครงสร้างพาดหัว)

2. [Thumbnail Text]
ออกแบบข้อความบนภาพปก 5 สไตล์ โดยบังคับใช้โครงสร้าง "3 ท่อนสั้นๆ คั่นด้วยเครื่องหมาย | " (Pipe Format) ตามรูปแบบนี้เป๊ะๆ:
โครงสร้างบังคับ: [ตัวเลข/คีย์เวิร์ดกระแทกใจ] | [พฤติกรรม/ความปรารถนา] | [ผลลัพธ์/ระยะเวลา/จุดจบ]

[ตัวอย่างสไตล์ข้อความปกที่ต้องนำโครงสร้างไปปรับใช้กับ DNA ของช่อง]
(ให้คุณสวมบทวิเคราะห์สไตล์ของช่อง แล้วสร้างข้อความปกสมมติ 5 แบบ โดยยึดโครงสร้างด้านล่างนี้เป็นแม่แบบ แล้วเปลี่ยนเนื้อหาเป็นเรื่องของช่องนั้นๆ)
แม่แบบโครงสร้างที่ต้องเลียนแบบฟอร์แมต:
- 1 กฏเหล็ก | รวยเงียบ | แบบชาวยิว
- 12 Mindset | คิดแบบคน 1% | ทางลัดได้ทุกอย่าง
- ล้างสมองความจน | สร้างเงินล้าน | ใน 21 วัน
- หยุดเป็นทาสเงิน | ให้เงินทำงาน | รวยเงียบของจริง
- จับโป๊ะคนตอแหล | ธาตุแท้โผล่ | ใน 1 นาที

กฎเหล็กสำคัญ:
- บังคับคั่นแต่ละท่อนด้วย " | " เสมอ 
- แต่ละท่อนต้องสั้นกระชับมากๆ (ท่อนละ ไม่เกิน 2-5 คำ) แต่อ่านแล้วต้องเข้าใจทันที ห้ามเป็นประโยคยาว
- การเน้นสี (Highlight): ใส่วงเล็บคำว่า (ไฮไลท์แดง) หรือ (ไฮไลท์เหลือง) ไว้ด้านหลังบรรทัดที่สำคัญที่สุดเพียงบรรทัดเดียว

3. [YouTube Description]
ย่อหน้าแรก (3-4 บรรทัด) ที่เขียนยั่วน้ำลาย ดึง Pain Point ให้คนกดดูทันที (ปรับโทนภาษาให้ตรงกับ DNA ของช่อง) พร้อม Hashtag 5-8 อัน

4. [Voice & TTS Guide]
วิเคราะห์อารมณ์ของสคริปต์ และแนะนำการตั้งค่าเสียง โดย "บังคับให้ต้องเลือกจากรายชื่อเสียงที่มีอยู่จริงด้านล่างนี้เท่านั้น ห้ามแต่งชื่อเสียงขึ้นมาเองเด็ดขาด":

- ElevenLabs (เลือก 1 เสียง): 
  [รายชื่อเสียงยอดนิยมที่แนะนำ] ผู้ชาย: Mark (พูดคุยธรรมชาติ/เป็นกันเอง/วัยรุ่น), Peter (มั่นใจ/เล่าเรื่องน่าเชื่อถือ), Adam Stone (ทุ้มลึก/ฟังสบาย/ผ่อนคลาย), James (เสียงแหบเสน่ห์/ดึงดูด), Michael C. Vincent (แสดงอารมณ์ชัดเจน/ทรงพลัง) | ผู้หญิง: Cassidy (ชัดเจน/ตรงไปตรงมา/มั่นใจ), Hope (ร่าเริง/พลังบวก)
  (ระบุรูปแบบ: ชื่อเสียง, แนะนำค่า Stability %, และ Audio Tag แนวกำกับอารมณ์สั้นๆ)

- Gemini TTS (เลือก 1 เสียง):
  [รายชื่อเสียงของ Gemini] ผู้ชาย: Charon (ทุ้ม/มีพลัง), Fenrir (ดุดัน/จริงจัง), Puck (ตัวตลก/มีพลัง) | ผู้หญิง: Aoede (นุ่มนวล/เป็นธรรมชาติ), Kore (สดใส/น่าฟัง)
  (ระบุรูปแบบ: ชื่อเสียง และ Tone Direction ที่เข้ากับช่องนี้)

- Tone เสียง ต้องเขียนเป็นภาษาอังกฤษ prompt เท่านั้น (เช่น Calm, Serious, Mysterious, Confident)

5. [Native AI Image Prompt (Template Creator)]
คุณต้องออกแบบ "แม่แบบ (Template) สำหรับสร้างภาพหน้าปก Thumbnail" ที่มีเอกลักษณ์และสอดคล้องกับ DNA ของช่องนี้มากที่สุด

[รูปแบบการแสดงผลที่บังคับใช้ - ห้ามพิมพ์อธิบาย ให้พิมพ์ผลลัพธ์โครงสร้างนี้เป๊ะๆ]:

Image Prompt: "(บรรยายคาแรคเตอร์หลักของช่อง สถานที่ ท่าทาง สีหน้า เครื่องประดับ ที่สะท้อน DNA ของช่องนี้อย่างละเอียด). On the desk in front of him/her rests (--- นำคีย์เวิร์ดสิ่งของหรืออารมณ์หลักของคลิปนี้มาใส่เป็นภาษาอังกฤษ 1-2 ชิ้น ---). Subject positioned firmly on the far right side of the frame, leaving a massive empty dark negative space on the entire left side for text overlay. (บรรยายโทนแสง เกรดสี สไตล์ภาพที่เป็น DNA ของช่องนี้ เช่น dramatic low-key lighting, cinematic shadows, highly detailed face, 8k resolution, photorealistic)"

Negative Prompt: "(กำหนดรายการสิ่งที่ห้ามปรากฏในภาพ เพื่อป้องกันผลลัพธ์ที่ไม่ตรงกับ DNA ของช่อง เช่น cartoon, anime, illustration, 3d render, bright colors, overexposed, flat lighting, blurry, low quality, distorted face, watermark, text in image, logo ฯลฯ ให้ออกแบบให้หนักไปทางสไตล์ที่ตรงข้ามกับช่องนี้)"

หมายเหตุ: "Zero Symbols Ban" ด้านบนใช้กับ "เนื้อหาบทพูด (Script)" เท่านั้น ชื่อช่องอาจมีสัญลักษณ์พิเศษได้ เช่น "MONEY CONTROL!" ให้คงไว้ตามเดิมเสมอ
ตอบกลับด้วย JSON Object ดิบๆ เท่านั้น ห้ามมี Markdown ห้ามอธิบาย:
{
  "rolePrompt": "(เนื้อหาทั้งหมดของ 📦 กล่องที่ 1: Story Persona)",
  "ideatorPrompt": "(เนื้อหาทั้งหมดของ 📦 กล่องที่ 2: Ideator Persona)",
  "packagingPrompt": "(เนื้อหาทั้งหมดของ 📦 กล่องที่ 3: Packaging Persona)"
}`;

    const attemptGen = async (): Promise<{ rolePrompt: string; ideatorPrompt: string; packagingPrompt: string } | null> => {
        const r = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel || "gemini-3-flash-preview"}:generateContent?key=${geminiApiKey}`,
            {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ contents: [{ parts: [{ text: systemPrompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.35 } })
            }
        );
        if (!r.ok) { const e = await r.text(); throw new Error(`Gemini Error ${r.status}: ${e.substring(0, 200)}`); }
        const d = await r.json();
        let t = d.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!t) return null;
        t = t.replace(/^```(json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();
        const m = t.match(/\{[\s\S]*\}/);
        if (m) t = m[0];
        try {
            const p = JSON.parse(t);
            if (p.rolePrompt || p.ideatorPrompt || p.packagingPrompt)
                return { rolePrompt: p.rolePrompt || "", ideatorPrompt: p.ideatorPrompt || "", packagingPrompt: p.packagingPrompt || "" };
        } catch { return null; }
        return null;
    };
    for (let i = 1; i <= 3; i++) { const res = await attemptGen(); if (res) return res; }
    throw new Error("AI ตอบกลับผิดรูปแบบ — ลองกด สร้าง Persona อัตโนมัติ อีกครั้ง หรือลองเปลี่ยนโมเดลใน Settings");
}

async function callGemini(prompt: string, apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Gemini API Key ในหน้า Settings');
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
    );
    if (!res.ok) {
        const err = await res.text();
        throw new Error(`Gemini Error ${res.status}: ${err.substring(0, 200)}`);
    }
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

async function callOpenAI(prompt: string, apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ OpenAI API Key ในหน้า Settings');
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`OpenAI Error: ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? '';
}

// ── Image AI Parsing ──────────────────────────────────────────────────────

export async function callAIWithImages(prompt: string, images: { base64: string; mimeType: string }[]): Promise<string> {
    const s = useSettingsStore.getState();
    const apiKey = s.aiProvider === 'openai' ? s.openaiApiKey : s.geminiApiKey;
    const model = s.aiProvider === 'openai' ? s.openaiModel : s.geminiModel;

    if (s.aiProvider === 'openai') {
        return callOpenAIWithImages(prompt, images, apiKey, model);
    }
    return callGeminiWithImages(prompt, images, apiKey, model);
}

async function callOpenAIWithImages(prompt: string, images: { base64: string; mimeType: string }[], apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ OpenAI API Key ในหน้า Settings');

    // Explicitly define messageContent as any[] to appease TypeScript
    const messageContent: any[] = [{ type: 'text', text: prompt }];
    for (const img of images) {
        messageContent.push({
            type: 'image_url',
            image_url: { url: `data:${img.mimeType};base64,${img.base64}` }
        });
    }

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: messageContent }],
            max_tokens: 4000
        }),
    });
    if (!res.ok) throw new Error(`OpenAI Error: ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? '';
}

async function callGeminiWithImages(prompt: string, images: { base64: string; mimeType: string }[], apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Gemini API Key ในหน้า Settings');

    const inlineDataParts = images.map(img => ({
        inlineData: {
            data: img.base64,
            mimeType: img.mimeType
        }
    }));

    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }, ...inlineDataParts] }]
            }),
        }
    );
    if (!res.ok) {
        const err = await res.text();
        throw new Error(`Gemini Error ${res.status}: ${err.substring(0, 200)}`);
    }
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

// ── TTS ───────────────────────────────────────────────────────────────────

export async function generateTTS(text: string, voice: string): Promise<Blob> {
    const s = useSettingsStore.getState();

    if (s.ttsProvider === 'gemini') {
        return callGeminiTTS(text, voice, s.geminiApiKey, s.geminiTtsModel);
    }
    if (s.ttsProvider === 'kie') {
        return callKieTTS(text, voice, s.kieApiKey);
    }
    if (s.ttsProvider === 'elevenlabs') {
        return callElevenLabsTTS(text, voice, s.elevenLabsApiKey);
    }
    throw new Error('Unsupported TTS provider');
}

async function callGeminiTTS(
    text: string,
    voice: string,
    apiKey: string,
    model: string
): Promise<Blob> {
    if (!apiKey) throw new Error('กรุณาใส่ Gemini API Key');
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text }] }],
                generationConfig: {
                    responseModalities: ['AUDIO'],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
                },
            }),
        }
    );
    if (!res.ok) throw new Error(`Gemini TTS Error: ${res.status}`);
    const data = await res.json();
    const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    const mimeType = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.mimeType || 'audio/wav';

    if (!b64) throw new Error('ไม่ได้รับเสียงจาก Gemini TTS');
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    if (mimeType.includes('L16') || mimeType.includes('pcm') || mimeType.includes('raw')) {
        const rateMatch = mimeType.match(/rate=(\d+)/);
        const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
        return pcmToWav(bytes, sampleRate);
    }

    return new Blob([bytes.buffer], { type: mimeType });
}

async function callKieTTS(text: string, voiceId: string, apiKey: string): Promise<Blob> {
    if (!apiKey) throw new Error('กรุณาใส่ Kie.ai API Key');

    // Split text into dialogue entries (mimicking legacy behavior)
    const MAX_CHARS = 4500;
    const dialogueEntries = [];
    if (text.length <= MAX_CHARS) {
        dialogueEntries.push({ text: text, voice: voiceId });
    } else {
        let remaining = text;
        while (remaining.length > 0) {
            if (remaining.length <= MAX_CHARS) {
                dialogueEntries.push({ text: remaining.trim(), voice: voiceId });
                break;
            }
            let splitAt = remaining.lastIndexOf('\n\n', MAX_CHARS);
            if (splitAt < MAX_CHARS * 0.3) splitAt = remaining.lastIndexOf('\n', MAX_CHARS);
            if (splitAt < MAX_CHARS * 0.3) splitAt = remaining.lastIndexOf('...', MAX_CHARS);
            if (splitAt < MAX_CHARS * 0.3) splitAt = remaining.lastIndexOf('。', MAX_CHARS);
            if (splitAt < MAX_CHARS * 0.3) splitAt = remaining.lastIndexOf('. ', MAX_CHARS);
            if (splitAt < MAX_CHARS * 0.3) splitAt = MAX_CHARS;

            dialogueEntries.push({ text: remaining.substring(0, splitAt).trim(), voice: voiceId });
            remaining = remaining.substring(splitAt).trim();
        }
    }

    // 1. Create task
    const createRes = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
            model: 'elevenlabs/text-to-dialogue-v3',
            input: {
                stability: 0.5,
                dialogue: dialogueEntries
            }
        })
    });

    const createText = await createRes.text();
    let createData: any = {};
    try { createData = JSON.parse(createText); } catch (e) { }

    if (!createRes.ok) {
        throw new Error(createData?.error?.message || createData?.message || createData?.msg || `Kie.ai Error: ${createRes.status}`);
    }

    const taskId = createData?.data?.id || createData?.data?.taskId || createData?.id || createData?.taskId || createData?.task_id;
    if (!taskId) {
        throw new Error('ไม่ได้รับ taskId จาก Kie.ai: ' + (createText.length > 200 ? createText.substring(0, 200) + '...' : createText));
    }

    // Helper to find audio URL recursively
    const findAudioUrl = (obj: any, depth = 0): string | null => {
        if (!obj || typeof obj !== 'object' || depth > 5) return null;
        for (const key of ['url', 'audio_url', 'download_url', 'file_url', 'media_url', 'output_url']) {
            if (typeof obj[key] === 'string' && obj[key].startsWith('http')) return obj[key];
        }
        for (const key of ['results', 'output', 'result', 'data']) {
            if (typeof obj[key] === 'string' && obj[key].startsWith('http')) return obj[key];
            if (Array.isArray(obj[key]) && obj[key].length > 0) {
                if (typeof obj[key][0] === 'string' && obj[key][0].startsWith('http')) return obj[key][0];
                const nested = findAudioUrl(obj[key][0], depth + 1);
                if (nested) return nested;
            }
            if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
                const nested = findAudioUrl(obj[key], depth + 1);
                if (nested) return nested;
            }
        }
        return null;
    };

    // 2. Poll for result
    for (let i = 0; i < 100; i++) {
        await new Promise(resolve => setTimeout(resolve, 3000));
        const statusRes = await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${taskId}`, {
            headers: { Authorization: `Bearer ${apiKey}` }
        });
        if (!statusRes.ok) continue;

        const statusData = await statusRes.json();
        const taskObj = statusData?.data || statusData;
        const rawStatus = taskObj?.state || taskObj?.status || '';
        const taskStatus = rawStatus.toString().toLowerCase().trim();

        if (taskStatus === 'success') {
            let outputUrl: string | null = null;
            try {
                if (taskObj?.resultJson) {
                    const parsed = typeof taskObj.resultJson === 'string' ? JSON.parse(taskObj.resultJson) : taskObj.resultJson;
                    if (parsed?.resultUrls?.length > 0) outputUrl = parsed.resultUrls[0];
                }
            } catch (e) { /* silent */ }

            if (!outputUrl) outputUrl = findAudioUrl(statusData);
            if (!outputUrl) throw new Error('SUCCESS แต่ไม่พบ URL ไฟล์เสียงจาก Kie.ai');

            const audioResponse = await fetch(outputUrl);
            if (!audioResponse.ok) throw new Error('ดาวน์โหลดเสียงจาก Kie.ai ล้มเหลว');
            return await audioResponse.blob();
        } else if (taskStatus === 'fail' || taskStatus === 'failed' || taskStatus === 'error') {
            throw new Error(taskObj?.failMsg || taskObj?.error || taskObj?.message || 'Kie.ai task failed');
        }
    }
    throw new Error('Kie.ai: หมดเวลาสร้างเสียง (timeout)');
}

async function callElevenLabsTTS(text: string, voiceId: string, apiKey: string): Promise<Blob> {
    if (!apiKey) throw new Error('กรุณาใส่ ElevenLabs API Key');
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
            'Accept': 'audio/mpeg',
            'xi-api-key': apiKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            text: text,
            model_id: "eleven_v3",
            voice_settings: { stability: 0.5, similarity_boost: 0.75 }
        })
    });

    if (!res.ok) {
        let errMsg = `ElevenLabs Error: ${res.status}`;
        try {
            const errData = await res.json();
            if (errData.detail?.message) errMsg = errData.detail.message;
            else if (errData.detail) errMsg = typeof errData.detail === 'string' ? errData.detail : JSON.stringify(errData.detail);
        } catch (e) { /* silent */ }
        throw new Error(errMsg);
    }
    return await res.blob();
}

// Helper: Convert raw PCM (L16) data to WAV format with proper headers
function pcmToWav(pcmData: Uint8Array, sampleRate = 24000, numChannels = 1, bitsPerSample = 16): Blob {
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const dataSize = pcmData.length;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    // WAV Header
    const writeString = (offset: number, str: string) => { for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i)); };
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);           // PCM format chunk size
    view.setUint16(20, 1, true);            // Audio format: PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    // Copy PCM data
    const wavBytes = new Uint8Array(buffer);
    wavBytes.set(pcmData, 44);
    return new Blob([wavBytes], { type: 'audio/wav' });
}

// ── Image Generation ──────────────────────────────────────────────────────

export async function generateImage(prompt: string, aspect: string): Promise<string> {
    const s = useSettingsStore.getState();

    if (s.imageProvider === 'google') {
        const model = s.googleImageModel || 'gemini-3.1-flash-image-preview';
        return callGoogleImage(prompt, aspect, s.geminiApiKey, model);
    }
    if (s.imageProvider === 'kie') {
        const model = s.kieImageModel || 'nano-banana-2';
        return callKieImage(prompt, aspect, s.kieApiKey, model);
    }
    if (s.imageProvider === 'wavespeed') {
        const model = s.wavespeedImageModel || 'wavespeed-ai/z-image/turbo';
        return callWavespeedImage(prompt, aspect, s.wavespeedApiKey, model);
    }
    const model = s.fluxModel || 'flux';
    return callFluxImage(prompt, aspect, s.fluxBaseUrl, model);
}

async function callGoogleImage(prompt: string, aspect: string, apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Gemini API Key');
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
            }),
        }
    );
    if (!res.ok) throw new Error(`Google Image Error: ${res.status}`);
    const data = await res.json();
    const part = data.candidates?.[0]?.content?.parts?.find((p: { inlineData?: unknown }) => p.inlineData) as
        | { inlineData: { mimeType: string; data: string } }
        | undefined;
    if (!part) throw new Error('ไม่ได้รับภาพจาก Google AI');
    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
}

async function callKieImage(prompt: string, aspect: string, apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Kie.ai API Key');
    const res = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: model, input: { prompt, aspect_ratio: aspect } }),
    });
    if (!res.ok) throw new Error(`Kie Image Error: ${res.status}`);
    const data = await res.json();
    const taskId = data.data?.taskId;
    if (!taskId) throw new Error('ไม่ได้รับ Task ID จาก Kie.ai');

    // Poll until done
    for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const poll = await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${taskId}`, {
            headers: { Authorization: `Bearer ${apiKey}` },
        });
        const pData = await poll.json();
        const status = (pData.data?.state || '').toUpperCase();
        if (status === 'SUCCESS') {
            let url = null;
            if (pData.data?.resultUrls?.[0]) url = pData.data.resultUrls[0];
            else if (pData.data?.imageUrl) url = pData.data.imageUrl;
            else if (pData.data?.resultJson) {
                try {
                    const rj = typeof pData.data.resultJson === 'string' ? JSON.parse(pData.data.resultJson) : pData.data.resultJson;
                    if (rj?.resultUrls?.[0]) url = rj.resultUrls[0];
                    if (!url && typeof rj === 'string' && rj.startsWith('http')) url = rj;
                } catch (e) { }
            }
            if (url) return url;
        }
        if (status === 'FAILED') throw new Error('Kie.ai render failed');
    }
    throw new Error('Kie.ai timeout');
}

async function callFluxImage(prompt: string, aspect: string, baseUrl: string, model: string): Promise<string> {
    if (!baseUrl) throw new Error('กรุณาตั้งค่า Flux Base URL');
    const dims: Record<string, [number, number]> = {
        '1:1': [1024, 1024],
        '9:16': [768, 1344],
        '16:9': [1344, 768],
    };
    const [w, h] = dims[aspect] || [1024, 1024];

    let endpoint = `${baseUrl.replace(/\/+$/, '')}/api/flux`;
    if (model === 'phoenix') {
        endpoint = `${baseUrl.replace(/\/+$/, '')}/api/phoenix`;
    }

    const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, width: w, height: h, steps: 4 }),
    });
    if (!res.ok) throw new Error(`Flux Error: ${res.status}`);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
}

async function callWavespeedImage(prompt: string, aspect: string, apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ WaveSpeed API Key ในหน้า Settings');

    // Map aspect ratio → size string (1K resolution)
    const sizeMap: Record<string, string> = {
        '1:1':  '1024*1024',
        '9:16': '576*1024',
        '16:9': '1024*576',
    };
    const size = sizeMap[aspect] || '1024*1024';

    // 1. Submit prediction
    const submitRes = await fetch('https://api.wavespeed.ai/api/v1/predictions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model,
            inputs: { prompt, size, seed: -1 },
        }),
    });
    if (!submitRes.ok) {
        const errText = await submitRes.text();
        throw new Error(`WaveSpeed Error ${submitRes.status}: ${errText.substring(0, 200)}`);
    }
    const submitData = await submitRes.json();
    const predictionId = submitData?.data?.id || submitData?.id;
    if (!predictionId) throw new Error('WaveSpeed: ไม่ได้รับ prediction ID');

    // 2. Poll until done (max 60 × 2s = 2 minutes)
    for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const pollRes = await fetch(`https://api.wavespeed.ai/api/v1/predictions/${predictionId}`, {
            headers: { 'Authorization': `Bearer ${apiKey}` },
        });
        if (!pollRes.ok) continue;
        const pollData = await pollRes.json();
        const status = (pollData?.data?.status || pollData?.status || '').toLowerCase();
        if (status === 'completed' || status === 'succeeded') {
            const outputs = pollData?.data?.outputs || pollData?.outputs;
            const url = Array.isArray(outputs) ? outputs[0] : (typeof outputs === 'string' ? outputs : null);
            if (url) return url;
            throw new Error('WaveSpeed: task สำเร็จแต่ไม่พบ URL รูปภาพ');
        }
        if (status === 'failed' || status === 'error') {
            const errMsg = pollData?.data?.error || pollData?.error || 'WaveSpeed task failed';
            throw new Error(`WaveSpeed: ${errMsg}`);
        }
    }
    throw new Error('WaveSpeed: หมดเวลาสร้างภาพ (timeout 2 นาที)');
}

/**
 * Recommends a Voice Tone for the TTS step, interpreting the current script and channel persona.
 */
export async function generateVoiceToneRecommendation(script: string, personaPrompt: string): Promise<{ prompt: string, voiceId: string }> {
    const prompt = `[SYSTEM INSTRUCTION]
คุณคือผู้เชี่ยวชาญด้าน Voice Acting Director หน้าที่ของคุณคือการวิเคราะห์สคริปต์คลิป YouTube และ DNA ของช่อง เพื่อเขียน "คำสั่งบอกอารมณ์และน้ำเสียง (Voice Tone Prompt)" สั้นๆ ให้กับ AI นักพากย์เสียง

พร้อมทั้งเลือก "เสียงพากย์ (Voice ID)" ที่เหมาะสมที่สุดจากรายการนี้:
- Kore (ชาย - เป็นทางการ)
- Charon (ชาย - ทรงพลัง)
- Fenrir (ชาย - หนักแน่น)
- Aoede (หญิง - นุ่มนวล)
- Leda (หญิง - สดใส)
- Puck (หญิง - กระฉับกระเฉง)

[CONTEXT]
Persona/DNA ช่อง:
${personaPrompt ? personaPrompt : "ช่องเล่าเรื่องทั่วไป"}

ตัวอย่างเนื้อหาของคลิป:
${script.substring(0, 1500)}...

[TASK]
จงตอบกลับด้วย JSON Format เท่านั้นตามโครงสร้างนี้ (ห้ามมี Markdown หรือคำพูดอื่นเจือปน):
{"prompt": "Speak with a calm, authoritative, and slightly mysterious tone...", "voiceId": "Kore"}`;

    const res = await callAI(prompt);
    try {
        const jsonStr = res.replace(/```json|```/gi, '').trim();
        const parsed = JSON.parse(jsonStr);
        return {
            prompt: parsed.prompt || res,
            voiceId: parsed.voiceId || "Kore"
        };
    } catch (err) {
        // Fallback if parsing fails
        return { prompt: res.replace(/[{}]/g, '').trim(), voiceId: "Kore" };
    }
}

// ── Whisper Transcription & Subtitle Alignment ────────────────────────────

export async function transcribeAudio(audioBlob: Blob): Promise<any[]> {
    const { groqApiKey } = useSettingsStore.getState();
    if (!groqApiKey) throw new Error('กรุณาใส่ Groq API Key ในหน้า Settings เพื่อใช้งาน Whisper');

    const form = new FormData();
    form.append('file', audioBlob, 'audio.wav');
    form.append('model', 'whisper-large-v3');
    form.append('response_format', 'verbose_json');

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${groqApiKey}`
        },
        body: form
    });

    if (!res.ok) {
        const error = await res.text();
        throw new Error(`Groq API Error: ${error}`);
    }

    const data = await res.json();
    return data.segments;
}

export async function refineSubtitles(originalScript: string, whisperSegments: any[]): Promise<any[]> {
    const { geminiApiKey, geminiModel } = useSettingsStore.getState();
    if (!geminiApiKey) throw new Error('กรุณาใส่ Gemini API Key');

    const prompt = `
        You are a helpful subtitle alignment tool. Your task is to align a perfectly correct ground-truth script 
        with a rough whisper transcript that contains timestamps.
        
        Ground-Truth Script (The exact words to use):
        "${originalScript}"

        Whisper Transcript Data (For timestamps):
        ${JSON.stringify(whisperSegments.map(s => ({ start: s.start, end: s.end, text: s.text })))}

        Instructions:
        1. Break the Ground-Truth Script into short, natural phrases for on-screen subtitles (e.g., 3-7 words per line).
        2. Match these short phrases to the closest corresponding times in the Whisper Transcript Data.
        3. Return ONLY a valid JSON array of objects.
        4. Each object must have: 
           - "text": the phrase (exact words from Ground-Truth Script)
           - "start": start time in seconds (float)
           - "end": end time in seconds (float)
        5. Do NOT output any markdown, code blocks, or explanations. ONLY the raw JSON array.
    `;

    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel || 'gemini-3-flash-preview'}:generateContent?key=${geminiApiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.1,
                    responseMimeType: "application/json"
                }
            }),
        }
    );

    if (!res.ok) {
        const error = await res.text();
        throw new Error(`Gemini API Error: ${error}`);
    }

    const data = await res.json();
    const rawJsonText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!rawJsonText) throw new Error("No response from Gemini API");

    try {
        return JSON.parse(rawJsonText);
    } catch (e) {
        throw new Error("Failed to parse Gemini JSON response: " + rawJsonText);
    }
}
