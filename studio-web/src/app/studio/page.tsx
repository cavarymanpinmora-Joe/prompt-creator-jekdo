"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, Loader2, ArrowRight, UserPlus, Edit3, Trash2, Upload, CheckCircle2, ChevronRight, X, FileText, Image as ImageIcon, Settings, Play, Film, MessageSquare, Type, Package, Wand2 } from "lucide-react";
import { useStudioStore, useSettingsStore, usePersonaStore, StudioPersonaData, SceneChunk, VisualCue, IdeaCard } from "@/lib/store";
import { callAI, generateAutoPersona, getActiveTextAIConfig, HARDCODED_SCRIPT_RULES } from "@/lib/api";
import LoadingOverlay from "@/components/LoadingOverlay";

const HOOK_STYLES: Record<string, { label: string; description: string; structure: string }> = {
    pain:       { label: "A — สายขยี้ (Pain)",               description: "เปิด Hook ด้วย Pain Point และความกลัวโดยตรง",   structure: "เน้น Pain Point / ความกลัวโดยตรง" },
    curiosity:  { label: "B — สายความลับ (Curiosity Gap)",   description: "เปิด Hook ด้วยสิ่งที่คนทั่วไปไม่รู้ หรือความลับที่ถูกซ่อน",   structure: "สิ่งที่คนทั่วไปไม่รู้ / ซ่อนอยู่" },
    number:     { label: "C — สายตัวเลข (Number Hook)",      description: "เปิด Hook ด้วยการ preview จำนวนข้อหรือเหตุผลชัดเจน",  structure: "ตัวเลขนำหน้า = proven CTR สูง" },
    contrarian: { label: "D — สายท้าทาย (Contrarian)",      description: "เปิด Hook ด้วยการโต้แย้งความเชื่อเดิม ท้าทายสิ่งที่คนกำลังทำอยู่",   structure: "โต้แย้งความเชื่อเดิม" },
    outcome:    { label: "E — สายผลลัพธ์ (Outcome Promise)",  description: "เปิด Hook ด้วยการสัญญา Transformation ชัดเจน",   structure: "สัญญา transformation ชัดเจน" },
    fomo:       { label: "F — สาย FOMO",                     description: "เปิด Hook ด้วยความรู้สึกว่าสิ่งนี้กำลังเกิดขึ้นตอนนี้แล้ว คนอื่นรู้แล้วแต่คุณยังไม่รู้",   structure: "กำลังเกิดขึ้นตอนนี้ / คนอื่นรู้หมดแล้ว" },
};

const LENGTH_OPTIONS = [
    { value: "5-8", label: "5-8 นาที" },
    { value: "8-12", label: "8-12 นาที" },
    { value: "12-18", label: "12-18 นาที" },
    { value: "20-25", label: "20-25 นาที" },
];

// ─── Studio Persona Form Modal ───────────────────────────────────────────────

interface StudioPersonaFormProps {
    initial?: { name: string; data: StudioPersonaData };
    onSave: (name: string, data: StudioPersonaData) => void;
    onClose: () => void;
    onDelete?: (name: string) => void;
    existingNames: string[];
}

