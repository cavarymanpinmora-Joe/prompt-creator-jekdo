"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Scroll, Loader2, ArrowLeft, ArrowRight, ClipboardPaste, Sparkles, Info, ChevronDown, ChevronUp } from "lucide-react";
import { useStudioStore, useSettingsStore, usePersonaStore, SceneChunk, VisualCue } from "@/lib/store";
import { callAI, getActiveTextAIConfig, HARDCODED_SCRIPT_RULES, cleanScriptOutput, countScriptChars, expandScript, generateLongScriptParts } from "@/lib/api";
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
        const brollRegex = /\[B-ROLL:\s*(.*)\]/gi;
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
        const cleanText = rawBody.replace(/\[B-ROLL:.*\]/gi, "").replace(/\n\s*\n/g, "\n").trim();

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
            text: text.trim().replace(/\[B-ROLL:.*\]/gi, ""),
            visualCues: []
        });
    }

    return chunks;
}

const HOOK_STYLES: Record<string, { label: string; description: string; structure: string }> = {
    pain:       { label: "A — สายขยี้ (Pain)",              description: "สายขยี้/Pain — เปิด Hook ด้วย Pain Point และความกลัวโดยตรง ดึงความเจ็บปวดออกมาให้รู้สึกทันที",    structure: "เน้น Pain Point / ความกลัวโดยตรง" },
    curiosity:  { label: "B — สายความลับ (Curiosity Gap)",  description: "สายความลับ/Curiosity Gap — เปิด Hook ด้วยสิ่งที่คนทั่วไปไม่รู้ หรือความลับที่ถูกซ่อน สร้างความอยากรู้ก่อนเปิดเผย",   structure: "สิ่งที่คนทั่วไปไม่รู้ / ซ่อนอยู่" },
    number:     { label: "C — สายตัวเลข (Number Hook)",     description: "สายตัวเลข/Number Hook — เปิด Hook ด้วยการ preview จำนวนข้อหรือเหตุผลชัดเจน เพื่อดึงความคาดหวัง",  structure: "ตัวเลขนำหน้า = proven CTR สูง" },
    contrarian: { label: "D — สายท้าทาย (Contrarian)",     description: "สายท้าทาย/Contrarian — เปิด Hook ด้วยการโต้แย้งความเชื่อเดิม ท้าทายสิ่งที่คนกำลังทำอยู่",   structure: "โต้แย้งความเชื่อเดิม" },
    outcome:    { label: "E — สายผลลัพธ์ (Outcome Promise)", description: "สายผลลัพธ์/Outcome Promise — เปิด Hook ด้วยการสัญญา Transformation ชัดเจน บอกว่าชีวิตเปลี่ยนอย่างไรและเร็วแค่ไหน",   structure: "สัญญา transformation ชัดเจน" },
    fomo:       { label: "F — สาย FOMO",                    description: "สาย FOMO — เปิด Hook ด้วยความรู้สึกว่าสิ่งนี้กำลังเกิดขึ้นตอนนี้แล้ว คนอื่นรู้แล้วแต่คุณยังไม่รู้",   structure: "กำลังเกิดขึ้นตอนนี้ / คนอื่นรู้หมดแล้ว" },
};

// HARDCODED_SCRIPT_RULES imported from @/lib/api (shared with studio/page.tsx auto-script)

