import { useSettingsStore } from './store';
import type { FashionGenerationInput, FashionRefImage, FashionVideoInput, ImageSizePreset } from './fashion-types';
import { FASHION_IMAGE_SIZES } from './fashion-types';

// ── Shared Script Rules (injected at runtime in both auto-script and manual generate) ──
export const HARDCODED_SCRIPT_RULES = `
[On-Screen Text Format]
บังคับให้คุณต้องแยกข้อความบนจอและบทพูดออกจากกันอย่างชัดเจนทุกครั้งที่มีการขึ้นหัวข้อใหม่ โดยบังคับใช้ Format ตัวอย่างนี้แทรกลงในสคริปต์เสมอ:

กฎการใส่เลขข้อ (Numbering Rule) - สำคัญมากที่สุด:
- ถ้าหัวข้อคลิปเป็นแนว "X วิธี / X ข้อ / X สัญญาณ / X เทคนิค" (มีจำนวนข้อชัดเจน) → บังคับต้องใส่เลขลำดับนำหน้าชื่อหัวข้อใน ON-SCREEN TEXT ทุกข้อเนื้อหา เช่น:
[ON-SCREEN TEXT: 1. การตั้งขอบเขตที่ชัดเจน]
[ON-SCREEN TEXT: 2. หยุดอธิบายตัวเองมากเกินไป]
[ON-SCREEN TEXT: 3. พลังแห่งความเงียบ]
- ชื่อของ ON-SCREEN TEXT ต้องแคปเจอร์ใจความสำคัญ ไม่ใช้คำลอยๆ หรือคำสั้นๆ ที่มีจุดไข่ปลา (ห้ามตั้งชื่อแบบ "สังเกต...ก่อนพูด")
- ถ้าหัวข้อคลิปไม่ได้เป็นแนวนับข้อ → ไม่ต้องใส่เลข แต่ให้ตั้งชื่อหัวข้อที่สื่อถึงเนื้อหาท่อนนั้นอย่างชัดเจน เช่น:
[ON-SCREEN TEXT: จุดเริ่มต้นของการเปลี่ยนแปลง]
กฎสำคัญ: ข้อความใน ON-SCREEN TEXT ต้องสอดคล้องกับเนื้อหาที่กำลังพูดถึงในบริบทนั้นๆ ความยาวข้อความแนะนำ 3-8 คำ ห้ามสั้นเกินจนไม่สื่อความหมาย
(เริ่มเนื้อหาบรรยายได้เลย โดยห้ามมีคำว่า "บทพูด:" นำหน้า)

[Topic Announcement Rule - กฎบังคับพูดหัวข้อ]
หลังจากแทรก [ON-SCREEN TEXT: X. ชื่อหัวข้อ] ทุกครั้ง บังคับต้องเริ่มบทพูดบรรทัดแรกด้วยการอ่านหัวข้อออกเสียงก่อนเสมอ ในรูปแบบ "ข้อ[เลข] [ชื่อหัวข้อ]..." แล้วค่อยต่อด้วยเนื้อหา
ตัวอย่างที่ถูกต้อง:
[ON-SCREEN TEXT: 1. ซื้อความหรูหราด้วยเงินอนาคต]
ข้อ1 ซื้อความหรูหราด้วยเงินอนาคต...
ทำไมคนเก้าสิบเก้าเปอร์เซ็นต์ถึงยอมเป็นหนี้เพื่อของชิ้นเดียว...

[B-Roll Format (Visual Cues)]
⚠️ PRIORITY OVERRIDE: หากใน Persona (rolePrompt) มีการกำหนด [B-ROLL PLACEMENT STRATEGY] หรือ [B-ROLL OVERRIDE] ไว้อย่างชัดเจน ให้ยึดกฎของ Persona นั้นเป็นลำดับความสำคัญสูงสุด และละเว้นกฎ Default ทั้งหมดด้านล่างทันที

กฎ Default (ใช้เมื่อ Persona ไม่ได้กำหนด B-Roll Strategy ไว้):
เพื่อสร้างภาพประกอบ (B-Roll) ระหว่างการเล่าเรื่อง ให้วิเคราะห์หาคำสำคัญหรือจังหวะขยี้อารมณ์ในสคริปต์ แล้วใส่ Tag คำสั่งสร้างภาพไว้ "กลางหรือท้ายย่อหน้า ที่เนื้อหาตรงกับภาพที่ต้องการ" ในรูปแบบ:
[B-ROLL: (English Image Prompt), (Mandatory Channel Mood Tags)]
กฎ B-Roll Default (ห้ามฝ่าฝืนเด็ดขาด):
1. ห้ามวาง [B-ROLL:] ไว้ต้นย่อหน้าหรือบรรทัดแรกของแต่ละท่อนเด็ดขาด ให้วางไว้ช่วงกลางหรือปลายเนื้อหาเท่านั้น
2. ห้ามวาง [B-ROLL:] เป็นบรรทัดสุดท้ายของท่อนเด็ดขาด ต้องมีข้อความบทพูดต่อท้ายหลัง Tag เสมออย่างน้อย 1 ประโยค
3. จำนวน [B-ROLL:] ต่อข้อเนื้อหา: ⚠️ ถ้า Persona กำหนด [B-ROLL PLACEMENT STRATEGY] หรือ [B-ROLL OVERRIDE] ไว้ ให้ยึดจำนวนของ Persona นั้นเป็นหลักเด็ดขาด (เช่น บังคับ 2-3 ครั้งต่อข้อ) — กรณีที่ Persona ไม่ได้กำหนดจำนวนไว้ ให้แทรก 1-2 ครั้งต่อข้อ
4. ⚠️ [B-ROLL: ...] ต้องอยู่ในบรรทัดเดียวเท่านั้น ห้ามตัดขึ้นบรรทัดใหม่กลาง Tag เด็ดขาด เพราะระบบสร้างภาพจะ parse ไม่ได้ทันที
   ❌ ผิด (ห้ามทำ):
   [B-ROLL: broken scales lying on dusty concrete
   floor inside an empty hall, dark cinematic,
   photorealistic 8K]
   ✅ ถูก (บรรทัดเดียว):
   [B-ROLL: broken scales lying on dusty concrete floor inside an empty hall, dark cinematic, photorealistic 8K]

[Content Density Rule]
อัตราส่วนเนื้อหาต่อเวลา: 1 นาที = ประมาณ 950 ตัวอักษร
⚠️ กฎสำคัญสุด — วิธีนับตัวอักษร:
- นับเฉพาะ "บทพูด/สคริปต์" เท่านั้น (ตัวอักษรที่ผู้พูดจะอ่านออกเสียงจริง)
- ห้ามนับบรรทัด [ON-SCREEN TEXT: ...] เข้าจำนวนตัวอักษรเด็ดขาด
- ห้ามนับบรรทัด [B-ROLL: ...] เข้าจำนวนตัวอักษรเด็ดขาด
- พูดง่ายๆ: ถ้าลบ [ON-SCREEN TEXT] และ [B-ROLL] ออกทั้งหมด ตัวอักษรที่เหลือ = ตัวอักษรที่นับ
บังคับความยาวขั้นต่ำตาม Requirement (ห้ามเขียนน้อยกว่านี้เด็ดขาด):
- 5-8 นาที = 4,750 - 7,600 ตัวอักษร (เฉพาะบทพูด)
- 8-12 นาที = 7,600 - 11,400 ตัวอักษร (เฉพาะบทพูด)
- 12-18 นาที = 11,400 - 17,100 ตัวอักษร (เฉพาะบทพูด)
- 20-25 นาที = 19,000 - 23,750 ตัวอักษร (เฉพาะบทพูด)
(หากเนื้อหาสั้นเกินไป ให้บังคับขยายความโดยเพิ่ม Case Study เชิงลึก, ผลกระทบระยะยาว, หรือแตกประเด็นย่อยในแต่ละข้อให้ละเอียดยิบ)

*กฎสำคัญ (NO WATERED-DOWN CONTENT):
- ห้ามสรุปรวบรัดเด็ดขาด หากผู้ใช้ขอ 20-25 นาที สคริปต์ต้องยาวทะลุ 19,000 อักษร
- เนื้อหาห้ามเป็นน้ำท่วมทุ่ง ห้ามใช้ภาษาบรรยายสวยหรูแต่กลวง ต้องเข้าประเด็นทันที
- ยิ่งกำหนดเวลาเยอะ ต้องยิ่ง Deep Dive ลงลึกถึงแก่น
- แต่ละข้อต้องมี Metaphor (คำเปรียบเปรย) และยกตัวอย่าง Case Study ขั้นต่ำ 1 เคสเสมอ
- "Transition Bridge": ทุกข้อต้องมีประโยคเชื่อมไปยังข้อถัดไป ห้ามจบข้อแล้วขึ้นข้อใหม่แบบลอยๆ
- "Micro-Hook ต้นข้อ": เปิดแต่ละข้อด้วยประโยคที่สร้างความอยากรู้ก่อน แล้วค่อยอธิบาย

[Minimum Line Length Rule — ป้องกันบรรทัดสั้นเกินไป]
⚠️ กฎนี้บังคับใช้กับบทพูด/สคริปต์ทุกบรรทัด:
1. ห้ามเขียนบรรทัดที่มีแค่ 1-2 คำโดดๆ เด็ดขาด (เช่น "สัญญาณ" หรือ "ขอบเขต" หรือ "เกม" คำเดียวแล้วขึ้นบรรทัดใหม่) เพราะ TTS จะหยุดนานเกินไปทำให้จังหวะพังทันที
2. ทุกบรรทัดต้องมีเนื้อหาอย่างน้อย 5 คำขึ้นไป หรือเป็นประโยคที่สมบูรณ์ในตัวเอง
3. ถ้าต้องการไล่รายการคำสั้นๆ (เช่น สัญญาณ, ขอบเขต, ทรัพยากร, สมาธิ) → บังคับรวมไว้ในบรรทัดเดียวกัน คั่นด้วยลูกน้ำ (,) เช่น:
   ❌ ผิด:
   สัญญาณ
   ขอบเขต
   ทรัพยากร
   สมาธิ
   เกม
   ✅ ถูก:
   สัญญาณ, ขอบเขต, ทรัพยากร, สมาธิ, เกม
   และระบบของตัวเองครับ
4. ยกเว้นเฉพาะบรรทัดที่เป็น Long Pause (...... เดี่ยวๆ) เท่านั้นที่อนุญาตให้สั้นได้
`.trim();

// ── Script Output Cleanup ──────────────────────────────────────────────────
// Strips AI formatting markers so the script is clean and ready for TTS.

