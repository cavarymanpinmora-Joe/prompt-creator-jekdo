"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, Loader2, ArrowLeft, ArrowRight, Upload, X, Wand2 } from "lucide-react";
import { useStudioStore, useSettingsStore } from "@/lib/store";
import { callAI, generateImage } from "@/lib/api";

export default function VisualsPage() {
    const router = useRouter();
    const { parsedChunks, dnaCoverUrl, setDnaCover, updateVisualCue, setStep } = useStudioStore();
    const { imageProvider, setSettings } = useSettingsStore();
    const [aspect, setAspect] = useState("16:9");
    const [localProvider, setLocalProvider] = useState<'flux' | 'kie' | 'google'>(imageProvider);
    const [generatingAll, setGeneratingAll] = useState(false);
    const [generatingProgress, setGeneratingProgress] = useState<{ current: number; total: number } | null>(null);
    const [generatingIdx, setGeneratingIdx] = useState<string | null>(null);
    const [error, setError] = useState("");
    const dnaInputRef = useRef<HTMLInputElement>(null);

    // Label lookup for model names
    const MODEL_LABELS: Record<string, string> = {
        google: '🔷 Google AI — Nano Banana 2',
        kie:    '🟣 Kie.ai — nano-banana-2',
        flux:   '⚡ Flux — Dev / Phoenix (Cloudflare)',
    };

    function handleDnaUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        setDnaCover(file, url);
    }

    async function generatePromptForChunk(chunkIdx: number): Promise<string> {
        const chunk = parsedChunks[chunkIdx];
        const prompt = await callAI(`สร้าง image prompt ภาษาอังกฤษสำหรับฉากนี้ (ไม่เกิน 150 คำ):
ชื่อฉาก: ${chunk.cue}
เนื้อหา: ${chunk.text}
สไตล์: cinematic, professional, dramatic lighting
ตอบเฉพาะ prompt เท่านั้น`);
        return prompt.trim();
    }

    async function handleGenerateImage(chunkIdx: number) {
        setGeneratingIdx(`${chunkIdx}`);
        setError("");
        // Temporarily set imageProvider to localProvider for this call
        setSettings({ imageProvider: localProvider });
        try {
            let prompt = parsedChunks[chunkIdx].visualCues?.[0]?.prompt;
            if (!prompt) {
                prompt = await generatePromptForChunk(chunkIdx);
                updateVisualCue(chunkIdx, 0, { prompt });
            }
            const imageUrl = await generateImage(prompt, aspect);
            updateVisualCue(chunkIdx, 0, { imageUrl });
        } catch (e: unknown) {
            setError(`Scene ${chunkIdx + 1}: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setGeneratingIdx(null);
        }
    }

    async function generateAll() {
        setGeneratingAll(true); setError("");
        const total = parsedChunks.length;
        for (let i = 0; i < total; i++) {
            setGeneratingProgress({ current: i + 1, total });
            await handleGenerateImage(i);
        }
        setGeneratingAll(false);
        setGeneratingProgress(null);
    }

    return (
        <div className="step-panel space-y-6 pt-4">
            {/* Settings bar */}
            <div className="glass-card p-4 flex gap-4 flex-wrap">
                <div className="flex-1 min-w-[180px]">
                    <label className="block text-xs text-slate-400 mb-1">สัดส่วนภาพ</label>
                    <select value={aspect} onChange={(e) => setAspect(e.target.value)}>
                        <option value="1:1">Square (1:1)</option>
                        <option value="9:16">Vertical (9:16) - Shorts</option>
                        <option value="16:9">Horizontal (16:9) - YouTube</option>
                    </select>
                </div>
                <div className="flex-1 min-w-[200px]">
                    <label className="block text-xs text-slate-400 mb-1">Image Model</label>
                    <select
                        value={localProvider}
                        onChange={(e) => setLocalProvider(e.target.value as 'flux' | 'kie' | 'google')}
                        className="w-full"
                    >
                        <option value="google">🔷 Google AI — Nano Banana 2</option>
                        <option value="kie">🟣 Kie.ai — nano-banana-2</option>
                        <option value="flux">⚡ Flux — Dev / Phoenix</option>
                    </select>
                </div>
                {localProvider !== imageProvider && (
                    <div className="flex items-end pb-0.5">
                        <span className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-lg">
                            ⚠️ ต่างจาก Settings ({MODEL_LABELS[imageProvider]})
                        </span>
                    </div>
                )}
            </div>

            {/* DNA Cover Upload */}
            <div className="glass-card p-4" style={{ background: "linear-gradient(135deg, rgba(139,92,246,0.1), rgba(79,70,229,0.05))", borderColor: "rgba(139,92,246,0.3)" }}>
                <h3 className="font-semibold text-purple-300 mb-3 flex items-center gap-2">
                    <span>🧬</span> อัพโหลด DNA Cover Image (พื้นหลัง Layer 0)
                </h3>
                <div className="flex items-center gap-4">
                    <div className="w-32 h-20 rounded-lg overflow-hidden bg-black/30 border border-white/10 flex-shrink-0 flex items-center justify-center">
                        {dnaCoverUrl
                            ? <img src={dnaCoverUrl} alt="DNA Cover" className="w-full h-full object-cover" />
                            : <ImageIcon size={24} className="text-white/20" />}
                    </div>
                    <div className="flex flex-col gap-2">
                        <button onClick={() => dnaInputRef.current?.click()} className="px-4 py-2 rounded-lg text-sm font-medium bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/40 transition-all flex items-center gap-2">
                            <Upload size={14} /> อัพโหลดภาพปก DNA
                        </button>
                        {dnaCoverUrl && (
                            <button onClick={() => setDnaCover(null, null)} className="px-4 py-2 rounded-lg text-xs text-red-400 border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 transition-all flex items-center gap-2">
                                <X size={12} /> ลบ
                            </button>
                        )}
                    </div>
                </div>
                <input ref={dnaInputRef} type="file" accept="image/*" className="hidden" onChange={handleDnaUpload} />
            </div>

            {/* Generate All */}
            <button
                onClick={generateAll}
                disabled={generatingAll || !!generatingIdx || parsedChunks.length === 0}
                className="w-full py-3 rounded-xl font-semibold text-amber-300 bg-amber-600/20 border border-amber-500/30 hover:bg-amber-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
                {generatingAll ? (
                    <><Loader2 size={16} className="animate-spin" /> กำลังสร้างทั้งหมด...{generatingProgress ? ` (${generatingProgress.current}/${generatingProgress.total})` : ''}</>
                ) : (
                    <><Wand2 size={16} /> สร้างภาพทั้งหมด{parsedChunks.length > 0 ? ` (${parsedChunks.length} ฉาก)` : ''}</>
                )}
            </button>
            {error && <p className="text-red-400 text-sm">{error}</p>}


            {/* Per-scene cards */}
            {parsedChunks.length === 0 ? (
                <div className="glass-card p-8 text-center text-slate-500">← กรุณากลับไปสร้างบทที่ กล่อง 2 ก่อน</div>
            ) : (
                <div className="space-y-4">
                    {parsedChunks.map((chunk, i) => {
                        const cue = chunk.visualCues?.[0];
                        const loading = generatingIdx === `${i}`;
                        return (
                            <div key={i} className="glass-card p-4">
                                <div className="flex items-start gap-3">
                                    {/* Image preview */}
                                    <div className="w-24 h-16 rounded-lg overflow-hidden bg-black/40 border border-white/10 flex-shrink-0 flex items-center justify-center">
                                        {cue?.imageUrl
                                            ? <img src={cue.imageUrl} alt={chunk.cue} className="w-full h-full object-cover" />
                                            : loading
                                                ? <Loader2 size={18} className="text-slate-500 animate-spin" />
                                                : <ImageIcon size={18} className="text-white/20" />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <span className="text-xs font-bold text-amber-400">[{chunk.cue}]</span>
                                        <textarea
                                            rows={2}
                                            value={cue?.prompt || ""}
                                            onChange={(e) => updateVisualCue(i, 0, { prompt: e.target.value })}
                                            placeholder="Image prompt (แก้ไขได้)"
                                            className="mt-1 text-xs"
                                        />
                                        <button
                                            onClick={() => handleGenerateImage(i)}
                                            disabled={!!generatingIdx}
                                            className="mt-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-600/20 border border-amber-500/30 text-amber-300 hover:bg-amber-600/40 transition-all flex items-center gap-1"
                                        >
                                            {loading ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
                                            {loading ? "กำลังสร้าง..." : "สร้างภาพ"}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Navigation */}
            <div className="flex gap-3">
                <button onClick={() => { setStep(3); router.push("/studio/voice"); }} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400 border border-white/10 hover:bg-white/5 transition-all flex items-center justify-center gap-2">
                    <ArrowLeft size={14} /> กลับ
                </button>
                <button onClick={() => { setStep(5); router.push("/studio/export"); }} className="flex-[2] py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-amber-500/80 to-orange-500/80 hover:from-amber-400/80 hover:to-orange-400/80 transition-all flex items-center justify-center gap-2">
                    ถัดไป: ส่งออก <ArrowRight size={14} />
                </button>
            </div>
        </div>
    );
}
