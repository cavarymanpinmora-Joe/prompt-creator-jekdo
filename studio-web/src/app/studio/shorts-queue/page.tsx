"use client";

import { useRef, useState, useEffect } from "react";
import {
    Upload, Trash2, Play, CheckCircle, Loader2, AlertCircle, Clock, X,
    Download, Mic, Image as ImageIcon, Package, ChevronDown, ChevronUp, Copy
} from "lucide-react";
import JSZip from "jszip";
import { useShortQueueStore, ShortJob, ShortTriplet, ShortScene, useSettingsStore } from "@/lib/store";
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

function StatusBadge({ status }: { status: ShortJob["status"] }) {
    if (status === "done")
        return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 border border-green-500/30 text-[10px] font-medium"><CheckCircle size={9} /> Rendered</span>;
    if (status === "rendering")
        return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[10px] font-medium"><Loader2 size={9} className="animate-spin" /> Rendering...</span>;
    if (status === "error")
        return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-medium"><AlertCircle size={9} /> Error</span>;
    return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-400 border border-slate-500/30 text-[10px] font-medium"><Clock size={9} /> Pending</span>;
}

function AssetPill({ status }: { status?: ShortScene["audioStatus"] }) {
    if (status === "done") return <span className="px-1.5 py-0.5 rounded text-[9px] bg-green-500/20 text-green-400">✓</span>;
    if (status === "loading") return <Loader2 size={10} className="animate-spin text-blue-400" />;
    if (status === "error") return <span className="px-1.5 py-0.5 rounded text-[9px] bg-red-500/20 text-red-400">✗</span>;
    return <span className="px-1.5 py-0.5 rounded text-[9px] bg-slate-700/50 text-slate-500">—</span>;
}

