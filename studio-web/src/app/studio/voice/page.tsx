"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, Loader2, ArrowLeft, ArrowRight, Volume2 } from "lucide-react";
import { useStudioStore } from "@/lib/store";
import { generateTTS } from "@/lib/api";

const GEMINI_VOICES = [
    { id: "Kore", label: "Kore (ชาย - เป็นทางการ)" },
    { id: "Charon", label: "Charon (ชาย - ทรงพลัง)" },
    { id: "Fenrir", label: "Fenrir (ชาย - หนักแน่น)" },
    { id: "Aoede", label: "Aoede (หญิง - นุ่มนวล)" },
    { id: "Leda", label: "Leda (หญิง - สดใส)" },
    { id: "Puck", label: "Puck (หญิง - กระฉับกระเฉง)" },
];

export default function VoicePage() {
    const router = useRouter();
    const { parsedChunks, updateChunk, setStep } = useStudioStore();
    const [selectedVoice, setSelectedVoice] = useState("Kore");
    const [generatingAll, setGeneratingAll] = useState(false);
    const [generatingProgress, setGeneratingProgress] = useState<{ current: number; total: number } | null>(null);
    const [loadingIdx, setLoadingIdx] = useState<number | null>(null);
    const [error, setError] = useState("");

    async function generateVoiceForChunk(idx: number) {
        const chunk = parsedChunks[idx];
        if (!chunk?.text) return;
        setLoadingIdx(idx);
        try {
            const buffer = await generateTTS(chunk.text, selectedVoice);
            const blob = new Blob([buffer], { type: "audio/wav" });
            const url = URL.createObjectURL(blob);
            updateChunk(idx, { audioBlob: blob, audioUrl: url, audioFilename: `scene_${idx + 1}.wav` });
        } catch (e: unknown) {
            setError(`Scene ${idx + 1}: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setLoadingIdx(null);
        }
    }

    async function generateAll() {
        setGeneratingAll(true); setError("");
        const total = parsedChunks.length;
        for (let i = 0; i < total; i++) {
            setGeneratingProgress({ current: i + 1, total });
            await generateVoiceForChunk(i);
        }
        setGeneratingAll(false);
        setGeneratingProgress(null);
    }


    return (
        <div className="step-panel space-y-6 pt-4">
            <div className="glass-card p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Mic className="text-purple-400" size={20} />
                    กล่อง 3: AI สร้างเสียง (TTS)
                </h2>

                <div className="mb-4">
                    <label className="block text-sm text-slate-400 mb-2">เลือกเสียง</label>
                    <select value={selectedVoice} onChange={(e) => setSelectedVoice(e.target.value)}>
                        {GEMINI_VOICES.map((v) => (
                            <option key={v.id} value={v.id}>{v.label}</option>
                        ))}
                    </select>
                </div>

                {error && <p className="text-red-400 text-sm mb-3">{error}</p>}

                <button
                    onClick={generateAll}
                    disabled={generatingAll || parsedChunks.length === 0}
                    className="w-full py-3 rounded-xl font-semibold text-purple-300 bg-purple-600/20 border border-purple-500/30 hover:bg-purple-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {generatingAll ? (
                        <><Loader2 size={16} className="animate-spin" /> กำลังสร้างเสียงทั้งหมด...{generatingProgress ? ` (${generatingProgress.current}/${generatingProgress.total})` : ''}</>
                    ) : (
                        <><Volume2 size={16} /> สร้างเสียงทั้งหมด{parsedChunks.length > 0 ? ` (${parsedChunks.length} ฉาก)` : ''}</>
                    )}
                </button>

                {/* Audio completion summary */}
                {parsedChunks.length > 0 && (() => {
                    const doneCount = parsedChunks.filter(c => c.audioBlob).length;
                    const color = doneCount === parsedChunks.length ? 'text-green-400 bg-green-500/10 border-green-500/20' : 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
                    return (
                        <div className={`mt-3 px-4 py-2 rounded-xl border text-sm flex items-center gap-2 ${color}`}>
                            <Volume2 size={14} />
                            เสียงพร้อมแล้ว: <strong>{doneCount}/{parsedChunks.length} ฉาก</strong>
                            {doneCount === parsedChunks.length && ' ✅ พร้อม Export!'}
                        </div>
                    );
                })()}
            </div>

            {/* Per-scene chunks */}
            {parsedChunks.length === 0 ? (
                <div className="glass-card p-8 text-center text-slate-500">
                    ← กรุณากลับไปสร้างบทที่ กล่อง 2 ก่อน

                </div>
            ) : (
                <div className="space-y-3">
                    {parsedChunks.map((chunk, i) => (
                        <div key={i} className="glass-card p-4">
                            <div className="flex items-start justify-between gap-3 mb-2">
                                <div className="flex-1">
                                    <span className="text-xs font-bold text-purple-400 uppercase tracking-wide">[{chunk.cue}]</span>
                                    <p className="text-sm text-slate-300 mt-1 line-clamp-2">{chunk.text}</p>
                                </div>
                                <button
                                    onClick={() => generateVoiceForChunk(i)}
                                    disabled={loadingIdx === i}
                                    className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/40 transition-all flex items-center gap-1"
                                >
                                    {loadingIdx === i ? <Loader2 size={12} className="animate-spin" /> : <Volume2 size={12} />}
                                    {loadingIdx === i ? "..." : "สร้างเสียง"}
                                </button>
                            </div>
                            {chunk.audioUrl && (
                                <audio controls src={chunk.audioUrl} className="w-full h-8 mt-2" style={{ accentColor: '#8b5cf6' }} />
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Navigation */}
            <div className="flex gap-3">
                <button onClick={() => { setStep(2); router.push("/studio/script"); }} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400 border border-white/10 hover:bg-white/5 transition-all flex items-center justify-center gap-2">
                    <ArrowLeft size={14} /> กลับ
                </button>
                <button onClick={() => { setStep(4); router.push("/studio/visuals"); }} className="flex-[2] py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center justify-center gap-2">
                    ถัดไป: สร้างภาพ <ArrowRight size={14} />
                </button>
            </div>
        </div>
    );
}
