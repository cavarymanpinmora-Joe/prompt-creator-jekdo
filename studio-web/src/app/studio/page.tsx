"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, Loader2, ArrowRight, UserPlus, Edit3, Trash2, Upload, CheckCircle2, ChevronRight, ChevronDown, X, FileText, Image as ImageIcon, Settings, Play, Film, MessageSquare, Type, Package, Wand2, Eye, EyeOff, Cpu } from "lucide-react";
import { useStudioStore, useSettingsStore, usePersonaStore, StudioPersonaData, SceneChunk, VisualCue, IdeaCard } from "@/lib/store";
import { callAI, generateAutoPersona, getActiveTextAIConfig, HARDCODED_SCRIPT_RULES, cleanScriptOutput, countScriptChars, expandScript, generateLongScriptParts } from "@/lib/api";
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

function extractJsonBlock(text: string): string | null {
    const objectStart = text.indexOf("{");
    const arrayStart = text.indexOf("[");
    const start = objectStart === -1
        ? arrayStart
        : arrayStart === -1
            ? objectStart
            : Math.min(objectStart, arrayStart);
    if (start === -1) return null;

    let depth = 0;
    let arrayDepth = 0;
    let inString = false;
    let escaped = false;

    for (let i = start; i < text.length; i++) {
        const char = text[i];

        if (inString) {
            if (escaped) {
                escaped = false;
                continue;
            }
            if (char === "\\") {
                escaped = true;
                continue;
            }
            if (char === '"') {
                inString = false;
            }
            continue;
        }

        if (char === '"') {
            inString = true;
            continue;
        }

        if (char === "{") depth += 1;
        if (char === "[") arrayDepth += 1;
        if (char === "}") {
            depth -= 1;
        }
        if (char === "]") {
            arrayDepth -= 1;
        }
        if (depth === 0 && arrayDepth === 0 && i > start) {
                return text.slice(start, i + 1);
        }
    }

    return null;
}

function closeJsonLikeBlock(text: string): string {
    let depth = 0;
    let arrayDepth = 0;
    let inString = false;
    let escaped = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (inString) {
            if (escaped) {
                escaped = false;
                continue;
            }
            if (char === "\\") {
                escaped = true;
                continue;
            }
            if (char === '"') {
                inString = false;
            }
            continue;
        }

        if (char === '"') {
            inString = true;
            continue;
        }

        if (char === "{") depth += 1;
        if (char === "}") depth = Math.max(0, depth - 1);
        if (char === "[") arrayDepth += 1;
        if (char === "]") arrayDepth = Math.max(0, arrayDepth - 1);
    }

    return `${text}${"]".repeat(arrayDepth)}${"}".repeat(depth)}`;
}

