"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, Loader2, ArrowLeft, ArrowRight, Upload, X, Wand2, Copy, FileText, FolderOpen } from "lucide-react";
import { useStudioStore, useSettingsStore, usePersonaStore } from "@/lib/store";
import { callAI, generateImage } from "@/lib/api";
import LoadingOverlay from "@/components/LoadingOverlay";

export default function VisualsPage() {
    const router = useRouter();
    const {
        parsedChunks, dnaCoverUrl, setDnaCover, updateVisualCue,
        updateChunk, setStep, activeChunks, setActiveChunks, activeCues, setActiveCues,
        shortMode, visualFlowMode, setVisualFlowMode
    } = useStudioStore();
    const { imageProvider, fluxModel, fluxBaseUrl, kieImageModel, googleImageModel, wavespeedImageModel, setSettings } = useSettingsStore();
    const { studioPersonas, activeStudioPersona } = usePersonaStore();
    const [aspect, setAspect] = useState("16:9");

    // Auto-lock 9:16 when Short Mode is on
    useEffect(() => {
        if (shortMode) setAspect("9:16");
    }, [shortMode]);
    const [generatingIdx, setGeneratingIdx] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [generatingAll, setGeneratingAll] = useState(false);
    const [generatingProgress, setGeneratingProgress] = useState<{ current: number; total: number } | null>(null);
    const [enlargedImage, setEnlargedImage] = useState<string | null>(null);

    useEffect(() => {
        setActiveChunks(prev => {
            if (prev.length === parsedChunks.length) return prev;
            const next = [...prev];
            while (next.length < parsedChunks.length) next.push(true);
            return next;
        });

        setActiveCues(prev => {
            const next = { ...prev };
            let changed = false;
            parsedChunks.forEach((chunk, cIdx) => {
                if (chunk.visualCues && chunk.visualCues.length > 0) {
                    chunk.visualCues.forEach((_, vIdx) => {
                        const key = `${cIdx}-${vIdx}`;
                        if (next[key] === undefined) {
                            next[key] = true;
                            changed = true;
                        }
                    });
                } else {
                    const key = `${cIdx}-default`;
                    if (next[key] === undefined) {
                        next[key] = true;
                        changed = true;
                    }
                }
            });
            return changed ? next : prev;
        });
    }, [parsedChunks]);

    const dnaInputRef = useRef<HTMLInputElement>(null);
    const bulkImportRef = useRef<HTMLInputElement>(null);

    // Label lookup for model names
    const MODEL_LABELS: Record<string, string> = {
        google: '🔷 Google AI — Nano Banana 2',
        kie: '🟣 Kie.ai — nano-banana-2',
        flux: '⚡ Flux — Dev / Phoenix (Cloudflare)',
    };

    function handleDnaUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        setDnaCover(file, url);
    }

    async function generatePromptForChunk(chunkIdx: number, cueIdx?: number): Promise<string> {
        const chunk = parsedChunks[chunkIdx];

        if (cueIdx !== undefined) {
            const cue = chunk.visualCues?.[cueIdx];
            if (cue?.prompt) return cue.prompt.trim();
        } else {
            if (chunk.imagePrompt) return chunk.imagePrompt.trim();
        }

        const persona = studioPersonas[activeStudioPersona];
        const promptTemplate = persona?.packagingPrompt || "";

        // Try to extract Section 6 (Image Prompt) from Box 3
        const promptMatch = promptTemplate.match(/Image Prompt:\s*"(.*?)"/s);
        const negativeMatch = promptTemplate.match(/Negative Prompt:\s*"(.*?)"/s);
        const imageGuideline = promptMatch ? promptMatch[1] : "cinematic, professional, dramatic lighting, 8k";
        const negativeGuideline = negativeMatch ? negativeMatch[1] : "";

        const prompt = await callAI(`[TASK] สร้าง image prompt ภาษาอังกฤษเพียง 1 ประโยค (ไม่เกิน 100 คำ) สำหรับฉากวิดีโอ โดยอิงจากเนื้อหาและสไตล์ของช่อง
[ฉาก]: ${chunk.cue}
[เนื้อหาบทพูด]: ${chunk.text}
[สไตล์ของช่อง (DNA)]: ${imageGuideline}
${negativeGuideline ? `[สิ่งที่ห้ามมีในภาพ]: ${negativeGuideline}` : ""}

[คำแนะนำพิเศษ]:
- ห้ามมีตัวอักษรหรือข้อความในภาพ
- ตอบกลับเฉพาะตัว Text ของ prompt เท่านั้น ห้ามเกริ่นนำ
- เน้นความต่อเนื่องของสไตล์ตาม DNA`);
        return prompt.trim();
    }

    async function handleGenerateImage(chunkIdx: number, cueIdx?: number) {
        setGeneratingIdx(cueIdx !== undefined ? `${chunkIdx}-${cueIdx}` : `${chunkIdx}-default`);
        setError("");
        try {
            let prompt = cueIdx !== undefined ? parsedChunks[chunkIdx].visualCues?.[cueIdx]?.prompt : parsedChunks[chunkIdx].imagePrompt;
            if (!prompt) {
                prompt = await generatePromptForChunk(chunkIdx, cueIdx);
                if (cueIdx !== undefined) {
                    updateVisualCue(chunkIdx, cueIdx, { prompt });
                } else {
                    updateChunk(chunkIdx, { imagePrompt: prompt });
                }
            }
            const imageUrl = await generateImage(prompt, aspect);
            if (cueIdx !== undefined) {
                updateVisualCue(chunkIdx, cueIdx, { imageUrl });
            } else {
                updateChunk(chunkIdx, { imageUrl });
            }
        } catch (e: unknown) {
            setError(`Scene ${chunkIdx + 1}${cueIdx !== undefined ? `.${cueIdx + 1}` : ''}: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setGeneratingIdx(null);
        }
    }

    async function generateAll() {
        setGeneratingAll(true); setError("");
        // Count total cues across all chunks
        const allCues: { cIdx: number; vIdx?: number }[] = [];
        parsedChunks.forEach((chunk, cIdx) => {
            if (activeChunks[cIdx] === false) return; // Skip deactivated scenes

            if (chunk.visualCues && chunk.visualCues.length > 0) {
                chunk.visualCues.forEach((_, vIdx) => {
                    if (activeCues[`${cIdx}-${vIdx}`] !== false) {
                        allCues.push({ cIdx, vIdx });
                    }
                });
            } else {
                if (activeCues[`${cIdx}-default`] !== false) {
                    allCues.push({ cIdx, vIdx: undefined });
                }
            }
        });

        const total = allCues.length;
        for (let i = 0; i < total; i++) {
            const { cIdx, vIdx } = allCues[i];
            setGeneratingProgress({ current: i + 1, total });
            await handleGenerateImage(cIdx, vIdx);
        }
        setGeneratingAll(false);
        setGeneratingProgress(null);
    }

    const handleCopyPrompt = async (promptText: string) => {
        try {
            await navigator.clipboard.writeText(promptText || "");
        } catch (err) { }
    };

    function handleExportPrompts() {
        const lines: string[] = ['B-ROLL PROMPTS EXPORT', '======================', ''];
        let globalIdx = 1;
        parsedChunks.forEach((chunk, i) => {
            const sceneNum = String(i + 1).padStart(2, '0');
            if (chunk.visualCues && chunk.visualCues.length > 0) {
                const totalCues = chunk.visualCues.filter(c => c.prompt).length;
                let cueIdx = 0;
                chunk.visualCues.forEach((cue) => {
                    if (cue.prompt) {
                        cueIdx++;
                        lines.push(`${String(globalIdx).padStart(2, '0')} — ฉาก ${sceneNum} — B-ROLL ${cueIdx}/${totalCues}: ${chunk.cue}`);
                        lines.push(cue.prompt);
                        lines.push('');
                        globalIdx++;
                    }
                });
            }
        });
        if (globalIdx === 1) { alert('ยังไม่มี B-ROLL prompt ในสคริปต์'); return; }
        const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'broll-prompts.txt';
        document.body.appendChild(a); a.click();
        document.body.removeChild(a); URL.revokeObjectURL(url);
    }

    function handleBulkImport(e: React.ChangeEvent<HTMLInputElement>) {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        // Build ordered list of cues with prompts (1-indexed, matching export)
        const allCues: { chunkIdx: number; cueIdx: number }[] = [];
        parsedChunks.forEach((chunk, i) => {
            if (chunk.visualCues && chunk.visualCues.length > 0) {
                chunk.visualCues.forEach((cue, j) => {
                    if (cue.prompt) allCues.push({ chunkIdx: i, cueIdx: j });
                });
            }
        });

        files.forEach((file) => {
            // Parse leading number from filename e.g. "03-ฉาก..." → slot 3
            const match = file.name.match(/^(\d+)/);
            const slotNum = match ? parseInt(match[1], 10) : null;
            const target = slotNum !== null ? allCues[slotNum - 1] : null;
            if (!target) return;
            const reader = new FileReader();
            reader.onload = (ev) => updateVisualCue(target.chunkIdx, target.cueIdx, { imageUrl: ev.target?.result as string });
            reader.readAsDataURL(file);
        });
        e.target.value = '';
    }

    const handleUploadFile = (chunkIdx: number, cueIdx: number | undefined, event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            const dataUrl = e.target?.result as string;
            if (cueIdx !== undefined) {
                updateVisualCue(chunkIdx, cueIdx, { imageUrl: dataUrl });
            } else {
                updateChunk(chunkIdx, { imageUrl: dataUrl });
            }
        };
        reader.readAsDataURL(file);
    };

    const activeSceneCount = parsedChunks.filter((_, idx) => activeChunks[idx] !== false).length;
    const totalVisualTargets = parsedChunks.reduce((count, chunk) => count + (chunk.visualCues && chunk.visualCues.length > 0 ? chunk.visualCues.length : 1), 0);
    const enabledVisualTargets = parsedChunks.reduce((count, chunk, chunkIdx) => {
        if (chunk.visualCues && chunk.visualCues.length > 0) {
            return count + chunk.visualCues.filter((_, cueIdx) => activeCues[`${chunkIdx}-${cueIdx}`] !== false).length;
        }
        return count + (activeCues[`${chunkIdx}-default`] !== false ? 1 : 0);
    }, 0);

    return (
        <div className="step-panel pt-4">
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(300px,1.5fr)_minmax(0,3.5fr)]">
                <div className="space-y-4 xl:sticky xl:top-24">
                    <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.16)]">
                        <div>
                            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Image Settings</div>
                            <h2 className="mt-2 text-xl font-bold text-white">ตั้งค่าการสร้างภาพ</h2>                            
                        </div>
                        <div className="mt-5 space-y-4">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-200">สัดส่วนภาพ {shortMode && <span className="text-pink-400 font-medium">🎬 Short Mode</span>}</label>
                                <select value={aspect} onChange={(e) => setAspect(e.target.value)} disabled={shortMode} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-400">
                                    <option value="1:1">Square (1:1)</option>
                                    <option value="9:16">Vertical (9:16) - Shorts</option>
                                    <option value="16:9">Horizontal (16:9) - YouTube (Flux/Kie)</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-200">เลือกค่าย (Provider)</label>
                                <select
                                    value={imageProvider}
                                    onChange={(e) => setSettings({ imageProvider: e.target.value as 'flux' | 'kie' | 'google' | 'wavespeed' })}
                                    className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-400"
                                >
                                    <option value="google">🔷 Google AI</option>
                                    <option value="kie">🟣 Kie.ai</option>
                                    <option value="flux">⚡ Flux / Phoenix</option>
                                    <option value="wavespeed">🌊 WaveSpeed</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-200">ผู้ช่วยถ่ายภาพ (AI Model)</label>
                                {imageProvider === 'flux' && (
                                    <select
                                        value={fluxModel}
                                        onChange={(e) => setSettings({ fluxModel: e.target.value })}
                                        className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white"
                                    >
                                        <option value="flux">FLUX (เร็ว & เนียน)</option>
                                        <option value="phoenix">Phoenix (Cinematic)</option>
                                    </select>
                                )}
                                {imageProvider === 'flux' && (
                                    <div className="mt-3">
                                        <label className="mb-2 block text-xs text-slate-500">Flux Base URL (สำหรับ Phoenix)</label>
                                        <input
                                            type="text"
                                            value={fluxBaseUrl}
                                            onChange={(e) => setSettings({ fluxBaseUrl: e.target.value })}
                                            placeholder="https://your-flux-api.com"
                                            className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-xs text-amber-200/80 placeholder:text-slate-600 focus:border-amber-500/50 outline-none transition-colors"
                                        />
                                    </div>
                                )}
                                {imageProvider === 'kie' && (
                                    <select
                                        value={kieImageModel}
                                        onChange={(e) => setSettings({ kieImageModel: e.target.value })}
                                        className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white"
                                    >
                                        <option value="nano-banana-2">nano-banana-2</option>
                                        <option value="gpt-image-1.5">GPT-Image-1.5</option>
                                    </select>
                                )}
                                {imageProvider === 'google' && (
                                    <select
                                        value={googleImageModel}
                                        onChange={(e) => setSettings({ googleImageModel: e.target.value })}
                                        className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white"
                                    >
                                        <option value="gemini-3.1-flash-image-preview">nano-banana-2</option>
                                    </select>
                                )}
                                {imageProvider === 'wavespeed' && (
                                    <select
                                        value={wavespeedImageModel}
                                        onChange={(e) => setSettings({ wavespeedImageModel: e.target.value })}
                                        className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white"
                                    >
                                        <option value="wavespeed-ai/z-image/turbo">Z-Image Turbo (เร็ว)</option>
                                        <option value="wavespeed-ai/flux-2-klein-9b/text-to-image">FLUX.2 Klein 9B (คุณภาพสูง)</option>
                                        <option value="google/nano-banana-2/text-to-image">Google Nano Banana 2</option>
                                    </select>
                                )}
                            </div>

                            <button
                                onClick={generateAll}
                                disabled={generatingAll || !!generatingIdx || parsedChunks.length === 0}
                                className="w-full py-3.5 rounded-2xl font-semibold text-amber-300 bg-amber-600/20 border border-amber-500/30 hover:bg-amber-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {generatingAll ? (
                                    <><Loader2 size={16} className="animate-spin" /> กำลังสร้างทั้งหมด...{generatingProgress ? ` (${generatingProgress.current}/${generatingProgress.total})` : ''}</>
                                ) : (
                                    <><Wand2 size={16} /> สร้างภาพทั้งหมด{parsedChunks.length > 0 ? ` (${parsedChunks.length} ฉาก)` : ''}</>
                                )}
                            </button>

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    onClick={handleExportPrompts}
                                    disabled={parsedChunks.length === 0}
                                    className="py-2.5 rounded-2xl text-xs font-medium text-cyan-300 bg-cyan-600/10 border border-cyan-500/20 hover:bg-cyan-600/20 transition-all disabled:opacity-40 flex items-center justify-center gap-1.5"
                                >
                                    <FileText size={13} /> Export Prompts
                                </button>
                                <label className={`py-2.5 rounded-2xl text-xs font-medium text-violet-300 bg-violet-600/10 border border-violet-500/20 hover:bg-violet-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${parsedChunks.length === 0 ? 'opacity-40 pointer-events-none' : ''}`}>
                                    <FolderOpen size={13} /> Import ทั้งหมด
                                    <input ref={bulkImportRef} type="file" className="hidden" accept="image/*" multiple onChange={handleBulkImport} />
                                </label>
                            </div>
                            {error && <p className="text-sm text-red-400">{error}</p>}
                        </div>
                    </div>

                    <div className="rounded-[24px] border border-emerald-500/20 bg-emerald-500/[0.05] p-5 shadow-[0_16px_50px_rgba(0,0,0,0.16)]">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">Visual Flow</div>
                        <h3 className="mt-2 text-lg font-bold text-white">เลือกโหมดการไหลของภาพ</h3>
                        <div className="mt-4 grid gap-3">
                            <button
                                id="flow-mode-dna"
                                type="button"
                                onClick={() => setVisualFlowMode('dna_cover_loop')}
                                className={`rounded-2xl border px-4 py-3 text-left transition-all ${visualFlowMode !== 'story_flow' ? 'border-emerald-500/70 bg-emerald-500/10' : 'border-white/10 bg-black/20 hover:bg-white/[0.04]'}`}
                            >
                                <div className="text-sm font-semibold text-white">🧬 DNA Cover Loop</div>
                                <p className="mt-1 text-xs leading-5 text-slate-400">วนกลับ DNA Cover หลังทุก B-Roll</p>
                            </button>
                            <button
                                id="flow-mode-story"
                                type="button"
                                onClick={() => setVisualFlowMode('story_flow')}
                                className={`rounded-2xl border px-4 py-3 text-left transition-all ${visualFlowMode === 'story_flow' ? 'border-violet-500/70 bg-violet-500/10' : 'border-white/10 bg-black/20 hover:bg-white/[0.04]'}`}
                            >
                                <div className="text-sm font-semibold text-white">🌊 Story Flow</div>
                                <p className="mt-1 text-xs leading-5 text-slate-400">ค้าง B-Roll จนกว่า Trigger ถัดไป</p>
                            </button>
                        </div>
                    </div>

                    <div className="studio-nav-row">
                        <button onClick={() => { setStep(3); router.push("/studio/voice"); }} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400 border border-white/10 hover:bg-white/5 transition-all flex items-center justify-center gap-2">
                            <ArrowLeft size={14} /> กลับ
                        </button>
                        <button onClick={() => { setStep(5); router.push("/studio/export"); }} className="flex-[2] py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-amber-500/80 to-orange-500/80 hover:from-amber-400/80 hover:to-orange-400/80 transition-all flex items-center justify-center gap-2">
                            ถัดไป: ส่งออก <ArrowRight size={14} />
                        </button>
                    </div>
                </div>

                <div className="space-y-4">
            {/* Per-scene cards - New Horizontal Design */}
            {parsedChunks.length === 0 ? (
                <div className="rounded-[24px] border border-dashed border-white/12 bg-white/[0.03] p-8 text-center shadow-[0_16px_50px_rgba(0,0,0,0.12)]">← กรุณากลับไปสร้างบทที่ กล่อง 2 ก่อน</div>
            ) : (
                <div className="space-y-4">
                    <div className="overflow-hidden rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/[0.05] backdrop-blur-sm">
                        <div className="flex items-center justify-between border-b border-fuchsia-500/20 bg-fuchsia-950/20 px-5 py-3.5">
                            <span className="flex items-center gap-2 text-sm font-semibold text-fuchsia-100">
                                <span className="text-fuchsia-300">🧬</span> DNA Cover
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 py-3 px-5 transition-all hover:bg-white/[0.02]">
                            <div className="flex items-center gap-4 w-5/12 min-w-[280px]">
                                <div className="relative flex h-24 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-fuchsia-500/30 bg-black/60 group">
                                    {dnaCoverUrl ? (
                                        <>
                                            <img src={dnaCoverUrl} alt="DNA Cover" className="w-full h-full object-cover cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setEnlargedImage(dnaCoverUrl)} />
                                            <button onClick={(e) => { e.stopPropagation(); setDnaCover(null, null); }} className="absolute top-1 right-1 bg-red-500/80 hover:bg-red-500 text-white rounded-md p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md backdrop-blur-sm">
                                                <X size={14} />
                                            </button>
                                        </>
                                    ) : (
                                        <ImageIcon size={24} className="text-fuchsia-200/30" />
                                    )}
                                </div>
                                <span className="line-clamp-2 text-sm font-medium text-fuchsia-200/90">ภาพบรรยากาศหลัก (DNA Cover Fallback)</span>
                            </div>

                            <div className="w-2/12 min-w-[100px]">
                                <span className={`text-[10px] ${dnaCoverUrl ? 'text-green-400' : 'text-slate-500'}`}>
                                    {dnaCoverUrl ? '✅ อัปโหลดแล้ว' : 'ยังไม่ได้อัปโหลด'}
                                </span>
                            </div>

                            <div className="flex items-center gap-2 flex-1 justify-end min-w-[280px]">
                                <label className="px-3 py-1.5 rounded-md text-[10px] font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 flex items-center gap-1.5 cursor-pointer transition-colors shrink-0">
                                    <Upload size={12} /> อัพโหลดภาพ
                                    <input ref={dnaInputRef} type="file" className="hidden" accept="image/*" onChange={handleDnaUpload} />
                                </label>
                            </div>
                        </div>
                    </div>

                    {parsedChunks.map((chunk, i) => (
                        <div key={i} className="bg-[#12121a]/60 border border-white/5 rounded-xl overflow-hidden backdrop-blur-sm">
                            <div className="px-5 py-3.5 bg-black/40 border-b border-white/5 flex items-center justify-between">
                                <span className={activeChunks[i] !== false ? "text-sm font-semibold text-amber-200 flex items-center gap-2" : "text-sm font-semibold text-slate-500 flex items-center gap-2"}>
                                    <span className={activeChunks[i] !== false ? "text-amber-400" : "text-slate-600"}>🎬</span> ฉาก {String(i).padStart(2, '0')}: {chunk.cue}
                                </span>

                                <label className="flex items-center cursor-pointer">
                                    <div className="relative">
                                        <input
                                            type="checkbox"
                                            className="sr-only"
                                            checked={activeChunks[i] !== false}
                                            onChange={(e) => {
                                                const next = [...activeChunks];
                                                next[i] = e.target.checked;
                                                setActiveChunks(next);
                                            }}
                                        />
                                        <div className={`block w-10 h-6 rounded-full transition-colors ${activeChunks[i] !== false ? 'bg-[#c084fc]' : 'bg-[#1e1e2d] border border-white/10'}`}></div>
                                        <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${activeChunks[i] !== false ? 'translate-x-4' : ''}`}></div>
                                    </div>
                                </label>
                            </div>

                            <div className="divide-y divide-white/5">
                                {(chunk.visualCues && chunk.visualCues.length > 0) ? (
                                    chunk.visualCues.map((cue, j) => {
                                        const loading = generatingIdx === `${i}-${j}`;
                                        const label = `B-ROLL ${j + 1}: ${cue.triggerText ? cue.triggerText.substring(0, 30) + '...' : 'ฉากประกอบ'}`;
                                        const hasImage = !!cue.imageUrl;

                                        return (
                                            <div key={j} className={`flex flex-wrap items-center gap-4 py-3 px-5 transition-all ${activeCues[`${i}-${j}`] === false ? 'opacity-40 grayscale bg-black/20' : 'hover:bg-white/[0.02]'}`}>
                                                <div className="flex items-center gap-4 w-5/12 min-w-[280px]">
                                                    <div className="w-40 h-24 rounded-lg shrink-0 bg-black/60 flex items-center justify-center overflow-hidden border border-white/10 relative group">
                                                        {hasImage ? (
                                                            <>
                                                                <img src={cue.imageUrl} alt="" className="w-full h-full object-cover cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setEnlargedImage(cue.imageUrl!)} />
                                                                <button onClick={(e) => { e.stopPropagation(); updateVisualCue(i, j, { imageUrl: undefined }); }} className="absolute top-1 right-1 bg-red-500/80 hover:bg-red-500 text-white rounded-md p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md backdrop-blur-sm">
                                                                    <X size={14} />
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <ImageIcon size={24} className="text-white/20" />
                                                        )}
                                                    </div>
                                                    <span className="text-sm font-medium text-slate-300 line-clamp-3" title={label}>{label}</span>
                                                </div>

                                                <div className="w-2/12 min-w-[100px]">
                                                    <span className={`text-[10px] ${hasImage ? 'text-green-400' : 'text-slate-500'}`}>
                                                        {hasImage ? '✅ สร้างแล้ว' : 'ยังไม่ได้สร้าง'}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-2 flex-1 justify-end min-w-[280px]">
                                                    <button
                                                        onClick={() => handleGenerateImage(i, j)}
                                                        disabled={loading || !!generatingIdx}
                                                        className="px-3 py-1.5 rounded-md text-[10px] font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 flex items-center gap-1.5 disabled:opacity-50 transition-colors shrink-0"
                                                    >
                                                        {loading ? <Loader2 size={12} className="animate-spin text-amber-400" /> : <Wand2 size={12} />}
                                                        สร้างภาพ
                                                    </button>
                                                    <button
                                                        onClick={() => handleCopyPrompt(cue.prompt || "")}
                                                        className="px-3 py-1.5 rounded-md text-[10px] font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 flex items-center gap-1.5 transition-colors shrink-0"
                                                    >
                                                        <Copy size={12} /> Copy Prompt
                                                    </button>
                                                    <label className="px-3 py-1.5 rounded-md text-[10px] font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 flex items-center gap-1.5 cursor-pointer transition-colors shrink-0">
                                                        <Upload size={12} /> อัพโหลดภาพ
                                                        <input type="file" className="hidden" accept="image/*" onChange={(e) => handleUploadFile(i, j, e)} />
                                                    </label>

                                                    <div className="w-px h-6 bg-white/10 mx-1"></div>

                                                    <label className="flex items-center cursor-pointer ml-1" title="เปิด/ปิดการสร้างภาพนี้">
                                                        <div className="relative">
                                                            <input
                                                                type="checkbox"
                                                                className="sr-only"
                                                                checked={activeCues[`${i}-${j}`] !== false}
                                                                onChange={(e) => setActiveCues(prev => ({ ...prev, [`${i}-${j}`]: e.target.checked }))}
                                                            />
                                                            <div className={`block w-8 h-4.5 rounded-full transition-colors ${activeCues[`${i}-${j}`] !== false ? 'bg-[#c084fc]' : 'bg-[#1e1e2d] border border-white/10'}`}></div>
                                                            <div className={`absolute left-1 top-[2px] bg-white w-3.5 h-3.5 rounded-full transition-transform ${activeCues[`${i}-${j}`] !== false ? 'translate-x-[14px]' : ''}`}></div>
                                                        </div>
                                                    </label>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    (() => {
                                        const loading = generatingIdx === `${i}-default`;
                                        const hasImage = !!chunk.imageUrl;
                                        return (
                                            <div className={`flex flex-wrap items-center gap-4 py-3 px-5 transition-all relative ${activeCues[`${i}-default`] === false ? 'opacity-40 grayscale bg-black/20' : 'hover:bg-white/[0.02]'}`}>
                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500/30" />
                                                <div className="flex items-center gap-4 w-5/12 min-w-[280px]">
                                                    <div className="w-40 h-24 rounded-lg shrink-0 bg-black/60 flex items-center justify-center overflow-hidden border border-amber-500/20 relative group">
                                                        {hasImage ? (
                                                            <>
                                                                <img src={chunk.imageUrl} alt="" className="w-full h-full object-cover cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setEnlargedImage(chunk.imageUrl!)} />
                                                                <button onClick={(e) => { e.stopPropagation(); updateChunk(i, { imageUrl: undefined }); }} className="absolute top-1 right-1 bg-red-500/80 hover:bg-red-500 text-white rounded-md p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md backdrop-blur-sm">
                                                                    <X size={14} />
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <ImageIcon size={24} className="text-amber-500/40" />
                                                        )}
                                                    </div>
                                                    <span className="text-sm font-medium text-amber-500/80 line-clamp-2">ภาพบรรยากาศหลัก (DNA Cover Fallback)</span>
                                                </div>

                                                <div className="w-2/12 min-w-[100px]">
                                                    <span className={`text-[10px] ${hasImage ? 'text-green-400' : 'text-slate-500'}`}>
                                                        {hasImage ? '✅ สร้างแล้ว' : 'ยังไม่ได้สร้าง'}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-2 flex-1 justify-end min-w-[280px]">
                                                    <button
                                                        onClick={() => handleGenerateImage(i, undefined)}
                                                        disabled={loading || !!generatingIdx}
                                                        className="px-3 py-1.5 rounded-md text-[10px] font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 flex items-center gap-1.5 disabled:opacity-50 transition-colors shrink-0"
                                                    >
                                                        {loading ? <Loader2 size={12} className="animate-spin text-amber-400" /> : <Wand2 size={12} />}
                                                        สร้างภาพ
                                                    </button>
                                                    <button
                                                        onClick={() => handleCopyPrompt(chunk.imagePrompt || "")}
                                                        className="px-3 py-1.5 rounded-md text-[10px] font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 flex items-center gap-1.5 transition-colors shrink-0"
                                                    >
                                                        <Copy size={12} /> Copy Prompt
                                                    </button>
                                                    <label className="px-3 py-1.5 rounded-md text-[10px] font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 flex items-center gap-1.5 cursor-pointer transition-colors shrink-0">
                                                        <Upload size={12} /> อัพโหลดภาพ
                                                        <input type="file" className="hidden" accept="image/*" onChange={(e) => handleUploadFile(i, undefined, e)} />
                                                    </label>

                                                    <div className="w-px h-6 bg-white/10 mx-1"></div>

                                                    <label className="flex items-center cursor-pointer ml-1" title="เปิด/ปิดการสร้างภาพนี้">
                                                        <div className="relative">
                                                            <input
                                                                type="checkbox"
                                                                className="sr-only"
                                                                checked={activeCues[`${i}-default`] !== false}
                                                                onChange={(e) => setActiveCues(prev => ({ ...prev, [`${i}-default`]: e.target.checked }))}
                                                            />
                                                            <div className={`block w-8 h-4.5 rounded-full transition-colors ${activeCues[`${i}-default`] !== false ? 'bg-[#c084fc]' : 'bg-[#1e1e2d] border border-white/10'}`}></div>
                                                            <div className={`absolute left-1 top-[2px] bg-white w-3.5 h-3.5 rounded-full transition-transform ${activeCues[`${i}-default`] !== false ? 'translate-x-[14px]' : ''}`}></div>
                                                        </div>
                                                    </label>
                                                </div>
                                            </div>
                                        );
                                    })()
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
                </div>
            </div>

            {/* Image Modal Lightbox */}
            {enlargedImage && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm transition-all"
                    onClick={() => setEnlargedImage(null)}
                >
                    <div className="relative max-w-6xl max-h-[90vh] flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                        <img
                            src={enlargedImage}
                            alt="Enlarged view"
                            className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl border border-white/10"
                        />
                        <button
                            onClick={() => setEnlargedImage(null)}
                            className="absolute -top-4 -right-4 bg-red-500 text-white rounded-full p-2 hover:bg-red-600 shadow-xl border border-white/20 transition-transform hover:scale-105"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}
            <LoadingOverlay show={generatingAll} title="🎨 กำลังสร้างภาพ..." subtitle="กำลังสร้างภาพ B-Roll ทีละรูป" progress={generatingProgress} />
        </div>
    );
}
