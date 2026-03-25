"use client";

import { useRef, useState, useEffect } from "react";
import {
    Upload, Trash2, CheckCircle, Loader2, AlertCircle, X,
    Download, Mic, Image as ImageIcon, Package, Copy, Play, Plus
} from "lucide-react";
import JSZip from "jszip";
import { useShortQueueStore, ShortJob, ShortTriplet, ShortScene, useSettingsStore, ELEVENLABS_V3_VOICES } from "@/lib/store";
import { generateTTS, generateImage } from "@/lib/api";

// ─── Helpers ────────────────────────────────────────────────────────────────

function parseTriplets(script: string): ShortTriplet[] {
    const lines = script.split("\n");
    const triplets: ShortTriplet[] = [];
    let cur: Partial<ShortTriplet> | null = null;
    for (const raw of lines) {
        const l = raw.trim();
        if (l.startsWith("[LINE]")) {
            if (cur?.line) triplets.push(cur as ShortTriplet);
            cur = { line: l.replace(/^\[LINE\]\s*/, ""), broll: "", text: "" };
        } else if (l.startsWith("[BROLL]") && cur) {
            cur.broll = l.replace(/^\[BROLL\]\s*/, "");
        } else if (l.startsWith("[TEXT]") && cur) {
            cur.text = l.replace(/^\[TEXT\]\s*/, "");
        }
    }
    if (cur?.line) triplets.push(cur as ShortTriplet);
    return triplets;
}

const GEMINI_VOICES = [
    { id: "Kore", label: "Kore (ชาย)" },
    { id: "Charon", label: "Charon (ชาย - ทรงพลัง)" },
    { id: "Fenrir", label: "Fenrir (ชาย - หนักแน่น)" },
    { id: "Aoede", label: "Aoede (หญิง - นุ่มนวล)" },
    { id: "Leda", label: "Leda (หญิง - สดใส)" },
    { id: "Puck", label: "Puck (หญิง - กระฉับ)" },
];

const KIE_VOICES = [
    { id: "default", name: "Default" },
    { id: "male_1", name: "Male 1" },
    { id: "female_1", name: "Female 1" },
];

function StatusDot({ status }: { status?: "idle" | "loading" | "done" | "error" }) {
    if (status === "done") return <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />;
    if (status === "loading") return <Loader2 size={10} className="animate-spin text-blue-400 inline-block" />;
    if (status === "error") return <span className="w-2 h-2 rounded-full bg-red-400 inline-block" />;
    return <span className="w-2 h-2 rounded-full bg-slate-600 inline-block" />;
}