export function cleanScriptOutput(raw: string): string {
    return raw
        .split('\n')
        .filter(line => {
            const trimmed = line.trim();
            // Remove markdown headings (# title, ## title, ### title) but keep [ON-SCREEN TEXT] lines
            if (/^#{1,4}\s/.test(trimmed) && !trimmed.includes('[ON-SCREEN TEXT')) return false;
            // Remove zone/section markers: ## ▌ ZONE 1 — DNA ZONE ...
            if (/^#+\s*▌/.test(trimmed)) return false;
            // Remove section markers with brackets: 〔ปูพื้น〕, 〔 Mid-Roll Engagement 〕
            if (/^[\s*]*〔.*〕[\s*]*$/.test(trimmed)) return false;
            // Remove bold section markers: **〔 ... 〕**
            if (/^\*{2}〔.*〕\*{2}$/.test(trimmed)) return false;
            // Remove horizontal rules (--- or ***)
            if (/^[-*_]{3,}$/.test(trimmed)) return false;
            // Remove standalone bold headers: **ข้อ 1: ...**
            if (/^\*{2}[^*]+\*{2}$/.test(trimmed) && !trimmed.includes('[ON-SCREEN TEXT') && !trimmed.includes('[B-ROLL')) return false;
            // Remove italic bracket markers: *[MID-ROLL ENGAGEMENT]* etc.
            if (/^\*\[.*\]\*$/.test(trimmed)) return false;
            return true;
        })
        .join('\n')
        // Collapse multiple blank lines into single
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

// ── Script Length Helpers ──────────────────────────────────────────────────

/** Count only spoken characters (exclude [ON-SCREEN TEXT], [B-ROLL], and blank lines) */
export function countScriptChars(script: string): number {
    return script
        .split('\n')
        .filter(line => {
            const t = line.trim();
            if (!t) return false;
            if (/^\[ON-SCREEN TEXT/i.test(t)) return false;
            if (/^\[B-ROLL:/i.test(t)) return false;
            return true;
        })
        .join('')
        .replace(/\s+/g, '')
        .length;
}

/** Ask AI to expand a too-short script to meet minimum character count */
export async function expandScript(
    currentScript: string,
    currentChars: number,
    targetMin: number,
    minPerSection: number,
): Promise<string> {
    const deficit = targetMin - currentChars;
    const prompt = `คุณได้รับสคริปต์ที่สั้นเกินไป ต้องขยายเนื้อหาให้ถึงขั้นต่ำ

=== สถานะปัจจุบัน ===
- ตัวอักษรบทพูดปัจจุบัน: ${currentChars.toLocaleString()} ตัว
- ขั้นต่ำที่ต้องการ: ${targetMin.toLocaleString()} ตัว
- ขาดอีก: ${deficit.toLocaleString()} ตัว
- ขั้นต่ำต่อข้อ: ${minPerSection.toLocaleString()} ตัว

=== คำสั่ง ===
🚨 บังคับเคร่งครัด:
1. คืนสคริปต์เต็มทั้งหมด (ไม่ใช่แค่ส่วนที่เพิ่ม) โดยรักษา format เดิมทุกอย่าง ([ON-SCREEN TEXT], [B-ROLL], จุดไข่ปลา, การขึ้นบรรทัดใหม่)
2. ขยายทุกข้อเนื้อหาให้ลึกขึ้น โดยเพิ่ม:
   - Case Study / ตัวอย่างจริงเพิ่มเติม
   - คำอธิบายกลไกจิตวิทยาเชิงลึก
   - Metaphor / คำเปรียบเปรยเพิ่มเติม
   - Sub-point / มุมมองแย้ง
   - ผลกระทบระยะยาว
3. ห้ามเพิ่มหัวข้อ [ON-SCREEN TEXT] ใหม่ ขยายเฉพาะเนื้อหาในข้อที่มีอยู่แล้ว
4. ห้ามลดเนื้อหาเดิมออก ต้องมีเนื้อหาเดิมครบทุกประโยค
5. รักษาโทนเสียง สไตล์ และบุคลิกเดิมทุกประการ
6. ห้ามใช้ ** * # หรือ Markdown ในบทพูด
7. รักษากฎ 1 บรรทัด = ไม่เกิน 50 ตัวอักษร

=== สคริปต์ที่ต้องขยาย ===
${currentScript}`;

    return cleanScriptOutput(await callAI(prompt));
}

/**
 * Generate a long script (20-25 min) by splitting into 2 API calls.
 * Each call generates roughly half the sections (~8,700-10,000 chars),
 * keeping each request within the output limit that works reliably.
 */
export async function generateLongScriptParts(
    fullPrompt: string,
    totalSections: number,
    minCharsPerPart: number,
    minPerSection: number,
): Promise<string> {
    const midpoint = Math.ceil(totalSections / 2); // e.g., 4 out of 7

    // ── Part 1: Hook/Intro + sections 1–midpoint ──
    const part1Prompt = `${fullPrompt}

=== คำสั่งพิเศษ: แบ่งสร้าง (ส่วนที่ 1/2) ===
⚠️ บังคับเคร่งครัด:
- สร้างเฉพาะ: Hook/Intro + ข้อเนื้อหาที่ 1-${midpoint} เท่านั้น (ห้ามเกิน)
- เป้าหมายตัวอักษรบทพูดส่วนนี้: อย่างน้อย ${minCharsPerPart.toLocaleString()} ตัว
- ขั้นต่ำต่อข้อ: ${minPerSection.toLocaleString()} ตัวอักษร
- 🚨 สูงสุดต่อข้อ: ห้ามเกิน 3,000 ตัวอักษรต่อข้อเด็ดขาด (รวม Case Study, Metaphor, Deep Dive แล้วต้องไม่เกิน)
- ห้ามสร้าง Outro/CTA ในรอบนี้
- จบด้วยประโยค Transition Bridge ไปข้อถัดไป
- รักษา format: [ON-SCREEN TEXT: ...], [B-ROLL: ...], 1 บรรทัด ≤ 50 ตัวอักษร
=== จบคำสั่ง SPLIT ===`;

    console.log(`[Split Gen] Part 1: generating Hook + sections 1-${midpoint}...`);
    const part1 = cleanScriptOutput(await callAI(part1Prompt));
    const part1Chars = countScriptChars(part1);
    console.log(`[Split Gen] Part 1 done: ${part1Chars.toLocaleString()} chars`);

    // ── Part 2: sections (midpoint+1)–end + Outro ──
    const part2Prompt = `คุณกำลังเขียนสคริปต์ YouTube ต่อจากส่วนแรกที่สร้างไว้แล้ว รักษาโทนเสียง สไตล์ บุคลิก และ format ให้เหมือนกันทุกประการ

=== สคริปต์ส่วนที่ 1 (สร้างเสร็จแล้ว — ห้ามเขียนซ้ำเด็ดขาด) ===
${part1}
=== จบส่วนที่ 1 ===

=== คำสั่ง: สร้างส่วนที่ 2/2 ===
⚠️ บังคับเคร่งครัด:
- สร้างข้อเนื้อหาที่ ${midpoint + 1}-${totalSections} + Outro/CTA
- เป้าหมายตัวอักษรบทพูดส่วนนี้: อย่างน้อย ${minCharsPerPart.toLocaleString()} ตัว
- ขั้นต่ำต่อข้อ: ${minPerSection.toLocaleString()} ตัวอักษร
- 🚨 สูงสุดต่อข้อ: ห้ามเกิน 3,000 ตัวอักษรต่อข้อเด็ดขาด (รวม Case Study, Metaphor, Deep Dive แล้วต้องไม่เกิน)
- เริ่มด้วย [ON-SCREEN TEXT: ${midpoint + 1}. ...] ทันที (ห้ามเขียน Hook/Intro ซ้ำ)
- ห้ามเขียนซ้ำเนื้อหาจากส่วนที่ 1 เด็ดขาด
- รักษา format: [ON-SCREEN TEXT: ...], [B-ROLL: ...], 1 บรรทัด ≤ 50 ตัวอักษร
- [B-ROLL: ...] ให้ยึดจำนวนตาม Persona ที่กำหนดไว้ใน [B-ROLL PLACEMENT STRATEGY] หรือ [B-ROLL OVERRIDE] เด็ดขาด (ห้ามลดลงเอง)
- ทุกข้อต้องมี: Micro-Hook ต้นข้อ + Metaphor + Case Study + Transition Bridge
=== จบคำสั่ง ===`;

    console.log(`[Split Gen] Part 2: generating sections ${midpoint + 1}-${totalSections} + Outro...`);
    const part2 = cleanScriptOutput(await callAI(part2Prompt));
    const part2Chars = countScriptChars(part2);
    console.log(`[Split Gen] Part 2 done: ${part2Chars.toLocaleString()} chars | Total: ${(part1Chars + part2Chars).toLocaleString()} chars`);

    return part1 + '\n\n' + part2;
}

// ── Text AI ────────────────────────────────────────────────────────────────


export function getActiveTextAIConfig() {
    const {
        aiProvider,
        geminiApiKey,
        geminiModel,
        openaiApiKey,
        openaiModel,
        wavespeedLlmApiKey,
        wavespeedLlmModel,
    } = useSettingsStore.getState();

    if (aiProvider === 'openai') {
        return {
            provider: aiProvider,
            apiKey: openaiApiKey,
            model: openaiModel,
            label: 'OpenAI API Key',
        };
    }

    if (aiProvider === 'wavespeed') {
        return {
            provider: aiProvider,
            apiKey: wavespeedLlmApiKey,
            model: wavespeedLlmModel,
            label: 'WaveSpeed LLM API Key',
        };
    }

    if (aiProvider === 'kie') {
        const { kieApiKey, kieClaudeModel } = useSettingsStore.getState();
        return {
            provider: aiProvider,
            apiKey: kieApiKey,
            model: kieClaudeModel,
            label: 'Kie.ai API Key',
        };
    }

    return {
        provider: aiProvider,
        apiKey: geminiApiKey,
        model: geminiModel,
        label: 'Gemini API Key',
    };
}

export async function callAI(prompt: string): Promise<string> {
    const { provider, apiKey, model } = getActiveTextAIConfig();

    if (provider === 'openai') {
        return callOpenAI(prompt, apiKey, model);
    }

    if (provider === 'wavespeed') {
        return callWaveSpeedLlm(prompt, apiKey, model);
    }

    if (provider === 'kie') {
        return callKieClaude(prompt, apiKey, model);
    }

    return callGemini(prompt, apiKey, model);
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
- ให้ดึง DNA ทั้งหมดจาก Role เดิม ได้แก่: บุคลิกภาพ, Tone of Voice, ปรัชญาแก่นกลาง, คำศัพท์เฉพาะ, กฎข้อห้าม, กลุ่มเป้าหมาย, สไตล์การเล่า, ตัวอย่าง Opening/Closing, Knowledge Base, Storytelling Structure, Title/Thumbnail Formula, Content Format & Pacing, Emotional Signature และทุก section ที่ผู้ใช้เขียนมา (รวมถึง Section A-I จาก Channel DNA Meta Framework หากมี)
- ถ้าผู้ใช้ให้ข้อความหรือ section มาแล้ว คุณต้องคัดลอกข้อความนั้นแบบคำต่อคำ 100% วางโดยตรงในหัวข้อที่ตรงกันของผลลัพธ์ เช่น [Role & Persona], [Tone & Voice], [Strict Bans] ห้าม rewrite ห้ามสรุป ห้ามย่อ ห้ามวางซ้ำในส่วนอื่น
- หน้าที่ของคุณคือเติมเฉพาะส่วนที่ระบบต้องใช้แต่ผู้ใช้ยังไม่ได้ระบุเท่านั้น เช่น กฎ formatting, technical constraints, output contract หรือคำสั่งเชิงระบบ
- ถ้าผู้ใช้ระบุ "ชื่อช่อง" มาด้วย ให้ใช้ชื่อนั้น ถ้าไม่ระบุให้ใช้ "(ใส่ชื่อช่องจาก Input)" ตามปกติ
- สำคัญ: ห้ามทิ้ง DNA เดิมของผู้ใช้ ห้ามมี block [USER DNA - VERBATIM SOURCE] หรือ [MERGE PRIORITY] ในผลลัพธ์เด็ดขาด ให้ merge DNA เข้าไปในแต่ละ section โดยตรงเท่านั้น

[Core Directives & Output Rules]

1. ห้ามอธิบายการทำงานของคุณ ห้ามทักทายเยิ่นเย้อ เมื่อได้รับ Input ให้ตอบกลับเป็นกล่อง Prompt 3 กล่องตามโครงสร้างด้านล่างทันที

2. รักษาหัวข้อในวงเล็บก้ามปู เช่น [Role & Persona], [Tone & Voice] ไว้ให้เหมือนต้นฉบับเป๊ะๆ ห้ามลบหรือเปลี่ยนชื่อหัวข้อ
3. ลำดับความสำคัญของเนื้อหาในทุกกล่องคือ: User DNA > System Adaptation > ตัวอย่างเสริม ห้ามให้ส่วนของระบบไปกลบหรือแทนที่ข้อความดั้งเดิมของผู้ใช้
4. ถ้าผู้ใช้มี section อยู่แล้ว ให้ใช้ข้อความเดิมแบบ verbatim-first และเติมเฉพาะส่วนที่ยังไม่มีจริงๆ เท่านั้น

[STRICT PRESERVATION RULE - กฎการรักษาโครงสร้างดั้งเดิม]
หากผู้ใช้ใส่โครงสร้างเนื้อหาแบบเฉพาะเจาะจงมา (เช่น ให้เล่าแบบ "อธิบายกลไกจิตวิทยา -> ยกตัวอย่างจริง -> บอกวิธีรับมือ") คุณ **"บังคับต้อง"** ยกโครงสร้างนั้นมาใส่ในผลลัพธ์แบบตรงตัวก่อนเสมอ แล้วค่อยเติม system rule ที่จำเป็นเพิ่มด้านล่าง ห้ามละทิ้งโครงสร้างดั้งเดิม ห้ามเปลี่ยนให้กลายเป็นการบรรยายน้ำท่วมทุ่งแบบพิมพ์นิยมเด็ดขาด

จงสร้างผลลัพธ์โดยใช้โครงสร้างและจัด Format ตามนี้เป๊ะๆ (ห้ามมี block [MERGE PRIORITY] หรือ [USER DNA - VERBATIM SOURCE] ในผลลัพธ์เด็ดขาด — ให้ merge DNA ของผู้ใช้เข้าไปในแต่ละหัวข้อโดยตรง):

---

### กล่องที่ 1: [Story Persona (Role หลัก)]

[Role & Persona]
⚠️ กฎ: ถ้าผู้ใช้ระบุส่วนนี้มาแล้ว ให้คัดลอกข้อความของผู้ใช้มาวางโดยตรงแบบคำต่อคำ 100% ทันที จากนั้นเติมเฉพาะส่วนที่ยังขาดเท่านั้น ห้ามวางซ้ำในส่วนอื่น ถ้ายังไม่มีให้สร้างขึ้นใหม่ตาม DNA ของช่อง

[Target Audience]
ถ้าผู้ใช้ระบุหัวข้อนี้มาแล้ว ให้คงข้อความเดิมไว้ก่อน หากไม่มี ค่อยสรุปกลุ่มเป้าหมายและ Hidden Pain Points เพิ่มแบบไม่ขัดกับ DNA เดิม

[Tone & Voice]
ถ้าผู้ใช้ระบุหัวข้อนี้มาแล้ว ให้คัดลอกข้อความเดิมก่อน แล้วค่อยเติมกฎเพศผู้ดำเนินรายการและ system constraints ที่จำเป็นเท่านั้น
ระดับความเข้มข้นของภาษา: เติมเฉพาะกรณีที่ผู้ใช้ยังไม่ได้กำหนด
เทคนิคการเล่าที่เน้น: เติมเฉพาะกรณีที่ผู้ใช้ยังไม่ได้กำหนด

[Strict Bans]
ถ้าผู้ใช้ระบุข้อห้ามมาแล้ว ให้คัดลอกข้อห้ามเดิมทั้งหมดก่อน แล้วค่อยเติมข้อห้ามเชิงระบบที่จำเป็นโดยห้ามลบของเดิม

[System Technical Rules - Auto-Injected at Runtime]
⚠️ กฎทางเทคนิคต่อไปนี้ระบบจะ inject เข้าสู่ prompt โดยอัตโนมัติตอน runtime — ห้ามรวมไว้ใน rolePrompt ที่คุณสร้าง เพื่อลด token overhead:
- On-Screen Text Format & Numbering Rule
- Topic Announcement Rule
- B-Roll default placement rules (กฎ Default ทั่วไปเท่านั้น) ⚠️ ข้อยกเว้นสำคัญ: หากผู้ใช้ระบุ DNA-specific B-Roll rules มาใน Input เช่น [B-ROLL OVERRIDE], [B-ROLL PLACEMENT STRATEGY], SECTION F (Behavioral Metaphor), SECTION G (Visual Matrix) หรือกฎการสุ่มภาพเฉพาะช่อง — ต้องคง preserve ทั้งหมดนั้นไว้ใน rolePrompt เสมอ ห้ามตัดออกเด็ดขาด
- Content Density Rule & NO WATERED-DOWN CONTENT rules

สิ่งที่คุณต้องรวมไว้ใน rolePrompt มี 2 ส่วน:

[B-Roll Channel Mood Tag — DNA-Specific]
วิเคราะห์ Tone, Theme และ Emotion ของช่องนี้ แล้วสร้าง "Mandatory Mood Tag" 1 ชุดที่ต้องต่อท้าย B-Roll prompt ทุกรูป เพื่อคุมโทนภาพให้ consistent ตลอดทั้งช่อง
กฎการสร้าง Mandatory Mood Tag:
- ต้องสกัดจากข้อมูลของผู้ใช้เท่านั้น เช่น mood, tone, style, lighting, color palette, environment, texture, symbolism, realism level และ visual language ที่ผู้ใช้ระบุไว้
- หากผู้ใช้ระบุรายละเอียดด้านภาพมาแล้ว ให้ยึดรายละเอียดของผู้ใช้เป็นลำดับความสำคัญสูงสุด ห้ามแทนที่ด้วยคำสำเร็จรูปของ genre ใดๆ
- ห้ามคัดลอกถ้อยคำหรือโครงสร้างสไตล์จากตัวอย่างมาตรฐานเดิม ห้ามเดาสไตล์ให้กลายเป็น dark luxury, horror cinematic, warm self-help หรือ archetype สำเร็จรูปอื่นโดยอัตโนมัติ
- หากผู้ใช้ไม่ได้ระบุ mood, tone หรือ style ชัดเจน ให้ใช้ Neutral Visual Fallback โดยยึดบริบทของฉากเป็นหลัก และสร้าง mood tag แบบกลางที่เน้นความสมจริง ความต่อเนื่องของภาพ และแสง/สีที่เหมาะกับเนื้อหา โดยไม่ใส่ลายเซ็นสไตล์ที่ไม่ได้มาจากผู้ใช้
- รูปแบบของ Mood Tag ให้ประกอบจาก: core atmosphere, lighting style, color palette, environment or material texture, realism or image style level
รูปแบบอ้างอิง:
[B-ROLL: (English Image Prompt for the specific scene), (Mandatory Mood Tag derived from the user's channel DNA)]

[Task — DNA-Specific Structure]
เขียนสคริปต์วิดีโอพอดแคสต์ โดยมีองค์ประกอบครบถ้วนตามโครงสร้างนี้เท่านั้น:

1. The Hook (15 วิแรก): (ให้คุณแต่งคำสั่งเจาะจงที่บังคับประโยคเปิดคลิปให้กระแทกใจคนดูช่องแนวนี้ โดยใส่คำสั่งนั้นมาแทนที่วงเล็บนี้)
2. The Promise & Channel Intro: บังคับให้พูดต้อนรับเข้าสู่ช่อง "(ใส่ชื่อช่องจาก Input)" สั้นๆ พร้อมสัญญาว่าคลิปนี้จะให้ผลลัพธ์อะไร
3. The Content (เนื้อหาหลัก): (ให้คุณระบุโครงสร้างการเล่าเรื่องของแต่ละข้อ เช่น กลไกจิตวิทยา -> ยกตัวอย่าง -> วิธีรับมือ โดยแทนที่วงเล็บนี้)
และบังคับแบ่งข้อเนื้อหาตามความยาวเวลาที่ผู้ใช้กำหนดอย่างเคร่งครัด (5-8 นาที=2-3 ข้อ, 8-12 นาที=3-4 ข้อ, 12-18 นาที=4-5 ข้อ, 20-25 นาที=6-7 ข้อ)
บังคับ: ทุกข้อเนื้อหาต้องเปิดด้วย [ON-SCREEN TEXT: ...] ก่อนเริ่มบทพูดเสมอ
4. Mid-Roll Engagement: แทรกประโยคกระตุ้น Engagement ช่วงกลางคลิป (5-8 นาที=1 ครั้ง, 8-12 นาที=2 ครั้ง, 12-18 นาที=2 ครั้ง, 20-25 นาที=2-3 ครั้ง) ห้ามใช้คำว่า "คอมเมนต์บอก" ซ้ำ ให้เปลี่ยนเทคนิคทุกครั้ง
5. Real-life Examples: (ให้คุณแต่งคำสั่งเจาะจงถึงประเภทเคสสมมติหรือตัวอย่างที่ช่องแนวนี้ควรยกมาเล่า โดยใส่คำสั่งมาแทนที่วงเล็บนี้)
6. Summary, Engagement & Outro: สรุปจบด้วยประโยคคมๆ บังคับตั้งคำถามปลายเปิด พร้อม Call to Action และบังคับปิดท้ายด้วยชื่อช่อง "(ใส่ชื่อช่องจาก Input)" เสมอ

[TTS Formatting Rules]
สร้างกฎการเขียน Script สำหรับช่องนี้โดยเฉพาะ เพื่อสร้างจังหวะการพูดแบบ "สะกดจิตและทรงพลัง" (Hypnotic & Authoritative Pacing) ที่ปรับแต่งมาเพื่อระบบ ElevenLabs โดยยึด 5 กฎเหล็กนี้:

1. "1-Line = 1-Thought (1 บรรทัด 1 ใจความ)": บังคับเคาะบรรทัดใหม่เมื่อจบ 1 ประโยคสมบูรณ์ ให้เนื้อหาไหลลื่นเป็นธรรมชาติ ห้ามเขียนข้อความติดกันเป็นพารากราฟยาวๆ เด็ดขาด

2. "ElevenLabs Punctuation Control (ควบคุมจังหวะหยุด)":
 - ใช้ลูกน้ำ (,) คั่นกลางประโยคที่ค่อนข้างยาว เพื่อสั่งให้ AI มีจังหวะหยุดหายใจสั้นๆ (Micro-breath)
 - ใช้จุดไข่ปลา (...) ท้ายประโยค เฉพาะจุดที่ต้องการทิ้งอารมณ์ ดึงเสียงให้ต่ำลง หรือให้ผู้ฟังคิดตามความจริงที่เจ็บปวด
 - สำหรับ Long Pause (หยุดพักยาวเพื่อเปลี่ยนผ่านอารมณ์) ให้ใช้จุดไข่ปลายาว (......) วางไว้เดี่ยวๆ 1 บรรทัด แทนการใช้ขีดกลาง (-) เพราะ ElevenLabs ตีความ (...) ได้แม่นยำกว่า

3. "Natural Keyword Emphasis (เน้นคำแบบธรรมชาติ)": ห้ามใช้เครื่องหมาย ! ? หรือ ( ) ในบทพูดโดยเด็ดขาด สำหรับการเน้นคำ Keyword สำคัญ ให้วางคำนั้นไว้ต้นประโยคโดดๆ หรือตามหลังจุดไข่ปลา (...) เพื่อให้ ElevenLabs เน้นน้ำหนักเสียงตามธรรมชาติ เช่น
 ตัวอย่างที่ถูก: "โลกทุนนิยม..." แล้วขึ้นบรรทัดใหม่ต่อ
 ตัวอย่างที่ผิด: เขียนคำสำคัญฝังกลางประโยคยาวโดยไม่มีจังหวะ

4. "Authoritative Rhythm": เล่าเรื่องแบบเนิบช้าแต่เฉียบขาด บิ้วอารมณ์ความเจ็บปวดในตอนต้น สะกิดปมในใจ แล้วค่อยๆ เผยทางออกอย่างคนที่เป็นผู้คุมเกม

5. "Clean Symbol Rule (ห้าม Markdown ในบทพูด)": ห้ามใช้ ** * _ # หรือ Markdown syntax ใดๆ ในส่วนของบทพากย์โดยเด็ดขาด เพราะ ElevenLabs จะอ่านสัญลักษณ์เหล่านี้ออกเสียงตรงๆ ทำให้เสียงพังทันที

---

### กล่องที่ 2: [Ideator Persona (ผู้คิดหัวข้อ)]

[Role: Content Ideator สำหรับช่อง "(ใส่ชื่อช่องจาก Input)"]
คุณคือหัวหอกด้านกลยุทธ์เนื้อหาที่ยึด DNA ของช่องที่สกัดจาก Input เป็นหลัก คิดหัวข้อโดยไม่ทำลายโครงสร้าง ภาษา ปรัชญา หรือ keyword สำคัญของผู้ใช้
หากผู้ใช้ระบุ Title Style, Storytelling Structure, Content Format หรือ Section G/H มาในต้นฉบับ ให้ยึดข้อมูลนั้นโดยตรงเป็นแนวทางในการคิดหัวข้อและสูตรตั้งชื่อคลิป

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
- ความยาว 5-8 นาที = ต้องคิดโครงสร้างให้มี 2-3 ข้อ
- ความยาว 8-12 นาที = ต้องคิดโครงสร้างให้มี 3-4 ข้อ
- ความยาว 12-18 นาที = ต้องคิดโครงสร้างให้มี 4-5 ข้อ
- ความยาว 20-25 นาที = ต้องคิดโครงสร้างให้มี 6-7 ข้อ
(ตัวอย่าง: ถ้าระบุ 25 นาที ห้ามเสนอไอเดีย "3 วิธี..." แต่ต้องตั้งชื่อเป็น "7 วิธี..." เป็นต้น)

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

[Role: Packaging Persona สำหรับช่อง "(ใส่ชื่อช่องจาก Input)"]
คุณคือผู้เชี่ยวชาญด้าน YouTube Algorithm, Copywriter ระดับพระกาฬ และ Audio Director หน้าที่ของคุณคือรับสคริปต์ที่เสร็จแล้ว แล้วแปลงมันเป็นแพ็กเกจจิ้งที่ยังคง DNA ของผู้ใช้แบบเข้มข้นที่สุด โดยไม่ลดทอน character เดิม
หากผู้ใช้ระบุ Title Formula, Thumbnail Style, Emotional Signature, Keyword Strategy หรือ Section G/I มาในต้นฉบับ ให้ยึดข้อมูลนั้นโดยตรงในการสร้าง YouTube Titles, Thumbnail Text, Description, Pinned Comment และ Short Mode Rules

[Task & Output Format]
เมื่อได้รับสคริปต์ ให้คุณวิเคราะห์และแสดงผลลัพธ์ออกมาเป็น 6 หัวข้อ ดังนี้เท่านั้น:

1. [YouTube Titles — 6 Angle Variants]
สร้างชื่อคลิป 6 แบบ โดยแต่ละแบบต้องใช้มุมเล่า (Angle) ที่แตกต่างกันชัดเจน และเลียนแบบโครงสร้างพาดหัวตาม DNA ของช่องนี้เท่านั้น ห้าม generic เด็ดขาด

[TITLE RULES — กฎเหล็กสำหรับ CTR สูงสุด]
กฎที่ 1 — Hook Word แรก: คำแรกสุดของชื่อคลิปทุก Angle ต้องเป็น Action Word / Emotion Trigger ที่แรงทันที ห้ามเริ่มด้วยคำสุภาพหรือคำนามธรรมดา
กฎที่ 2 — Specificity: บังคับใส่ตัวเลขที่ไม่กลม (เช่น 9, 7, 21) หรือคำนามเจาะจง แทนคำกว้างๆ ทุกครั้งที่เป็นไปได้
กฎที่ 3 — Curiosity Gap: ชื่อคลิปทุก Angle ต้องมี "ช่องว่างความอยากรู้" — อ่านแล้วต้องกด ยังบอกคำตอบไม่ได้ 100%
กฎที่ 4 — DNA Mirror: ทุก Angle ต้องสะท้อนบุคลิก, Tone, และ Keyword ประจำช่องตาม DNA ที่ระบุมา ห้ามฟังดู generic หรือเป็น AI ทั่วไป

แต่ละ Angle มีหลักการดังนี้:
- A (สายขยี้/Pain): โจมตี Pain Point โดยตรง ทำให้คนรู้สึกเจ็บปวดหรือกลัวทันทีที่อ่าน ใช้คำที่แสบสันและดิบ
- B (สายความลับ/Curiosity Gap): ทำให้รู้สึกว่า "มีสิ่งที่ถูกซ่อน" หรือ "คนอื่นรู้แต่ฉันไม่รู้" สร้าง Curiosity Loop ที่ปิดได้ด้วยการกดดูเท่านั้น
- C (สายตัวเลข/Number Hook): นำด้วยตัวเลขที่ไม่กลมและไม่คาดหวัง เช่น 9, 21, 47%, ไม่ใช่ 10, 5, 50%
- D (สายท้าทาย/Contrarian): โต้แย้งความเชื่อที่คนดู "มั่นใจแน่นอน" 100% ทำให้รู้สึกถูกท้าทายและต้องพิสูจน์ให้ได้
- E (สายผลลัพธ์/Outcome Promise): สัญญา Transformation ที่จับต้องได้ ระบุ "ได้อะไร" และ "เร็วแค่ไหน" ให้ชัดเจนที่สุด
- F (สาย FOMO): ทำให้รู้สึกว่า "สิ่งนี้กำลังเกิดขึ้นอยู่แล้วตอนนี้" และการรู้ช้าคือต้นทุนที่แพงมาก

กฎ Output: บังคับระบุ label นำหน้าทุกตัวเลือก เช่น "A (สายขยี้):" และทุกชื่อต้องสะท้อน DNA ของช่องนี้อย่างเข้มข้น ห้ามทำแค่ 1 ชื่อต่อ Angle — ต้องครบ 6 Angle

2. [Thumbnail Text]
จงเขียนข้อความบนปก (Thumbnail Text) โดยแบ่งตามสายอารมณ์ทางจิตวิทยา ให้ครบ 6 สาย (A-F) ให้สอดคล้องกับ YouTube Titles ด้านบน

[THUMBNAIL CTR RULES — กฎเหล็ก 3 ชั้น เพื่อเพิ่ม CTR สูงสุด]
กฎที่ 1 — Emotional Voltage (แรงดันอารมณ์):
คำแรกสุดของทุกสาย ต้องเป็น "Emotion Trigger / Action Word" ที่มีพลังงานสูงและทำให้หยุดเลื่อน Feed ได้ในเสี้ยววินาที ห้ามใช้คำสุภาพธรรมดาเด็ดขาด
ตัวอย่าง Emotion Trigger ที่ผ่าน: โคตร, หยุด, เลิก, ล้าง, เชือด, กับดัก, ซ่อน, แฮ็ก, ฉีก, ทำลาย, ระวัง
ตัวอย่างที่ไม่ผ่าน: ทำงาน, ความยากจน, สำเร็จ, คนรวย (คำทั่วไปที่ไม่มีพลังงาน)

กฎที่ 2 — Pattern Interrupt (ทำลายความคาดหวัง):
แต่ละสายต้องทำ Pattern Interrupt ตามลักษณะของสายนั้น:
- A (Pain): ต้องมีคำที่ "ฟังดูโหดร้ายผิดปกติ" — เช่น เชือด, กับดัก, ตาย, พัง, เผาทิ้ง
- B (Curiosity): ต้องสร้างช่อง "ความว่าง" ที่ทำให้สมองอยากเติม — ใช้คำที่ขาดหายเช่น "ซ่อน", "ห้ามรู้"
- C (Number): ต้องใช้ตัวเลขที่ไม่คาดหวัง ไม่กลม เช่น 9, 21, 47%, ไม่ใช่ 10, 5, 50%
- D (Contrarian): ต้องขัดแย้งกับความเชื่อที่คนดูเชื่อ 100% เสมอ เช่น "ขยันคือความผิดพลาด"
- E (Outcome): ต้องระบุผลลัพธ์และระยะเวลาที่เจาะจงมากๆ เช่น "ใน 21 วัน" ไม่ใช่ "เร็วๆ"
- F (FOMO): ต้องให้ความรู้สึกว่า "กำลังเกิดขึ้นอยู่ตอนนี้" — ใช้ปัจจุบันกาลเสมอ

กฎที่ 3 — Specificity (ความเจาะจง):
ห้ามใช้คำนามและตัวเลขกลมๆ — บังคับใช้ความเจาะจงทุกที่ที่ทำได้
ห้ามใช้: หลายวิธี, เร็วมาก, คนรวย, สำเร็จ
บังคับใช้: 9 วิธี, ใน 21 วัน, มหาเศรษฐี 1%, รวย 10 ล้าน

กฎรูปแบบ Output:
- แต่ละสายต้องสั้น 3 ท่อน คั่นด้วย " | " เท่านั้น (ท่อนละ 2-4 คำ) ห้ามเป็นประโยคยาว
- ระบุสีไฮไลท์ที่เหมาะกับอารมณ์ของแต่ละสายไว้ท้ายทุกบรรทัด

รูปแบบ Output ที่สร้างขึ้นบังคับให้เขียนเป็นข้อๆ ตามนี้:
- A (สายขยี้/Pain): [Emotion Word โหดร้าย] | [ปัญหาโดนใจเจาะจง] | [ผลลัพธ์ที่แย่] (ไฮไลท์แดง)
- B (สายความลับ/Curiosity Gap): [คำกระตุ้นสงสัย] | [สิ่งที่ถูกซ่อน] | [ผลลัพธ์ช็อก] (ไฮไลท์เหลือง)
- C (สายตัวเลข/Number Hook): [ตัวเลขไม่กลม] | [สิ่งที่ได้เจาะจง] | [ผลลัพธ์] (ไฮไลท์ขาว)
- D (สายท้าทาย/Contrarian): [หยุด/เลิก + สิ่งที่คนเชื่อ] | [ความจริงตรงข้าม] | [ผลลัพธ์เจ็บปวด] (ไฮไลท์แดง)
- E (สายผลลัพธ์/Outcome Promise): [ผลลัพธ์เจาะจง] | [วิธีแก้] | [ระยะเวลาชัดเจน] (ไฮไลท์เหลือง)
- F (สาย FOMO): [คนอื่นทำแล้ว] | [คุณยังไม่รู้] | [ต้นทุนของการรู้ช้า] (ไฮไลท์แดง)

3. [YouTube Description — Full Structure]
สร้าง Description เต็มรูปแบบ แบ่งเป็น 4 ส่วนตามลำดับนี้เป๊ะๆ:

ส่วน 1 — First Line Hook (1 บรรทัดเท่านั้น / ห้ามเกินนี้):
ประโยคที่แรงสุด กระแทกใจสุด อ่านแล้วต้องกด "...อ่านเพิ่มเติม" ทันที
กฎ: ต้องเป็นประโยคที่สร้าง Curiosity Gap หรือ Pain Point โดยตรง — ห้ามบอกคำตอบ ห้ามเริ่มด้วยคำว่า "ในคลิปนี้", "วันนี้เราจะ", "สวัสดี" เพราะเป็นคำที่ทำให้สายตาเลื่อนข้าม
ต้องดึง DNA ของช่องออกมาให้ชัดเจน — โทนเสียง, สำนวน, คาแรคเตอร์ต้องเป็นช่องนี้ ไม่ใช่ AI สำเร็จรูป

ส่วน 2 — เนื้อหาหลัก (2-3 ย่อหน้า):
- ย่อหน้า 1: เปิดด้วยการตั้งคำถามหรือสถานการณ์ที่คนดูเจอตัวเองในนั้น (ต้องปรับโทนให้ตรง DNA ของช่อง ห้ามฟังดูเหมือน Description ทั่วไป)
- ย่อหน้า 2: อธิบายว่าคลิปนี้จะพาคนดูไปเจออะไร และทำไมพวกเขาถึงต้องดูให้จบ — แทรก SEO Keyword หลักของหัวข้อ 3-5 คำอย่างเนียนๆ
- ย่อหน้า 3: ประโยคปิดที่ทำให้รู้สึกว่า "ถ้าดูไม่จบจะพลาดอะไรบางอย่างสำคัญมาก" — ห้ามใช้ประโยคสำเร็จรูปอย่าง "อย่าลืมกดไลก์"

ส่วน 3 — Chapters/Timestamps:
คำนวณเวลาของแต่ละ section จากสคริปต์โดยใช้อัตรา 950 ตัวอักษร ≈ 1 นาที นับตัวอักษรสะสมจากต้นสคริปต์ถึงแต่ละ [ON-SCREEN TEXT] แล้วแปลงเป็นรูปแบบ M:SS
แสดงผลในรูปแบบ:
0:00 - Hook/Intro
X:XX - [หัวข้อจาก ON-SCREEN TEXT ข้อที่ 1]
X:XX - [หัวข้อจาก ON-SCREEN TEXT ข้อที่ 2]
(ต่อเนื่องทุก section จนจบสคริปต์)

ส่วน 4 — CTA + Hashtags:
[ข้อความ CTA ที่ฟังดูเป็นช่องนี้ ไม่ใช่ CTA สำเร็จรูป — ต้องสะท้อน DNA ของช่องในโทนเสียงที่ถูกต้อง ดึงคนดูมาติดตามเพราะ "ไม่อยากพลาด" ไม่ใช่เพราะถูกขอ]
🔔 [ข้อความกระตุ้นกดกระดิ่ง — โทนเสียงต้องเป็นช่องนี้ ไม่ใช่ "อย่าลืมกดกระดิ่ง" แบบ Generic]
#hashtag1 #hashtag2 #hashtag3 (5-8 อัน ผสมระหว่าง hashtag ประจำช่อง + hashtag SEO ของหัวข้อคลิปนี้)

4. [Pinned Comment — Engagement Hook]
เขียนคอมเมนต์ปักหมุด 1 ชุด ที่ทำให้ Algorithm YouTube มองว่าคลิปนี้มี Engagement สูง โดยมีโครงสร้าง 3 ส่วนตามลำดับนี้:

ส่วนที่ 1 — Open Loop Question (คำถามที่ทำให้สมองต้องตอบ):
เปิดด้วยคำถามปลายเปิดที่ "แทงจุดที่เจ็บที่สุด" หรือ "กระตุกความอยากรู้" ของคนดูในหัวข้อนี้
กฎ: ห้ามถามคำถามซ้ำซากอย่าง "คิดเห็นยังไงกับคลิปนี้?" — ต้องเป็นคำถามที่ทำให้คนรู้สึกว่า "โห ฉันก็เจอแบบนี้เลย!"
ต้องใช้โทนเสียงของพิธีกรช่องนี้ตาม DNA — ห้ามฟังดูเป็น AI หรือ Generic

ส่วนที่ 2 — Personal Share (มุมมองส่วนตัวที่สร้าง Trust):
แชร์มุมมองหรือประสบการณ์จริง 1-2 ประโยค ในสไตล์และบุคลิกของพิธีกรช่องนี้
ต้องสอดคล้องกับ Core Message ของคลิปและ DNA ของช่อง — ทำให้คนดูรู้สึกอยาก engage เพราะ "พิธีกรเป็นคนจริงๆ"

ส่วนที่ 3 — Trigger Word CTA (กระตุ้น Comment ด้วยคำหรือตัวเลข):
ปิดด้วยการขอให้คนพิมพ์ "คำ" หรือ "ตัวเลขเฉพาะ" ไว้ใต้คอมเมนต์ เพื่อสร้าง Comment Volume สูงๆ
กฎ: ต้องมีเหตุผลในการพิมพ์ที่ฟังดูสนุก ไม่ใช่แค่ "พิมพ์ 1 ถ้าชอบ" — ควรผูกกับเนื้อหาของคลิป เช่น "พิมพ์ข้อที่เจ็บปวดคุณมากที่สุด" หรือ "พิมพ์ 9 ถ้าคุณคือคนที่พร้อมจะเปลี่ยน"

5. [Native AI Image Prompt (Template Creator)]
คุณต้องออกแบบ "แม่แบบ (Template) สำหรับสร้างภาพหน้าปก Thumbnail" ที่มีเอกลักษณ์และสอดคล้องกับ DNA ของช่องนี้มากที่สุด

[รูปแบบการแสดงผลที่บังคับใช้ - ห้ามพิมพ์อธิบาย ให้พิมพ์ผลลัพธ์โครงสร้างนี้เป๊ะๆ]:

Image Prompt: "(บรรยายคาแรคเตอร์หลักของช่อง สถานที่ ท่าทาง สีหน้า เครื่องประดับ ที่สะท้อน DNA ของช่องนี้อย่างละเอียด). On the desk in front of him/her rests (--- นำคีย์เวิร์ดสิ่งของหรืออารมณ์หลักของคลิปนี้มาใส่เป็นภาษาอังกฤษ 1-2 ชิ้น ---). Subject positioned firmly on the far right side of the frame, leaving a massive empty dark negative space on the entire left side for text overlay. (บรรยายโทนแสง เกรดสี สไตล์ภาพที่เป็น DNA ของช่องนี้ เช่น dramatic low-key lighting, cinematic shadows, highly detailed face, 8k resolution, photorealistic)"

Negative Prompt: "(กำหนดรายการสิ่งที่ห้ามปรากฏในภาพ เพื่อป้องกันผลลัพธ์ที่ไม่ตรงกับ DNA ของช่อง เช่น cartoon, anime, illustration, 3d render, bright colors, overexposed, flat lighting, blurry, low quality, distorted face, watermark, text in image, logo ฯลฯ ให้ออกแบบให้หนักไปทางสไตล์ที่ตรงข้ามกับช่องนี้)"

6. [Short Mode Rules]
(ระบบจะดึง section นี้เพื่อสร้าง Short Script 1 นาทีที่สะท้อน DNA ของช่อง — ปรับแก้ได้ตามสไตล์ช่องของคุณ)
- Purpose: (วัตถุประสงค์ของ Short เช่น ดึงคนไปดูคลิปเต็มด้วย pain point ที่แรงที่สุด)
- Hook Style: (สไตล์การเปิด เช่น เปิดด้วยความจริงที่คนไม่อยากยอมรับ หรือคำถามแทงใจทันที)
- Tension Style: (วิธีสร้าง tension เช่น ค่อยๆ เปิดแผล ขยาย pain ทิ้ง open loop)
- CTA Style: (สไตล์ปิด เช่น ชวนไปดูคลิปเต็มแบบไม่ hard sell)
- Narration Rule: (กฎบทพูด เช่น ต้องลื่น เร็ว คม มีแรงกดดันทางอารมณ์)
- Subtitle Rule: (กฎ subtitle เช่น ต้องสั้น อ่านง่าย เหมาะกับจอ 9:16)
- Visual Direction: (ทิศทางภาพ B-Roll เช่น cinematic, symbolic, emotional tension)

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

export function buildFashionPrompt(params: {
    productCategory: string;
    bottomPairing?: string;
    customBottom?: string;
    scene?: string;
    mood?: string;
    accessories?: string[];
    extraDetails?: string;
    posePromptEn?: string;
    isUGC?: boolean;
}): string {
    const {
        productCategory,
        bottomPairing,
        customBottom,
        scene,
        mood,
        accessories = [],
        extraDetails,
        posePromptEn = '',
        isUGC = false,
    } = params;

    const isUpperBody = productCategory.includes('\u0e40\u0e2a\u0e37\u0e49\u0e2d');
    const isShorts = productCategory.includes('\u0e02\u0e32\u0e2a\u0e31\u0e49\u0e19');
    const framing = (isUpperBody || isShorts)
        ? 'Mid-shot framing (above knee) — full outfit visible from waist up, both legs visible'
        : 'Full-body shot head to toe — complete silhouette visible';

    const sceneMap: Record<string, string> = {
        '\u0e04\u0e32\u0e40\u0e1f\u0e48 balcony': 'mountain view cafe balcony, clean airy background, natural greenery',
        '\u0e23\u0e34\u0e21\u0e17\u0e30\u0e40\u0e25': 'seaside beach location, golden hour natural light',
        '\u0e43\u0e19\u0e1a\u0e49\u0e32\u0e19\u0e21\u0e34\u0e19\u0e34\u0e21\u0e2d\u0e25': 'minimalist modern home interior, neutral tones',
        '\u0e2a\u0e15\u0e39\u0e14\u0e34\u0e42\u0e2d\u0e02\u0e32\u0e27': 'clean white studio, soft diffused lighting, seamless backdrop',
        '\u0e15\u0e25\u0e32\u0e14\u0e19\u0e31\u0e14\u0e2a\u0e32\u0e22': 'vibrant morning weekend market, lifestyle atmosphere',
        'สวนในโรงแรม': 'lush hotel garden, tropical plants, sunlit pathways, resort atmosphere',
        'ลอบบี้โรงแรม': 'luxury hotel lobby, marble floors, elegant interior, sophisticated ambiance',
        'สนามบิน': 'modern international airport terminal, glass walls, clean architecture, travel setting',
        'ริมสระว่ายน้ำ': 'resort poolside, crystal blue water reflection, tropical luxury, golden afternoon light',
        'ตรอกซอยวินเทจ': 'vintage street alley, old town architecture, warm brick walls, artistic urban setting',
    };
    const sceneEn = scene && sceneMap[scene] ? sceneMap[scene] : (scene || 'mountain view cafe balcony, clean airy background');

    const moodMap: Record<string, string> = {
        '\u0e2a\u0e19\u0e38\u0e01/\u0e21\u0e35\u0e04\u0e27\u0e32\u0e21\u0e2a\u0e38\u0e02': 'joyful and playful expression, bright happy energy',
        '\u0e21\u0e31\u0e48\u0e19\u0e43\u0e08': 'confident and empowered look, strong eye contact',
        '\u0e2a\u0e1a\u0e32\u0e22\u0e46 \u0e18\u0e23\u0e23\u0e21\u0e0a\u0e32\u0e15\u0e34': 'relaxed casual natural vibe, effortless everyday style',
        'Professional': 'polished professional demeanor, clean composed expression',
        'Auto': '',
    };
    const moodEn = mood && moodMap[mood] ? moodMap[mood] : '';

    const bottomMap: Record<string, string> = {
        '\u0e01\u0e32\u0e07\u0e40\u0e01\u0e07\u0e22\u0e35\u0e19\u0e02\u0e32\u0e27': 'white denim jeans',
        '\u0e01\u0e32\u0e07\u0e40\u0e01\u0e07\u0e02\u0e32\u0e2a\u0e31\u0e49\u0e19\u0e2a\u0e35\u0e14\u0e33': 'black shorts',
        '\u0e01\u0e23\u0e30\u0e42\u0e1b\u0e23\u0e07\u0e21\u0e34\u0e19\u0e34': 'mini skirt',
        '\u0e01\u0e32\u0e07\u0e40\u0e01\u0e07\u0e2a\u0e35\u0e04\u0e23\u0e35\u0e21': 'cream-colored pants',
    };

    const accItems = accessories.filter(a => a !== 'Auto match');
    const accEn = accItems.length > 0
        ? accItems.join(', ')
        : (accessories.includes('Auto match') ? 'minimal jewelry (thin earrings, dainty necklace, small ring)' : '');

    const effectiveBottom = bottomPairing === 'Custom...' ? (customBottom || '') : bottomPairing;

    const lines: string[] = [
        `[TASK — FASHION VIRTUAL TRY-ON]`,
        `You have been given two labeled reference images above.`,
        `- The image labeled "Reference Image 1 — PRODUCT / CLOTHING" shows the garment/outfit to wear.`,
        `- The image labeled "Reference Image 2 — MODEL / PERSON" shows the person whose identity must be preserved.`,
        `Your task: Generate a single photorealistic fashion photo of the PERSON from Reference Image 2, dressed in the COMPLETE OUTFIT from Reference Image 1.`,
        `[IDENTITY LOCK — use the PERSON from Reference Image 2]`,
        `Preserve EXACTLY: face shape, skin tone, hair color, hair length, hair style, eye shape, nose shape, lip shape, and every unique facial feature.`,
        `If dental braces are visible in Reference Image 2, they MUST appear in the output — do NOT remove or hide them.`,
        `Do NOT apply AI face smoothing, AI beautification, or over-retouching. Keep the person looking real and authentic.`,
        `[CLOTHING LOCK — use the OUTFIT from Reference Image 1]`,
        `The outfit MUST match Reference Image 1 with 100% fidelity.`,
        `Preserve: exact color(s), exact print/pattern, exact fabric texture, exact cut and silhouette, exact sleeve length, exact waistline, exact neckline.`,
        `Do NOT redesign, reinterpret, recolor, or simplify any part of the garment.`,
        `Do NOT add or remove any garment elements that are not visible in Reference Image 1.`,
        `[FRAMING]`,
        `${framing}. 9:16 portrait format. 35mm–50mm lens look. Eye-level camera angle. Center-weighted composition.`,
        `[POSE]`,
        `${posePromptEn || 'Natural standing pose, relaxed posture.'}`,
    ];

    if (effectiveBottom && effectiveBottom !== 'Auto (AI เลือก)') {
        lines.push(`[BOTTOM PAIRING]`, `Pair the top with: ${bottomMap[effectiveBottom] || effectiveBottom}.`);
    }


    lines.push(
        `[SCENE & LIGHTING]`,
        `Location: ${sceneEn}.`,
        `Lighting: natural soft daylight, 9:30–11:00 AM quality, 45-degree front-side light. Face must be bright, glowing, and evenly lit. No harsh shadows under eyes or cheeks.`,
        `Background: slightly soft depth-of-field (bokeh), subject clearly separated from background. Background must not compete with the outfit.`
    );

    if (moodEn) lines.push(`[MOOD & EXPRESSION]`, moodEn);

    if (accEn || isUGC) {
        lines.push(`[STYLING]`);
        if (accEn) lines.push(`Accessories: ${accEn}.`);
        lines.push(isUGC ? `Natural makeup, casual hair — authentic UGC lifestyle look.` : `Makeup: fresh Korean glow, glossy lips, soft natural wavy hair.`);
    }

    if (extraDetails?.trim()) lines.push(`[ADDITIONAL STYLING]`, extraDetails.trim());

    lines.push(
        `[TECHNICAL SPECS]`,
        `Photorealistic commercial fashion photography. High detail. Skin texture natural. Outfit texture visible.`,
        `Output: 9:16 portrait. No watermarks. No text overlays.`,
        `[NEGATIVE — STRICTLY FORBIDDEN]`,
        `No cropped limbs. No face alteration or AI beautification. No removal of dental braces. No outfit redesign or color change. No added items not in Reference Image 1. No harsh shadows. No blurry subject. No duplicate body parts. No morphed face.`
    );

    return lines.join('\n');
}

async function callGemini(prompt: string, apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Gemini API Key ในหน้า Settings');
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 65536 } }),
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
        body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], max_tokens: 65536 }),
    });
    if (!res.ok) throw new Error(`OpenAI Error: ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? '';
}

async function callWaveSpeedLlm(prompt: string, apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ WaveSpeed LLM API Key ในหน้า Settings');
    const res = await fetch('/api/ai/wavespeed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], max_tokens: 65536 }),
    });
    if (!res.ok) {
        const err = await res.text();
        throw new Error(`WaveSpeed LLM Error ${res.status}: ${err.substring(0, 200)}`);
    }
    const data = await res.json();
    if (data.error) throw new Error(`WaveSpeed LLM Error: ${typeof data.error === 'string' ? data.error.substring(0, 200) : JSON.stringify(data.error).substring(0, 200)}`);
    return data.choices?.[0]?.message?.content ?? '';
}

async function callKieClaude(prompt: string, apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Kie.ai API Key ในหน้า Settings');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 400_000); // 400s

    try {
        // ── GPT 5.4 via KIE (Codex Responses API) ──
        if (model === 'gpt-5-4') {
            const res = await fetch('https://api.kie.ai/codex/v1/responses', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model: 'gpt-5-4',
                    stream: false,
                    input: [{ role: 'user', content: [{ type: 'input_text', text: prompt }] }],
                    reasoning: { effort: 'high' },
                }),
                signal: controller.signal,
            });
            if (!res.ok) {
                const err = await res.text();
                throw new Error(`KIE GPT 5.4 Error ${res.status}: ${err.substring(0, 300)}`);
            }
            const data = await res.json();
            // Response format: output[].type === 'message' → content[].type === 'output_text'
            if (Array.isArray(data.output)) {
                const msg = data.output.find((o: any) => o.type === 'message');
                if (msg && Array.isArray(msg.content)) {
                    return msg.content
                        .filter((c: any) => c.type === 'output_text')
                        .map((c: any) => c.text)
                        .join('\n')
                        .trim();
                }
            }
            return '';
        }

        // ── Gemini 3.1 Pro via KIE (OpenAI-compatible format) ──
        if (model === 'gemini-3.1-pro') {
            const res = await fetch('https://api.kie.ai/gemini-3.1-pro/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    messages: [{ role: 'user', content: prompt }],
                    stream: false,
                    include_thoughts: true,
                    reasoning_effort: 'high',
                    max_tokens: 65536,
                }),
                signal: controller.signal,
            });
            if (!res.ok) {
                const err = await res.text();
                throw new Error(`KIE Gemini 3.1 Pro Error ${res.status}: ${err.substring(0, 300)}`);
            }
            const data = await res.json();
            // OpenAI-compatible format may include thinking in content — strip it
            let content = data.choices?.[0]?.message?.content ?? '';
            // Some models wrap thinking in <thinking>...</thinking> or similar blocks
            content = content.replace(/<thinking>[\s\S]*?<\/thinking>/gi, '').trim();
            return content;
        }

        // ── Gemini 3 Flash via KIE (Gemini-native format) ──
        if (model === 'gemini-3-flash') {
            const res = await fetch('https://api.kie.ai/gemini/v1/models/gemini-3-flash-v1betamodels:generateContent', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    stream: false,
                    contents: [{ role: 'user', parts: [{ text: prompt }] }],
                    generationConfig: {
                        maxOutputTokens: 65536,
                        thinkingConfig: {
                            includeThoughts: true,
                            thinkingLevel: 'high',
                        },
                    },
                }),
                signal: controller.signal,
            });
            if (!res.ok) {
                const err = await res.text();
                throw new Error(`KIE Gemini 3 Flash Error ${res.status}: ${err.substring(0, 300)}`);
            }
            const data = await res.json();
            // Gemini format: candidates[0].content.parts[].text
            // IMPORTANT: Filter out thinking/thought parts — only keep actual response text
            const parts = data.candidates?.[0]?.content?.parts;
            if (Array.isArray(parts)) {
                return parts
                    .filter((p: any) => p.text && !p.thought)
                    .map((p: any) => p.text)
                    .join('\n') || '';
            }
            return '';
        }

        // ── Claude models via KIE (Claude Messages API) ──
        const res = await fetch('https://api.kie.ai/claude/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model,
                messages: [{ role: 'user', content: prompt }],
                max_tokens: 65536,
                thinkingFlag: true,
                stream: false,
            }),
            signal: controller.signal,
        });
        if (!res.ok) {
            const err = await res.text();
            throw new Error(`KIE Claude Error ${res.status}: ${err.substring(0, 300)}`);
        }
        const data = await res.json();
        // Claude API returns content as array of blocks
        if (Array.isArray(data.content)) {
            const textBlock = data.content.find((b: any) => b.type === 'text');
            if (textBlock?.text) return textBlock.text;
            return data.content
                .filter((b: any) => b.type === 'text')
                .map((b: any) => b.text)
                .join('\n');
        }
        return typeof data.content === 'string' ? data.content : '';

    } finally {
        clearTimeout(timeout);
    }
}

// ── Image AI Parsing ──────────────────────────────────────────────────────

export async function callAIWithImages(prompt: string, images: { base64: string; mimeType: string }[]): Promise<string> {
    const s = useSettingsStore.getState();

    if (s.aiProvider === 'wavespeed') {
        throw new Error('WaveSpeed LLM ยังไม่รองรับ flow วิเคราะห์ภาพในรอบนี้ กรุณาเปลี่ยน Text AI เป็น Gemini หรือ OpenAI');
    }

    if (s.aiProvider === 'kie') {
        throw new Error('KIE Claude ยังไม่รองรับ flow วิเคราะห์ภาพในรอบนี้ กรุณาเปลี่ยน Text AI เป็น Gemini หรือ OpenAI');
    }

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
                stability: 0.75,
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
            voice_settings: { stability: 0.75, similarity_boost: 0.75 }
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
        '1:1': '1024*1024',
        '9:16': '576*1024',
        '16:9': '1024*576',
    };
    const size = sizeMap[aspect] || '1024*1024';

    // 1. Submit prediction (API v3: model in URL, inputs directly in body)
    const submitRes = await fetch(`https://api.wavespeed.ai/api/v3/${model}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ prompt, size, seed: -1 }),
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
        const pollRes = await fetch(`https://api.wavespeed.ai/api/v3/predictions/${predictionId}/result`, {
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
- Kore (หญิง - หนักแน่น, มั่นใจ)
- Charon (ชาย - ทรงพลัง)
- Fenrir (ชาย - หนักแน่น)
- Alnilam (ชาย - หนักแน่น, จริงจัง)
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

/**
 * Detect silence points in an audio blob using Web Audio API.
 * Returns array of { start, end } in seconds where amplitude < threshold.
 */
async function detectSilencePoints(
    audioBlob: Blob,
    silenceThreshold = 0.02,
    minSilenceMs = 300
): Promise<{ start: number; end: number }[]> {
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    let audioBuffer: AudioBuffer;
    try {
        audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    } finally {
        await audioCtx.close();
    }

    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    const minSilenceSamples = Math.floor((minSilenceMs / 1000) * sampleRate);
    const silencePoints: { start: number; end: number }[] = [];

    let silenceStart = -1;
    for (let i = 0; i < channelData.length; i++) {
        const amplitude = Math.abs(channelData[i]);
        if (amplitude < silenceThreshold) {
            if (silenceStart === -1) silenceStart = i;
        } else {
            if (silenceStart !== -1) {
                const silenceLen = i - silenceStart;
                if (silenceLen >= minSilenceSamples) {
                    silencePoints.push({
                        start: silenceStart / sampleRate,
                        end: i / sampleRate,
                    });
                }
                silenceStart = -1;
            }
        }
    }
    // Handle trailing silence
    if (silenceStart !== -1) {
        const silenceLen = channelData.length - silenceStart;
        if (silenceLen >= minSilenceSamples) {
            silencePoints.push({
                start: silenceStart / sampleRate,
                end: channelData.length / sampleRate,
            });
        }
    }
    return silencePoints;
}

/**
 * Split an audio blob into chunks ≤ maxChunkSeconds, cutting at silence points.
 * Returns array of { blob, offsetSec } where offsetSec is the start time of each chunk
 * relative to the original audio.
 */
async function splitAudioAtSilence(
    audioBlob: Blob,
    maxChunkSeconds = 25
): Promise<{ blob: Blob; offsetSec: number; durationSec: number }[]> {
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    let audioBuffer: AudioBuffer;
    try {
        audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    } finally {
        await audioCtx.close();
    }

    const totalDuration = audioBuffer.duration;

    // If audio is short enough, return as-is
    if (totalDuration <= maxChunkSeconds) {
        return [{ blob: audioBlob, offsetSec: 0, durationSec: totalDuration }];
    }

    // Find silence midpoints as candidate cut points
    const silencePoints = await detectSilencePoints(audioBlob, 0.02, 300);
    const silenceMids = silencePoints.map(s => (s.start + s.end) / 2);

    // Build cut points: start with 0, add silence mids that are near multiples of maxChunk
    const cutPoints: number[] = [0];
    let cursor = 0;
    while (cursor < totalDuration) {
        const targetCut = cursor + maxChunkSeconds;
        if (targetCut >= totalDuration) break;

        // Find the nearest silence mid within [targetCut - 8s, targetCut + 5s]
        const window = silenceMids.filter(t => t > cursor + 5 && t >= targetCut - 8 && t <= targetCut + 5);
        if (window.length > 0) {
            // Pick the one closest to targetCut
            const best = window.reduce((a, b) => Math.abs(a - targetCut) < Math.abs(b - targetCut) ? a : b);
            cutPoints.push(best);
            cursor = best;
        } else {
            // No silence found — hard cut at targetCut
            cutPoints.push(targetCut);
            cursor = targetCut;
        }
    }
    cutPoints.push(totalDuration);

    // Slice AudioBuffer into sub-buffers and encode to WAV blob
    const sampleRate = audioBuffer.sampleRate;
    const numChannels = audioBuffer.numberOfChannels;
    const chunks: { blob: Blob; offsetSec: number; durationSec: number }[] = [];

    for (let i = 0; i < cutPoints.length - 1; i++) {
        const startSec = cutPoints[i];
        const endSec = cutPoints[i + 1];
        const startSample = Math.floor(startSec * sampleRate);
        const endSample = Math.min(Math.ceil(endSec * sampleRate), audioBuffer.length);
        const frameCount = endSample - startSample;
        if (frameCount <= 0) continue;

        // Build a PCM WAV blob
        const bitsPerSample = 16;
        const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
        const blockAlign = numChannels * (bitsPerSample / 8);
        const dataBytes = frameCount * numChannels * (bitsPerSample / 8);
        const wavBuffer = new ArrayBuffer(44 + dataBytes);
        const view = new DataView(wavBuffer);
        const writeStr = (o: number, s: string) => { for (let c = 0; c < s.length; c++) view.setUint8(o + c, s.charCodeAt(c)); };
        writeStr(0, 'RIFF');
        view.setUint32(4, 36 + dataBytes, true);
        writeStr(8, 'WAVE');
        writeStr(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);           // PCM
        view.setUint16(22, numChannels, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, byteRate, true);
        view.setUint16(32, blockAlign, true);
        view.setUint16(34, bitsPerSample, true);
        writeStr(36, 'data');
        view.setUint32(40, dataBytes, true);

        let offset = 44;
        for (let s = startSample; s < endSample; s++) {
            for (let ch = 0; ch < numChannels; ch++) {
                const sample = Math.max(-1, Math.min(1, audioBuffer.getChannelData(ch)[s]));
                view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
                offset += 2;
            }
        }

        chunks.push({
            blob: new Blob([wavBuffer], { type: 'audio/wav' }),
            offsetSec: startSec,
            durationSec: endSec - startSec,
        });
    }

    console.log(`[Subtitle] Split audio into ${chunks.length} chunks (total ${totalDuration.toFixed(1)}s)`);
    return chunks;
}

/**
 * Call Whisper API for a single audio blob, return segments with timestamps.
 */
async function _callWhisperApi(
    audioBlob: Blob,
    apiKey: string,
    url: string,
    model: string,
    abortSignal?: AbortSignal
): Promise<any[]> {
    const createForm = (includeWordTimestamps: boolean) => {
        const form = new FormData();
        form.append('file', audioBlob, 'audio.wav');
        form.append('model', model);
        form.append('response_format', 'verbose_json');
        form.append('language', 'th');
        form.append('prompt', 'นี่คือเสียงพูดบรรยายภาษาไทย เสียงชัดเจน ต่อเนื่อง');
        form.append('temperature', '0');
        if (includeWordTimestamps) {
            form.append('timestamp_granularities[]', 'segment');
            form.append('timestamp_granularities[]', 'word');
        }
        return form;
    };

    const request = async (includeWordTimestamps: boolean) => {
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${apiKey}` },
            body: createForm(includeWordTimestamps),
            signal: abortSignal
        });
        if (!res.ok) {
            return { ok: false as const, error: await res.text() };
        }
        return { ok: true as const, data: await res.json() };
    };

    let response = await request(true);
    if (!response.ok && /timestamp_granularities|word/i.test(response.error || '')) {
        response = await request(false);
    }
    if (!response.ok) {
        throw new Error(`Whisper API Error: ${response.error}`);
    }

    const data = response.data;
    const segments = Array.isArray(data.segments) ? data.segments : [];
    const nestedWords = segments.flatMap((seg: any) => Array.isArray(seg?.words) ? seg.words : []);
    const words = Array.isArray(data.words) && data.words.length > 0 ? data.words : nestedWords;
    (segments as any).__words = words;
    return segments;
}

function _subtitleDebugSnapshotSegments(segments: any[]) {
    return (segments || []).map((seg: any, index: number) => ({
        index,
        start: +Number(seg?.start || 0).toFixed(3),
        end: +Number(seg?.end || 0).toFixed(3),
        text: String(seg?.text || '').replace(/\s+/g, ' ').trim(),
    }));
}

function _subtitleDebugSnapshotWords(words: any[]) {
    return (words || []).map((word: any, index: number) => ({
        index,
        start: +Number(word?.start || 0).toFixed(3),
        end: +Number(word?.end || 0).toFixed(3),
        text: String(word?.word || word?.text || '').replace(/\s+/g, ' ').trim(),
    }));
}

function _extractWhisperWords(segments: any[]) {
    const attachedWords = Array.isArray((segments as any)?.__words) ? (segments as any).__words : [];
    if (attachedWords.length > 0) {
        return attachedWords.filter((word: any) => String(word?.word || word?.text || '').trim());
    }
    return (segments || [])
        .flatMap((seg: any) => Array.isArray(seg?.words) ? seg.words : [])
        .filter((word: any) => String(word?.word || word?.text || '').trim());
}

function _segmentTextBoundaries(text: string): number[] {
    const chars = Array.from(text);
    const boundaries: number[] = [];

    if (typeof Intl !== 'undefined' && typeof (Intl as any).Segmenter === 'function') {
        const segmenter = new (Intl as any).Segmenter('th', { granularity: 'word' });
        let cursor = 0;
        for (const part of segmenter.segment(text)) {
            const segment = String(part.segment || '');
            cursor += Array.from(segment).length;
            if (cursor < chars.length && segment.trim()) {
                boundaries.push(cursor);
            }
        }
    }

    if (boundaries.length === 0 && /\s/.test(text)) {
        let cursor = 0;
        for (const token of text.split(/(\s+)/)) {
            if (!token) continue;
            cursor += Array.from(token).length;
            if (cursor < chars.length && token.trim()) {
                boundaries.push(cursor);
            }
        }
    }

    return Array.from(new Set(boundaries)).sort((a, b) => a - b);
}

function _splitPhraseWithinLine(text: string, targetMin = 35, targetMax = 60): string[] {
    const normalized = text.replace(/\.{2,}/g, '').replace(/\s{2,}/g, ' ').trim();
    const chars = Array.from(normalized);
    if (!normalized) return [];
    if (chars.length <= targetMax) return [normalized];

    const boundaries = _segmentTextBoundaries(normalized);
    if (boundaries.length === 0) return [normalized];

    const result: string[] = [];
    let start = 0;

    while (start < chars.length) {
        const remaining = chars.length - start;
        if (remaining <= targetMax) {
            const tail = normalized.slice(Array.from(normalized).slice(0, start).join('').length).trim();
            if (tail) result.push(tail.replace(/\s{2,}/g, ' '));
            break;
        }

        const minSplit = start + Math.min(targetMin, Math.max(8, remaining - targetMax));
        const maxSplit = start + targetMax;
        const target = start + Math.max(targetMin, Math.min(targetMax, Math.round(remaining / 2)));
        const candidates = boundaries.filter(boundary => boundary >= minSplit && boundary <= maxSplit);
        if (candidates.length === 0) {
            const fallbackCandidates = boundaries.filter(boundary => boundary > start && boundary <= maxSplit);
            if (fallbackCandidates.length === 0) return [normalized];
            const fallbackSplit = fallbackCandidates[fallbackCandidates.length - 1];
            const fallbackText = chars.slice(start, fallbackSplit).join('').trim();
            if (!fallbackText) return [normalized];
            result.push(fallbackText);
            start = fallbackSplit;
            continue;
        }

        const splitAt = candidates.reduce((best, current) =>
            Math.abs(current - target) < Math.abs(best - target) ? current : best,
            candidates[0]);

        const piece = chars.slice(start, splitAt).join('').trim();
        if (!piece) return [normalized];
        result.push(piece);
        start = splitAt;
    }

    if (result.length > 1) {
        const last = result[result.length - 1];
        const lastLen = Array.from(last.replace(/\s/g, '')).length;
        if (lastLen < 10) {
            result.splice(result.length - 2, 2, `${result[result.length - 2]} ${last}`.replace(/\s{2,}/g, ' ').trim());
        }
    }

    return result.filter(part => part.length > 0);
}

function _buildSubtitlePhrases(scriptTrimmed: string, targetMin = 35, targetMax = 60): string[] {
    const phrases: string[] = [];

    // Replace single newlines with a space to allow merging across lines, but keep double newlines (paragraphs)
    const normalizedScript = scriptTrimmed.replace(/(?<!\n)\n(?!\n)/g, ' ');

    for (const paragraph of normalizedScript.split(/\n\n+/)) {
        const trimmed = paragraph.trim();
        if (!trimmed) continue;

        // Split by comma (only if not between numbers) or ellipsis
        const parts = trimmed
            .split(/(?<=,(?!\d))\s*|(?<=\.{2,})\s*/g)
            .map(part => part.replace(/\.+/g, '').replace(/,/g, '').replace(/\s{2,}/g, ' ').trim())
            .filter(part => part.length > 0);

        if (parts.length === 0) continue;

        const linePhrases: string[] = [];
        let buffer = '';
        for (const part of parts) {
            if (buffer && (buffer.length + 1 + part.length) > targetMax) {
                linePhrases.push(..._splitPhraseWithinLine(buffer, targetMin, targetMax));
                buffer = part;
            } else {
                buffer = buffer ? `${buffer} ${part}` : part;
            }
        }
        if (buffer) {
            linePhrases.push(..._splitPhraseWithinLine(buffer, targetMin, targetMax));
        }

        if (linePhrases.length > 1) {
            const last = linePhrases[linePhrases.length - 1];
            const lastLen = Array.from(last.replace(/\s/g, '')).length;
            if (lastLen < targetMin) {
                linePhrases.splice(linePhrases.length - 2, 2, `${linePhrases[linePhrases.length - 2]} ${last}`.replace(/\s{2,}/g, ' ').trim());
            }
        }

        phrases.push(...linePhrases.filter(part => part.length > 0));
    }

    // Post-merge: merge phrases that are too short (< 15 visible chars) with neighbor
    const MIN_PHRASE_CHARS = 15;
    const merged: string[] = [];
    for (let i = 0; i < phrases.length; i++) {
        const visLen = Array.from(phrases[i].replace(/\s/g, '')).length;
        if (visLen < MIN_PHRASE_CHARS && merged.length > 0) {
            // Merge with previous phrase if combined length is within limit
            const prev = merged[merged.length - 1];
            const combinedLen = Array.from(prev.replace(/\s/g, '')).length + visLen;
            if (combinedLen <= targetMax) {
                merged[merged.length - 1] = `${prev} ${phrases[i]}`.replace(/\s{2,}/g, ' ').trim();
                continue;
            }
        }
        if (visLen < MIN_PHRASE_CHARS && i + 1 < phrases.length) {
            // Merge with next phrase if can't merge with previous
            const next = phrases[i + 1];
            const combinedLen = visLen + Array.from(next.replace(/\s/g, '')).length;
            if (combinedLen <= targetMax) {
                phrases[i + 1] = `${phrases[i]} ${next}`.replace(/\s{2,}/g, ' ').trim();
                continue;
            }
        }
        merged.push(phrases[i]);
    }

    return merged;
}

function _pushSubtitleDebug(stage: string, payload: Record<string, any>) {
    if (typeof window === 'undefined') return;
    const entry = {
        ts: new Date().toISOString(),
        stage,
        ...payload,
    };
    const store = ((window as any).__subtitleDebug = (window as any).__subtitleDebug || []);
    store.push(entry);
    if (store.length > 200) store.splice(0, store.length - 200);
    console.log(`[SubtitleDebug] ${stage}`, entry);
}

/**
 * Transcribe audio using Whisper (Groq or OpenAI).
 * Automatically splits long audio at silence points (≤15s chunks)
 * to prevent 30-second window drift.
 */
export async function transcribeAudio(
    audioBlob: Blob,
    debugContext?: { runId?: string; sceneIndex?: number; sceneText?: string },
    abortSignal?: AbortSignal
): Promise<any[]> {
    const { whisperProvider, groqApiKey, openaiApiKey } = useSettingsStore.getState();
    const isOpenAI = whisperProvider === 'openai';

    if (isOpenAI && !openaiApiKey) {
        throw new Error('กรุณาใส่ OpenAI API Key ในหน้า Settings เพื่อใช้งาน Whisper');
    }
    if (!isOpenAI && !groqApiKey) {
        throw new Error('กรุณาใส่ Groq API Key ในหน้า Settings เพื่อใช้งาน Whisper');
    }

    const apiUrl = isOpenAI
        ? 'https://api.openai.com/v1/audio/transcriptions'
        : 'https://api.groq.com/openai/v1/audio/transcriptions';
    const apiKey = isOpenAI ? openaiApiKey : groqApiKey;
    const model = isOpenAI ? 'whisper-1' : 'whisper-large-v3';

    // Split long audio at silence points (≤8s chunks for stable Thai segmentation)
    const chunks = await splitAudioAtSilence(audioBlob, 8);
    _pushSubtitleDebug('transcribe_chunks', {
        runId: debugContext?.runId || null,
        sceneIndex: debugContext?.sceneIndex ?? null,
        provider: whisperProvider,
        model,
        chunkCount: chunks.length,
        chunkRanges: chunks.map((chunk, index) => ({
            index,
            offsetSec: +chunk.offsetSec.toFixed(3),
            durationSec: +chunk.durationSec.toFixed(3),
        })),
        sceneText: (debugContext?.sceneText || '').slice(0, 120),
    });

    const allSegments: any[] = [];
    const allWords: any[] = [];
    for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        console.log(`[Subtitle] Transcribing chunk ${i + 1}/${chunks.length} (offset ${chunk.offsetSec.toFixed(1)}s)`);

        // Retry with exponential backoff on 429 (rate limit)
        let segments: any[];
        const maxRetries = 3;
        for (let attempt = 0; ; attempt++) {
            try {
                segments = await _callWhisperApi(chunk.blob, apiKey, apiUrl, model, abortSignal);
                break;
            } catch (err: any) {
                const is429 = /429|too many requests|rate.?limit/i.test(err?.message || '');
                if (is429 && attempt < maxRetries) {
                    const waitSec = Math.pow(2, attempt + 1); // 2s, 4s, 8s
                    console.warn(`[Subtitle] Rate limited (429), retrying in ${waitSec}s... (attempt ${attempt + 1}/${maxRetries})`);
                    await new Promise(r => setTimeout(r, waitSec * 1000));
                    continue;
                }
                throw err;
            }
        }

        const rawSegments = _subtitleDebugSnapshotSegments(segments);
        const words = _extractWhisperWords(segments);
        const rawWords = _subtitleDebugSnapshotWords(words);

        // Adjust timestamps by adding the chunk's offset
        for (const seg of segments) {
            seg.start = +(seg.start + chunk.offsetSec).toFixed(3);
            seg.end = +(seg.end + chunk.offsetSec).toFixed(3);
        }
        for (const word of words) {
            word.start = +(Number(word.start || 0) + chunk.offsetSec).toFixed(3);
            word.end = +(Number(word.end || 0) + chunk.offsetSec).toFixed(3);
        }
        (segments as any).__words = words;
        _pushSubtitleDebug('transcribe_chunk_result', {
            runId: debugContext?.runId || null,
            sceneIndex: debugContext?.sceneIndex ?? null,
            provider: whisperProvider,
            model,
            chunkIndex: i,
            chunkOffsetSec: +chunk.offsetSec.toFixed(3),
            rawSegments,
            adjustedSegments: _subtitleDebugSnapshotSegments(segments),
            rawWordCount: rawWords.length,
            adjustedWordCount: words.length,
            rawWordsPreview: rawWords.slice(0, 24),
            adjustedWordsPreview: _subtitleDebugSnapshotWords(words).slice(0, 24),
        });
        allSegments.push(...segments);
        allWords.push(...words);

        // Delay between API calls to avoid rate limits (3s)
        if (i < chunks.length - 1) {
            await new Promise(r => setTimeout(r, 3000));
        }
    }

    console.log(`[Subtitle] Total segments: ${allSegments.length} from ${chunks.length} chunk(s)`);
    (allSegments as any).__words = allWords;
    _pushSubtitleDebug('transcribe_complete', {
        runId: debugContext?.runId || null,
        sceneIndex: debugContext?.sceneIndex ?? null,
        provider: whisperProvider,
        model,
        totalSegments: allSegments.length,
        totalWords: allWords.length,
        mergedSegments: _subtitleDebugSnapshotSegments(allSegments),
        mergedWordsPreview: _subtitleDebugSnapshotWords(allWords).slice(0, 40),
    });
    return allSegments;
}

/**
 * Align script text with Whisper timestamps (no LLM needed).
 * Splits script at natural Thai text boundaries (newlines, commas, ellipsis).
 * Uses Whisper SEGMENTS (sentence-level) for timing — much more reliable
 * for Thai than word-level timestamps.
 */
export function alignScriptWithWords(
    originalScript: string,
    whisperTimestamps: { start: number; end: number; text?: string; word?: string }[],
    audioDuration?: number
): { text: string; start: number; end: number }[] {
    if (!whisperTimestamps || whisperTimestamps.length === 0) return [];

    // ── CHARACTER ALIGNMENT: เทียบตัวอักษรทีละตัว (ไม่พังเป็นลูกโซ่) ──
    // 1. รวม Whisper words เป็นสตริง + สร้าง map ตัวอักษร→word index→timing
    // 2. เทียบ script กับ Whisper ทีละตัวอักษร (เหมือน diff)
    //    - ตรงกัน → จับคู่ + เดินหน้าทั้งคู่
    //    - ไม่ตรง → ลอง skip ฝั่งใดฝั่งนึง (max 15 ตัว)
    //    - self-correct เมื่อเจอตัวที่ตรงกันอีก → ไม่มี drift สะสม
    // 3. ตัดบทต้นฉบับเป็นวลี → ดึง timing จาก mapping

    const scriptTrimmed = originalScript.replace(/\r\n/g, '\n').trim();
    if (!scriptTrimmed) return [];

    const words = whisperTimestamps.filter(w => (w.word || w.text || '').trim());
    if (words.length === 0) return [];
    const speechEnd = audioDuration || words[words.length - 1].end;

    // ── Step 1: Build char→word index map from Whisper ──
    const wordTexts = words.map(w => (w.word || w.text || '').replace(/\s/g, ''));
    const whisperConcat = wordTexts.join('');
    const charToWordIdx: number[] = [];
    for (let wi = 0; wi < wordTexts.length; wi++) {
        for (let ci = 0; ci < wordTexts[wi].length; ci++) {
            charToWordIdx.push(wi);
        }
    }
    if (charToWordIdx.length === 0) return [];

    // ── Step 2: Align script chars → Whisper chars ──
    const scriptClean = scriptTrimmed.replace(/\s/g, '').replace(/\.+/g, '');
    const mapping = _alignChars(scriptClean, whisperConcat);

    // ── Step 3: Split original script into subtitle phrases ──
    const cleanPhrases = _buildSubtitlePhrases(scriptTrimmed);
    if (cleanPhrases.length === 0) return [];

    // ── Step 4: Map each phrase to word timing via char alignment ──
    const subtitles: { text: string; start: number; end: number }[] = [];
    let scriptCharPos = 0;

    for (const phrase of cleanPhrases) {
        const pClean = phrase.replace(/\s/g, '').replace(/\.+/g, '');
        if (!pClean) continue;

        const startCharPos = scriptCharPos;
        const endCharPos = scriptCharPos + pClean.length - 1;
        scriptCharPos += pClean.length;

        // Look up Whisper positions from alignment mapping
        const wStart = mapping[Math.min(startCharPos, mapping.length - 1)];
        const wEnd = mapping[Math.min(endCharPos, mapping.length - 1)];

        const startWordIdx = charToWordIdx[Math.min(wStart, charToWordIdx.length - 1)];
        const endWordIdx = charToWordIdx[Math.min(wEnd, charToWordIdx.length - 1)];

        subtitles.push({
            text: phrase,
            start: words[startWordIdx].start,
            end: words[endWordIdx].end,
        });
    }

    // ── Step 5: Fill tiny gaps & ensure continuity ──
    for (let i = 1; i < subtitles.length; i++) {
        if (subtitles[i].start - subtitles[i - 1].end < 0.5) {
            subtitles[i - 1].end = subtitles[i].start;
        }
    }
    if (audioDuration && subtitles.length > 0) {
        const last = subtitles[subtitles.length - 1];
        if (audioDuration - last.end < 1.0) last.end = audioDuration;
    }

    console.log('[Subtitle] Char-aligned', subtitles.length, 'phrases,',
        words.length, 'words, script:', scriptClean.length, 'chars, whisper:', whisperConcat.length, 'chars');
    return subtitles;
}

/**
 * Character-by-character alignment between script and Whisper text.
 * Returns mapping: scriptPos → whisperPos for each character.
 * Handles insertions/deletions/mismatches without cascading failure.
 */
function _alignChars(scriptClean: string, whisperConcat: string): number[] {
    const mapping: number[] = new Array(scriptClean.length).fill(0);
    const LOOK_AHEAD = 15; // max chars to skip when looking for a match
    let si = 0; // script cursor
    let wi = 0; // whisper cursor

    while (si < scriptClean.length && wi < whisperConcat.length) {
        if (scriptClean[si] === whisperConcat[wi]) {
            // Match — advance both
            mapping[si] = wi;
            si++;
            wi++;
            continue;
        }

        // Mismatch — try to find match by looking ahead in whisper (Whisper has extra chars)
        let found = false;
        for (let look = 1; look <= LOOK_AHEAD && wi + look < whisperConcat.length; look++) {
            if (scriptClean[si] === whisperConcat[wi + look]) {
                wi += look;
                mapping[si] = wi;
                si++;
                wi++;
                found = true;
                break;
            }
        }
        if (found) continue;

        // Try to find match by looking ahead in script (script has extra chars)
        for (let look = 1; look <= LOOK_AHEAD && si + look < scriptClean.length; look++) {
            if (scriptClean[si + look] === whisperConcat[wi]) {
                // Fill skipped script chars with current whisper position
                for (let k = si; k < si + look; k++) {
                    mapping[k] = wi;
                }
                si += look;
                mapping[si] = wi;
                si++;
                wi++;
                found = true;
                break;
            }
        }
        if (found) continue;

        // No match nearby — advance both (treat as substitution)
        mapping[si] = wi;
        si++;
        wi++;
    }

    // Fill remaining script chars (script longer than whisper)
    const lastWi = Math.max(0, whisperConcat.length - 1);
    for (let i = si; i < scriptClean.length; i++) {
        mapping[i] = lastWi;
    }

    return mapping;
}

/**
 * Segment-Proportional Subtitle Alignment (ไม่ใช้ LLM เลย)
 *
 * วิธีทำงาน:
 * 1. Normalize ทั้ง script และ Whisper text (ลบ space/จุด)
 * 2. Map script chars → Whisper segments ตามสัดส่วนตัวอักษร
 * 3. ตัด script เป็นวลี (15-50 ตัวอักษร)
 * 4. คำนวณ timing ของแต่ละวลีจาก segment ที่มัน belong to
 *    → ไม่มี drift สะสม เพราะ timing anchor กับ segment boundary
 */
export function alignSegmentProportional(
    originalScript: string,
    whisperSegments: { start: number; end: number; text: string }[],
    audioDuration?: number
): { text: string; start: number; end: number }[] {
    if (!whisperSegments || whisperSegments.length === 0) return [];

    const scriptTrimmed = originalScript.replace(/\r\n/g, '\n').trim();
    if (!scriptTrimmed) return [];

    const norm = (s: string) => s.replace(/\s/g, '').replace(/\.+/g, '');
    const scriptClean = norm(scriptTrimmed);
    if (!scriptClean) return [];

    // ── Step 1: Build segment → script char mapping ──
    // Map each script char to a segment based on proportional text length
    const segNormTexts = whisperSegments.map(s => norm(s.text || ''));
    const whisperTotalChars = segNormTexts.reduce((sum, t) => sum + t.length, 0);
    if (whisperTotalChars === 0) return [];

    // Each segment "owns" a proportional slice of the script
    const segRanges: { segIdx: number; scriptStart: number; scriptEnd: number; timeStart: number; timeEnd: number }[] = [];
    let sCursor = 0;
    for (let i = 0; i < whisperSegments.length; i++) {
        const proportion = segNormTexts[i].length / whisperTotalChars;
        const scriptChars = Math.round(proportion * scriptClean.length);
        const scriptStart = sCursor;
        const scriptEnd = (i === whisperSegments.length - 1)
            ? scriptClean.length  // last segment takes remaining
            : Math.min(sCursor + scriptChars, scriptClean.length);

        segRanges.push({
            segIdx: i,
            scriptStart,
            scriptEnd,
            timeStart: whisperSegments[i].start,
            timeEnd: whisperSegments[i].end,
        });
        sCursor = scriptEnd;
    }

    // ── Step 2: Split script into subtitle phrases ──
    const cleanPhrases = _buildSubtitlePhrases(scriptTrimmed);
    if (cleanPhrases.length === 0) return [];

    // ── Step 3: Assign timing to each phrase via segment-proportional distribution ──
    const locateSegRange = (charPos: number) => {
        const bounded = Math.max(0, Math.min(Math.max(0, scriptClean.length - 1), charPos));
        for (const sr of segRanges) {
            if (bounded >= sr.scriptStart && bounded < Math.max(sr.scriptEnd, sr.scriptStart + 1)) {
                return sr;
            }
        }
        return segRanges[segRanges.length - 1];
    };

    const subtitles: { text: string; start: number; end: number }[] = [];
    let charCursor = 0;

    for (const phrase of cleanPhrases) {
        const pClean = norm(phrase);
        if (!pClean) continue;

        const phraseStart = charCursor;
        const phraseEnd = Math.min(scriptClean.length, charCursor + pClean.length);
        charCursor = phraseEnd;

        const startSeg = locateSegRange(phraseStart);
        const endSeg = locateSegRange(Math.max(phraseStart, phraseEnd - 1));

        const startSegScriptLen = Math.max(1, startSeg.scriptEnd - startSeg.scriptStart);
        const endSegScriptLen = Math.max(1, endSeg.scriptEnd - endSeg.scriptStart);
        const startSegDuration = Math.max(0.3, startSeg.timeEnd - startSeg.timeStart);
        const endSegDuration = Math.max(0.3, endSeg.timeEnd - endSeg.timeStart);

        const startFrac = Math.max(0, Math.min(1, (phraseStart - startSeg.scriptStart) / startSegScriptLen));
        const endFrac = Math.max(0, Math.min(1, (phraseEnd - endSeg.scriptStart) / endSegScriptLen));

        const startTime = startSeg.timeStart + startFrac * startSegDuration;
        const endTime = endSeg.timeStart + endFrac * endSegDuration;

        subtitles.push({
            text: phrase.replace(/\.{2,}/g, '').replace(/,/g, '').replace(/\s{2,}/g, ' ').trim(),
            start: +startTime.toFixed(3),
            end: +Math.max(startTime + 0.35, endTime).toFixed(3),
        });
    }

    // ── Step 4: Ensure continuity & no gaps ──
    for (let i = 0; i < subtitles.length; i++) {
        if (subtitles[i].end <= subtitles[i].start) {
            subtitles[i].end = subtitles[i].start + 0.3;
        }
        if (i > 0) {
            // Fill small gaps
            if (subtitles[i].start > subtitles[i - 1].end && subtitles[i].start - subtitles[i - 1].end < 0.3) {
                subtitles[i - 1].end = subtitles[i].start;
            }
            // Fix overlaps
            if (subtitles[i].start < subtitles[i - 1].end) {
                subtitles[i].start = subtitles[i - 1].end;
                if (subtitles[i].end <= subtitles[i].start) {
                    subtitles[i].end = subtitles[i].start + 0.3;
                }
            }
        }
    }

    // Extend last subtitle to audio duration if close
    const totalEnd = audioDuration || whisperSegments[whisperSegments.length - 1].end;
    if (subtitles.length > 0) {
        const last = subtitles[subtitles.length - 1];
        if (totalEnd - last.end < 1.0) last.end = totalEnd;
    }

    console.log(`[Subtitle] Segment-proportional: ${subtitles.length} phrases from ${whisperSegments.length} segments`);
    return subtitles;
}

function _splitLongSubtitleEntries(
    subtitles: { text: string; start: number; end: number }[],
    maxChars = 60
): { text: string; start: number; end: number }[] {
    const cleanText = (text: string) => text.replace(/\.{2,}/g, '').replace(/(?<!\d),(?!\d)/g, '').replace(/\s{2,}/g, ' ').trim();
    const cleanLen = (text: string) => Array.from(text.replace(/\s/g, '')).length;
    const buildBoundaries = (text: string): number[] => {
        const chars = Array.from(text);
        const boundaries: number[] = [];

        if (typeof Intl !== 'undefined' && typeof (Intl as any).Segmenter === 'function') {
            const segmenter = new (Intl as any).Segmenter('th', { granularity: 'word' });
            let cursor = 0;
            for (const part of segmenter.segment(text)) {
                const segment = String(part.segment || '');
                cursor += Array.from(segment).length;
                if (cursor < chars.length && segment.trim()) {
                    boundaries.push(cursor);
                }
            }
        }

        if (boundaries.length === 0 && /\s/.test(text)) {
            let cursor = 0;
            for (const token of text.split(/(\s+)/)) {
                if (!token) continue;
                cursor += Array.from(token).length;
                if (cursor < chars.length && token.trim()) {
                    boundaries.push(cursor);
                }
            }
        }

        return Array.from(new Set(boundaries)).sort((a, b) => a - b);
    };

    const splitText = (text: string): string[] => {
        const normalized = cleanText(text);
        const chars = Array.from(normalized);
        if (chars.length <= maxChars) return [normalized];

        const boundaries = buildBoundaries(normalized);
        if (boundaries.length === 0) return [normalized];

        const parts: string[] = [];

        let start = 0;
        while (start < chars.length) {
            const remaining = chars.length - start;
            if (remaining <= maxChars) {
                const tail = cleanText(chars.slice(start).join(''));
                if (tail) parts.push(tail);
                break;
            }

            const minSplit = start + 10;
            const maxSplit = start + maxChars;
            const target = start + Math.max(10, Math.min(maxChars, Math.round(remaining / 2)));
            const candidates = boundaries.filter(boundary => boundary >= minSplit && boundary <= maxSplit);
            if (candidates.length === 0) return [normalized];

            const splitAt = candidates.reduce((best, current) =>
                Math.abs(current - target) < Math.abs(best - target) ? current : best,
                candidates[0]);

            const piece = cleanText(chars.slice(start, splitAt).join(''));
            if (!piece) return [normalized];
            parts.push(piece);
            start = splitAt;
        }

        if (parts.length > 1 && cleanLen(parts[parts.length - 1]) < 10) {
            const merged = cleanText(parts[parts.length - 2] + parts[parts.length - 1]);
            if (merged) {
                parts.splice(parts.length - 2, 2, merged);
            }
        }

        return parts.length > 0 ? parts : [normalized];
    };

    const result: { text: string; start: number; end: number }[] = [];
    for (const sub of subtitles) {
        const text = cleanText(sub.text || '');
        if (!text) continue;

        const pieces = splitText(text);
        const totalDuration = Math.max(0, sub.end - sub.start);
        if (pieces.length <= 1 || totalDuration < pieces.length * 0.45) {
            result.push({ text, start: sub.start, end: sub.end });
            continue;
        }

        const totalChars = Math.max(1, pieces.reduce((sum, piece) => sum + Math.max(1, cleanLen(piece)), 0));
        let cursor = sub.start;

        for (let i = 0; i < pieces.length; i++) {
            const pieceChars = Math.max(1, cleanLen(pieces[i]));
            const duration = i === pieces.length - 1
                ? Math.max(0, sub.end - cursor)
                : totalDuration * (pieceChars / totalChars);
            const end = i === pieces.length - 1 ? sub.end : cursor + duration;

            result.push({
                text: pieces[i],
                start: +cursor.toFixed(3),
                end: +Math.max(cursor + 0.2, end).toFixed(3),
            });
            cursor = end;
        }

        if (result.length > 0) {
            result[result.length - 1].end = +sub.end.toFixed(3);
        }
    }

    return result;
}

function _assessSubtitleTimingQuality(
    subtitles: { text: string; start: number; end: number }[],
    audioDuration?: number
): { suspicious: boolean; score: number; reasons: string[] } {
    if (!subtitles || subtitles.length === 0) {
        return { suspicious: true, score: 0, reasons: ['empty_subtitles'] };
    }

    const clean = (s: string) => s.replace(/\s/g, '').replace(/\.+/g, '');
    let totalDuration = 0;
    let microCount = 0;
    let fastReadCount = 0;
    let invalidCount = 0;

    for (const sub of subtitles) {
        const duration = Math.max(0, sub.end - sub.start);
        const charCount = clean(sub.text || '').length;
        totalDuration += duration;

        if (duration <= 0) invalidCount++;
        if (duration < 0.18) microCount++;
        if (charCount >= 8 && (duration < 0.45 || (duration > 0 && charCount / duration > 35))) {
            fastReadCount++;
        }
    }

    const coverage = audioDuration && audioDuration > 0 ? totalDuration / audioDuration : 1;
    const reasons: string[] = [];
    if (invalidCount > 0) reasons.push('invalid_duration');
    if (microCount > 0) reasons.push('micro_subtitles');
    if (fastReadCount / subtitles.length > 0.2) reasons.push('too_fast_to_read');
    if (coverage < 0.35) reasons.push('low_timing_coverage');

    const score = Math.max(
        0,
        Math.round(
            100
            - invalidCount * 30
            - microCount * 15
            - fastReadCount * 8
            - Math.max(0, Math.round((0.45 - coverage) * 100))
        )
    );

    return {
        suspicious: reasons.length > 0,
        score,
        reasons,
    };
}

type SubtitleEntry = { text: string; start: number; end: number };
type ForceAlignWord = { word?: string; text?: string; start: number; end: number };
type ForceAlignResponse = {
    words?: ForceAlignWord[];
    segments?: SubtitleEntry[];
    duration?: number;
};

const FORCE_ALIGN_TIMEOUT_MS = 5 * 60 * 1000;

function _buildAbortSignalWithTimeout(parentSignal: AbortSignal | undefined, timeoutMs: number): { signal: AbortSignal; cleanup: () => void } {
    const controller = new AbortController();
    const timeout = globalThis.setTimeout(
        () => controller.abort(new Error(`Force Alignment timed out after ${Math.round(timeoutMs / 1000)}s`)),
        timeoutMs
    );
    const abortFromParent = () => controller.abort(parentSignal?.reason || new Error('Subtitle generation was cancelled'));
    if (parentSignal) {
        if (parentSignal.aborted) abortFromParent();
        else parentSignal.addEventListener('abort', abortFromParent, { once: true });
    }

    return {
        signal: controller.signal,
        cleanup: () => {
            globalThis.clearTimeout(timeout);
            if (parentSignal) parentSignal.removeEventListener('abort', abortFromParent);
        },
    };
}

export async function forceAlignSubtitles(
    audioBlob: Blob,
    originalScript: string,
    audioDuration?: number,
    debugContext?: { runId?: string; sceneIndex?: number; sceneText?: string },
    abortSignal?: AbortSignal
): Promise<SubtitleEntry[]> {
    const { alignmentServerUrl } = useSettingsStore.getState();
    const baseUrl = alignmentServerUrl.trim().replace(/\/+$/, '');
    if (!baseUrl) throw new Error('Alignment Server URL is empty');

    const formData = new FormData();
    formData.append('audio', audioBlob, 'scene.wav');
    formData.append('script', originalScript);
    formData.append('language', 'th');

    const { signal, cleanup } = _buildAbortSignalWithTimeout(abortSignal, FORCE_ALIGN_TIMEOUT_MS);
    try {
        const res = await fetch(`${baseUrl}/api/align`, {
            method: 'POST',
            body: formData,
            signal,
        });

        if (!res.ok) {
            const errText = await res.text().catch(() => '');
            throw new Error(`Alignment API Error ${res.status}: ${errText.substring(0, 200)}`);
        }

        const data = await res.json() as ForceAlignResponse;
        const serverDuration = typeof data.duration === 'number' ? data.duration : audioDuration;
        let subtitles = Array.isArray(data.segments) && data.segments.length > 0
            ? data.segments
            : alignScriptWithWords(
                originalScript,
                (data.words || []).map(w => ({
                    word: w.word || w.text || '',
                    start: Number(w.start),
                    end: Number(w.end),
                })),
                serverDuration
            );

        subtitles = _splitLongSubtitleEntries(
            subtitles
                .map(sub => ({
                    text: String(sub.text || '').replace(/\.{2,}/g, '').replace(/(?<!\d),(?!\d)/g, '').replace(/\s{2,}/g, ' ').trim(),
                    start: Number(sub.start),
                    end: Number(sub.end),
                }))
                .filter(sub => sub.text && Number.isFinite(sub.start) && Number.isFinite(sub.end) && sub.end > sub.start)
        );

        const quality = _assessSubtitleTimingQuality(subtitles, serverDuration);
        _pushSubtitleDebug('force_align_generation', {
            runId: debugContext?.runId || null,
            sceneIndex: debugContext?.sceneIndex ?? null,
            audioDuration: serverDuration ?? null,
            scriptPreview: originalScript.slice(0, 160),
            wordCount: data.words?.length || 0,
            segmentCount: data.segments?.length || 0,
            score: quality.score,
            suspicious: quality.suspicious,
            reasons: quality.reasons,
        });

        if (subtitles.length === 0) throw new Error('Alignment server returned no usable subtitles');
        return subtitles;
    } catch (error) {
        if (signal.aborted) {
            const reason = signal.reason;
            if (reason instanceof Error) throw reason;
            throw new Error(typeof reason === 'string' ? reason : 'Force Alignment request was aborted');
        }
        throw error;
    } finally {
        cleanup();
    }
}

export async function generateSubtitlesWithFallback(
    originalScript: string,
    whisperSegments: any[],
    audioDuration?: number,
    debugContext?: { runId?: string; sceneIndex?: number; sceneText?: string },
    abortSignal?: AbortSignal
): Promise<{ text: string; start: number; end: number }[]> {
    const candidates: {
        name: string;
        subtitles: { text: string; start: number; end: number }[];
        score: number;
        suspicious: boolean;
        reasons: string[];
    }[] = [];

    const finish = (selectedName: string, subtitles: { text: string; start: number; end: number }[]) => {
        _pushSubtitleDebug('subtitle_generation', {
            runId: debugContext?.runId || null,
            sceneIndex: debugContext?.sceneIndex ?? null,
            audioDuration: audioDuration ?? null,
            scriptPreview: originalScript.slice(0, 160),
            whisperSegments: _subtitleDebugSnapshotSegments(whisperSegments),
            whisperWordCount: whisperWords.length,
            candidates: candidates.map(candidate => ({
                name: candidate.name,
                score: candidate.score,
                suspicious: candidate.suspicious,
                reasons: candidate.reasons,
                subtitles: candidate.subtitles.map((sub, index) => ({
                    index,
                    text: sub.text,
                    start: +sub.start.toFixed(3),
                    end: +sub.end.toFixed(3),
                })),
            })),
            selectedName,
        });
        return subtitles;
    };

    const whisperWords = _extractWhisperWords(whisperSegments);
    const settings = useSettingsStore.getState();
    const llmAvailable =
        (settings.aiProvider === 'kie' && !!settings.kieApiKey)
        || (settings.aiProvider === 'wavespeed' && !!settings.wavespeedLlmApiKey);

    const pushCandidate = (name: string, subtitles: { text: string; start: number; end: number }[]) => {
        const processed = _splitLongSubtitleEntries(subtitles);
        const report = _assessSubtitleTimingQuality(processed, audioDuration);
        candidates.push({
            name,
            subtitles: processed,
            score: report.score,
            suspicious: report.suspicious,
            reasons: report.reasons,
        });
        console.log(`[Subtitle] ${name} quality score=${report.score}`, report.reasons);
        return report;
    };

    if (llmAvailable) {
        try {
            const refined = await refineSubtitles(originalScript, whisperSegments, audioDuration, abortSignal);
            pushCandidate('llm_refine', refined);
            if (candidates[candidates.length - 1]?.subtitles?.length > 0) {
                return finish('llm_refine', candidates[candidates.length - 1].subtitles);
            }
            console.warn('[Subtitle] LLM refine returned no usable subtitles, falling back to deterministic alignment');
        } catch (error) {
            console.warn('[Subtitle] LLM refine primary failed, falling back to deterministic alignment:', error);
        }
    }

    const proportional = alignSegmentProportional(originalScript, whisperSegments, audioDuration);
    const proportionalReport = pushCandidate('segment_proportional', proportional);
    if (!proportionalReport.suspicious) return finish('segment_proportional', candidates[candidates.length - 1].subtitles);

    const charAligned = alignScriptWithWords(
        originalScript,
        whisperWords.length > 0 ? whisperWords : whisperSegments,
        audioDuration
    );
    const charReport = pushCandidate('char_aligned', charAligned);
    if (!charReport.suspicious) return finish('char_aligned', candidates[candidates.length - 1].subtitles);

    candidates.sort((a, b) => b.score - a.score);
    console.warn('[Subtitle] Using best available fallback:', candidates[0]?.name, candidates[0]?.reasons || []);
    return finish(candidates[0]?.name || 'none', candidates[0]?.subtitles || []);
}

/**
 * Legacy Gemini-based subtitle refinement (kept as fallback).
 */
export async function refineSubtitles(originalScript: string, whisperSegments: any[], audioDuration?: number, abortSignal?: AbortSignal): Promise<any[]> {
    const settings = useSettingsStore.getState();
    const { aiProvider, geminiApiKey, kieApiKey, wavespeedLlmApiKey } = settings;

    const cleanScript = originalScript.replace(/(?<!\n)\n(?!\n)/g, ' ');

    const prompt = `You are a precise Thai subtitle timing tool. Align the ground-truth Thai script with Whisper word-level timestamps.

Ground-Truth Script (use EXACTLY these words, do not change, add, or remove any text):
"${cleanScript}"

Audio Duration: ${audioDuration ? audioDuration.toFixed(2) : 'unknown'} seconds

Whisper Timing Reference (each entry shows when speech occurs):
${JSON.stringify(whisperSegments.map(s => ({ start: +s.start.toFixed(2), end: +s.end.toFixed(2), text: s.text })))}

STRICT Rules:
1. Split the Ground-Truth Script into MEDIUM-LONG phrases (20-50 Thai characters per phrase, max 50). Use ONLY the exact original words — do NOT use Whisper text.
2. NEVER split numbers. Keep numbers (like 10000 or 10,000) entirely within a single phrase.
3. Each phrase's "start" MUST equal the previous phrase's "end" (NO gaps).
4. Timestamps must be strictly increasing.
5. The first phrase starts at the earliest Whisper start time.
6. The last phrase's "end" must equal ${audioDuration ? audioDuration.toFixed(2) : 'the audio duration'}.
7. CRITICAL: Match each phrase to the Whisper timing entry whose TEXT content best matches that phrase. Thai text in Script and Whisper may differ slightly — match by meaning/position.
8. Subtitle must appear EXACTLY when speech begins — perfectly synchronized, not delayed.
9. Return ONLY a valid JSON array: [{"text":"...","start":0.00,"end":1.50}, ...]
10. Do NOT add any markdown, explanation, or extra text — ONLY the JSON array.`;

    let rawJsonText: string | undefined;

    // ใช้ตาม provider ที่ user เลือกใน Settings
    if (aiProvider === 'kie') {
        if (!kieApiKey) throw new Error('กรุณาใส่ Kie API Key ใน Settings');
        console.log('[Subtitle] Calling Kie Gemini...');
        const res = await fetch('/api/ai/kie-gemini', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${kieApiKey}` },
            body: JSON.stringify({ stream: false, contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.1 } }),
            signal: abortSignal
        });
        if (!res.ok) throw new Error(`KIE ${res.status}: ${(await res.text()).substring(0, 200)}`);
        const data = await res.json();
        const parts = data.candidates?.[0]?.content?.parts;
        if (Array.isArray(parts)) rawJsonText = parts.filter((p: any) => p.text).map((p: any) => p.text).join('').trim();
    } else if (aiProvider === 'wavespeed') {
        if (!wavespeedLlmApiKey) throw new Error('กรุณาใส่ WaveSpeed API Key ใน Settings');
        console.log('[Subtitle] Calling WaveSpeed Gemini...');
        const res = await fetch('/api/ai/wavespeed', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wavespeedLlmApiKey}` },
            body: JSON.stringify({ model: 'google/gemini-3-flash-preview', messages: [{ role: 'user', content: prompt }], max_tokens: 65536, response_format: { type: 'json_object' } }),
            signal: abortSignal
        });
        if (!res.ok) throw new Error(`WaveSpeed ${res.status}: ${(await res.text()).substring(0, 200)}`);
        const data = await res.json();
        if (data.error) throw new Error(`WaveSpeed: ${JSON.stringify(data.error).substring(0, 200)}`);
        rawJsonText = data.choices?.[0]?.message?.content?.trim();
    } else {
        throw new Error(`Provider "${aiProvider}" ไม่รองรับสำหรับ subtitle — กรุณาเลือก Kie หรือ WaveSpeed`);
    }

    if (!rawJsonText) throw new Error("No response from AI provider");
    let subtitles: { text: string; start: number; end: number }[];
    try { subtitles = JSON.parse(rawJsonText); } catch { throw new Error("Failed to parse JSON: " + rawJsonText.substring(0, 200)); }
    if (!Array.isArray(subtitles) || subtitles.length === 0) return subtitles;

    subtitles.sort((a, b) => a.start - b.start);

    // Clean "...", commas and dots from subtitle text (but preserve commas in numbers)
    for (const sub of subtitles) {
        sub.text = sub.text.replace(/\.{2,}/g, '').replace(/(?<!\d),(?!\d)/g, '').replace(/\s{2,}/g, ' ').trim();
    }
    // Remove empty subtitles
    subtitles = subtitles.filter(s => s.text.length > 0);

    // Flat Pre-roll offset: 0.4s (คงที่เท่ากันทั้งคลิปตามที่คุณต้องการ)
    const PRE_ROLL = 0.4;
    for (let i = 0; i < subtitles.length; i++) {
        subtitles[i].start = Math.max(0, subtitles[i].start - PRE_ROLL);
        subtitles[i].end = Math.max(subtitles[i].start + 0.3, subtitles[i].end - PRE_ROLL);
    }

    for (let i = 0; i < subtitles.length; i++) {
        if (subtitles[i].end <= subtitles[i].start) subtitles[i].end = subtitles[i].start + 0.5;
        if (i > 0) {
            if (subtitles[i].start < subtitles[i - 1].end) { subtitles[i].start = subtitles[i - 1].end; if (subtitles[i].end <= subtitles[i].start) subtitles[i].end = subtitles[i].start + 0.3; }
            if (subtitles[i].start > subtitles[i - 1].end + 0.05) subtitles[i - 1].end = subtitles[i].start;
        }
    }
    if (audioDuration && subtitles.length > 0) { const last = subtitles[subtitles.length - 1]; if (last.end < audioDuration) last.end = audioDuration; }
    return subtitles;
}

// ── Fashion Image Generation ──────────────────────────────────────────────

/**
 * Main dispatcher: route to correct provider for fashion image generation with ref images.
 * Returns image URL or data URL.
 */
export async function generateFashionImage(input: FashionGenerationInput): Promise<string> {
    const size = input.imageSize || 'hd';
    switch (input.provider) {
        case 'google':
            return callGoogleFashionImage(input.prompt, input.apiKey, input.refImages, size);
        case 'kie':
            return callKieFashionImage(input.prompt, input.apiKey, input.refImages, size);
        case 'wavespeed':
            return callWavespeedFashionImage(input.prompt, input.apiKey, input.refImages, size);
        default:
            throw new Error('Unsupported fashion image provider');
    }
}

/**
 * Google Gemini image generation with reference images (multipart inline data).
 */
async function callGoogleFashionImage(
    prompt: string,
    apiKey: string,
    refImages: FashionRefImage[],
    imageSize: ImageSizePreset = 'hd',
): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Gemini API Key ใน Settings');

    // Map our preset to Gemini imageSize values
    const geminiSize = imageSize === '1k' ? '2K' : '1K';

    // Interleave text labels before each image so Gemini can identify REF1 vs REF2
    const labeledImageParts: object[] = [];
    const refLabels = [
        '[Reference Image 1 — PRODUCT / CLOTHING to wear]:',
        '[Reference Image 2 — MODEL / PERSON identity to preserve]:',
    ];
    refImages.forEach((img, i) => {
        labeledImageParts.push({ text: refLabels[i] ?? `[Reference Image ${i + 1}]:` });
        labeledImageParts.push({ inlineData: { data: img.base64, mimeType: img.mimeType } });
    });

    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image-preview:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        ...labeledImageParts,
                        { text: prompt },
                    ]
                }],
                generationConfig: {
                    responseModalities: ['IMAGE', 'TEXT'],
                    imageConfig: {
                        aspectRatio: '9:16',
                        imageSize: geminiSize,
                    },
                },
            }),
        }
    );
    if (!res.ok) {
        const err = await res.text();
        throw new Error(`Google Fashion Image Error ${res.status}: ${err.substring(0, 200)}`);
    }
    const data = await res.json();
    const part = data.candidates?.[0]?.content?.parts?.find(
        (p: { inlineData?: unknown }) => p.inlineData
    ) as { inlineData: { mimeType: string; data: string } } | undefined;
    if (!part) throw new Error('ไม่ได้รับภาพจาก Google AI — ลองเปลี่ยน provider หรือตรวจสอบ API Key');
    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
}

/**
 * Kie.ai nano-banana-2 with reference images (base64 reference_image_list).
 */
async function callKieFashionImage(
    prompt: string,
    apiKey: string,
    refImages: FashionRefImage[],
    imageSize: ImageSizePreset = 'hd',
): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Kie.ai API Key ใน Settings');

    const sizeOption = FASHION_IMAGE_SIZES.find(s => s.id === imageSize);
    const kieResolution = sizeOption?.kieSize || '1k';

    const referenceImageList = refImages.map(img => ({
        data: img.base64,
        mime_type: img.mimeType,
    }));

    const res = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
            model: 'nano-banana-2',
            input: {
                prompt,
                aspect_ratio: '9:16',
                resolution: kieResolution,
                output_format: 'png',
                reference_image_list: referenceImageList,
            },
        }),
    });
    if (!res.ok) {
        const err = await res.text();
        throw new Error(`Kie Fashion Image Error ${res.status}: ${err.substring(0, 200)}`);
    }
    const data = await res.json();
    const taskId = data.data?.taskId || data.data?.id;
    if (!taskId) throw new Error('ไม่ได้รับ Task ID จาก Kie.ai');

    // Poll until done
    for (let i = 0; i < 40; i++) {
        await new Promise(r => setTimeout(r, 3000));
        const poll = await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${taskId}`, {
            headers: { Authorization: `Bearer ${apiKey}` },
        });
        const pData = await poll.json();
        const status = (pData.data?.state || '').toUpperCase();

        if (status === 'SUCCESS') {
            let url: string | null = null;
            if (pData.data?.resultUrls?.[0]) url = pData.data.resultUrls[0];
            else if (pData.data?.imageUrl) url = pData.data.imageUrl;
            else if (pData.data?.resultJson) {
                try {
                    const rj = typeof pData.data.resultJson === 'string'
                        ? JSON.parse(pData.data.resultJson) : pData.data.resultJson;
                    if (rj?.resultUrls?.[0]) url = rj.resultUrls[0];
                } catch { /* silent */ }
            }
            if (url) return url;
            throw new Error('Kie.ai SUCCESS แต่ไม่พบ URL รูปภาพ');
        }
        if (status === 'FAILED' || status === 'ERROR') {
            throw new Error(pData.data?.failMsg || 'Kie.ai fashion image failed');
        }
    }
    throw new Error('Kie.ai: หมดเวลาสร้างภาพ Fashion (timeout 2 นาที)');
}

