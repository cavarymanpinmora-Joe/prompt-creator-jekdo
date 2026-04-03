"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Scroll, Loader2, ArrowLeft, ArrowRight, PenLine } from "lucide-react";
import { useStudioStore, useSettingsStore, usePersonaStore, SceneChunk, VisualCue } from "@/lib/store";
import { callAI } from "@/lib/api";
import LoadingOverlay from "@/components/LoadingOverlay";

// Parse script into scene chunks by [ON-SCREEN TEXT] markers
function parseScript(text: string): SceneChunk[] {
    const chunks: SceneChunk[] = [];

    // Split by ON-SCREEN TEXT marker (handling variations)
    const blocks = text.split(/\[?ON-SCREEN TEXT\]?:?/i);

    for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i].trim();
        if (!block) continue;

        let cue = "";
        let rawBody = "";

        // If it's the very first block and the original text didn't start with the marker...
        // This captures the "Hook" or "Intro" text that comes before the first explicit marker
        if (i === 0 && !/^[\s]*\[?ON-SCREEN TEXT\]?:?/i.test(text)) {
            cue = "Intro / Hook";
            rawBody = block;
        } else {
            // It's a normal block that came after a marker
            const lines = block.split(/\n/);
            cue = lines[0].trim();
            // Clean up trailing brackets if they leaked into the cue e.g "1. Intro]"
            cue = cue.replace(/\]$/, '').trim();
            rawBody = lines.slice(1).join("\n").trim();
        }

        // 🔹 Extract B-Rolls
        const visualCues: VisualCue[] = [];
        const brollRegex = /\[B-ROLL:\s*(.*?)\]/gi;
        let brollMatch;
        while ((brollMatch = brollRegex.exec(rawBody)) !== null) {
            // Find text AFTER the B-ROLL tag for triggering (more reliable for subtitle matching)
            const afterTag = rawBody.substring(brollMatch.index + brollMatch[0].length);
            // Clean up leading whitespace/punctuation and take first 40 chars
            const cleanAfter = afterTag.replace(/^[\s.,!?;:"'\[\]()\n]+/, '');
            const triggerText = cleanAfter.substring(0, 40).trim();

            visualCues.push({
                prompt: brollMatch[1].trim(),
                triggerText: triggerText
            });
        }

        // 🔹 Strip B-Roll tags from the text for TTS
        const cleanText = rawBody.replace(/\[B-ROLL:.*?\]/gi, "").replace(/\n\s*\n/g, "\n").trim();

        if (cue || cleanText) {
            chunks.push({
                cue,
                text: cleanText,
                visualCues: visualCues
            });
        }
    }

    if (chunks.length === 0 && text.trim()) {
        chunks.push({
            cue: "Full Script",
            text: text.trim().replace(/\[B-ROLL:.*?\]/gi, ""),
            visualCues: []
        });
    }

    return chunks;
}

const HOOK_STYLES: Record<string, { label: string; description: string }> = {
    pain:       { label: "A — สายขยี้ (Pain)",              description: "สายขยี้/Pain — เปิด Hook ด้วย Pain Point และความกลัวโดยตรง ดึงความเจ็บปวดออกมาให้รู้สึกทันที" },
    curiosity:  { label: "B — สายความลับ (Curiosity Gap)",  description: "สายความลับ/Curiosity Gap — เปิด Hook ด้วยสิ่งที่คนทั่วไปไม่รู้ หรือความลับที่ถูกซ่อน สร้างความอยากรู้ก่อนเปิดเผย" },
    number:     { label: "C — สายตัวเลข (Number Hook)",     description: "สายตัวเลข/Number Hook — เปิด Hook ด้วยการ preview จำนวนข้อหรือเหตุผลชัดเจน เพื่อดึงความคาดหวัง" },
    contrarian: { label: "D — สายท้าทาย (Contrarian)",     description: "สายท้าทาย/Contrarian — เปิด Hook ด้วยการโต้แย้งความเชื่อเดิม ท้าทายสิ่งที่คนกำลังทำอยู่" },
    outcome:    { label: "E — สายผลลัพธ์ (Outcome Promise)", description: "สายผลลัพธ์/Outcome Promise — เปิด Hook ด้วยการสัญญา Transformation ชัดเจน บอกว่าชีวิตเปลี่ยนอย่างไรและเร็วแค่ไหน" },
    fomo:       { label: "F — สาย FOMO",                    description: "สาย FOMO — เปิด Hook ด้วยความรู้สึกว่าสิ่งนี้กำลังเกิดขึ้นตอนนี้แล้ว คนอื่นรู้แล้วแต่คุณยังไม่รู้" },
};

