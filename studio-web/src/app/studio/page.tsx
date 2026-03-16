"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, Loader2, ArrowRight } from "lucide-react";
import { useStudioStore, useSettingsStore } from "@/lib/store";
import { callAI } from "@/lib/api";

const LENGTH_OPTIONS = [
    { value: "5-8", label: "5-8 นาที (Short)" },
    { value: "8-10", label: "8-10 นาที (Standard)" },
    { value: "10-13", label: "10-13 นาที (Medium)" },
    { value: "13-16", label: "13-16 นาที (Long)" },
];

export default function IdeatorPage() {
    const router = useRouter();
    const { ideaInput, setIdeaInput, setGeneratedIdeas, generatedIdeas, setSelectedIdea, setTopicInput, setStep } = useStudioStore();
    const { geminiApiKey } = useSettingsStore();

    const [length, setLength] = useState("8-10");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleGenerate() {
        if (!ideaInput.trim()) return setError("กรุณาระบุสิ่งที่ต้องการให้ AI คิดหัวข้อ");
        if (!geminiApiKey) return setError("กรุณาใส่ Gemini API Key ในหน้าตั้งค่าก่อน");
        setError(""); setLoading(true);
        try {
            const prompt = `[SYSTEM] คุณคือผู้เชี่ยวชาญคิดหัวข้อคลิป YouTube
[USER] ${ideaInput}
[REQUIREMENT] ความยาว: ${length} นาที
[OUTPUT FORMAT] ตอบเป็น JSON array ONLY ไม่มีข้อความอื่น:
[{"title":"...","description":"...","hook":"..."}]
ขอ 5 ตัวเลือก ทุกอย่างเป็นภาษาไทย`;

            const raw = await callAI(prompt);
            const match = raw.match(/\[[\s\S]*\]/);
            const ideas = JSON.parse(match ? match[0] : raw);
            setGeneratedIdeas(ideas);
        } catch (e: unknown) {
            setError(`เกิดข้อผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setLoading(false);
        }
    }

    function selectIdea(idea: { title: string; description: string; hook: string }) {
        setSelectedIdea(idea);
        setTopicInput(idea.title);
        setStep(2);
        router.push("/studio/script");
    }

    return (
        <div className="step-panel space-y-6 pt-4">
            <div className="glass-card p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Lightbulb className="text-yellow-400" size={20} />
                    กล่อง 1: AI คิดหัวข้อ (Ideator)
                </h2>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm text-slate-400 mb-2">สิ่งที่ต้องการให้ AI คิดหัวข้อ</label>
                        <textarea
                            rows={3}
                            value={ideaInput}
                            onChange={(e) => setIdeaInput(e.target.value)}
                            placeholder="เช่น: ขอหัวข้อเกี่ยวกับการพัฒนาตัวเอง, ขอ Idea คลิปเกี่ยวกับ AI..."
                        />
                    </div>
                    <div>
                        <label className="block text-sm text-slate-400 mb-2">ความยาวเป้าหมาย</label>
                        <select value={length} onChange={(e) => setLength(e.target.value)}>
                            {LENGTH_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </select>
                    </div>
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

            {/* Idea Cards */}
            {generatedIdeas.length > 0 && (
                <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-300">✨ เลือกหัวข้อที่ชอบ</h3>
                    {generatedIdeas.map((idea, i) => (
                        <div key={i} className="glass-card p-4 hover:border-purple-500/40 transition-all cursor-pointer group" onClick={() => selectIdea(idea)}>
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 text-xs flex items-center justify-center font-bold">{i + 1}</span>
                                        <h4 className="font-semibold text-white group-hover:text-purple-300 transition-colors">{idea.title}</h4>
                                    </div>
                                    <p className="text-sm text-slate-400 mb-2">{idea.description}</p>
                                    {idea.hook && <p className="text-xs text-slate-500 italic">"{idea.hook}"</p>}
                                </div>
                                <button className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/40 transition-all flex items-center gap-1">
                                    เลือก <ArrowRight size={12} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
