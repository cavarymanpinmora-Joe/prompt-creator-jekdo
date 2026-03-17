"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Scroll, Loader2, ArrowLeft, ArrowRight, PenLine } from "lucide-react";
import { useStudioStore, useSettingsStore, usePersonaStore } from "@/lib/store";
import { callAI } from "@/lib/api";

// Parse script into scene chunks by [ON-SCREEN TEXT] markers
function parseScript(text: string) {
    const chunks: { cue: string; text: string }[] = [];

    // Improved Regex: Handle variations like "[ON-SCREEN TEXT]", "ON-SCREEN TEXT:", "[ON-SCREEN TEXT:]"
    // It looks for "ON-SCREEN TEXT" optionally wrapped in brackets and optionally followed by a colon.
    const regex = /(?:\[?ON-SCREEN TEXT\]?:?)\s*(.+?)(?=(?:\[?ON-SCREEN TEXT\]?:?)|$)/gis;

    let match;
    while ((match = regex.exec(text)) !== null) {
        const full = match[1].trim();
        const lines = full.split(/\n/).filter(Boolean);
        // Clean up the cue by removing any lingering brackets or colons that might have slipped through
        let cue = lines[0] || "";
        cue = cue.replace(/^\[?ON-SCREEN TEXT\]?:?\s*/i, '').trim();

        // Filter out any lines that look like [B-ROLL: ...] so TTS doesn't read them
        const bodyLines = lines.slice(1).filter(line => !line.match(/\[B-ROLL:/i));
        const body = bodyLines.join("\n").trim();

        if (cue || body) chunks.push({ cue, text: body });
    }
    if (chunks.length === 0) {
        chunks.push({ cue: "Full Script (No Markers Found)", text: text.trim() });
    }
    return chunks;
}

export default function ScriptPage() {
    const router = useRouter();
    const { topicInput, setTopicInput, scriptText, setScriptText, setParsedChunks, setStep, length } = useStudioStore();
    const { geminiApiKey } = useSettingsStore();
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
            const systemBlock = currentPersona?.rolePrompt
                ? `[SYSTEM INSTRUCTION]\n${currentPersona.rolePrompt}\n\n`
                : `[SYSTEM INSTRUCTION]\nคุณคือ Storyteller ผู้เชี่ยวชาญสร้างสคริปต์ YouTube\n\n`;

            // Map minutes to character ranges (from main.js legacy)
            const LENGTH_MAP: Record<string, { min: number, max: number, label: string }> = {
                '5-8': { min: 2500, max: 4000, label: '5-8 นาที' },
                '8-10': { min: 4000, max: 5000, label: '8-10 นาที' },
                '16-20': { min: 8000, max: 10000, label: '16-20 นาที' },
                '20-30': { min: 12000, max: 15000, label: '20-30 นาที' }
            };

            let lengthInstruction = "ความยาวที่ต้องการ: ไม่ระบุ";
            if (length && LENGTH_MAP[length]) {
                const len = LENGTH_MAP[length];
                lengthInstruction = `ความยาวรดับที่ต้องการ: ${len.label} (ประมาณ ${len.min.toLocaleString()}-${len.max.toLocaleString()} ตัวอักษร)`;
            }

            const prompt = `${systemBlock}หัวข้อ: ${topicInput}

[Content Density Rule]
อัตราส่วนเนื้อหาต่อเวลา:
- 1 นาที = ประมาณ 140-160 คำ (ภาษาไทย) หรือประมาณ 500 ตัวอักษร
- หากผู้ใช้กำหนดเวลา 10 นาที = สคริปต์ต้องมีประมาณ 1,400-1,600 คำ
- บังคับความยาวขั้นต่ำตาม Requirement (สำคัญมาก ห้ามเขียนน้อยกว่านี้เด็ดขาด):
  * ${lengthInstruction}
  (หากเนื้อหาสั้นเกินไป ให้บังคับขยายความโดยเพิ่ม Case Study เชิงลึก, ผลกระทบระยะยาว, หรือแตกประเด็นย่อยในแต่ละข้อให้ละเอียดยิบ)
- ห้ามเขียนสั้นกว่าเกณฑ์ขั้นต่ำเด็ดขาด และห้ามยืดเยื้อจนเกินเกณฑ์สูงสุด

สร้างสคริปต์ภาษาไทยที่สมบูรณ์ โดยแบ่งฉากตามลักษณะหัวข้อหลักเท่านั้นด้วยรูปแบบ:
[ON-SCREEN TEXT]: ชื่อหัวข้อหลัก
(เนื้อหาพากย์ของหัวข้อนั้นๆ รวมกันเป็นก้อนเดียว ห้ามซอยย่อย)

เขียนเป็นภาษาไทยที่เป็นธรรมชาติสำหรับ YouTube`;

            const result = await callAI(prompt);
            setScriptText(result);
            const chunks = parseScript(result);
            setParsedChunks(chunks.map((c) => ({ ...c, visualCues: [{ prompt: "" }] })));
        } catch (e: unknown) {
            setError(`เกิดข้อผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setLoading(false);
        }
    }

    function goNext() {
        if (!scriptText) return;
        const chunks = parseScript(scriptText);
        setParsedChunks(chunks.map((c) => ({ ...c, visualCues: [{ prompt: "" }] })));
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
        </div>
    );
}
