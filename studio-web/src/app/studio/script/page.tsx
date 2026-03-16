"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Scroll, Loader2, ArrowLeft, ArrowRight, PenLine } from "lucide-react";
import { useStudioStore, useSettingsStore, usePersonaStore } from "@/lib/store";
import { callAI } from "@/lib/api";

// Parse script into scene chunks by [ON-SCREEN TEXT] markers
function parseScript(text: string) {
    const chunks: { cue: string; text: string }[] = [];
    const regex = /\[ON-SCREEN TEXT\]:\s*(.+?)(?=\[ON-SCREEN TEXT\]:|$)/gis;
    let match;
    while ((match = regex.exec(text)) !== null) {
        const full = match[1].trim();
        const lines = full.split(/\n/).filter(Boolean);
        const cue = lines[0];
        const body = lines.slice(1).join("\n").trim();
        if (cue) chunks.push({ cue, text: body });
    }
    if (chunks.length === 0) {
        chunks.push({ cue: "Full Script", text: text.trim() });
    }
    return chunks;
}

export default function ScriptPage() {
    const router = useRouter();
    const { topicInput, setTopicInput, scriptText, setScriptText, setParsedChunks, setStep } = useStudioStore();
    const { geminiApiKey } = useSettingsStore();
    const { storyPersonas } = usePersonaStore();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [selectedPersona, setSelectedPersona] = useState<string>("");

    const personaNames = Object.keys(storyPersonas);

    async function handleGenerate() {
        if (!topicInput.trim()) return setError("กรุณาระบุหัวข้อ");
        if (!geminiApiKey) return setError("กรุณาใส่ Gemini API Key");
        setError(""); setLoading(true);
        try {
            const personaData = selectedPersona ? storyPersonas[selectedPersona] : null;
            const systemBlock = personaData
                ? `[SYSTEM INSTRUCTION]\n${personaData.storyRole}\n\n`
                : `[SYSTEM INSTRUCTION]\nคุณคือ Storyteller ผู้เชี่ยวชาญสร้างสคริปต์ YouTube\n\n`;

            const prompt = `${systemBlock}หัวข้อ: ${topicInput}

สร้างสคริปต์ภาษาไทยที่สมบูรณ์ โดยแบ่งทุกฉากด้วยรูปแบบ:
[ON-SCREEN TEXT]: ชื่อฉาก
(เนื้อหาพากย์ของฉากนั้น)

สร้างประมาณ 5-8 ฉาก เขียนเป็นภาษาไทยที่เป็นธรรมชาติสำหรับ YouTube`;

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
                            บทบาท (Story Persona)
                            <span className="ml-2 text-xs text-slate-500">— เพิ่มบทบาทได้ที่หน้า Story Engine</span>
                        </label>
                        <select
                            value={selectedPersona}
                            onChange={(e) => setSelectedPersona(e.target.value)}
                            className="w-full bg-white/8 border border-white/15 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-400"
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