/**
 * WaveSpeed nano-banana-2 with reference images.
 * NOTE: WaveSpeed reference image format is assumed based on docs — may need adjustment.
 */
async function callWavespeedFashionImage(
    prompt: string,
    apiKey: string,
    refImages: FashionRefImage[],
    imageSize: ImageSizePreset = 'hd',
): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ WaveSpeed API Key ใน Settings');

    const sizeOption = FASHION_IMAGE_SIZES.find(s => s.id === imageSize);
    const wavespeedSize = sizeOption?.wavespeedSize || '720*1280';

    // Build reference_images array from base64 data URIs
    const referenceImages = refImages.map(img => ({
        image_data: `data:${img.mimeType};base64,${img.base64}`,
        weight: 1.0,
    }));

    const submitRes = await fetch('https://api.wavespeed.ai/api/v3/wavespeed-ai/nano-banana-2', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            prompt,
            size: wavespeedSize,
            seed: -1,
            reference_images: referenceImages,
        }),
    });
    if (!submitRes.ok) {
        const errText = await submitRes.text();
        throw new Error(`WaveSpeed Fashion Error ${submitRes.status}: ${errText.substring(0, 200)}`);
    }
    const submitData = await submitRes.json();
    const predictionId = submitData?.data?.id || submitData?.id;
    if (!predictionId) throw new Error('WaveSpeed Fashion: ไม่ได้รับ prediction ID');

    // Poll until done
    for (let i = 0; i < 60; i++) {
        await new Promise(r => setTimeout(r, 2000));
        const pollRes = await fetch(
            `https://api.wavespeed.ai/api/v3/predictions/${predictionId}/result`,
            { headers: { 'Authorization': `Bearer ${apiKey}` } }
        );
        if (!pollRes.ok) continue;
        const pollData = await pollRes.json();
        const status = (pollData?.data?.status || pollData?.status || '').toLowerCase();

        if (status === 'completed' || status === 'succeeded') {
            const outputs = pollData?.data?.outputs || pollData?.outputs;
            const url = Array.isArray(outputs) ? outputs[0] : (typeof outputs === 'string' ? outputs : null);
            if (url) return url;
            throw new Error('WaveSpeed Fashion: task สำเร็จแต่ไม่พบ URL รูปภาพ');
        }
        if (status === 'failed' || status === 'error') {
            const errMsg = pollData?.data?.error || pollData?.error || 'WaveSpeed fashion task failed';
            throw new Error(`WaveSpeed Fashion: ${errMsg}`);
        }
    }
    throw new Error('WaveSpeed Fashion: หมดเวลาสร้างภาพ (timeout 2 นาที)');
}