function StudioPersonaForm({ initial, onSave, onClose, onDelete, existingNames }: StudioPersonaFormProps) {
    const [name, setName] = useState(initial?.name ?? '');
    const [rolePrompt, setRolePrompt] = useState(initial?.data.rolePrompt ?? '');
    const [ideatorPrompt, setIdeatorPrompt] = useState(initial?.data.ideatorPrompt ?? '');
    const [packagingPrompt, setPackagingPrompt] = useState(initial?.data.packagingPrompt ?? '');
    const [err, setErr] = useState('');

    function save() {
        const n = name.trim();
        if (!n) return setErr('กรุณาใส่ชื่อบทบาท');
        if (!rolePrompt.trim()) return setErr('กรุณาใส่คำสั่งบทบาท (Box 1)');
        if (!initial && existingNames.includes(n)) return setErr('ชื่อนี้มีอยู่แล้ว');
        onSave(n, {
            rolePrompt: rolePrompt.trim(),
            ideatorPrompt: ideatorPrompt.trim(),
            packagingPrompt: packagingPrompt.trim()
        });
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="w-full max-w-2xl bg-[#0a0a16] border border-white/10 rounded-3xl p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto shadow-2xl shadow-purple-500/10">
                <div className="flex items-center justify-between">
                    <h2 className="font-bold text-white text-lg flex items-center gap-2">
                        {initial ? '✏️ แก้ไขบทบาท' : '➕ เพิ่มบทบาทใหม่'} (Studio Persona)
                    </h2>
                    <button onClick={onClose} className="text-white/40 hover:text-white/80 transition-colors text-2xl leading-none">×</button>
                </div>

                {err && <p className="text-red-400 text-sm bg-red-400/10 border border-red-400/20 px-3 py-2 rounded-xl">{err}</p>}

                <div className="space-y-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs text-white/40 uppercase tracking-wider font-bold">ชื่อบทบาท (Persona Name) *</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="เช่น Podcast พัฒนาตัวเอง"
                            disabled={!!initial}
                            className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-purple-500/50 transition-all disabled:opacity-50"
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs text-white/40 uppercase tracking-wider font-bold flex items-center gap-2">
                            คำสั่งบทบาท (Role Description) *
                        </label>
                        <p className="text-[10px] text-white/30">System prompt หรือคู่มือจากกล่อง 1 ของ System Factory</p>
                        <textarea
                            value={rolePrompt}
                            onChange={(e) => setRolePrompt(e.target.value)}
                            rows={10}
                            placeholder="คุณคือ AI Storyteller และ Podcaster มืออาชีพ..."
                            className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-xs text-white placeholder-white/10 font-mono resize-y min-h-[150px] focus:outline-none focus:border-purple-500/50 transition-all custom-scrollbar"
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs text-yellow-500/70 uppercase tracking-wider font-bold flex items-center gap-2">
                            💡 บทบาทคิดหัวข้อ (Content Ideator - Optional)
                        </label>
                        <p className="text-[10px] text-white/30">กล่อง 2: ใช้เป็นคู่มือในการคิดและเสนอไอเดียในหน้า Ideator</p>
                        <textarea
                            value={ideatorPrompt}
                            onChange={(e) => setIdeatorPrompt(e.target.value)}
                            rows={8}
                            placeholder="เช่น: คุณคือผู้เชี่ยวชาญด้านการคิดหัวข้อ podcast เกี่ยวกับจิตวิทยา..."
                            className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-xs text-white placeholder-white/10 font-mono resize-y min-h-[120px] focus:outline-none focus:border-yellow-500/30 transition-all custom-scrollbar"
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs text-purple-400/70 uppercase tracking-wider font-bold flex items-center gap-2">
                            📦 กล่อง 3: เชื่อม Packaging Persona (Optional)
                        </label>
                        <p className="text-[10px] text-white/30">วาง System Prompt กล่องที่ 3 จาก System Factory เพื่อใช้สร้าง Metadata ในหน้า Export</p>
                        <textarea
                            value={packagingPrompt}
                            onChange={(e) => setPackagingPrompt(e.target.value)}
                            rows={8}
                            placeholder="[Role: Packaging Persona สำหรับช่อง ...]&#10;คุณคือผู้เชี่ยวชาญด้าน YouTube Algorithm..."
                            className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-xs text-white placeholder-white/10 font-mono resize-y min-h-[120px] focus:outline-none focus:border-purple-500/50 transition-all custom-scrollbar"
                        />
                    </div>
                </div>

                <div className="flex gap-3 mt-2">
                    {initial && onDelete && (
                        <button onClick={() => onDelete(initial.name)} className="flex-1 py-3 rounded-2xl text-sm font-bold text-white bg-red-600/80 hover:bg-red-500/80 transition-all">ลบบทบาท</button>
                    )}
                    <button onClick={onClose} className="flex-1 py-3 rounded-2xl text-sm text-white/60 border border-white/10 hover:bg-white/5 transition-all">ยกเลิก</button>
                    <button onClick={save} className="flex-[2] py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 transition-all shadow-lg shadow-purple-600/20">บันทึกบทบาท</button>
                </div>
            </div>
        </div>
    );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function IdeatorPage() {
    const router = useRouter();
    const {
        ideaInput,
        setIdeaInput,
        length,
        setLength,
        generatedIdeas,
        setGeneratedIdeas,
        selectedIdea,
        setSelectedIdea,
        setTopicInput,
        setStep,
        setScriptText,
        setParsedChunks,
        hookStyle,
        setHookStyle,
    } = useStudioStore();
    const { hostGender, setSettings } = useSettingsStore();

    // Persona Store Integration
    const {
        studioPersonas, activeStudioPersona, setActiveStudioPersona,
        upsertStudioPersona, deleteStudioPersona, isSyncingPersonas, personaSyncError
    } = usePersonaStore();

    // REMOVED LOCAL STATE FOR LENGTH, USING GLOBAL useStudioStore Instead
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [seriesThinking, setSeriesThinking] = useState("");

    // --- Auto Generate Persona State ---
    const [showAutoForm, setShowAutoForm] = useState(false);
    const [autoChannelName, setAutoChannelName] = useState("");
    const [autoToneStyle, setAutoToneStyle] = useState("");
    const [isGeneratingAuto, setIsGeneratingAuto] = useState(false);
    const [isGeneratingScript, setIsGeneratingScript] = useState(false);

    // Initial sync from cloud
    useEffect(() => {
        usePersonaStore.getState().fetchPersonasFromCloud();
    }, []);

    // Setup local state for Persona UI
    const [showForm, setShowForm] = useState(false);
    const [editTarget, setEditTarget] = useState<string | null>(null);

    const personaNames = Object.keys(studioPersonas);
    const currentPersona = studioPersonas[activeStudioPersona];

    useEffect(() => {
        if (!activeStudioPersona && personaNames.length > 0) {
            setActiveStudioPersona(personaNames[0]);
        }
    }, [activeStudioPersona, personaNames, setActiveStudioPersona]);

    async function handleAutoGenerate() {
        if (!autoChannelName.trim() || !autoToneStyle.trim()) {
            return setError("กรุณากรอกชื่อช่องและสไตล์ให้ครบถ้วน");
        }
        setIsGeneratingAuto(true);
        setError("");

        try {
            const result = await generateAutoPersona(autoChannelName.trim(), autoToneStyle.trim(), hostGender);
            const newName = `[Auto] ${autoChannelName.trim()}`;
            upsertStudioPersona(newName, result);
            setActiveStudioPersona(newName);

            // NEW: Open the edit modal to let the user review the generated content
            setEditTarget(newName);
            setShowForm(true);

            setAutoChannelName("");
            setAutoToneStyle("");
            setShowAutoForm(false);
        } catch (err: any) {
            setError(err.message || "เกิดข้อผิดพลาดในการสร้างบทบาท");
        } finally {
            setIsGeneratingAuto(false);
        }
    }

    async function handleGenerate() {
        if (!ideaInput.trim()) return setError("กรุณาระบุสิ่งที่ต้องการให้ AI คิดหัวข้อ");
        const { apiKey, label } = getActiveTextAIConfig();
        if (!apiKey) return setError(`กรุณาใส่ ${label} ในหน้าตั้งค่าก่อน`);
        setError(""); setLoading(true);
        try {
            const ideatorSystem = currentPersona?.ideatorPrompt || "คุณคือผู้เชี่ยวชาญคิดหัวข้อคลิป YouTube";

            const LENGTH_MAP: Record<string, { min: number, max: number, label: string }> = {
                '5-8': { min: 4400, max: 7000, label: '5-8 นาที' },
                '8-12': { min: 7000, max: 10400, label: '8-12 นาที' },
                '12-18': { min: 10400, max: 15700, label: '12-18 นาที' },
                '20-25': { min: 17400, max: 21700, label: '20-25 นาที' }
            };

            const len = LENGTH_MAP[length];
            const lengthInstruction = len
                ? `ความยาวที่ต้องการ: ${len.label} (ประมาณ ${len.min.toLocaleString()}-${len.max.toLocaleString()} ตัวอักษร)`
                : "ความยาวที่ต้องการ: ไม่ระบุ";

            const prompt = `[SYSTEM INSTRUCTION]
${ideatorSystem}

[USER REQUEST]
${ideaInput}

[REQUIREMENT]
${lengthInstruction}
⚠️ สำคัญมาก:
- คลิปนี้ต้องมีความยาว ${len ? len.label : 'ไม่ระบุ'} เท่านั้น
- โปรดคิดหัวข้อและวางโครงสร้างที่มีขอบเขตเหมาะสมกับความยาวนี้
- ${len && len.min <= 4000 ? 'สำหรับคลิปสั้น ให้เลือกหัวข้อที่กระชับ มีประเด็นชัดเจน ไม่กว้างเกินไป เน้น 2-4 ประเด็นหลัก (Sub-points)' : 'สำหรับคลิปยาว สามารถเลือกหัวข้อที่มีความลึกและหลากหลายมุมมองได้'}
- บังคับใช้เงื่อนไข [Length vs Points Rule] (กฎบังคับโครงสร้างตายตัว) ตามที่กำหนดในกล่องบทบาท Ideator ของคุณอย่างเคร่งครัด
- หัวข้อต้องสามารถนำไปเขียนสคริปต์ให้ได้ความยาวประมาณ ${len ? len.min.toLocaleString() + '-' + len.max.toLocaleString() : '4,000-5,000'} ตัวอักษร โดยไม่ต้องยืดเนื้อหา

[OUTPUT FORMAT]
ตอบเป็น JSON Object ดิบๆ เท่านั้น ห้ามมี Markdown ห้ามอธิบาย:
{"ideas":[{"title":"...","problem":"...","hookAngle":"...","scriptDirection":"...","targetEmotion":"..."}],"seriesThinking":"..."}
ทุกอย่างเป็นภาษาไทย สร้าง 5 ideas เสมอ และใส่ seriesThinking เป็นข้อความสั้นๆ ว่าหัวข้อใดเหมาะทำเป็นซีรีส์และเหตุผล
โดยวิเคราะห์เนื้อหาให้ตอบสนองตาม System ที่ตั้งไว้`;

            const raw = await callAI(prompt);
            const match = raw.match(/\{[\s\S]*\}/);
            const parsed = JSON.parse(match ? match[0] : raw);
            const ideas = parsed.ideas || (Array.isArray(parsed) ? parsed : []);
            const series = parsed.seriesThinking || "";
            setGeneratedIdeas(ideas);
            setSeriesThinking(series);
        } catch (e: unknown) {
            setError(`เกิดข้อผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setLoading(false);
        }
    }

    // ── parseScript (duplicated from script/page.tsx for auto-generate) ──
    function parseScript(text: string): SceneChunk[] {
        const chunks: SceneChunk[] = [];
        const blocks = text.split(/\[?ON-SCREEN TEXT\]?:?/i);
        for (let i = 0; i < blocks.length; i++) {
            const block = blocks[i].trim();
            if (!block) continue;
            let cue = ""; let rawBody = "";
            if (i === 0 && !/^[\s]*\[?ON-SCREEN TEXT\]?:?/i.test(text)) {
                cue = "Intro / Hook"; rawBody = block;
            } else {
                const lines = block.split(/\n/);
                cue = lines[0].trim().replace(/\]$/, '').trim();
                rawBody = lines.slice(1).join("\n").trim();
            }
            const visualCues: VisualCue[] = [];
            const brollRegex = /\[B-ROLL:\s*(.*?)\]/gi;
            let brollMatch;
            while ((brollMatch = brollRegex.exec(rawBody)) !== null) {
                // Extract text AFTER the B-ROLL tag (matches subtitle timing better)
                const afterTag = rawBody.substring(brollMatch.index + brollMatch[0].length);
                const cleanAfter = afterTag.replace(/^[\s.,!?;:"'\[\]()\n]+/, '');
                const triggerText = cleanAfter.substring(0, 40).trim();
                visualCues.push({ prompt: brollMatch[1].trim(), triggerText });
            }
            const cleanText = rawBody.replace(/\[B-ROLL:.*?\]/gi, "").replace(/\n\s*\n/g, "\n").trim();
            if (cue || cleanText) chunks.push({ cue, text: cleanText, visualCues });
        }
        if (chunks.length === 0 && text.trim()) {
            chunks.push({ cue: "Full Script", text: text.trim().replace(/\[B-ROLL:.*?\]/gi, ""), visualCues: [] });
        }
        return chunks;
    }

    async function selectIdea(idea: IdeaCard) {
        setSelectedIdea(idea);
        setTopicInput(idea.title);
        setIsGeneratingScript(true);
        setError("");
        try {
            const LENGTH_MAP: Record<string, { min: number, max: number, label: string }> = {
                '5-8': { min: 4400, max: 7000, label: '5-8 นาที' },
                '8-12': { min: 7000, max: 10400, label: '8-12 นาที' },
                '12-18': { min: 10400, max: 15700, label: '12-18 นาที' },
                '20-25': { min: 17400, max: 21700, label: '20-25 นาที' }
            };
            let lengthInstruction = "ความยาวที่ต้องการ: ไม่ระบุ";
            if (length && LENGTH_MAP[length]) {
                const len = LENGTH_MAP[length];
                lengthInstruction = `ความยาวระดับที่ต้องการ: ${len.label} (ประมาณ ${len.min.toLocaleString()}-${len.max.toLocaleString()} ตัวอักษร)`;
            }
            const rawSystemPrompt = currentPersona?.rolePrompt || '';
            const systemPrompt = rawSystemPrompt
                .replace(/\[STRICT VERBATIM RULE.*?ห้ามสรุปความ\]/gi, "")
                .replace(/\*\*\[DO NOT MODIFY THIS FASTENED SECTION.*?\]\*\*/gi, "")
                .replace(/\*\*\[DO NOT SUMMARIZE THIS BLOCK.*?\]\*\*/gi, "");
            const PER_SECTION_DENSITY: Record<string, { minPerSection: number, sections: string }> = {
                '5-8': { minPerSection: 1000, sections: '2-3 ข้อ' },
                '8-12': { minPerSection: 1500, sections: '3-4 ข้อ' },
                '12-18': { minPerSection: 2000, sections: '4-5 ข้อ' },
                '20-25': { minPerSection: 2500, sections: '6-7 ข้อ' },
            };
            const density = PER_SECTION_DENSITY[length];
            const userPrompt = `${idea.title}

=== กฎเรื่องความยาว (STRICT LENGTH RULES) ===
${lengthInstruction}
⚠️ กฎสำคัญมาก:
- ความยาวสคริปต์ทั้งหมดต้องอยู่ระหว่าง ${LENGTH_MAP[length]?.min.toLocaleString() || '4,000'}-${LENGTH_MAP[length]?.max.toLocaleString() || '5,000'} ตัวอักษรเท่านั้น
- ห้ามเกิน ${LENGTH_MAP[length]?.max.toLocaleString() || '5,000'} ตัวอักษรโดยเด็ดขาด
- ถ้าเนื้อหายาวเกิน ให้ตัดให้สั้นลง กระชับขึ้น
- นับจำนวนตัวอักษรก่อนส่งผลลัพธ์ ถ้าเกินให้ย่อลงทันที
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
            setParsedChunks(parseScript(result));
            setStep(2);
            router.push("/studio/script");
        } catch (e: unknown) {
            setError(`สร้างบทไม่สำเร็จ: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setIsGeneratingScript(false);
        }
    }

    return (
        <div className="step-panel space-y-6 pt-4">
            {/* Persona Selector Row */}
            <div className="glass-card p-4 flex gap-3 items-center flex-wrap">
                <div className="flex-1 min-w-[200px] relative">
                    <label className="block text-[10px] text-white/40 uppercase tracking-widest font-bold mb-1 ml-1">เลือกบทบาทพอดแคสต์ / คอนเทนต์</label>
                    <select
                        value={activeStudioPersona}
                        onChange={(e) => setActiveStudioPersona(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500/50 transition-all appearance-none"
                    >
                        <option value="" className="bg-slate-900 italic text-white/50">-- เลือกบทบาท (Persona) --</option>
                        {personaNames.map((n) => (
                            <option key={n} value={n} className="bg-slate-900 text-white">{n}</option>
                        ))}
                    </select>
                </div>
                <div className="flex gap-2 items-end pt-5">
                    <button
                        onClick={() => { setEditTarget(null); setShowForm(true); }}
                        className="px-4 py-2.5 rounded-2xl bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 transition-all flex items-center justify-center gap-2 shrink-0"
                        title="เพิ่มบทบาทใหม่ (Manual)"
                    >
                        <UserPlus size={18} />
                        <span className="text-sm font-medium">เพิ่มเอง</span>
                    </button>
                    <button
                        onClick={() => setShowAutoForm(true)}
                        className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-300 hover:from-amber-500/30 hover:to-orange-500/30 transition-all flex items-center justify-center gap-2 shrink-0"
                        title="ให้ AI ช่วยสร้างบทบาท 3 กล่องอัตโนมัติ"
                    >
                        <Wand2 size={18} />
                        <span className="text-sm font-medium">✨ AI สร้างให้</span>
                    </button>
                    <button
                        onClick={() => { if (activeStudioPersona) { setEditTarget(activeStudioPersona); setShowForm(true); } }}
                        disabled={!activeStudioPersona}
                        className="px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-white/60 hover:text-white transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
                        title="แก้ไขบทบาท"
                    >
                        <Edit3 size={18} />
                        <span className="text-sm font-medium">แก้ไข</span>
                    </button>
                    <button
                        onClick={() => {
                            if (activeStudioPersona && confirm(`ลบบทบาท "${activeStudioPersona}" ใช่หรือไม่?`)) {
                                deleteStudioPersona(activeStudioPersona);
                            }
                        }}
                        disabled={!activeStudioPersona}
                        className="px-4 py-2.5 rounded-2xl bg-red-600/10 border border-red-500/20 text-red-400/70 hover:bg-red-600/20 hover:text-red-400 transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
                        title="ลบบทบาท"
                    >
                        <Trash2 size={18} />
                        <span className="text-sm font-medium">ลบ</span>
                    </button>
                </div>
            </div>

            {(isSyncingPersonas || personaSyncError) && (
                <div className={`glass-card px-4 py-3 text-xs border ${personaSyncError ? 'border-red-500/30 text-red-300 bg-red-500/10' : 'border-sky-500/20 text-sky-200 bg-sky-500/10'}`}>
                    {personaSyncError || 'กำลังโหลดบทบาทจาก Cloud...'}
                </div>
            )}

            <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-6 items-start">
                <div className="glass-card p-5 space-y-4">
                    <div>
                        <label className="block text-sm text-slate-400 mb-2">สิ่งที่ต้องการให้ AI คิดหัวข้อ</label>
                        <textarea
                            rows={3}
                            value={ideaInput}
                            onChange={(e) => setIdeaInput(e.target.value)}
                            placeholder="เช่น: ขอหัวข้อเกี่ยวกับการพัฒนาตัวเอง, ขอ Idea คลิปเกี่ยวกับ AI..."
                            className="w-full min-h-[88px] bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-yellow-500/40 resize-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm text-slate-400 mb-2">ความยาวเป้าหมาย</label>
                        <select
                            value={length}
                            onChange={(e) => setLength(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-yellow-500/40"
                        >
                            {LENGTH_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value} className="bg-slate-900">{o.label}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm text-slate-400 mb-1">Hook Style <span className="text-xs text-slate-500">(Angle สำหรับ Script)</span></label>
                        <select
                            value={hookStyle}
                            onChange={(e) => setHookStyle(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-yellow-500/40"
                        >
                            <option value="">— ไม่ระบุ (ให้ AI เลือกเอง) —</option>
                            {Object.entries(HOOK_STYLES).map(([key, val]) => (
                                <option key={key} value={key} className="bg-slate-900">{val.label}  –  {val.structure}</option>
                            ))}
                        </select>
                    </div>

                    {error && <p className="mt-3 text-red-400 text-sm">{error}</p>}

                    <button
                        onClick={handleGenerate}
                        disabled={loading}
                        className="mt-4 w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-yellow-500/80 to-orange-500/80 hover:from-yellow-400/80 hover:to-orange-400/80 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading ? <><Loader2 size={16} className="animate-spin" /> กำลังคิด...</> : <><Lightbulb size={16} /> คิดหัวข้อ</>}
                    </button>
                </div>

                {generatedIdeas.length > 0 ? (
                    <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-slate-300">✨ เลือกหัวข้อที่ชอบ</h3>
                        {generatedIdeas.map((idea, i) => (
                            <div key={i} className="glass-card p-4 hover:border-purple-500/40 transition-all cursor-pointer group" onClick={() => selectIdea(idea)}>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 text-xs flex items-center justify-center font-bold shrink-0">{i + 1}</span>
                                            <h4 className="font-semibold text-white group-hover:text-purple-300 transition-colors">{idea.title}</h4>
                                        </div>
                                        {idea.problem && (
                                            <div className="mb-1.5 flex items-start gap-1.5">
                                                <span className="text-[10px] text-red-400/70 font-bold uppercase shrink-0 mt-0.5">Pain</span>
                                                <p className="text-xs text-slate-400">{idea.problem}</p>
                                            </div>
                                        )}
                                        {idea.hookAngle && (
                                            <div className="mb-1.5 flex items-start gap-1.5">
                                                <span className="text-[10px] text-yellow-400/70 font-bold uppercase shrink-0 mt-0.5">Hook</span>
                                                <p className="text-xs text-slate-300 italic">&ldquo;{idea.hookAngle}&rdquo;</p>
                                            </div>
                                        )}
                                        {idea.scriptDirection && (
                                            <div className="mb-1.5 flex items-start gap-1.5">
                                                <span className="text-[10px] text-blue-400/70 font-bold uppercase shrink-0 mt-0.5">Dir</span>
                                                <p className="text-xs text-slate-400">{idea.scriptDirection}</p>
                                            </div>
                                        )}
                                        {idea.targetEmotion && (
                                            <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/20 text-violet-300 text-[10px]">
                                                🎯 {idea.targetEmotion}
                                            </span>
                                        )}
                                        {!idea.problem && idea.description && <p className="text-sm text-slate-400 mb-1">{idea.description}</p>}
                                        {!idea.hookAngle && idea.hook && <p className="text-xs text-slate-500 italic">&ldquo;{idea.hook}&rdquo;</p>}
                                    </div>
                                    <button className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/40 transition-all flex items-center gap-1">
                                        เลือก <ArrowRight size={12} />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {seriesThinking && (
                            <div className="glass-card p-4 border-amber-500/20 bg-amber-500/5">
                                <h4 className="text-xs font-bold text-amber-400 mb-2">📺 Series Thinking</h4>
                                <p className="text-xs text-slate-400 whitespace-pre-wrap">{seriesThinking}</p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="glass-card p-6 text-sm text-white/40 border border-white/10">
                        ยังไม่มีหัวข้อที่สร้างไว้ เลือกบทบาทแล้วกด `คิดหัวข้อ` เพื่อให้ AI สร้างไอเดียครับ
                    </div>
                )}
            </div>

            {showForm && (
                <StudioPersonaForm
                    initial={editTarget ? { name: editTarget, data: studioPersonas[editTarget] } : undefined}
                    onSave={(name, data) => {
                        upsertStudioPersona(name, data);
                        setActiveStudioPersona(name);
                        setShowForm(false);
                    }}
                    onClose={() => setShowForm(false)}
                    onDelete={(name) => {
                        if (confirm(`ลบบทบาท "${name}" ใช่หรือไม่?`)) {
                            deleteStudioPersona(name);
                            setShowForm(false);
                        }
                    }}
                    existingNames={personaNames}
                />
            )}

            {/* Auto Generate Persona Modal */}
            {showAutoForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[#0a0a16] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="flex items-center gap-3 p-4 border-b border-white/10 bg-white/5 shrink-0">
                            <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
                                <Wand2 size={16} className="text-amber-400" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-base font-bold text-white">ให้ AI สร้างบทบาทให้ (Auto Persona)</h3>
                                <p className="text-xs text-white/50">ระบบจะวิเคราะห์ DNA และสร้าง 3 กล่องให้คุณทันที</p>
                            </div>
                        </div>
                        <div className="p-5 overflow-y-auto custom-scrollbar flex flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs text-slate-400 font-medium">1. ชื่อช่อง (ใส่แค่ชื่อช่อง)</label>
                                <input
                                    type="text"
                                    value={autoChannelName}
                                    onChange={(e) => setAutoChannelName(e.target.value)}
                                    placeholder="เช่น ช่องพัฒนาตัวเอง, GhostRadioX, ซักหน่อยมั้ย..."
                                    className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500/50 transition-all"
                                    disabled={isGeneratingAuto}
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs text-slate-400 font-medium">2. แนวทางสไตล์ หรือวาง [Role GEM] ที่นี่</label>
                                <textarea
                                    value={autoToneStyle}
                                    onChange={(e) => setAutoToneStyle(e.target.value)}
                                    rows={5}
                                    placeholder={"สไตล์สั้นๆ: เช่น ขอแบบหลอนๆ บิ้วอารมณ์ค่อยๆ ดิ่ง / แนวจิตวิทยาความรัก\nหรือ วางคำสั่ง Persona แบบยาว/Role GEM เดิมของคุณลงที่นี่ เพื่อให้ AI สกัดเป็น 3 กล่องโดยไม่ทิ้ง DNA เดิม"}
                                    className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500/50 transition-all resize-none custom-scrollbar"
                                    disabled={isGeneratingAuto}
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs text-slate-400 font-medium">3. เพศผู้ดำเนินรายการ</label>
                                <div className="flex rounded-xl overflow-hidden border border-white/10">
                                    <button
                                        onClick={() => setSettings({ hostGender: 'male' })}
                                        className={`flex-1 py-2.5 text-sm font-medium transition-all ${hostGender === 'male'
                                            ? 'bg-blue-600/30 text-blue-200'
                                            : 'bg-white/5 text-white/40 hover:bg-white/10'
                                            }`}
                                        disabled={isGeneratingAuto}
                                    >
                                        👨 ชาย (ครับ)
                                    </button>
                                    <button
                                        onClick={() => setSettings({ hostGender: 'female' })}
                                        className={`flex-1 py-2.5 text-sm font-medium transition-all border-l border-white/10 ${hostGender === 'female'
                                            ? 'bg-pink-600/30 text-pink-200'
                                            : 'bg-white/5 text-white/40 hover:bg-white/10'
                                            }`}
                                        disabled={isGeneratingAuto}
                                    >
                                        👩 หญิง (ค่ะ)
                                    </button>
                                </div>
                            </div>
                            <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl mt-2 text-xs text-blue-200">
                                ℹ️ เมื่อกดสร้าง AI จะใช้เวลาประมวลผลประมาณ 15-30 วินาที เพื่อสร้างเนื้อหาทั้ง 3 กล่อง (Role, Ideator, Packaging) ให้กลายเป็น Persona ใหม่ทันที
                            </div>
                            <div className="flex gap-3 mt-4">
                                <button
                                    onClick={() => setShowAutoForm(false)}
                                    className="flex-1 py-3 rounded-2xl text-sm font-medium text-white/60 border border-white/10 hover:bg-white/5 transition-all"
                                    disabled={isGeneratingAuto}
                                >
                                    ยกเลิก
                                </button>
                                <button
                                    onClick={handleAutoGenerate}
                                    disabled={isGeneratingAuto || !autoChannelName.trim() || !autoToneStyle.trim()}
                                    className="flex-[2] py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 transition-all shadow-lg shadow-amber-600/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {isGeneratingAuto ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            กำลังคราฟต์ DNA ชิ้นเอก...
                                        </>
                                    ) : (
                                        "เริ่มสร้างบทบาท"
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Loading Overlays */}
            <LoadingOverlay show={isGeneratingAuto} title="🧬 กำลังคราฟต์ DNA..." subtitle="AI กำลังวิเคราะห์และสร้างบทบาท 3 กล่องให้คุณ อาจใช้เวลา 15-30 วินาที" />
            <LoadingOverlay show={loading} title="💡 กำลังคิดหัวข้อ..." subtitle="AI กำลังวิเคราะห์และสร้างไอเดียที่ตรง DNA ช่องของคุณ" />
            <LoadingOverlay show={isGeneratingScript} title="📝 กำลังสร้างสคริปต์..." subtitle="AI กำลังเขียนบทจากหัวข้อที่เลือก อาจใช้เวลา 30-60 วินาที" />
        </div>
    );
}