function parseIdeasFromText(raw: string): { ideas: IdeaCard[]; seriesThinking: string } {
    const cleaned = raw
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```\s*$/i, "")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/\r/g, "")
        .trim();

    const lines = cleaned.split("\n").map((line) => line.trim()).filter(Boolean);
    const blocks: string[][] = [];
    let current: string[] = [];

    for (const line of lines) {
        if (/^(?:idea\s*)?\d+[.)\-:]\s+/i.test(line) && current.length) {
            blocks.push(current);
            current = [line];
            continue;
        }

        if (/^(?:หัวข้อ|title)\s*[:：-]/i.test(line) && current.length) {
            blocks.push(current);
            current = [line];
            continue;
        }

        current.push(line);
    }

    if (current.length) {
        blocks.push(current);
    }

    const ideas = blocks.map((block) => {
        const idea: IdeaCard = { title: "" };
        const freeform: string[] = [];

        for (const line of block) {
            const normalizedLine = line.replace(/^(?:idea\s*)?\d+[.)\-:]\s*/i, "").trim();
            if (!normalizedLine) continue;

            if (/^(?:หัวข้อ|title)\s*[:：-]/i.test(normalizedLine)) {
                idea.title = normalizedLine.replace(/^(?:หัวข้อ|title)\s*[:：-]\s*/i, "").trim();
                continue;
            }
            if (/^(?:problem|pain|ปัญหา)\s*[:：-]/i.test(normalizedLine)) {
                idea.problem = normalizedLine.replace(/^(?:problem|pain|ปัญหา)\s*[:：-]\s*/i, "").trim();
                continue;
            }
            if (/^(?:hookAngle|hook|มุมฮุก|ฮุก)\s*[:：-]/i.test(normalizedLine)) {
                idea.hookAngle = normalizedLine.replace(/^(?:hookAngle|hook|มุมฮุก|ฮุก)\s*[:：-]\s*/i, "").trim();
                continue;
            }
            if (/^(?:scriptDirection|direction|ทิศทางบท|แนวทาง)\s*[:：-]/i.test(normalizedLine)) {
                idea.scriptDirection = normalizedLine.replace(/^(?:scriptDirection|direction|ทิศทางบท|แนวทาง)\s*[:：-]\s*/i, "").trim();
                continue;
            }
            if (/^(?:targetEmotion|emotion|อารมณ์เป้าหมาย|อารมณ์)\s*[:：-]/i.test(normalizedLine)) {
                idea.targetEmotion = normalizedLine.replace(/^(?:targetEmotion|emotion|อารมณ์เป้าหมาย|อารมณ์)\s*[:：-]\s*/i, "").trim();
                continue;
            }

            freeform.push(normalizedLine);
        }

        if (!idea.title && freeform.length) {
            idea.title = freeform.shift() || "";
        }
        if (!idea.problem && freeform.length) {
            idea.problem = freeform.shift();
        }
        if (!idea.hookAngle && freeform.length) {
            idea.hookAngle = freeform.shift();
        }
        if (!idea.scriptDirection && freeform.length) {
            idea.scriptDirection = freeform.join(" ");
        }

        return idea;
    }).filter((idea) => idea.title);

    const seriesMatch = cleaned.match(/(?:seriesThinking|ซีรีส์|ทำเป็นซีรีส์)\s*[:：-]\s*([\s\S]+)/i);

    if (!ideas.length) {
        throw new Error("AI ตอบกลับไม่อยู่ในรูปแบบรายการหัวข้อที่ระบบอ่านได้");
    }

    return {
        ideas: ideas.slice(0, 5),
        seriesThinking: seriesMatch?.[1]?.trim() || "",
    };
}

function parseIdeasResponse(raw: string): { ideas: IdeaCard[]; seriesThinking: string } {
    let cleaned = raw
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```\s*$/i, "")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2018\u2019]/g, "'")
        // Strip AI thinking/reasoning blocks that some models include
        .replace(/<thinking>[\s\S]*?<\/thinking>/gi, "")
        .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, "")
        .replace(/\*\*.*?thinking.*?\*\*/gi, "")
        .trim();

    // If response starts with text (reasoning) before JSON, strip everything before first { or [
    const jsonStart = Math.min(
        cleaned.indexOf('{') === -1 ? Infinity : cleaned.indexOf('{'),
        cleaned.indexOf('[') === -1 ? Infinity : cleaned.indexOf('[')
    );
    if (jsonStart > 0 && jsonStart < Infinity) {
        cleaned = cleaned.substring(jsonStart);
    }

    const candidates = [
        extractJsonBlock(cleaned),
        closeJsonLikeBlock(extractJsonBlock(cleaned) || cleaned),
        closeJsonLikeBlock(cleaned),
    ].filter((candidate, index, list): candidate is string => Boolean(candidate) && list.indexOf(candidate) === index);

    for (const candidate of candidates) {
        try {
            const normalized = candidate
                .replace(/,\s*([}\]])/g, "$1")
                .replace(/[\u0000-\u001F]+/g, " ");
            const parsed = JSON.parse(normalized);
            const ideas = Array.isArray(parsed?.ideas)
                ? parsed.ideas
                : Array.isArray(parsed)
                    ? parsed
                    : [];

            if (ideas.length) {
                return {
                    ideas,
                    seriesThinking: typeof parsed?.seriesThinking === "string" ? parsed.seriesThinking : "",
                };
            }
        } catch {
            continue;
        }
    }

    return parseIdeasFromText(cleaned);
}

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
    const {
        hostGender, setSettings, aiProvider,
        geminiApiKey, geminiModel,
        openaiApiKey, openaiModel,
        wavespeedLlmApiKey, wavespeedLlmModel,
        kieApiKey, kieClaudeModel,
        hyperealApiKey, hyperealModel,
    } = useSettingsStore();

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
    const [pendingIdeaSelection, setPendingIdeaSelection] = useState<IdeaCard | null>(null);

    // Initial sync from cloud
    useEffect(() => {
        usePersonaStore.getState().fetchPersonasFromCloud();
    }, []);

    // Setup local state for Persona UI
    const [showForm, setShowForm] = useState(false);
    const [editTarget, setEditTarget] = useState<string | null>(null);
    const [showProviderPanel, setShowProviderPanel] = useState(false);
    const [showKeyInline, setShowKeyInline] = useState(false);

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

            const hookInstruction = hookStyle && HOOK_STYLES[hookStyle]
                ? `\n[HOOK STYLE BINDING - STRICT RULE]
ผู้ใช้เลือก Hook Style: ${HOOK_STYLES[hookStyle].label}
- นิยาม: ${HOOK_STYLES[hookStyle].description}
- โครงสร้างบังคับ: ${HOOK_STYLES[hookStyle].structure}

🚨 กฎขั้นเด็ดขาดสำหรับการคิด Hook และ Title (Copywriting Mastery):
1. ทรงพลังและดึงดูด: หัวข้อ (Title) และฮุก (Hook Angle) ต้องใช้จิตวิทยา Copywriting ที่กระตุ้นความอยากรู้อยากเห็น อารมณ์ หรือความเจ็บปวดอย่างรุนแรง ทำให้คนรู้สึก "พลาดไม่ได้ถ้าไม่กดดู"
2. ความสดใหม่และลุ่มลึก: ห้ามใช้คำขึ้นต้นซ้ำซากจำเจเด็ดขาด (เช่น "ต้องฟัง...", "รู้งี้...", "หยุดก่อน...") ให้เริ่มประโยคด้วยบริบท, ปัญหา, คำถามที่ทิ่มแทง หรือคำประกาศที่ทรงพลังแทน
3. ห้ามทำซ้ำ: ในบรรดา 5 ไอเดีย ห้ามมี Title หรือ Hook Angle ที่มีรูปประโยคหรือคำขึ้นต้นโครงสร้างเหมือนกันเกิน 2 ไอเดีย ต้องสร้างสรรค์ความหลากหลายขั้นสุด
4. ตรงตาม Style: ต้องดึงแก่นแท้ของ Hook Style ที่เลือกมาใช้ (เช่น ถ้าเลือกแบบขยี้ Pain ต้องขยี้ให้สุด ถ้าเลือกแบบความลับ ต้องทำให้ดูลึกลับน่าค้นหาจริงๆ)
5. ภาษาเป็นธรรมชาติแต่เฉียบคม: หลีกเลี่ยงภาษาหุ่นยนต์ หรือภาษาทางการเกินไป ใช้ภาษาที่คนพูดกันจริงๆ แต่มีความน่าเชื่อถือและดึงดูดใจ`
                : '';

            const prompt = `[SYSTEM INSTRUCTION]
${ideatorSystem}

[USER REQUEST]
${ideaInput}
${hookInstruction}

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
เริ่มต้นคำตอบด้วย { และปิดท้ายด้วย } เท่านั้น ห้ามมีข้อความเกริ่นนำหรือข้อความต่อท้าย
ทุกอย่างเป็นภาษาไทย สร้าง 5 ideas เสมอ และใส่ seriesThinking เป็นข้อความสั้นๆ ว่าหัวข้อใดเหมาะทำเป็นซีรีส์และเหตุผล
โดยวิเคราะห์เนื้อหาให้ตอบสนองตาม System ที่ตั้งไว้`;

            const raw = await callAI(prompt);
            const { ideas, seriesThinking: series } = parseIdeasResponse(raw);
            setGeneratedIdeas(ideas);
            setSeriesThinking(series);
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : String(e);
            setError(`เกิดข้อผิดพลาด: ${message.includes("JSON") ? "AI ตอบกลับรูปแบบ JSON ไม่สมบูรณ์ กรุณาลองกดคิดหัวข้ออีกครั้ง" : message}`);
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
            setParsedChunks(parseScript(result));
            setStep(2);
            router.push("/studio/script");
        } catch (e: unknown) {
            setError(`สร้างบทไม่สำเร็จ: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setIsGeneratingScript(false);
        }
    }

    function handleIdeaCardClick(idea: IdeaCard) {
        setPendingIdeaSelection(idea);
    }

    function handleConfirmIdeaSelection() {
        if (!pendingIdeaSelection) return;
        const idea = pendingIdeaSelection;
        setPendingIdeaSelection(null);
        void selectIdea(idea);
    }

    return (
        <div className="step-panel pt-4">
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(300px,1.5fr)_minmax(0,3.5fr)]">
                <div className="space-y-4 xl:sticky xl:top-24">
                    <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.16)]">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Role</div>
                        <div className="mt-3">
                            <select
                                value={activeStudioPersona}
                                onChange={(e) => setActiveStudioPersona(e.target.value)}
                                className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500/50"
                            >
                                <option value="" className="bg-slate-900 italic text-white/50">-- เลือกบทบาท (Persona) --</option>
                                {personaNames.map((n) => (
                                    <option key={n} value={n} className="bg-slate-900 text-white">{n}</option>
                                ))}
                            </select>
                        </div>

                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <button
                                onClick={() => { setEditTarget(null); setShowForm(true); }}
                                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-purple-500/30 bg-purple-600/20 px-3.5 py-2.5 text-xs font-medium text-purple-200 transition hover:bg-purple-600/30"
                                title="เพิ่มบทบาทใหม่ (Manual)"
                            >
                                <UserPlus size={16} />
                                เพิ่มเอง
                            </button>
                            <button
                                onClick={() => setShowAutoForm(true)}
                                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/20 to-orange-500/20 px-3.5 py-2.5 text-xs font-medium text-amber-200 transition hover:from-amber-500/30 hover:to-orange-500/30"
                                title="ให้ AI ช่วยสร้างบทบาท 3 กล่องอัตโนมัติ"
                            >
                                <Wand2 size={16} />
                                AI สร้างให้
                            </button>
                            <button
                                onClick={() => { if (activeStudioPersona) { setEditTarget(activeStudioPersona); setShowForm(true); } }}
                                disabled={!activeStudioPersona}
                                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                                title="แก้ไขบทบาท"
                            >
                                <Edit3 size={16} />
                                แก้ไข
                            </button>
                            <button
                                onClick={() => {
                                    if (activeStudioPersona && confirm(`ลบบทบาท "${activeStudioPersona}" ใช่หรือไม่?`)) {
                                        deleteStudioPersona(activeStudioPersona);
                                    }
                                }}
                                disabled={!activeStudioPersona}
                                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-500/25 bg-red-600/10 px-3.5 py-2.5 text-xs font-medium text-red-300 transition hover:bg-red-600/20 disabled:opacity-30 disabled:cursor-not-allowed"
                                title="ลบบทบาท"
                            >
                                <Trash2 size={16} />
                                ลบ
                            </button>
                        </div>
                    </div>

                    {(isSyncingPersonas || personaSyncError) && (
                        <div className={`rounded-2xl px-4 py-3 text-sm border ${personaSyncError ? 'border-red-500/30 text-red-300 bg-red-500/10' : 'border-sky-500/20 text-sky-200 bg-sky-500/10'}`}>
                            {personaSyncError || 'กำลังโหลดบทบาทจาก Cloud...'}
                        </div>
                    )}

                    {/* ── AI Provider Quick Panel ── */}
                    <div className="rounded-[24px] border border-white/10 bg-white/[0.04] shadow-[0_16px_50px_rgba(0,0,0,0.16)] overflow-hidden">
                        <button
                            onClick={() => setShowProviderPanel(!showProviderPanel)}
                            className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors"
                        >
                            <div className="flex items-center gap-2.5">
                                <Cpu size={14} className="text-cyan-400" />
                                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">AI Provider</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] text-cyan-300 font-medium">
                                    {aiProvider === 'gemini' ? 'Gemini' : aiProvider === 'openai' ? 'OpenAI' : aiProvider === 'wavespeed' ? 'WaveSpeed' : aiProvider === 'hypereal' ? 'Hypereal' : 'Kie.ai'}
                                </span>
                                <ChevronDown size={14} className={`text-slate-500 transition-transform ${showProviderPanel ? 'rotate-180' : ''}`} />
                            </div>
                        </button>
                        {showProviderPanel && (
                            <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
                                <div>
                                    <label className="text-[10px] text-white/30 uppercase tracking-wider font-bold">Provider</label>
                                    <select
                                        value={aiProvider}
                                        onChange={(e) => setSettings({ aiProvider: e.target.value as any })}
                                        className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500/50"
                                    >
                                        <option value="gemini" className="bg-slate-900">Gemini</option>
                                        <option value="openai" className="bg-slate-900">OpenAI</option>
                                        <option value="wavespeed" className="bg-slate-900">WaveSpeed LLM</option>
                                        <option value="kie" className="bg-slate-900">Kie.ai (Claude)</option>
                                        <option value="hypereal" className="bg-slate-900">Hypereal</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] text-white/30 uppercase tracking-wider font-bold">Model</label>
                                    {aiProvider === 'gemini' && (
                                        <select value={geminiModel} onChange={(e) => setSettings({ geminiModel: e.target.value })}
                                            className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-cyan-200 focus:outline-none focus:border-cyan-500/50">
                                            <option value="gemini-3-flash-preview" className="bg-slate-900">Gemini 3 Flash</option>
                                            <option value="gemini-3.1-pro-preview" className="bg-slate-900">Gemini 3.1 Pro</option>
                                            <option value="gemini-2.5-flash" className="bg-slate-900">Gemini 2.5 Flash</option>
                                        </select>
                                    )}
                                    {aiProvider === 'openai' && (
                                        <select value={openaiModel} onChange={(e) => setSettings({ openaiModel: e.target.value })}
                                            className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-cyan-200 focus:outline-none focus:border-cyan-500/50">
                                            <option value="gpt-4o-mini" className="bg-slate-900">GPT-4o Mini</option>
                                            <option value="gpt-4o" className="bg-slate-900">GPT-4o</option>
                                            <option value="gpt-4.5-preview" className="bg-slate-900">GPT-4.5</option>
                                        </select>
                                    )}
                                    {aiProvider === 'wavespeed' && (
                                        <select value={wavespeedLlmModel} onChange={(e) => setSettings({ wavespeedLlmModel: e.target.value })}
                                            className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-cyan-200 focus:outline-none focus:border-cyan-500/50">
                                            <option value="anthropic/claude-sonnet-4.6" className="bg-slate-900">Claude Sonnet 4.6</option>
                                            <option value="openai/gpt-5.4" className="bg-slate-900">GPT-5.4</option>
                                            <option value="google/gemini-3.1-pro-preview" className="bg-slate-900">Gemini 3.1 Pro</option>
                                            <option value="google/gemini-3-flash-preview" className="bg-slate-900">Gemini 3 Flash</option>
                                        </select>
                                    )}
                                    {aiProvider === 'kie' && (
                                        <select value={kieClaudeModel} onChange={(e) => setSettings({ kieClaudeModel: e.target.value })}
                                            className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-cyan-200 focus:outline-none focus:border-cyan-500/50">
                                            <option value="claude-sonnet-4-6" className="bg-slate-900">Claude Sonnet 4.6</option>
                                            <option value="claude-opus-4-6" className="bg-slate-900">Claude Opus 4.6</option>
                                            <option value="gpt-5-4" className="bg-slate-900">GPT 5.4</option>
                                            <option value="gemini-3.1-pro" className="bg-slate-900">Gemini 3.1 Pro</option>
                                            <option value="gemini-3-flash" className="bg-slate-900">Gemini 3 Flash</option>
                                        </select>
                                    )}
                                    {aiProvider === 'hypereal' && (
                                        <select value={hyperealModel} onChange={(e) => setSettings({ hyperealModel: e.target.value })}
                                            className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-cyan-200 focus:outline-none focus:border-cyan-500/50">
                                            <option value="claude-sonnet-4-6" className="bg-slate-900">Claude Sonnet 4.6</option>
                                            <option value="gpt-5.5" className="bg-slate-900">GPT-5.5</option>
                                            <option value="gpt-5.4" className="bg-slate-900">GPT-5.4</option>
                                            <option value="gemini-3.1-pro" className="bg-slate-900">Gemini 3.1 Pro</option>
                                            <option value="gemini-3-flash" className="bg-slate-900">Gemini 3 Flash</option>
                                        </select>
                                    )}
                                </div>
                                <div>
                                    <label className="text-[10px] text-white/30 uppercase tracking-wider font-bold">API Key</label>
                                    <div className="mt-1 flex items-center gap-1.5">
                                        <div className="flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-white/60 font-mono truncate">
                                            {(() => {
                                                const key = aiProvider === 'gemini' ? geminiApiKey
                                                    : aiProvider === 'openai' ? openaiApiKey
                                                    : aiProvider === 'wavespeed' ? wavespeedLlmApiKey
                                                    : aiProvider === 'hypereal' ? hyperealApiKey
                                                    : kieApiKey;
                                                if (!key) return <span className="text-red-400">ยังไม่ได้ตั้งค่า</span>;
                                                return showKeyInline ? key : `${key.slice(0, 6)}${'•'.repeat(Math.min(20, key.length - 6))}`;
                                            })()}
                                        </div>
                                        <button
                                            onClick={() => setShowKeyInline(!showKeyInline)}
                                            className="shrink-0 rounded-lg border border-white/10 bg-white/5 p-2 text-white/40 hover:text-white/80 transition-colors"
                                            title={showKeyInline ? 'ซ่อน Key' : 'แสดง Key'}
                                        >
                                            {showKeyInline ? <EyeOff size={12} /> : <Eye size={12} />}
                                        </button>
                                    </div>
                                </div>
                                <p className="text-[10px] text-white/20 text-center">เปลี่ยน Model / Key ละเอียดได้ที่หน้า Settings</p>
                            </div>
                        )}
                    </div>

                    <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-5 shadow-[0_16px_50px_rgba(0,0,0,0.16)]">
                        <div>
                            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Idea Builder</div>
                            <h2 className="mt-2 text-xl font-bold text-white">กรอกโจทย์ให้ AI คิดหัวข้อ</h2>                            
                        </div>

                        <div className="mt-5 space-y-4">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-200">สิ่งที่ต้องการให้ AI คิดหัวข้อ</label>
                                <textarea
                                    rows={4}
                                    value={ideaInput}
                                    onChange={(e) => setIdeaInput(e.target.value)}
                                    placeholder="เช่น: ขอ Idea คลิปเกี่ยวกับ..."
                                    className="w-full min-h-[112px] rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-yellow-500/40 resize-none"
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-200">ความยาวเป้าหมาย</label>
                                    <select
                                        value={length}
                                        onChange={(e) => setLength(e.target.value)}
                                        className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white focus:outline-none focus:border-yellow-500/40"
                                    >
                                        {LENGTH_OPTIONS.map((o) => (
                                            <option key={o.value} value={o.value} className="bg-slate-900">{o.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-200">Hook Style <span className="text-xs text-slate-500">(Angle สำหรับ Script)</span></label>
                                    <select
                                        value={hookStyle}
                                        onChange={(e) => setHookStyle(e.target.value)}
                                        className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white focus:outline-none focus:border-yellow-500/40"
                                    >
                                        <option value="">— ไม่ระบุ (ให้ AI เลือกเอง) —</option>
                                        {Object.entries(HOOK_STYLES).map(([key, val]) => (
                                            <option key={key} value={key} className="bg-slate-900">{val.label}  –  {val.structure}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {hookStyle && (
                                <div className="rounded-2xl border border-yellow-500/20 bg-yellow-500/10 px-4 py-3 text-xs text-yellow-100/80">
                                    Hook ที่เลือก: <span className="font-semibold text-yellow-200">{HOOK_STYLES[hookStyle]?.label}</span>
                                </div>
                            )}

                            {error && <p className="text-sm text-red-400">{error}</p>}

                            <button
                                onClick={handleGenerate}
                                disabled={loading}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-yellow-500 to-orange-500 px-4 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(245,158,11,0.28)] transition hover:from-yellow-400 hover:to-orange-400 disabled:opacity-50"
                            >
                                {loading ? <><Loader2 size={16} className="animate-spin" /> กำลังคิด...</> : <><Lightbulb size={16} /> คิดหัวข้อ</>}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    {generatedIdeas.length > 0 ? (
                        <>
                            {generatedIdeas.map((idea, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    onClick={() => handleIdeaCardClick(idea)}
                                    className={`w-full rounded-[24px] border p-5 text-left transition ${selectedIdea?.title === idea.title ? 'border-purple-500/50 bg-purple-500/10 shadow-[0_16px_40px_rgba(139,92,246,0.18)]' : 'border-white/10 bg-white/[0.04] hover:border-purple-500/30 hover:bg-white/[0.06]'}`}
                                >
                                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-3">
                                                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-500/20 text-sm font-bold text-purple-200">{i + 1}</span>
                                                <h4 className="text-base font-semibold text-white">{idea.title}</h4>
                                            </div>

                                            <div className="mt-4 grid gap-3 md:grid-cols-2">
                                                {idea.problem && (
                                                    <div className="rounded-2xl border border-red-500/15 bg-red-500/5 px-4 py-3">
                                                        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-red-300">Pain</div>
                                                        <p className="mt-2 text-sm leading-6 text-slate-300">{idea.problem}</p>
                                                    </div>
                                                )}
                                                {idea.hookAngle && (
                                                    <div className="rounded-2xl border border-yellow-500/15 bg-yellow-500/5 px-4 py-3">
                                                        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-yellow-300">Hook</div>
                                                        <p className="mt-2 text-sm italic leading-6 text-slate-200">&ldquo;{idea.hookAngle}&rdquo;</p>
                                                    </div>
                                                )}
                                            </div>

                                            {(idea.scriptDirection || idea.targetEmotion || idea.description || idea.hook) && (
                                                <div className="mt-4 space-y-3">
                                                    {idea.scriptDirection && (
                                                        <div className="text-sm text-slate-300"><span className="font-semibold text-sky-300">ทิศทางบท:</span> {idea.scriptDirection}</div>
                                                    )}
                                                    {idea.targetEmotion && (
                                                        <span className="inline-flex rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-200">🎯 {idea.targetEmotion}</span>
                                                    )}
                                                    {!idea.problem && idea.description && <p className="text-sm leading-6 text-slate-400">{idea.description}</p>}
                                                    {!idea.hookAngle && idea.hook && <p className="text-sm italic text-slate-500">&ldquo;{idea.hook}&rdquo;</p>}
                                                </div>
                                            )}
                                        </div>

                                        <div className="inline-flex items-center gap-1 self-start rounded-2xl border border-purple-500/30 bg-purple-600/20 px-3 py-1.5 text-[11px] font-medium text-purple-200">
                                            เลือก
                                            <ChevronRight size={12} />
                                        </div>
                                    </div>
                                </button>
                            ))}

                            {seriesThinking && (
                                <div className="rounded-[24px] border border-amber-500/20 bg-amber-500/5 p-5">
                                    <h4 className="text-sm font-bold text-amber-300">📺 Series Thinking</h4>
                                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">{seriesThinking}</p>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="rounded-[24px] border border-dashed border-white/12 bg-white/[0.03] p-8 text-center shadow-[0_16px_50px_rgba(0,0,0,0.12)]">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-500/10 text-yellow-300">
                                <Lightbulb size={24} />
                            </div>
                            <h3 className="mt-4 text-xl font-bold text-white">พร้อมสร้างหัวข้อใหม่</h3>
                            <p className="mt-2 text-sm leading-6 text-slate-400">เลือก Persona, ใส่ brief ให้ชัด แล้วกดปุ่ม `คิดหัวข้อ` ทางซ้าย ระบบจะแสดงไอเดียที่พร้อมนำไปเขียนบททันที</p>
                            <div className="mt-6 grid gap-3 text-left sm:grid-cols-3">
                                <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-300">
                                    <div className="font-semibold text-white">1. เลือก Persona</div>
                                    <div className="mt-1 text-xs leading-5 text-slate-500">กำหนด DNA และโทนของเนื้อหา</div>
                                </div>
                                <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-300">
                                    <div className="font-semibold text-white">2. ใส่ Brief</div>
                                    <div className="mt-1 text-xs leading-5 text-slate-500">บอกหัวข้อ กลุ่มเป้าหมาย หรือปัญหาที่อยากเล่า</div>
                                </div>
                                <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-300">
                                    <div className="font-semibold text-white">3. ให้ AI คิด</div>
                                    <div className="mt-1 text-xs leading-5 text-slate-500">เลือกรายการที่ชอบแล้วส่งต่อไป Step 2</div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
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

            {pendingIdeaSelection && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                    <div className="w-full max-w-lg rounded-[28px] border border-white/10 bg-[#0a0a16] p-6 shadow-2xl shadow-purple-500/10">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Confirm Selection</div>
                        <h3 className="mt-3 text-xl font-bold text-white">ยืนยันการเลือกหัวข้อนี้?</h3>
                        <p className="mt-3 text-sm leading-6 text-slate-400">
                            หากยืนยัน ระบบจะเริ่มสร้างสคริปต์จากหัวข้อนี้ทันที
                        </p>
                        <div className="mt-4 rounded-2xl border border-purple-500/20 bg-purple-500/10 px-4 py-3 text-sm text-purple-100">
                            {pendingIdeaSelection.title}
                        </div>
                        <div className="mt-6 flex gap-3">
                            <button
                                onClick={() => setPendingIdeaSelection(null)}
                                className="flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
                            >
                                ยกเลิก
                            </button>
                            <button
                                onClick={handleConfirmIdeaSelection}
                                className="flex-[1.4] rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:from-purple-500 hover:to-indigo-500"
                            >
                                ยืนยันและสร้างบท
                            </button>
                        </div>
                    </div>
                </div>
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