export default function ScriptPage() {
    const router = useRouter();
    const { topicInput, setTopicInput, scriptText, setScriptText, parsedChunks, setParsedChunks, setStep, length, hookStyle } = useStudioStore();
    const { hostGender } = useSettingsStore();
    const { studioPersonas, activeStudioPersona, setActiveStudioPersona } = usePersonaStore();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [scriptMode, setScriptMode] = useState<'ai' | 'paste'>('ai');
    const [pasteText, setPasteText] = useState("");
    const [showGuide, setShowGuide] = useState(true);

    const personaNames = Object.keys(studioPersonas);
    const currentPersona = studioPersonas[activeStudioPersona];

    async function handleGenerate() {
        if (!topicInput.trim()) return setError("กรุณาระบุหัวข้อ");
        const { apiKey, label } = getActiveTextAIConfig();
        if (!apiKey) return setError(`กรุณาใส่ ${label}`);
        setError(""); setLoading(true);
        try {
            // Map minutes to character ranges (from main.js legacy)
            const LENGTH_MAP: Record<string, { min: number, max: number, label: string }> = {
                '5-8': { min: 4750, max: 7600, label: '5-8 นาที' },
                '8-12': { min: 7600, max: 11400, label: '8-12 นาที' },
                '12-18': { min: 11400, max: 17100, label: '12-18 นาที' },
                '20-25': { min: 19000, max: 23750, label: '20-25 นาที' }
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
                ? `\n\n=== [HOOK STYLE OVERRIDE — USER COMMAND — HIGHEST PRIORITY] ===\n⚠️ User ได้เลือก Hook Style มาอย่างชัดเจน กฎนี้มีความสำคัญสูงกว่า DNA ของช่องและกฎอื่นทั้งหมด:\n- Hook Style ที่บังคับใช้: ${HOOK_STYLES[hookStyle].label}\n- ${HOOK_STYLES[hookStyle].description}\n\n[กฎบังคับสำหรับ Hook Style นี้]\n1. คำเปิดตัวแรกสุดของสคริปต์ (ก่อน [ON-SCREEN TEXT] ใดๆ) ต้องเป็น Angle ของ Hook Style นี้เท่านั้น ห้ามใช้ Angle อื่น\n2. ห้าม DNA ของช่องหรือ Persona Override กฎนี้เด็ดขาด — ถ้า DNA บอกให้เปิดด้วยคำถาม แต่ User เลือก Number Hook ให้ยึด Number Hook ก่อนเสมอ\n3. รักษาทิศทางและพลังงานของ Hook Style นี้ตลอดสคริปต์\n=== จบ HOOK STYLE OVERRIDE ===`
                : "";

            // Priority System:
            // 1. DNA Role (systemPrompt) — บุคลิก, โทนเสียง, กฎเฉพาะช่อง
            // 2. hookStyleInstruction — ถ้า User เลือก ให้ Override DNA ใน Hook เปิดตัวเท่านั้น
            // 3. HARDCODED_SCRIPT_RULES — กฎสคริปต์พื้นฐาน (บรรทัด, B-roll ฯลฯ)
            // 4. userPrompt — หัวข้อ + กฎความยาว + กฎเพศ
            const finalSystemPrompt = systemPrompt
                ? `${systemPrompt}${hookStyleInstruction}`
                : hookStyleInstruction || "";

            const PER_SECTION_DENSITY: Record<string, { minPerSection: number, sections: string }> = {
                '5-8': { minPerSection: 1000, sections: '2-3 ข้อ' },
                '8-12': { minPerSection: 1500, sections: '3-4 ข้อ' },
                '12-18': { minPerSection: 2000, sections: '4-5 ข้อ' },
                '20-25': { minPerSection: 2500, sections: '6-7 ข้อ' },
            };
            const density = PER_SECTION_DENSITY[length];
            const userPrompt = `${topicInput}

=== กฎเรื่องความยาว (STRICT MINIMUM LENGTH — HIGHEST PRIORITY) ===
${lengthInstruction}
🚨 กฎขั้นต่ำสำคัญที่สุด (ห้ามฝ่าฝืน):
- ⛔ ความยาวสคริปต์ขั้นต่ำ: ${LENGTH_MAP[length]?.min.toLocaleString() || '4,000'} ตัวอักษร — ห้ามน้อยกว่านี้เด็ดขาด
- เป้าหมาย: ${LENGTH_MAP[length]?.min.toLocaleString() || '4,000'}-${LENGTH_MAP[length]?.max.toLocaleString() || '5,000'} ตัวอักษร
- ถ้าเขียนเสร็จแล้วนับตัวอักษรได้น้อยกว่า ${LENGTH_MAP[length]?.min.toLocaleString() || '4,000'} ตัว → บังคับขยายเนื้อหาทุกข้อให้ลึกขึ้น เพิ่ม Case Study, ยกตัวอย่างเพิ่ม, Deep Dive รายละเอียดจนถึงขั้นต่ำ
- 📏 Checkpoint สุดท้าย: นับตัวอักษรรวมก่อนส่ง — ถ้าน้อยกว่า ${LENGTH_MAP[length]?.min.toLocaleString() || '4,000'} ให้กลับไปขยายทุกข้อจนผ่านขั้นต่ำ
=== จบกฎเรื่องความยาว ===

=== กฎความยาวต่อข้อเนื้อหา (PER-SECTION DENSITY RULE — OVERRIDE) ===
⚠️ กฎนี้บังคับใช้สูงสุด ไม่มีกฎใดยกเว้นได้:
- คลิปนี้ต้องมี ${density?.sections || '4-5 ข้อ'} เนื้อหาหลัก (ไม่นับ Hook/Intro/Outro)
- ⛔ บังคับความยาวขั้นต่ำต่อ 1 ข้อเนื้อหา: ${density?.minPerSection?.toLocaleString() || '700'} ตัวอักษรขึ้นไปเด็ดขาด
- ✅ Checkpoint ก่อนขึ้น [ON-SCREEN TEXT] ถัดไป: ต้องนับตัวอักษรข้อปัจจุบัน — ถ้าน้อยกว่า ${density?.minPerSection?.toLocaleString() || '700'} ตัว บังคับเพิ่มเนื้อหาก่อนเสมอ
- แต่ละข้อต้องมีครบ: อธิบายแนวคิดหลัก + Metaphor/คำเปรียบเปรย + Case Study จริง + เทคนิคปฏิบัติได้ทันที + ประโยค Transition Bridge
- ถ้าข้อใดยังสั้น: เพิ่ม Sub-point, ยกเคสเพิ่ม, Deep Dive รายละเอียด, หรือเพิ่มมุมมองแย้ง
=== จบกฎความยาวต่อข้อ ===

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

            const prompt = finalSystemPrompt
                ? `${finalSystemPrompt}\n\n---\n\n${HARDCODED_SCRIPT_RULES}\n\n---\n\n${userPrompt}`
                : `${HARDCODED_SCRIPT_RULES}\n\n---\n\n${userPrompt}`;

            let result: string;

            // ── 20-25 นาที: แบ่งสร้าง 2 รอบ (Part 1 + Part 2) แต่ละรอบ ~8,700-10,000 ตัวอักษร ──
            if (length === '20-25') {
                const targetMin = LENGTH_MAP[length]?.min || 17400;
                const sectionMin = density?.minPerSection || 2500;
                const totalSections = 7; // 20-25 min = 6-7 sections, use 7 for split
                const minCharsPerPart = Math.ceil(targetMin / 2);
                result = await generateLongScriptParts(prompt, totalSections, minCharsPerPart, sectionMin);
            } else {
                result = cleanScriptOutput(await callAI(prompt));
            }

            setScriptText(result);
            const chunks = parseScript(result);
            setParsedChunks(chunks);
        } catch (e: unknown) {
            setError(`เกิดข้อผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setLoading(false);
        }
    }

    function handlePasteConfirm() {
        if (!pasteText.trim()) return setError("กรุณาวางบทก่อน");
        setError("");
        const cleaned = pasteText.trim();
        setScriptText(cleaned);
        const chunks = parseScript(cleaned);
        setParsedChunks(chunks);
    }

    function goNext() {
        if (!scriptText) return;
        const newChunks = parseScript(scriptText);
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
        <div className="step-panel min-h-[calc(100vh-132px)] pt-4">
            <div className="grid min-h-[calc(100vh-148px)] items-start gap-6 xl:grid-cols-[minmax(300px,1.5fr)_minmax(0,3.5fr)] xl:items-stretch">
                <div className="space-y-4 xl:sticky xl:top-24">
                    {/* ── Tab Toggle: AI vs Paste ── */}
                    <div className="flex rounded-2xl border border-white/10 bg-white/[0.04] p-1 gap-1">
                        <button
                            onClick={() => setScriptMode('ai')}
                            className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                                scriptMode === 'ai'
                                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <Sparkles size={14} /> สร้างด้วย AI
                        </button>
                        <button
                            onClick={() => setScriptMode('paste')}
                            className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                                scriptMode === 'paste'
                                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-500/20'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            <ClipboardPaste size={14} /> วางบทเอง
                        </button>
                    </div>

                    <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.16)]">
                        {scriptMode === 'ai' ? (
                        /* ── AI Mode ── */
                        <>
                        <div>
                            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Script Setup</div>
                            <h2 className="mt-2 text-xl font-bold text-white">ตั้งค่าก่อนให้ AI เขียนบท</h2>
                        </div>

                        <div className="mt-5 space-y-4">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-200">บทบาทที่เลือก</label>
                                <p className="mb-3 text-xs text-slate-500">จัดการ Persona เพิ่มเติมได้จาก Step 1</p>
                                <select
                                    value={activeStudioPersona}
                                    onChange={(e) => setActiveStudioPersona(e.target.value)}
                                    className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white focus:outline-none focus:border-violet-400"
                                >
                                    <option value="">— ใช้ Default Script Writer —</option>
                                    {personaNames.map((name) => (
                                        <option key={name} value={name} className="bg-gray-900">{name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-200">หัวข้อที่เลือก</label>
                                <textarea
                                    rows={4}
                                    value={topicInput}
                                    onChange={(e) => setTopicInput(e.target.value)}
                                    placeholder="หัวข้อจะถูกใส่อัตโนมัติจาก Step 1 หรือพิมพ์เองได้เลย..."
                                    className="w-full min-h-[112px] rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-violet-400 resize-none"
                                />
                            </div>

                            <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-300">
                                <div className="text-xs text-slate-500">Hook Style</div>
                                <div className="mt-1 font-semibold text-white">{hookStyle ? HOOK_STYLES[hookStyle]?.label : "ยังไม่ได้เลือก"}</div>
                                {hookStyle && (
                                    <p className="mt-2 text-xs leading-5 text-slate-400">{HOOK_STYLES[hookStyle]?.description}</p>
                                )}
                            </div>

                            {error && <p className="text-sm text-red-400">{error}</p>}

                            <button
                                onClick={handleGenerate}
                                disabled={loading}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50"
                            >
                                {loading ? <><Loader2 size={16} className="animate-spin" /> กำลังสร้างบท...</> : <><Scroll size={16} /> สร้างบท</>}
                            </button>
                        </div>
                        </>
                        ) : (
                        /* ── Paste Mode ── */
                        <>
                        <div>
                            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400">Paste Script</div>
                            <h2 className="mt-2 text-xl font-bold text-white">วางบทที่สร้างจากภายนอก</h2>
                            <p className="mt-1 text-xs text-slate-500">Copy บทจาก ChatGPT หรือเว็บอื่น แล้ววางที่ช่องด้านขวา</p>
                        </div>

                        <div className="mt-5 space-y-4">
                            {/* ── Collapsible Format Guide ── */}
                            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5">
                                <button
                                    onClick={() => setShowGuide(!showGuide)}
                                    className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-emerald-300 hover:text-emerald-200 transition"
                                >
                                    <span className="flex items-center gap-2"><Info size={14} /> คำแนะนำรูปแบบบทที่จำเป็น</span>
                                    {showGuide ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                </button>
                                {showGuide && (
                                <div className="px-4 pb-4 space-y-3">
                                    <div className="rounded-xl bg-black/30 p-3">
                                        <div className="text-[11px] font-bold text-amber-400 mb-1.5">✅ 1. แบ่งหัวข้อด้วย [ON-SCREEN TEXT]</div>
                                        <p className="text-[11px] leading-5 text-slate-400">ใช้แบ่งเนื้อหาแต่ละข้อ — ระบบจะตัด scene ตาม tag นี้</p>
                                        <code className="mt-1.5 block rounded-lg bg-black/50 px-3 py-2 text-[10px] text-emerald-300 font-mono">[ON-SCREEN TEXT: 1. หัวข้อแรก]</code>
                                    </div>
                                    <div className="rounded-xl bg-black/30 p-3">
                                        <div className="text-[11px] font-bold text-amber-400 mb-1.5">✅ 2. ใส่ B-ROLL เพื่อสร้างภาพประกอบ</div>
                                        <p className="text-[11px] leading-5 text-slate-400">แทรกไว้ระหว่างเนื้อหา — ระบบจะดึง prompt ไปสร้างภาพอัตโนมัติ ให้เขียนเป็นภาษาอังกฤษ</p>
                                        <code className="mt-1.5 block rounded-lg bg-black/50 px-3 py-2 text-[10px] text-emerald-300 font-mono whitespace-pre-wrap">[B-ROLL: Thai man sitting alone in dark room checking phone, cinematic 8K]</code>
                                    </div>
                                    <div className="rounded-xl bg-black/30 p-3">
                                        <div className="text-[11px] font-bold text-amber-400 mb-1.5">✅ 3. ใช้ ...... สำหรับ Long Pause</div>
                                        <p className="text-[11px] leading-5 text-slate-400">วางบรรทัดเดี่ยว <code className="text-emerald-300">......</code> (6 จุด) ระหว่าง section เพื่อให้ TTS หยุดพักยาว</p>
                                    </div>
                                    <div className="rounded-xl bg-black/30 p-3">
                                        <div className="text-[11px] font-bold text-red-400 mb-1.5">❌ สิ่งที่ห้ามมี</div>
                                        <ul className="text-[11px] leading-5 text-slate-400 space-y-1">
                                            <li>• ห้ามมี Markdown เช่น <code className="text-red-300"># ## ** ```</code></li>
                                            <li>• ห้ามมีข้อความ meta เช่น &quot;หมายเหตุ...&quot; &quot;กำลังเขียนต่อ...&quot;</li>
                                            <li>• ห้ามเว้น 2 บรรทัดติดกัน (TTS จะ pause นานเกิน)</li>
                                            <li>• ห้ามบรรทัดยาวเกิน 50 ตัวอักษร (ตัดเป็นบรรทัดสั้นๆ)</li>
                                        </ul>
                                    </div>
                                    <div className="rounded-xl bg-black/30 p-3">
                                        <div className="text-[11px] font-bold text-sky-400 mb-1.5">📋 โครงสร้างตัวอย่าง</div>
                                        <pre className="text-[10px] leading-5 text-slate-400 font-mono whitespace-pre-wrap">{`ประโยค Hook เปิดเรื่อง
ดึงดูดคนดูให้อยากดูต่อครับ

......

ยินดีต้อนรับเข้าสู่ช่อง...

[ON-SCREEN TEXT: 1. หัวข้อแรก]

เนื้อหาข้อ 1...

[B-ROLL: prompt ภาพ EN]

เนื้อหาต่อ...

......

[ON-SCREEN TEXT: 2. หัวข้อสอง]

เนื้อหาข้อ 2...`}</pre>
                                    </div>
                                </div>
                                )}
                            </div>

                            {error && <p className="text-sm text-red-400">{error}</p>}

                            <button
                                onClick={handlePasteConfirm}
                                disabled={!pasteText.trim()}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50"
                            >
                                <ClipboardPaste size={16} /> ยืนยันบท
                            </button>
                        </div>
                        </>
                        )}
                    </div>

                    <div className="studio-nav-row">
                        <button
                            onClick={() => { setStep(1); router.push("/studio"); }}
                            className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400 border border-white/10 hover:bg-white/5 transition-all flex items-center justify-center gap-2"
                        >
                            <ArrowLeft size={14} /> กลับ
                        </button>
                        <button
                            onClick={goNext}
                            disabled={!scriptText}
                            className="flex-[2] py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:hover:from-purple-600 disabled:hover:to-indigo-600"
                        >
                            ถัดไป: สร้างเสียง <ArrowRight size={14} />
                        </button>
                    </div>
                </div>

                <div className="space-y-4 xl:flex xl:h-full xl:flex-col">
                    {scriptText ? (
                        <>
                            <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.16)] xl:flex xl:h-full xl:flex-col">
                            <textarea
                                rows={18}
                                value={scriptText}
                                onChange={(e) => setScriptText(e.target.value)}
                                className="custom-scrollbar min-h-[440px] w-full rounded-[20px] border border-white/5 bg-[#0a0a14] px-5 py-4 font-mono text-[12px] leading-6 text-white/90 shadow-inner shadow-black/30 focus:outline-none focus:border-violet-400/70 xl:min-h-0 xl:flex-1"
                            />
                            </div>
                        </>
                    ) : scriptMode === 'paste' ? (
                        /* ── Paste Textarea (right panel) ── */
                        <div className="rounded-[24px] border border-emerald-500/20 bg-white/[0.04] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.16)] xl:flex xl:h-full xl:flex-col">
                            <div className="mb-3 flex items-center justify-between">
                                <span className="text-sm font-semibold text-emerald-300">📋 วางบทที่นี่</span>
                                <span className="text-[11px] text-slate-500">{pasteText.length.toLocaleString()} ตัวอักษร</span>
                            </div>
                            <textarea
                                rows={18}
                                value={pasteText}
                                onChange={(e) => setPasteText(e.target.value)}
                                placeholder={"Copy บทจาก ChatGPT แล้ววางที่นี่...\n\nตัวอย่าง:\nคุณไม่ใช่คนเห็นแก่ตัว\nถ้าคุณปฏิเสธคนที่กำลังยื่นมือเข้ามาในกระเป๋าคุณ\n\n......\n\n[ON-SCREEN TEXT: 1. หัวข้อแรก]\n\nเนื้อหาข้อ 1...\n\n[B-ROLL: Thai man in dark room, cinematic 8K]"}
                                className="custom-scrollbar min-h-[440px] w-full rounded-[20px] border border-emerald-500/10 bg-[#0a0a14] px-5 py-4 font-mono text-[12px] leading-6 text-white/90 shadow-inner shadow-black/30 focus:outline-none focus:border-emerald-400/70 xl:min-h-0 xl:flex-1"
                            />
                        </div>
                    ) : (
                        <div className="rounded-[24px] border border-dashed border-white/12 bg-white/[0.03] p-8 text-center shadow-[0_16px_50px_rgba(0,0,0,0.12)]">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
                                <Scroll size={24} />
                            </div>
                            <h3 className="mt-4 text-xl font-bold text-white">ยังไม่มีสคริปต์ที่สร้างไว้</h3>
                            <p className="mt-2 text-sm leading-6 text-slate-400">กรอกหัวข้อทางซ้ายแล้วกด &quot;สร้างบท&quot; เพื่อให้ AI สร้างสคริปต์ หรือสลับไปแท็บ &quot;วางบทเอง&quot; เพื่อ paste บทจากภายนอก</p>
                        </div>
                    )}
                </div>
            </div>

            <LoadingOverlay show={loading} title="📝 กำลังสร้างสคริปต์..." subtitle="AI กำลังเขียนบทตาม Persona ของคุณ อาจใช้เวลา 30-60 วินาที" />
        </div>
    );
}