export default function ShortsQueuePage() {
    const { jobs, addJob, updateJob, removeJob, clearCompleted } = useShortQueueStore();
    const { cloudRenderApi, ttsProvider } = useSettingsStore();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const audioMapRef = useRef<Map<string, Blob>>(new Map());
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [expandedId, setExpandedId] = useState<string | null>(null);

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

    const pendingCount = jobs.filter((j) => j.status === "pending").length;
    const doneCount = jobs.filter((j) => j.status === "done").length;

    return (
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white">🎬 Shorts Queue</h1>
                    <p className="text-sm text-slate-400 mt-1">Short Script → Gen เสียง + ภาพ → Pack → Render 9:16</p>
                </div>
                {doneCount > 0 && (
                    <button onClick={clearCompleted} className="text-xs text-slate-500 hover:text-slate-300 px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 transition-all">
                        ลบ Rendered ({doneCount})
                    </button>
                )}
            </div>

            {/* Stats */}
            {jobs.length > 0 && (
                <div className="flex gap-3">
                    {[["รายการทั้งหมด", jobs.length, "text-white", "bg-white/5 border-white/10"],
                      ["รอ Render", pendingCount, "text-slate-300", "bg-slate-500/10 border-slate-500/20"],
                      ["Rendered แล้ว", doneCount, "text-green-400", "bg-green-500/10 border-green-500/20"]
                    ].map(([label, count, textCls, bgCls]) => (
                        <div key={String(label)} className={`flex-1 ${bgCls} border rounded-xl p-3 text-center`}>
                            <p className={`text-2xl font-bold ${textCls}`}>{count}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{label}</p>
                        </div>
                    ))}
                </div>
            )}

            {/* Upload Zone */}
            <div onClick={() => fileInputRef.current?.click()} onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleZipUpload(e.dataTransfer.files); }}
                className="border-2 border-dashed border-pink-500/30 rounded-2xl p-8 text-center cursor-pointer hover:border-pink-500/60 hover:bg-pink-500/5 transition-all group">
                {uploading ? (
                    <div className="flex flex-col items-center gap-2"><Loader2 size={28} className="text-pink-400 animate-spin" /><p className="text-sm text-pink-300">กำลังอ่าน Script...</p></div>
                ) : (
                    <div className="flex flex-col items-center gap-2">
                        <Upload size={28} className="text-pink-400/60 group-hover:text-pink-400 transition-colors" />
                        <p className="text-sm font-medium text-slate-300">คลิกหรือลาก .zip เข้ามา</p>
                        <p className="text-xs text-slate-500">ต้องมี short_script.txt อยู่ใน .zip</p>
                    </div>
                )}
                <input ref={fileInputRef} type="file" accept=".zip" multiple className="hidden" onChange={(e) => handleZipUpload(e.target.files)} />
            </div>

            {/* Error */}
            {error && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                    <AlertCircle size={14} className="shrink-0" /><span className="flex-1">{error}</span>
                    <button onClick={() => setError("")}><X size={14} /></button>
                </div>
            )}

            {/* Job List */}
            {jobs.length === 0 ? (
                <div className="text-center py-16 text-slate-600">
                    <p className="text-4xl mb-3">📭</p>
                    <p className="text-sm">ยังไม่มีงานใน Queue</p>
                    <p className="text-xs mt-1 text-slate-700">อัพโหลด .zip ที่มี short_script.txt เพื่อเริ่มต้น</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {jobs.map((job) => {
                        const triplets = job.triplets || parseTriplets(job.shortScript);
                        const isExpanded = expandedId === job.id;
                        const audioDone = job.scenes?.filter(s => s.audioStatus === "done").length ?? 0;
                        const imgDone = job.scenes?.filter(s => s.imageStatus === "done").length ?? 0;

                        return (
                            <div key={job.id} className="bg-white/3 border border-white/8 rounded-2xl overflow-hidden hover:border-white/15 transition-all">

                                {/* Job Header */}
                                <div className="flex items-center gap-3 p-4">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <p className="text-sm font-semibold text-white truncate">{job.epName}</p>
                                            <StatusBadge status={job.status} />
                                            <span className="text-[10px] text-slate-500">{triplets.length} ฉาก</span>
                                            {triplets.length > 0 && (
                                                <span className="text-[10px] text-slate-600">
                                                    🎙️ {audioDone}/{triplets.length} &nbsp; 🖼️ {imgDone}/{triplets.length}
                                                </span>
                                            )}
                                        </div>
                                        {job.error && <p className="text-[10px] text-red-400 mt-1">{job.error}</p>}
                                        {job.status === "rendering" && job.renderProgress != null && (
                                            <div className="mt-1.5 h-1 bg-white/10 rounded-full overflow-hidden w-48">
                                                <div className="h-full bg-blue-500 transition-all" style={{ width: `${job.renderProgress}%` }} />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button onClick={() => setExpandedId(isExpanded ? null : job.id)}
                                            className="p-1.5 text-slate-400 border border-white/10 rounded-lg hover:bg-white/5 transition-all">
                                            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                        </button>
                                        {job.status === "done" && job.renderJobId && (
                                            <button onClick={() => handleDownload(job)}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600/20 border border-green-500/30 text-green-300 rounded-lg hover:bg-green-600/30 text-[10px] font-medium transition-all">
                                                <Download size={10} /> ดาวน์โหลด
                                            </button>
                                        )}
                                        <button onClick={() => removeJob(job.id)}
                                            className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                </div>

                                {/* Pipeline Panel */}
                                {isExpanded && (
                                    <div className="border-t border-white/5 bg-black/20 p-4 space-y-4">

                                        {/* Voice + Batch Actions */}
                                        <div className="flex items-center gap-3 flex-wrap">
                                            <div className="flex items-center gap-2">
                                                <label className="text-[10px] text-slate-400">เสียง:</label>
                                                {ttsProvider === "gemini" ? (
                                                    <select value={job.ttsVoice || "Kore"}
                                                        onChange={(e) => updateJob(job.id, { ttsVoice: e.target.value })}
                                                        className="bg-[#111827] border border-slate-700/50 rounded px-2 py-1 text-xs text-white">
                                                        {GEMINI_VOICES.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
                                                    </select>
                                                ) : (
                                                    <input value={job.ttsVoice || ""}
                                                        onChange={(e) => updateJob(job.id, { ttsVoice: e.target.value })}
                                                        placeholder="Voice ID"
                                                        className="bg-[#111827] border border-slate-700/50 rounded px-2 py-1 text-xs text-white w-36" />
                                                )}
                                            </div>
                                            <button onClick={() => handleGenAllTTS(job)}
                                                disabled={job.scenes?.some(s => s.audioStatus === "loading")}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600/20 border border-violet-500/30 text-violet-300 rounded-lg hover:bg-violet-600/30 text-[10px] font-medium transition-all disabled:opacity-40">
                                                <Mic size={10} /> Gen เสียงทั้งหมด
                                            </button>
                                            <button onClick={() => handleGenAllImages(job)}
                                                disabled={job.scenes?.some(s => s.imageStatus === "loading")}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-600/20 border border-cyan-500/30 text-cyan-300 rounded-lg hover:bg-cyan-600/30 text-[10px] font-medium transition-all disabled:opacity-40">
                                                <ImageIcon size={10} /> Gen ภาพทั้งหมด (9:16)
                                            </button>
                                            <button onClick={() => handlePackAndRender(job)}
                                                disabled={job.status === "rendering"}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-pink-600/20 border border-pink-500/30 text-pink-300 rounded-lg hover:bg-pink-600/30 text-[10px] font-medium transition-all disabled:opacity-40">
                                                {job.status === "rendering" ? <><Loader2 size={10} className="animate-spin" /> Rendering...</> : <><Package size={10} /> Pack & Render</>}
                                            </button>
                                        </div>

                                        {/* Scene List */}
                                        <div className="space-y-2">
                                            {triplets.map((t, idx) => {
                                                const scene = job.scenes?.[idx] ?? {};
                                                const num = String(idx + 1).padStart(3, "0");
                                                return (
                                                    <div key={idx} className="bg-white/3 rounded-xl p-3 space-y-2">
                                                        <div className="flex items-start gap-2">
                                                            <span className="text-[10px] text-slate-500 font-mono shrink-0 mt-0.5">{num}</span>
                                                            <div className="flex-1 min-w-0 space-y-1">
                                                                {/* LINE */}
                                                                <p className="text-xs text-white">{t.line}</p>
                                                                {/* BROLL */}
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className="text-[9px] text-cyan-400/60 font-mono">BROLL</span>
                                                                    <p className="text-[10px] text-slate-400 truncate flex-1">{t.broll}</p>
                                                                    <button onClick={() => navigator.clipboard.writeText(t.broll)}
                                                                        className="p-0.5 text-slate-600 hover:text-slate-300 transition-colors">
                                                                        <Copy size={9} />
                                                                    </button>
                                                                </div>
                                                                {/* TEXT */}
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className="text-[9px] text-yellow-400/60 font-mono">TEXT</span>
                                                                    <p className="text-[10px] text-yellow-300/80">{t.text}</p>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Asset actions */}
                                                        <div className="flex items-center gap-3 pt-1 border-t border-white/5">
                                                            {/* Audio */}
                                                            <div className="flex items-center gap-1.5">
                                                                <AssetPill status={scene.audioStatus} />
                                                                <span className="text-[9px] text-slate-500">เสียง</span>
                                                                <button onClick={() => handleGenTTS(job, idx)}
                                                                    disabled={scene.audioStatus === "loading"}
                                                                    className="p-1 text-violet-400/60 hover:text-violet-300 disabled:opacity-30 transition-colors">
                                                                    <Mic size={10} />
                                                                </button>
                                                                {scene.audioStatus === "done" && audioMapRef.current.get(`${job.id}_${idx}`) && (
                                                                    <audio controls src={URL.createObjectURL(audioMapRef.current.get(`${job.id}_${idx}`)!)}
                                                                        className="h-5 w-28 opacity-70" />
                                                                )}
                                                            </div>
                                                            {/* Image */}
                                                            <div className="flex items-center gap-1.5">
                                                                <AssetPill status={scene.imageStatus} />
                                                                <span className="text-[9px] text-slate-500">ภาพ</span>
                                                                <button onClick={() => handleGenImage(job, idx)}
                                                                    disabled={scene.imageStatus === "loading"}
                                                                    className="p-1 text-cyan-400/60 hover:text-cyan-300 disabled:opacity-30 transition-colors">
                                                                    {scene.imageStatus === "loading" ? <Loader2 size={10} className="animate-spin" /> : <ImageIcon size={10} />}
                                                                </button>
                                                                {scene.imageDataUrl && (
                                                                    <img src={scene.imageDataUrl} alt="" className="h-8 w-5 object-cover rounded" />
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Info */}
            <div className="bg-pink-900/10 border border-pink-500/15 rounded-xl p-4 text-xs text-pink-300/70 space-y-1">
                <p className="font-semibold text-pink-300">📌 Pipeline ใหม่ (Full Auto)</p>
                <p>1. กด 🎬 Short Script ในหน้า Export → ได้ short_script.txt</p>
                <p>2. สร้าง .zip ที่มีเฉพาะ short_script.txt → อัพโหลดที่นี่</p>
                <p>3. ขยายงาน → Gen เสียงทั้งหมด + Gen ภาพทั้งหมด (9:16)</p>
                <p>4. กด Pack &amp; Render → ระบบรวมไฟล์ + ส่ง Cloud → ดาวน์โหลด MP4</p>
            </div>
        </div>
    );
}
