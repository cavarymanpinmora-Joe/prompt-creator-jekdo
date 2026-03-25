"use client";

import { useRef, useState, useEffect } from "react";
import { Upload, Trash2, Play, CheckCircle, Loader2, AlertCircle, Clock, X, Download } from "lucide-react";
import JSZip from "jszip";
import { useShortQueueStore, ShortJob, useSettingsStore } from "@/lib/store";

function StatusBadge({ status }: { status: ShortJob["status"] }) {
    if (status === "done")
        return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 border border-green-500/30 text-[10px] font-medium"><CheckCircle size={9} /> Rendered</span>;
    if (status === "rendering")
        return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[10px] font-medium"><Loader2 size={9} className="animate-spin" /> Rendering...</span>;
    if (status === "error")
        return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-medium"><AlertCircle size={9} /> Error</span>;
    return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-400 border border-slate-500/30 text-[10px] font-medium"><Clock size={9} /> Pending</span>;
}

function parsePreviewLines(script: string, count = 4): string[] {
    return script
        .split("\n")
        .filter((l) => l.startsWith("[LINE]"))
        .slice(0, count)
        .map((l) => l.replace("[LINE]", "").trim());
}

export default function ShortsQueuePage() {
    const { jobs, addJob, updateJob, removeJob, clearCompleted } = useShortQueueStore();
    const { cloudRenderApi } = useSettingsStore();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const zipFileMapRef = useRef<Map<string, File>>(new Map());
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
                } catch { /* network error, skip */ }
            }
        }, 4000);

        return () => clearInterval(interval);
    }, [jobs, cloudRenderApi, updateJob]);

    async function handleZipUpload(files: FileList | null) {
        if (!files || files.length === 0) return;
        setError("");
        setUploading(true);
        try {
            for (const file of Array.from(files)) {
                if (!file.name.endsWith(".zip")) {
                    setError(`${file.name} ไม่ใช่ไฟล์ .zip`);
                    continue;
                }
                const zip = await JSZip.loadAsync(file);
                const scriptFile = zip.file("short_script.txt");
                if (!scriptFile) {
                    setError(`${file.name} ไม่พบ short_script.txt ในไฟล์ .zip`);
                    continue;
                }
                const scriptContent = await scriptFile.async("string");
                if (!scriptContent.trim()) {
                    setError(`short_script.txt ใน ${file.name} ว่างเปล่า`);
                    continue;
                }
                const epName = file.name.replace(/\.zip$/i, "");
                const jobId = `short_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
                zipFileMapRef.current.set(jobId, file);
                const job: ShortJob = {
                    id: jobId,
                    epName,
                    shortScript: scriptContent,
                    status: "pending",
                    createdAt: Date.now(),
                };
                addJob(job);
            }
        } catch (e: unknown) {
            setError(`อ่านไฟล์ไม่ได้: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    }

    async function handleRender(id: string) {
        if (!cloudRenderApi) {
            setError("กรุณาตั้งค่า Cloud Render API URL ใน Settings ก่อน");
            return;
        }
        const zipFile = zipFileMapRef.current.get(id);
        if (!zipFile) {
            setError("ไม่พบไฟล์ .zip (หน้าถูก refresh ไปแล้ว — กรุณาอัพโหลดไฟล์ใหม่)");
            return;
        }
        updateJob(id, { status: "rendering", renderProgress: 0, error: undefined });
        try {
            const formData = new FormData();
            formData.append("zipFile", zipFile);
            const res = await fetch(`${cloudRenderApi}/render-shorts`, {
                method: "POST",
                body: formData,
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || `Server error ${res.status}`);
            }
            updateJob(id, { renderJobId: data.jobId });
        } catch (e: unknown) {
            updateJob(id, { status: "error", error: e instanceof Error ? e.message : String(e) });
        }
    }

    function handleDownload(job: ShortJob) {
        if (!cloudRenderApi || !job.renderJobId) return;
        const url = `${cloudRenderApi}/download/${job.renderJobId}?title=${encodeURIComponent(job.epName)}`;
        window.open(url, "_blank");
    }

    const pendingCount = jobs.filter((j) => j.status === "pending").length;
    const doneCount = jobs.filter((j) => j.status === "done").length;

    return (
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                        🎬 Shorts Queue
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                        อัพโหลด .zip จาก GDrive → ระบบอ่าน short_script.txt → กด Render
                    </p>
                </div>
                {doneCount > 0 && (
                    <button onClick={clearCompleted}
                        className="text-xs text-slate-500 hover:text-slate-300 px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 transition-all">
                        ลบ Rendered ทั้งหมด ({doneCount})
                    </button>
                )}
            </div>

            {/* Stats */}
            {jobs.length > 0 && (
                <div className="flex gap-3">
                    <div className="flex-1 bg-white/5 border border-white/10 rounded-xl p-3 text-center">
                        <p className="text-2xl font-bold text-white">{jobs.length}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">รายการทั้งหมด</p>
                    </div>
                    <div className="flex-1 bg-slate-500/10 border border-slate-500/20 rounded-xl p-3 text-center">
                        <p className="text-2xl font-bold text-slate-300">{pendingCount}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">รอ Render</p>
                    </div>
                    <div className="flex-1 bg-green-500/10 border border-green-500/20 rounded-xl p-3 text-center">
                        <p className="text-2xl font-bold text-green-400">{doneCount}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Rendered แล้ว</p>
                    </div>
                </div>
            )}

            {/* Upload Zone */}
            <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleZipUpload(e.dataTransfer.files); }}
                className="border-2 border-dashed border-pink-500/30 rounded-2xl p-8 text-center cursor-pointer hover:border-pink-500/60 hover:bg-pink-500/5 transition-all group"
            >
                {uploading ? (
                    <div className="flex flex-col items-center gap-2">
                        <Loader2 size={28} className="text-pink-400 animate-spin" />
                        <p className="text-sm text-pink-300">กำลังอ่านไฟล์...</p>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-2">
                        <Upload size={28} className="text-pink-400/60 group-hover:text-pink-400 transition-colors" />
                        <p className="text-sm font-medium text-slate-300">คลิกหรือลาก .zip เข้ามาที่นี่</p>
                        <p className="text-xs text-slate-500">รองรับหลายไฟล์พร้อมกัน — ต้องมี short_script.txt ใน .zip</p>
                    </div>
                )}
                <input ref={fileInputRef} type="file" accept=".zip" multiple className="hidden"
                    onChange={(e) => handleZipUpload(e.target.files)} />
            </div>

            {/* Error */}
            {error && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                    <AlertCircle size={14} className="shrink-0" />
                    <span className="flex-1">{error}</span>
                    <button onClick={() => setError("")}><X size={14} /></button>
                </div>
            )}

            {/* Queue List */}
            {jobs.length === 0 ? (
                <div className="text-center py-16 text-slate-600">
                    <p className="text-4xl mb-3">📭</p>
                    <p className="text-sm">ยังไม่มีงานใน Queue</p>
                    <p className="text-xs mt-1 text-slate-700">อัพโหลด .zip ที่มี short_script.txt เพื่อเริ่มต้น</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {jobs.map((job) => {
                        const previewLines = parsePreviewLines(job.shortScript);
                        const lineCount = job.shortScript.split("\n").filter((l) => l.startsWith("[LINE]")).length;
                        const isExpanded = expandedId === job.id;

                        return (
                            <div key={job.id}
                                className="bg-white/3 border border-white/8 rounded-2xl overflow-hidden hover:border-white/15 transition-all">

                                {/* Item Header */}
                                <div className="flex items-center gap-3 p-4">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <p className="text-sm font-semibold text-white truncate">{job.epName}</p>
                                            <StatusBadge status={job.status} />
                                            <span className="text-[10px] text-slate-500">{lineCount} บรรทัด</span>
                                        </div>
                                        {job.error && (
                                            <p className="text-[10px] text-red-400 mt-1">{job.error}</p>
                                        )}
                                        {previewLines.length > 0 && !isExpanded && (
                                            <p className="text-[11px] text-slate-500 mt-1 truncate">
                                                {previewLines[0]}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button onClick={() => setExpandedId(isExpanded ? null : job.id)}
                                            className="px-3 py-1.5 text-[10px] text-slate-400 border border-white/10 rounded-lg hover:bg-white/5 transition-all">
                                            {isExpanded ? "ซ่อน" : "ดู Script"}
                                        </button>
                                        {(job.status === "pending" || job.status === "error") && (
                                            <button onClick={() => handleRender(job.id)}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-pink-600/20 border border-pink-500/30 text-pink-300 rounded-lg hover:bg-pink-600/30 text-[10px] font-medium transition-all">
                                                <Play size={10} /> Render
                                            </button>
                                        )}
                                        {job.status === "rendering" && job.renderProgress != null && (
                                            <span className="text-[10px] text-blue-400 font-mono">{job.renderProgress}%</span>
                                        )}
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

                                {/* Expanded Script Preview */}
                                {isExpanded && (
                                    <div className="border-t border-white/5 bg-black/30 p-4">
                                        <pre className="text-[11px] text-slate-300 whitespace-pre-wrap font-mono leading-relaxed max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10">
                                            {job.shortScript}
                                        </pre>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Info box */}
            <div className="bg-pink-900/10 border border-pink-500/15 rounded-xl p-4 text-xs text-pink-300/70 space-y-1">
                <p className="font-semibold text-pink-300">📌 วิธีใช้งาน</p>
                <p>1. สร้าง Main Video เสร็จ → กด <strong>🎬 Short Script</strong> ในหน้า Export → ได้ short_script.txt</p>
                <p>2. ดาวน์โหลด short_script.txt → นำไปรวมใน .zip หรือสร้างไฟล์ .zip ใหม่</p>
                <p>3. อัพโหลด .zip มาที่นี่ → กด Render เมื่อพร้อม</p>
            </div>

        </div>
    );
}