// ── Fixed Technical Rules (injected at runtime — never needs to be AI-generated) ──────────
// แก้กฎได้ที่นี่ที่เดียว ไม่ต้อง regenerate persona
const HARDCODED_SCRIPT_RULES = `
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
เพื่อสร้างภาพประกอบ (B-Roll) ระหว่างการเล่าเรื่อง ให้วิเคราะห์หาคำสำคัญหรือจังหวะขยี้อารมณ์ในสคริปต์ แล้วใส่ Tag คำสั่งสร้างภาพไว้ "กลางหรือท้ายย่อหน้า ที่เนื้อหาตรงกับภาพที่ต้องการ" ในรูปแบบ:
[B-ROLL: (English Image Prompt), (Mandatory Channel Mood Tags)]
กฎ B-Roll (ห้ามฝ่าฝืนเด็ดขาด):
1. ห้ามวาง [B-ROLL:] ไว้ต้นย่อหน้าหรือบรรทัดแรกของแต่ละท่อนเด็ดขาด ให้วางไว้ช่วงกลางหรือปลายเนื้อหาเท่านั้น
2. ห้ามวาง [B-ROLL:] เป็นบรรทัดสุดท้ายของท่อนเด็ดขาด ต้องมีข้อความบทพูดต่อท้ายหลัง Tag เสมออย่างน้อย 1 ประโยค
3. บังคับแทรก [B-ROLL: ...] อย่างน้อย 1-2 ครั้งในแต่ละข้อเนื้อหาหลัก ห้ามใส่ถี่เกินไปเพราะ 70% ของเวลาต้องเป็นภาพปกหลัก

[Content Density Rule]
อัตราส่วนเนื้อหาต่อเวลา: 1 นาที = ประมาณ 500 ตัวอักษร
บังคับความยาวขั้นต่ำตาม Requirement (ห้ามเขียนน้อยกว่านี้เด็ดขาด):
- 5-10 นาที = 2,500 - 5,000 ตัวอักษร
- 10-20 นาที = 5,000 - 10,000 ตัวอักษร
- 20-30 นาที = 13,000 - 16,000 ตัวอักษร
(หากเนื้อหาสั้นเกินไป ให้บังคับขยายความโดยเพิ่ม Case Study เชิงลึก, ผลกระทบระยะยาว, หรือแตกประเด็นย่อยในแต่ละข้อให้ละเอียดยิบ)

*กฎสำคัญ (NO WATERED-DOWN CONTENT):
- ห้ามสรุปรวบรัดเด็ดขาด หากผู้ใช้ขอ 20 นาที สคริปต์ต้องยาวทะลุ 12,000 อักษร
- เนื้อหาห้ามเป็นน้ำท่วมทุ่ง ห้ามใช้ภาษาบรรยายสวยหรูแต่กลวง ต้องเข้าประเด็นทันที
- ยิ่งกำหนดเวลาเยอะ ต้องยิ่ง Deep Dive ลงลึกถึงแก่น
- แต่ละข้อต้องมี Metaphor (คำเปรียบเปรย) และยกตัวอย่าง Case Study ขั้นต่ำ 1 เคสเสมอ
- "Transition Bridge": ทุกข้อต้องมีประโยคเชื่อมไปยังข้อถัดไป ห้ามจบข้อแล้วขึ้นข้อใหม่แบบลอยๆ
- "Micro-Hook ต้นข้อ": เปิดแต่ละข้อด้วยประโยคที่สร้างความอยากรู้ก่อน แล้วค่อยอธิบาย
`.trim();