export default function ShortsQueuePage() {
    const { jobs, addJob, updateJob, removeJob } = useShortQueueStore();
    const { cloudRenderApi, ttsProvider, imageProvider, googleImageModel, fluxModel, kieImageModel } = useSettingsStore();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const audioMapRef = useRef<Map<string, Blob>>(new Map());
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [activeJobId, setActiveJobId] = useState<string | null>(null);

    // Poll status for rendering jobs
    useEffect(() => {
        const renderingJobs = jobs.filter((j) => j.status === "rendering" && j.renderJobId);
        if (renderingJobs.length === 0 || !cloudRenderApi) return;
        const interval = setInterval(async () => {
            for (const job of renderingJobs) {
                try {
                    const res = await fetch(`${cloudRenderApi}/status/${job.renderJobId}`);
                    if (!res.ok) continue;
                    const data = await res.json();
                    if (data.state === "completed" || data.isReady) {
                        updateJob(job.id, { status: "done", renderProgress: 100 });
                    } else if (data.state === "failed") {
                        updateJob(job.id, { status: "error", error: data.error || "Render failed" });
                    } else if (data.progress != null) {
                        updateJob(job.id, { renderProgress: data.progress });
                    }
                } catch { /* skip */ }
            }
        }, 4000);
        return () => clearInterval(interval);
    }, [jobs, cloudRenderApi, updateJob]);

    // ─── Upload ────────────────────────────────────────────────────────────────
    async function handleZipUpload(files: FileList | null) {
        if (!files || files.length === 0) return;
        setError(""); setUploading(true);
        try {
            for (const file of Array.from(files)) {
                if (!file.name.endsWith(".zip")) { setError(`${file.name} ไม่ใช่ไฟล์ .zip`); continue; }
                const zip = await JSZip.loadAsync(file);
                const scriptFile = zip.file("short_script.txt");
                if (!scriptFile) { setError(`${file.name} ไม่พบ short_script.txt`); continue; }
                const scriptContent = await scriptFile.async("string");
                if (!scriptContent.trim()) { setError(`short_script.txt ว่างเปล่าใน ${file.name}`); continue; }
                const triplets = parseTriplets(scriptContent);
                const scenes: ShortScene[] = triplets.map(() => ({ audioStatus: "idle", imageStatus: "idle" }));
                const jobId = `short_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
                addJob({
                    id: jobId,
                    epName: file.name.replace(/\.zip$/i, ""),
                    shortScript: scriptContent,
                    status: "pending",
                    createdAt: Date.now(),
                    ttsVoice: "Kore",
                    triplets,
                    scenes,
                });
            }
        } catch (e: unknown) {
            setError(`อ่านไฟล์ไม่ได้: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    }

    // ─── TTS per scene ──────────────────────────────────────────────────────────
    async function handleGenTTS(job: ShortJob, idx: number) {
        const triplet = job.triplets?.[idx];
        if (!triplet) return;
        const voice = job.ttsVoice || "Kore";
        const scenes = [...(job.scenes || [])];
        scenes[idx] = { ...scenes[idx], audioStatus: "loading" };
        updateJob(job.id, { scenes });
        try {
            const blob = await generateTTS(triplet.line, voice);
            audioMapRef.current.set(`${job.id}_${idx}`, blob);
            const updated = [...(job.scenes || [])];
            updated[idx] = { ...updated[idx], audioStatus: "done" };
            updateJob(job.id, { scenes: updated });
        } catch {
            const updated = [...(job.scenes || [])];
            updated[idx] = { ...updated[idx], audioStatus: "error" };
            updateJob(job.id, { scenes: updated });
        }
    }

    async function handleGenAllTTS(job: ShortJob) {
        if (!job.triplets?.length) return;
        for (let i = 0; i < job.triplets.length; i++) {
            await handleGenTTS(job, i);
        }
    }

    // ─── Image gen per scene ────────────────────────────────────────────────────
    async function handleGenImage(job: ShortJob, idx: number) {
        const triplet = job.triplets?.[idx];
        if (!triplet?.broll) return;
        const scenes = [...(job.scenes || [])];
        scenes[idx] = { ...scenes[idx], imageStatus: "loading" };
        updateJob(job.id, { scenes });
        try {
            const dataUrl = await generateImage(triplet.broll, "9:16");
            const updated = [...(job.scenes || [])];
            updated[idx] = { ...updated[idx], imageStatus: "done", imageDataUrl: dataUrl };
            updateJob(job.id, { scenes: updated });
        } catch {
            const updated = [...(job.scenes || [])];
            updated[idx] = { ...updated[idx], imageStatus: "error" };
            updateJob(job.id, { scenes: updated });
        }
    }

    async function handleGenAllImages(job: ShortJob) {
        if (!job.triplets?.length) return;
        for (let i = 0; i < job.triplets.length; i++) {
            await handleGenImage(job, i);
        }
    }

    // ─── Pack + Render ──────────────────────────────────────────────────────────
    async function handlePackAndRender(job: ShortJob) {
        if (!cloudRenderApi) { setError("กรุณาตั้งค่า Cloud Render API URL ใน Settings ก่อน"); return; }
        if (!job.triplets?.length) return;
        updateJob(job.id, { status: "rendering", renderProgress: 0, error: undefined });
        try {
            const zip = new JSZip();
            zip.file("short_script.txt", job.shortScript);
            for (let i = 0; i < job.triplets.length; i++) {
                const num = String(i + 1).padStart(3, "0");
                const audioBlob = audioMapRef.current.get(`${job.id}_${i}`);
                if (audioBlob) {
                    const ext = audioBlob.type.includes("wav") ? "wav" : "mp3";
                    zip.file(`line_${num}.${ext}`, audioBlob);
                }
                const imgUrl = job.scenes?.[i]?.imageDataUrl;
                if (imgUrl) {
                    const base64 = imgUrl.split(",")[1];
                    const mime = imgUrl.split(";")[0].split(":")[1];
                    zip.file(`broll_${num}.${mime.includes("png") ? "png" : "jpg"}`, base64, { base64: true });
                }
            }
            const zipBlob = await zip.generateAsync({ type: "blob" });
            const formData = new FormData();
            formData.append("zipFile", new File([zipBlob], `${job.epName}.zip`, { type: "application/zip" }));
            const res = await fetch(`${cloudRenderApi}/render-shorts`, { method: "POST", body: formData });
            const data = await res.json();
            if (!res.ok || !data.success) throw new Error(data.error || `Server error ${res.status}`);
            updateJob(job.id, { renderJobId: data.jobId });
        } catch (e: unknown) {
            updateJob(job.id, { status: "error", error: e instanceof Error ? e.message : String(e) });
        }
    }

    function handleDownload(job: ShortJob) {
        if (!cloudRenderApi || !job.renderJobId) return;
        window.open(`${cloudRenderApi}/download/${job.renderJobId}?title=${encodeURIComponent(job.epName)}`, "_blank");
    }

    const activeJob = jobs.find(j => j.id === activeJobId) ?? jobs[0] ?? null;
    const imageModelLabel = imageProvider === 'google' ? (googleImageModel || 'nano-banana-2') : imageProvider === 'kie' ? (kieImageModel || 'nano-banana-2') : (fluxModel || 'flux');
    const imageProviderLabel = imageProvider === 'google' ? '🔷 Google AI' : imageProvider === 'kie' ? '🟣 Kie.ai' : '⚡ Flux';
    const ttsProviderLabel = ttsProvider === 'gemini' ? '🔵 Gemini TTS' : ttsProvider === 'elevenlabs' ? '🟢 ElevenLabs' : '🟣 Kie.ai';

    const job = activeJob;
    const triplets = job ? (job.triplets || parseTriplets(job.shortScript)) : [];
    const audioDone = job?.scenes?.filter(s => s.audioStatus === 'done').length ?? 0;
    const imgDone = job?.scenes?.filter(s => s.imageStatus === 'done').length ?? 0;

    return (
        <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

            {/* ── TOP BAR ── */}
            <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl font-bold text-white mr-2">🎬 Shorts Queue</h1>
                {/* Job pills */}
                {jobs.map(j => (
                    <button key={j.id}
                        onClick={() => setActiveJobId(j.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                            j.id === (job?.id) ? 'bg-pink-600/30 border-pink-500/50 text-pink-200' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                        }`}>
                        {j.epName}
                        {j.status === 'done' && <CheckCircle size={9} className="inline ml-1 text-green-400" />}
                        {j.status === 'rendering' && <Loader2 size={9} className="inline ml-1 animate-spin text-blue-400" />}
                        {j.status === 'error' && <AlertCircle size={9} className="inline ml-1 text-red-400" />}
                    </button>
                ))}
                {/* Upload button */}
                <button onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white/5 border border-dashed border-pink-500/40 text-pink-300 hover:bg-pink-500/10 transition-all">
                    {uploading ? <Loader2 size={11} className="animate-spin" /> : <Plus size={11} />}
                    {uploading ? 'กำลังอ่าน...' : 'เพิ่มงาน .zip'}
                </button>
                <input ref={fileInputRef} type="file" accept=".zip" multiple className="hidden" onChange={(e) => handleZipUpload(e.target.files)} />
                {job && (
                    <button onClick={() => removeJob(job.id)} className="ml-auto p-1.5 text-slate-600 hover:text-red-400 transition-all" title="ลบงานนี้">
                        <Trash2 size={13} />
                    </button>
                )}
            </div>

            {/* Error */}
            {error && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                    <AlertCircle size={14} className="shrink-0" /><span className="flex-1">{error}</span>
                    <button onClick={() => setError('')}><X size={14} /></button>
                </div>
            )}

            {/* ── EMPTY STATE ── */}
            {!job && (
                <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); handleZipUpload(e.dataTransfer.files); }}
                    className="border-2 border-dashed border-pink-500/30 rounded-2xl p-16 text-center cursor-pointer hover:border-pink-500/60 hover:bg-pink-500/5 transition-all group">
                    <div className="flex flex-col items-center gap-3">
                        <Upload size={36} className="text-pink-400/50 group-hover:text-pink-400 transition-colors" />
                        <p className="text-base font-medium text-slate-300">คลิกหรือลาก .zip เข้ามา</p>
                        <p className="text-sm text-slate-500">ไฟล์ .zip ต้องมี short_script.txt อยู่ข้างใน</p>
                        <p className="text-xs text-slate-600 mt-1">สร้าง short_script.txt จากปุ่ม 🎬 Short Script ในหน้า Export ก่อน</p>
                    </div>
                </div>
            )}

            {/* ── ACTIVE JOB PIPELINE ── */}
            {job && (
                <div className="space-y-4">

                    {/* Progress summary bar */}
                    <div className="flex items-center gap-4 px-4 py-3 bg-white/3 border border-white/8 rounded-xl text-sm">
                        <span className="text-slate-400">{triplets.length} ฉาก</span>
                        <span className="text-violet-300">🎙️ เสียง {audioDone}/{triplets.length}</span>
                        <span className="text-cyan-300">🖼️ ภาพ {imgDone}/{triplets.length}</span>
                        {job.status === 'rendering' && job.renderProgress != null && (
                            <span className="text-blue-300 flex items-center gap-1.5"><Loader2 size={12} className="animate-spin" /> Rendering {job.renderProgress}%</span>
                        )}
                        {job.status === 'done' && <span className="text-green-400">✓ Rendered เสร็จแล้ว</span>}
                        {job.error && <span className="text-red-400 text-xs">{job.error}</span>}
                    </div>

                    {/* ── กล่อง 2: สร้างเสียง ── */}
                    <div className="bg-[#0d1117] border border-slate-700/40 rounded-2xl p-6 space-y-5">
                        <h2 className="text-base font-semibold text-white flex items-center gap-2">🎙️ กล่อง 2: AI สร้างเสียง (TTS)</h2>

                        <div className="flex gap-4 flex-wrap">
                            <div className="flex-1 min-w-[160px]">
                                <label className="block text-xs text-slate-400 mb-1.5">เลือกค่าย (Provider)</label>
                                <div className="w-full bg-[#111827] border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-slate-300">{ttsProviderLabel}</div>
                            </div>
                            <div className="flex-1 min-w-[200px]">
                                <label className="block text-xs text-slate-400 mb-1.5">เสียง (Voice)</label>
                                {ttsProvider === 'gemini' ? (
                                    <select value={job.ttsVoice || 'Kore'}
                                        onChange={(e) => updateJob(job.id, { ttsVoice: e.target.value })}
                                        className="w-full bg-[#111827] border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white">
                                        {GEMINI_VOICES.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
                                    </select>
                                ) : ttsProvider === 'elevenlabs' ? (
                                    <select value={job.ttsVoice || ''}
                                        onChange={(e) => updateJob(job.id, { ttsVoice: e.target.value })}
                                        className="w-full bg-[#111827] border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white">
                                        {ELEVENLABS_V3_VOICES.map(v => <option key={v.id} value={v.id}>{v.name} — {v.gender}, {v.desc}</option>)}
                                    </select>
                                ) : (
                                    <input value={job.ttsVoice || ''}
                                        onChange={(e) => updateJob(job.id, { ttsVoice: e.target.value })}
                                        placeholder="Voice ID"
                                        className="w-full bg-[#111827] border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white" />
                                )}
                            </div>
                        </div>

                        <button onClick={() => handleGenAllTTS(job)}
                            disabled={job.scenes?.some(s => s.audioStatus === 'loading')}
                            className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold flex items-center justify-center gap-2 transition-all">
                            {job.scenes?.some(s => s.audioStatus === 'loading')
                                ? <><Loader2 size={16} className="animate-spin" /> กำลังสร้างเสียง ({audioDone}/{triplets.length})...</>
                                : <><Mic size={16} /> สร้างเสียงทั้งหมด ({triplets.length} ฉาก)</>}
                        </button>

                        {/* Scene audio list */}
                        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                            {triplets.map((t, idx) => {
                                const scene = job.scenes?.[idx] ?? {};
                                const audioBlob = audioMapRef.current.get(`${job.id}_${idx}`);
                                return (
                                    <div key={idx} className="flex items-center gap-3 bg-white/3 rounded-xl px-4 py-3">
                                        <span className="text-xs text-slate-500 font-mono shrink-0 w-6">{idx + 1}</span>
                                        <p className="flex-1 text-sm text-white truncate">{t.line}</p>
                                        <StatusDot status={scene.audioStatus} />
                                        {scene.audioStatus === 'done' && audioBlob && (
                                            <audio controls src={URL.createObjectURL(audioBlob)} className="h-6 w-32 shrink-0" />
                                        )}
                                        <button onClick={() => handleGenTTS(job, idx)}
                                            disabled={scene.audioStatus === 'loading'}
                                            className="shrink-0 p-1.5 text-violet-400/60 hover:text-violet-300 disabled:opacity-30 transition-colors">
                                            {scene.audioStatus === 'loading' ? <Loader2 size={12} className="animate-spin" /> : <Mic size={12} />}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* ── กล่อง 3: สร้างภาพ ── */}
                    <div className="bg-[#0d1117] border border-slate-700/40 rounded-2xl p-6 space-y-5">
                        <h2 className="text-base font-semibold text-white flex items-center gap-2">🖼️ กล่อง 3: AI สร้างภาพ (B-roll)</h2>

                        <div className="flex gap-4 flex-wrap">
                            <div className="flex-1 min-w-[160px]">
                                <label className="block text-xs text-slate-400 mb-1.5">เลือกค่าย (Provider)</label>
                                <div className="w-full bg-[#111827] border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-slate-300">{imageProviderLabel}</div>
                            </div>
                            <div className="flex-1 min-w-[160px]">
                                <label className="block text-xs text-slate-400 mb-1.5">AI Model</label>
                                <div className="w-full bg-[#111827] border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-slate-300">{imageModelLabel}</div>
                            </div>
                            <div className="flex-1 min-w-[120px]">
                                <label className="block text-xs text-slate-400 mb-1.5">สัดส่วนภาพ</label>
                                <div className="w-full bg-[#111827] border border-emerald-700/40 rounded-lg px-3 py-2 text-sm text-emerald-300 font-medium">9:16 — Shorts ✓</div>
                            </div>
                        </div>

                        <button onClick={() => handleGenAllImages(job)}
                            disabled={job.scenes?.some(s => s.imageStatus === 'loading')}
                            className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold flex items-center justify-center gap-2 transition-all">
                            {job.scenes?.some(s => s.imageStatus === 'loading')
                                ? <><Loader2 size={16} className="animate-spin" /> กำลังสร้างภาพ ({imgDone}/{triplets.length})...</>
                                : <><ImageIcon size={16} /> สร้างภาพทั้งหมด ({triplets.length} ฉาก)</>}
                        </button>

                        {/* Scene image grid */}
                        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                            {triplets.map((t, idx) => {
                                const scene = job.scenes?.[idx] ?? {};
                                return (
                                    <div key={idx} className="flex items-center gap-3 bg-white/3 rounded-xl px-4 py-3">
                                        <span className="text-xs text-slate-500 font-mono shrink-0 w-6">{idx + 1}</span>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs text-slate-400 truncate">{t.broll}</p>
                                            <p className="text-[10px] text-yellow-300/70 mt-0.5">{t.text}</p>
                                        </div>
                                        {scene.imageDataUrl && (
                                            <img src={scene.imageDataUrl} alt="" className="h-14 w-8 object-cover rounded-lg shrink-0 border border-white/10" />
                                        )}
                                        <StatusDot status={scene.imageStatus} />
                                        <div className="flex items-center gap-1 shrink-0">
                                            <button onClick={() => navigator.clipboard.writeText(t.broll)}
                                                className="p-1.5 text-slate-600 hover:text-slate-300 transition-colors" title="Copy BROLL prompt">
                                                <Copy size={11} />
                                            </button>
                                            <button onClick={() => handleGenImage(job, idx)}
                                                disabled={scene.imageStatus === 'loading'}
                                                className="p-1.5 text-amber-400/60 hover:text-amber-300 disabled:opacity-30 transition-colors">
                                                {scene.imageStatus === 'loading' ? <Loader2 size={12} className="animate-spin" /> : <ImageIcon size={12} />}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* ── กล่อง 4: Render ── */}
                    <div className="bg-[#0d1117] border border-slate-700/40 rounded-2xl p-6 space-y-5">
                        <h2 className="text-base font-semibold text-white flex items-center gap-2">🚀 กล่อง 4: Pack &amp; Render (9:16)</h2>

                        {/* Summary */}
                        <div className="grid grid-cols-3 gap-3">
                            {[['🎙️ เสียง', audioDone, triplets.length, 'violet'],
                              ['🖼️ ภาพ', imgDone, triplets.length, 'cyan'],
                              ['📜 Script', triplets.length, triplets.length, 'slate']
                            ].map(([label, done, total, color]) => (
                                <div key={String(label)} className={`bg-white/5 border border-${color}-500/20 rounded-xl p-3 text-center`}>
                                    <p className={`text-lg font-bold text-${color}-300`}>{done}/{total}</p>
                                    <p className="text-[10px] text-slate-400 mt-0.5">{label}</p>
                                </div>
                            ))}
                        </div>

                        {job.status === 'rendering' && job.renderProgress != null && (
                            <div className="space-y-1.5">
                                <div className="flex justify-between text-xs text-slate-400">
                                    <span>กำลัง Render...</span>
                                    <span>{job.renderProgress}%</span>
                                </div>
                                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                    <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${job.renderProgress}%` }} />
                                </div>
                            </div>
                        )}

                        {job.status !== 'done' && (
                            <button onClick={() => handlePackAndRender(job)}
                                disabled={job.status === 'rendering'}
                                className="w-full py-3 rounded-xl bg-pink-600 hover:bg-pink-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold flex items-center justify-center gap-2 transition-all">
                                {job.status === 'rendering'
                                    ? <><Loader2 size={16} className="animate-spin" /> กำลัง Render {job.renderProgress ?? 0}%...</>
                                    : <><Package size={16} /> Pack &amp; Render → MP4 9:16</>}
                            </button>
                        )}

                        {job.status === 'done' && job.renderJobId && (
                            <button onClick={() => handleDownload(job)}
                                className="w-full py-3 rounded-xl bg-green-600 hover:bg-green-500 text-white font-semibold flex items-center justify-center gap-2 transition-all">
                                <Download size={16} /> ดาวน์โหลด MP4 — {job.epName}
                            </button>
                        )}

                        {job.status === 'error' && (
                            <button onClick={() => handlePackAndRender(job)}
                                className="w-full py-3 rounded-xl bg-red-600/30 border border-red-500/40 hover:bg-red-600/40 text-red-300 font-semibold flex items-center justify-center gap-2 transition-all">
                                <Play size={16} /> ลอง Render ใหม่
                            </button>
                        )}
                    </div>

                    {/* ── กล่อง 1: Script (อ่านเท่านั้น) ── */}
                    <details className="group">
                        <summary className="cursor-pointer bg-[#0d1117] border border-slate-700/40 rounded-2xl px-6 py-4 text-base font-semibold text-white list-none flex items-center justify-between">
                            <span>📜 Script ต้นฉบับ ({triplets.length} ฉาก)</span>
                            <span className="text-slate-500 text-xs group-open:hidden">คลิกเพื่อดู</span>
                            <span className="text-slate-500 text-xs hidden group-open:inline">คลิกเพื่อซ่อน</span>
                        </summary>
                        <div className="mt-2 bg-[#0d1117] border border-slate-700/40 rounded-2xl p-6 space-y-3">
                            {triplets.map((t, idx) => (
                                <div key={idx} className="border-l-2 border-pink-500/30 pl-4 space-y-1">
                                    <p className="text-sm text-white">{idx + 1}. {t.line}</p>
                                    <p className="text-xs text-cyan-400/70"><span className="font-mono text-[10px]">BROLL</span> {t.broll}</p>
                                    <p className="text-xs text-yellow-300/70"><span className="font-mono text-[10px]">TEXT</span> {t.text}</p>
                                </div>
                            ))}
                        </div>
                    </details>

                </div>
            )}
        </div>
    );
}