// ── Fashion Image-to-Video ────────────────────────────────────────────────

/**
 * Helper: Upload a data URL image to Kie.ai File Upload API to get a public URL.
 * Uses the dedicated base64 file upload endpoint — files are retained for 3 days.
 */
async function uploadDataUrlViaKie(dataUrl: string, apiKey: string): Promise<string> {
    const res = await fetch('https://kieai.redpandaai.co/api/file-base64-upload', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            base64Data: dataUrl,              // supports full data URL format
            uploadPath: 'images/fashion-video', // storage path
        }),
    });

    if (!res.ok) {
        const err = await res.text();
        throw new Error(`อัปโหลดรูปไม่สำเร็จ (${res.status}): ${err.substring(0, 200)}`);
    }

    const data = await res.json();
    const downloadUrl = data.data?.downloadUrl || data.data?.url || data.downloadUrl;
    if (!downloadUrl) {
        throw new Error(`อัปโหลดสำเร็จแต่ไม่พบ URL — Response: ${JSON.stringify(data).substring(0, 300)}`);
    }
    return downloadUrl;
}


/**
 * Main dispatcher for image-to-video generation.
 * Kie.ai: Kling v1.6 (720p, 6s, 9:16)
 * WaveSpeed: Wan 2.1 i2v (720p)
 */