export default function ScriptPage() {
    const router = useRouter();
    const { topicInput, setTopicInput, scriptText, setScriptText, parsedChunks, setParsedChunks, setStep, length, hookStyle, setHookStyle } = useStudioStore();
    const { geminiApiKey, hostGender } = useSettingsStore();
    const { studioPersonas, activeStudioPersona, setActiveStudioPersona } = usePersonaStore();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const personaNames = Object.keys(studioPersonas);
    const currentPersona = studioPersonas[activeStudioPersona];

    async function handleGenerate() {
        if (!topicInput.trim()) return setError("กรุณาระบุหัวข้อ");
        if (!geminiApiKey) return setError("กรุณาใส่ Gemini API Key");
        setError(""); setLoading(true);
        try {
            // Map minutes to character ranges (from main.js legacy)
            const LENGTH_MAP: Record<string, { min: number, max: number, label: string }> = {
                '5-8': { min: 2500, max: 4000, label: '5-8 นาที' },
                '8-10': { min: 4000, max: 5000, label: '8-10 นาที' },
                '16-20': { min: 8000, max: 10000, label: '16-20 นาที' },
                '20-30': { min: 13000, max: 16000, label: '20-30 นาที' }
            };

            let lengthInstruction = "ความยาวที่ต้องการ: ไม่ระบุ";
            if (length && LENGTH_MAP[length]) {
                const len = LENGTH_MAP[length];
                lengthInstruction = `ความยาวรดับที่ต้องการ: ${len.label} (ประมาณ ${len.min.toLocaleString()}-${len.max.toLocaleString()} ตัวอักษร)`;
            }

            // 🔹 Silently filter out any meta-instructions that might confuse the Script Generator
            // These tags force the Auto Persona to copy rules, but if left here, Step 2 AI copies rules instead of writing the script!
            const rawSystemPrompt = currentPersona?.rolePrompt || '';
            const systemPrompt = rawSystemPrompt
                .replace(/\[STRICT VERBATIM RULE.*?ห้ามสรุปความ\]/gi, "")
                .replace(/\*\*\[DO NOT MODIFY THIS FASTENED SECTION.*?\]\*\*/gi, "")
                .replace(/\*\*\[DO NOT SUMMARIZE THIS BLOCK.*?\]\*\*/gi, "");
            const hookStyleInstruction = hookStyle && HOOK_STYLES[hookStyle]
                ? `\n=== กฎ Hook Style (HOOK STYLE RULE — OVERRIDE) ===\n⚠️ บังคับใช้เคร่งครัด:\n- Hook Style ที่เลือก: ${HOOK_STYLES[hookStyle].label}\n- ${HOOK_STYLES[hookStyle].description}\n- บังคับให้ Hook เปิดตัวสคริปต์ด้วย Angle นี้ และรักษาทิศทางของ Angle นี้ตลอดทั้งสคริปต์\n=== จบกฎ Hook Style ===`
                : "";

            const userPrompt = `${topicInput}${hookStyleInstruction}

=== กฎเรื่องความยาว (STRICT LENGTH RULES) ===
${lengthInstruction}
⚠️ กฎสำคัญมาก:
- ความยาวสคริปต์ทั้งหมดต้องอยู่ระหว่าง ${LENGTH_MAP[length]?.min.toLocaleString() || '4,000'}-${LENGTH_MAP[length]?.max.toLocaleString() || '5,000'} ตัวอักษรเท่านั้น
- ห้ามเกิน ${LENGTH_MAP[length]?.max.toLocaleString() || '5,000'} ตัวอักษรโดยเด็ดขาด
- ถ้าเนื้อหายาวเกิน ให้ตัดให้สั้นลง กระชับขึ้น
- นับจำนวนตัวอักษรก่อนส่งผลลัพธ์ ถ้าเกินให้ย่อลงทันที
=== จบกฎเรื่องความยาว ===

สิ่งสำคัญ: ในเนื้อหา ให้ใส่ [ON-SCREEN TEXT: ข้อความ] เพื่อแบ่งท่อนเนื้อหา
(เนื้อหาพากย์ของหัวข้อนั้นๆ รวมกันเป็นก้อนเดียว ห้ามซอยย่อยเป็นฉากเล็กๆ แต่สามารถแทรก [B-ROLL: ...] ไว้ระหว่างบรรทัดได้ตามปกติ)

=== กฎจำกัดความยาวต่อบรรทัด (MAX LINE LENGTH — OVERRIDE) ===
⚠️ กฎนี้มีความสำคัญสูงสุด บังคับใช้เหนือกว่าทุกกฎอื่น:
- บังคับจำกัดความยาวต่อบรรทัดไม่เกิน 50 ตัวอักษร (ไม่นับจุดไข่ปลา)
- หากประโยคยาวเกิน 50 ตัวอักษร บังคับตัดเป็นหลายบรรทัด (กด Enter) ตามจังหวะหายใจธรรมชาติ
- ห้ามใช้ช่องว่าง (Space) แทนการขึ้นบรรทัดใหม่เด็ดขาด ต้องกด Enter เท่านั้น
- 1 บรรทัด = 1 ท่อนสั้นๆ ที่อ่านจบได้ในหายใจเดียว

ตัวอย่างที่ผิด (ห้ามทำเด็ดขาด):
คุณเคยรู้สึกเหมือนเป็นคนโง่ไหม ที่เพิ่งมารู้ตัวทีหลังว่าคำพูดดีๆ ที่คุณมอบให้คนอื่น ถูกเอาไปใช้เป็นอาวุธเพื่อทำร้ายคุณเอง...

ตัวอย่างที่ถูกต้อง (บังคับทำแบบนี้):
คุณเคยรู้สึกเหมือนเป็นคนโง่ไหม...
ที่เพิ่งมารู้ตัวทีหลัง...
ว่าคำพูดดีๆ ที่คุณมอบให้คนอื่น...
ถูกเอาไปใช้เป็นอาวุธเพื่อทำร้ายคุณเอง...

ตัวอย่างที่ผิดอีกแบบ:
และในคลิปนี้ คุณจะได้เรียนรู้วิธีการควบคุมเกมชีวิตและการเงิน ด้วยอาวุธที่ทรงพลังที่สุดที่คนร้อยละเก้าสิบเก้ามองข้าม...

ตัวอย่างที่ถูกต้อง:
และในคลิปนี้...
คุณจะได้เรียนรู้วิธีควบคุมเกมชีวิตและการเงิน...
ด้วยอาวุธที่ทรงพลังที่สุด...
ที่คนร้อยละเก้าสิบเก้ามองข้าม...
=== จบกฎจำกัดความยาวต่อบรรทัด ===

=== กฎเรื่องเพศผู้ดำเนินรายการ (HOST GENDER RULE — OVERRIDE) ===
⚠️ บังคับใช้เคร่งครัด:
- ผู้ดำเนินรายการเป็น${hostGender === 'male' ? 'ผู้ชาย' : 'ผู้หญิง'}
- บังคับใช้คำลงท้ายว่า "${hostGender === 'male' ? 'ครับ / นะครับ' : 'ค่ะ / นะคะ'}" ตลอดทั้งสคริปต์
- ห้ามใช้คำลงท้าย "${hostGender === 'male' ? 'คะ / ค่ะ / นะคะ' : 'ครับ / นะครับ'}" เด็ดขาด
=== จบกฎเรื่องเพศ ===`;

            const prompt = systemPrompt
                ? `${systemPrompt}\n\n---\n\n${HARDCODED_SCRIPT_RULES}\n\n---\n\n${userPrompt}`
                : `${HARDCODED_SCRIPT_RULES}\n\n---\n\n${userPrompt}`;

            const result = await callAI(prompt);
            setScriptText(result);
            const chunks = parseScript(result);
            setParsedChunks(chunks);
        } catch (e: unknown) {
            setError(`เกิดข้อผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setLoading(false);
        }
    }

    function goNext() {
        if (!scriptText) return;
        const newChunks = parseScript(scriptText);
        // Preserve existing chunks if text is exactly the same to prevent losing audio/image state
        const updatedChunks = newChunks.map((newChunk, i) => {
            const oldChunk = parsedChunks[i];
            if (oldChunk && oldChunk.text === newChunk.text && oldChunk.cue === newChunk.cue) {
                return oldChunk;
            }
            return newChunk;
        });
        setParsedChunks(updatedChunks);
        setStep(3);
        router.push("/studio/voice");
    }

    return (
        <div className="step-panel space-y-6 pt-4">
            <div className="glass-card p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Scroll className="text-violet-400" size={20} />
                    กล่อง 2: AI สร้างบท (Script Engine)
                </h2>

                <div className="space-y-4">
                    {/* Persona selector */}
                    <div>
                        <label className="block text-sm text-slate-400 mb-2">
                            บทบาทที่เลือก (Studio Persona)
                            <span className="ml-2 text-xs text-slate-500">— จัดการบทบาทได้ในไอคอนด้านบนของ Step 1</span>
                        </label>
                        <select
                            value={activeStudioPersona}
                            onChange={(e) => setActiveStudioPersona(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-400"
                        >
                            <option value="">— ใช้ Default Script Writer —</option>
                            {personaNames.map((name) => (
                                <option key={name} value={name} className="bg-gray-900">{name}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm text-slate-400 mb-2">หัวข้อที่เลือก</label>
                        <textarea
                            rows={2}
                            value={topicInput}
                            onChange={(e) => setTopicInput(e.target.value)}
                            placeholder="หัวข้อจะถูกใส่อัตโนมัติจาก Step 1 หรือพิมพ์เองได้เลย..."
                        />
                    </div>

                    <div>
                        <label className="block text-sm text-slate-400 mb-1">Hook Style</label>
                        <p className="text-xs text-slate-500 mb-2">เลือก Angle เพื่อกำหนดทิศทาง Hook ของสคริปต์ (ถ้าไม่เลือก AI จะตัดสินใจเอง)</p>
                        <select
                            value={hookStyle}
                            onChange={(e) => setHookStyle(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-400"
                        >
                            <option value="">— ไม่ระบุ (ให้ AI เลือกเอง) —</option>
                            {Object.entries(HOOK_STYLES).map(([key, val]) => (
                                <option key={key} value={key} className="bg-gray-900">{val.label}</option>
                            ))}
                        </select>
                        {hookStyle && (
                            <p className="mt-1.5 text-xs text-violet-400/80">
                                ✦ {HOOK_STYLES[hookStyle]?.description}
                            </p>
                        )}
                    </div>
                </div>

                {error && <p className="mt-3 text-red-400 text-sm">{error}</p>}

                <button
                    onClick={handleGenerate}
                    disabled={loading}
                    className="mt-4 w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-violet-600/80 to-indigo-600/80 hover:from-violet-500/80 hover:to-indigo-500/80 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {loading ? <><Loader2 size={16} className="animate-spin" /> กำลังสร้างบท...</> : <><Scroll size={16} /> สร้างบท</>}
                </button>
            </div>

            {/* Script Output */}
            {scriptText && (
                <div className="glass-card p-6">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold flex items-center gap-2">
                            <PenLine size={16} className="text-violet-400" /> Script Output
                        </h3>
                        <span className="text-xs text-slate-500">{scriptText.length.toLocaleString()} ตัวอักษร</span>
                    </div>
                    <textarea
                        rows={14}
                        value={scriptText}
                        onChange={(e) => setScriptText(e.target.value)}
                        className="font-mono text-xs"
                    />

                    {/* Navigation */}
                    <div className="flex gap-3 mt-4">
                        <button
                            onClick={() => { setStep(1); router.push("/studio"); }}
                            className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400 border border-white/10 hover:bg-white/5 transition-all flex items-center justify-center gap-2"
                        >
                            <ArrowLeft size={14} /> กลับ
                        </button>
                        <button
                            onClick={goNext}
                            className="flex-[2] py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center justify-center gap-2"
                        >
                            ถัดไป: สร้างเสียง <ArrowRight size={14} />
                        </button>
                    </div>
                </div>
            )}

            <LoadingOverlay show={loading} title="📝 กำลังสร้างสคริปต์..." subtitle="AI กำลังเขียนบทตาม Persona ของคุณ อาจใช้เวลา 30-60 วินาที" />
        </div>
    );
}