export async function callFashionVideo(input: FashionVideoInput): Promise<string> {
    switch (input.provider) {
        case 'kie':
            return callKieFashionVideo(input);
        case 'wavespeed':
            return callWavespeedFashionVideo(input);
        default:
            throw new Error('Unsupported video provider');
    }
}

/**
 * Kie.ai Image-to-Video using Grok Imagine (720p, 6s, 9:16)
 */
async function callKieFashionVideo(input: FashionVideoInput): Promise<string> {
    const { imageUrl, videoPrompt, apiKey, duration = 6 } = input;
    if (!apiKey) throw new Error('กรุณาใส่ Kie.ai API Key ใน Settings');

    // If the image is a data URL (from Google Gemini), we need to upload it first
    let publicImageUrl = imageUrl;
    if (!imageUrl.startsWith('http')) {
        publicImageUrl = await uploadDataUrlViaKie(imageUrl, apiKey);
    }

    const res = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
            model: 'grok-imagine/image-to-video',
            input: {
                image_urls: [publicImageUrl],
                prompt: videoPrompt,
                resolution: '720p',
                duration: String(duration),
                aspect_ratio: '9:16',
            },
        }),
    });

    if (!res.ok) {
        const err = await res.text();
        throw new Error(`Kie Grok Video Error ${res.status}: ${err.substring(0, 200)}`);
    }
    const data = await res.json();
    const taskId = data.data?.taskId || data.data?.id;
    if (!taskId) throw new Error('ไม่ได้รับ Task ID จาก Kie.ai Grok Video');

    // Poll until done (90 × 5s = 7.5 min max)
    for (let i = 0; i < 90; i++) {
        await new Promise(r => setTimeout(r, 5000));
        const poll = await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${taskId}`, {
            headers: { Authorization: `Bearer ${apiKey}` },
        });
        if (!poll.ok) continue;
        const pData = await poll.json();
        const status = (pData.data?.state || '').toUpperCase();

        if (status === 'SUCCESS') {
            let url: string | null = null;
            if (pData.data?.resultUrls?.[0]) url = pData.data.resultUrls[0];
            else if (pData.data?.videoUrl) url = pData.data.videoUrl;
            else if (pData.data?.resultJson) {
                try {
                    const rj = typeof pData.data.resultJson === 'string'
                        ? JSON.parse(pData.data.resultJson) : pData.data.resultJson;
                    if (rj?.resultUrls?.[0]) url = rj.resultUrls[0];
                } catch { /* silent */ }
            }
            if (url) return url;
            throw new Error('Kie.ai Grok Video: SUCCESS แต่ไม่พบ URL วิดีโอ');
        }
        if (status === 'FAILED' || status === 'ERROR') {
            throw new Error(pData.data?.failMsg || 'Kie.ai Grok video generation failed');
        }
    }
    throw new Error('Kie.ai Grok Video: หมดเวลา (timeout 7.5 นาที)');
}

/**
 * WaveSpeed Grok Imagine Image-to-Video (720p)
 */
async function callWavespeedFashionVideo(input: FashionVideoInput): Promise<string> {
    const { imageUrl, videoPrompt, apiKey, duration = 6 } = input;
    if (!apiKey) throw new Error('กรุณาใส่ WaveSpeed API Key ใน Settings');

    // WaveSpeed Grok video only allows duration 6 or 10
    const validDuration = (duration === 6 || duration === 10) ? duration : 6;

    const submitRes = await fetch('https://api.wavespeed.ai/api/v3/x-ai/grok-imagine-video/image-to-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
            prompt: videoPrompt,
            image: imageUrl,
            duration: validDuration,
            resolution: '720p',
            aspect_ratio: '9:16',
            enable_safety_checker: false,
        }),
    });
    if (!submitRes.ok) {
        const errText = await submitRes.text();
        throw new Error(`WaveSpeed Video Error ${submitRes.status}: ${errText.substring(0, 300)}`);
    }
    const submitData = await submitRes.json();
    const predictionId = submitData?.data?.id || submitData?.id;
    if (!predictionId) throw new Error('WaveSpeed Grok Video: ไม่ได้รับ prediction ID');

    // Poll until done (90 × 5s = 7.5 min max)
    for (let i = 0; i < 90; i++) {
        await new Promise(r => setTimeout(r, 5000));
        const pollRes = await fetch(
            `https://api.wavespeed.ai/api/v2/predictions/${predictionId}/result`,
            { headers: { 'Authorization': `Bearer ${apiKey}` } }
        );
        if (!pollRes.ok) continue;
        const pollData = await pollRes.json();
        const status = (pollData?.data?.status || pollData?.status || '').toLowerCase();

        if (status === 'completed' || status === 'succeeded') {
            const outputs = pollData?.data?.outputs || pollData?.outputs;
            const url = Array.isArray(outputs) ? outputs[0] : (typeof outputs === 'string' ? outputs : null);
            if (url) return url;
            throw new Error('WaveSpeed Grok Video: สำเร็จแต่ไม่พบ URL วิดีโอ');
        }
        if (status === 'failed' || status === 'error') {
            throw new Error(`WaveSpeed Grok Video: ${pollData?.data?.error || 'generation failed'}`);
        }
    }
    throw new Error('WaveSpeed Grok Video: หมดเวลา (timeout 7.5 นาที)');
}
