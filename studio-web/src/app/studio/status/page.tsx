"use client";

import { useEffect, useState } from "react";
import { useRenderQueueStore, useSettingsStore } from "@/lib/store";
import {
    Download, Activity, Trash2, FileArchive, Loader2,
    CheckCircle2, XCircle, ExternalLink, Clock, Cpu, RefreshCw, Ban
} from "lucide-react";

function formatDuration(ms: number): string {
    const s = Math.floor(ms / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}m ${rem}s`;
}

function StatusChip({ status }: { status: string }) {
    const map: Record<string, { label: string; cls: string }> = {
        completed: { label: "เสร็จสมบูรณ์", cls: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
        failed: { label: "ล้มเหลว", cls: "bg-red-500/20 text-red-300 border-red-500/40" },
        active: { label: "กำลัง Render", cls: "bg-blue-500/20 text-blue-300 border-blue-500/40" },
        uploading: { label: "กำลังส่งข้อมูล", cls: "bg-violet-500/20 text-violet-300 border-violet-500/40" },
        waiting: { label: "รอคิว", cls: "bg-slate-500/20 text-slate-300 border-slate-500/40" },
    };
    const { label, cls } = map[status] ?? { label: status, cls: "bg-white/10 text-white/50 border-white/10" };
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${cls}`}>
            {status === 'active' || status === 'uploading'
                ? <Loader2 size={10} className="animate-spin" />
                : status === 'completed'
                    ? <CheckCircle2 size={10} />
                    : status === 'failed'
                        ? <XCircle size={10} />
                        : <Clock size={10} />
            }
            {label}
        </span>
    );
}

export default function StatusPage() {
    const { jobs, updateJob, removeJob, clearCompleted } = useRenderQueueStore();
    const { cloudRenderApi } = useSettingsStore();
    const [now, setNow] = useState(Date.now());
    const [cancelling, setCancelling] = useState<string | null>(null);
    const CLOUD_RENDER_API = cloudRenderApi;

    async function handleCancel(jobId: string) {
        setCancelling(jobId);
        try {
            const res = await fetch(`${CLOUD_RENDER_API}/cancel/${jobId}`, { method: 'DELETE' });
            if (res.ok) {
                useRenderQueueStore.getState().updateJob(jobId, { status: 'failed', error: 'ยกเลิกโดยผู้ใช้' });
            }
        } catch { /* silent */ } finally {
            setCancelling(null);
        }
    }

    // Polling + live clock
    useEffect(() => {
        const clockInterval = setInterval(() => setNow(Date.now()), 1000);
        const pollInterval = setInterval(async () => {
            const activeJobs = useRenderQueueStore.getState().jobs.filter(
                j => j.status !== 'completed' && j.status !== 'failed'
            );
            for (const job of activeJobs) {
                try {
                    const res = await fetch(`${CLOUD_RENDER_API}/status/${job.jobId}`);
                    if (res.ok) {
                        const data = await res.json();
                        useRenderQueueStore.getState().updateJob(job.jobId, {
                            status: data.state,
                            progress: data.progress || 0,
                            error: data.error,
                            gdriveUrl: data.gdriveUrl,
                            downloadUrl: data.downloadUrl ? `${CLOUD_RENDER_API}${data.downloadUrl}` : undefined,
                        });
                    }
                } catch { /* silent */ }
            }
        }, 5000);
        return () => { clearInterval(clockInterval); clearInterval(pollInterval); };
    }, []);

    const activeJob = jobs.find(j => j.status === 'active' || j.status === 'waiting' || j.status === 'uploading');
    const completedJobs = jobs.filter(j => j.status === 'completed' || j.status === 'failed');
    const pendingJobs = jobs.filter(j => j.status !== 'completed' && j.status !== 'failed');

    return (
        <div className="step-panel pt-2 pb-8">
            {/* ── Page Header ── */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Activity className="text-blue-400" size={22} />
                        คิวงานเรนเดอร์
                        {pendingJobs.length > 0 && (
                            <span className="text-xs bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-full font-normal ml-1">
                                {pendingJobs.length} งานในคิว
                            </span>
                        )}
                    </h2>
                    <p className="text-xs text-white/40 mt-0.5">ระบบ Cloud Render บน NVIDIA L4 GPU</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 text-[10px] text-white/30 mr-2">
                        <RefreshCw size={10} className={pendingJobs.length > 0 ? "animate-spin text-blue-400" : ""} />
                        Auto polling 5s
                    </div>
                    {completedJobs.length > 0 && (
                        <button onClick={clearCompleted}
                            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white/50 hover:text-white flex items-center gap-1.5 transition-colors">
                            <Trash2 size={12} /> ล้างงานที่เสร็จ
                        </button>
                    )}
                </div>
            </div>

            {jobs.length === 0 ? (
                /* ── Empty State ── */
                <div className="flex flex-col items-center justify-center py-32 glass-card rounded-2xl border border-white/5">
                    <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-5">
                        <Cpu size={36} className="text-white/10" />
                    </div>
                    <h3 className="text-lg font-semibold text-white/40">ยังไม่มีงานในคิว</h3>
                    <p className="text-sm text-white/25 mt-1.5 text-center max-w-xs">
                        กด <span className="text-violet-400">🚀 Cloud Render</span> จากหน้า Export เพื่อเริ่มส่งงานเรนเดอร์
                    </p>
                </div>
            ) : (
                <div className="space-y-4">

                    {/* ── Active Job Hero Card ── */}
                    {activeJob && (
                        <div className="relative glass-card rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-950/40 via-black/60 to-violet-950/30 overflow-hidden p-6">
                            {/* Animated background glow */}
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-violet-600/5 animate-pulse pointer-events-none" />

                            {/* Top thin progress line */}
                            <div className="absolute top-0 left-0 right-0 h-1 bg-black/40">
                                <div
                                    className="h-full bg-gradient-to-r from-blue-500 via-violet-500 to-indigo-400 transition-all duration-1000 ease-out"
                                    style={{ width: `${activeJob.progress}%` }}
                                />
                            </div>

                            {/* Header row */}
                            <div className="flex items-start justify-between gap-4 mb-5">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-2">
                                        <StatusChip status={activeJob.status} />
                                        <span className="text-[10px] text-white/30 font-mono">#{activeJob.jobId.slice(0, 8)}</span>
                                    </div>
                                    <h3 className="text-lg font-bold text-white leading-snug line-clamp-2" title={activeJob.projectName}>
                                        {activeJob.projectName}
                                    </h3>
                                    <p className="text-xs text-white/40 mt-1 flex items-center gap-1.5">
                                        <Clock size={11} />
                                        เริ่ม {new Date(activeJob.createdAt).toLocaleTimeString('th-TH')}
                                        <span className="text-white/20">•</span>
                                        ผ่านไป {formatDuration(now - activeJob.createdAt)}
                                    </p>
                                </div>
                                <div className="text-right shrink-0">
                                    <span className="text-4xl font-black text-white tabular-nums">
                                        {activeJob.progress}
                                    </span>
                                    <span className="text-lg font-bold text-white/50">%</span>
                                </div>
                            </div>

                            {/* Big progress bar */}
                            <div className="h-3 w-full bg-black/50 rounded-full overflow-hidden mb-3">
                                <div
                                    className="h-full rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-indigo-400 transition-all duration-1000 ease-out shadow-[0_0_12px_rgba(99,102,241,0.5)]"
                                    style={{ width: `${activeJob.progress}%` }}
                                />
                            </div>

                            {/* Progress segments visual */}
                            <div className="flex gap-0.5 mb-4">
                                {Array.from({ length: 20 }).map((_, i) => (
                                    <div key={i}
                                        className={`flex-1 h-1 rounded-full transition-all duration-500 ${(i + 1) * 5 <= activeJob.progress ? 'bg-violet-400/80' : 'bg-white/5'
                                            }`}
                                    />
                                ))}
                            </div>

                            {/* Stats row + Cancel button */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4 text-[11px] text-white/40">
                                    <span className="flex items-center gap-1"><Cpu size={11} /> NVIDIA L4 GPU</span>
                                    <span className="text-white/10">|</span>
                                    <span>1080p • H264 NVENC</span>
                                    <span className="text-white/10">|</span>
                                    <span>ระบบจะแจ้งเมื่อเสร็จสิ้น</span>
                                </div>
                                <button
                                    onClick={() => handleCancel(activeJob.jobId)}
                                    disabled={cancelling === activeJob.jobId}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600/20 hover:bg-red-600/40 border border-red-500/30 text-red-300 rounded-lg text-xs font-medium transition-colors disabled:opacity-50">
                                    {cancelling === activeJob.jobId
                                        ? <Loader2 size={11} className="animate-spin" />
                                        : <Ban size={11} />}
                                    ยกเลิก
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ── Queue List (other jobs) ── */}
                    {jobs.filter(j => j !== activeJob).length > 0 && (
                        <div>
                            {jobs.filter(j => j !== activeJob).length > 0 && (
                                <h3 className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-2 px-1">
                                    รายการงานทั้งหมด
                                </h3>
                            )}
                            <div className="space-y-2">
                                {jobs.filter(j => j !== activeJob).map(job => (
                                    <div key={job.jobId}
                                        className={`relative glass-card rounded-xl border overflow-hidden transition-all ${job.status === 'completed'
                                            ? 'border-emerald-500/20 bg-emerald-950/10'
                                            : job.status === 'failed'
                                                ? 'border-red-500/20 bg-red-950/10'
                                                : 'border-white/10 bg-black/30'
                                            }`}>
                                        {/* Top line */}
                                        {job.status === 'completed' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-emerald-500" />}
                                        {job.status === 'failed' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-red-500" />}

                                        <div className="flex items-center gap-3 px-4 py-3">
                                            {/* Status icon */}
                                            <div className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-black/30">
                                                {job.status === 'completed' && <CheckCircle2 className="text-emerald-400" size={18} />}
                                                {job.status === 'failed' && <XCircle className="text-red-400" size={18} />}
                                                {job.status === 'waiting' && <Clock className="text-slate-400" size={16} />}
                                            </div>

                                            {/* Text */}
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold text-white truncate" title={job.projectName}>
                                                    {job.projectName.length > 65 ? job.projectName.slice(0, 62) + '…' : job.projectName}
                                                </p>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <StatusChip status={job.status} />
                                                    {job.status === 'failed' && job.error && (
                                                        <span className="text-[10px] text-red-400/70 truncate max-w-xs">{job.error}</span>
                                                    )}
                                                    <span className="text-[10px] text-white/20">
                                                        {new Date(job.createdAt).toLocaleString('th-TH', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="flex items-center gap-2 shrink-0">
                                                {job.gdriveUrl && (
                                                    <a href={job.gdriveUrl} target="_blank" rel="noreferrer"
                                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/40 border border-emerald-500/30 text-emerald-300 rounded-lg text-xs font-medium transition-colors">
                                                        <ExternalLink size={12} /> Google Drive
                                                    </a>
                                                )}
                                                <a href={`${CLOUD_RENDER_API}/download-zip/${job.jobId}`} target="_blank" rel="noreferrer"
                                                    className="p-2 bg-white/5 hover:bg-amber-900/30 border border-white/10 hover:border-amber-500/30 rounded-lg text-white/40 hover:text-amber-300 transition-all" title="โหลด ZIP">
                                                    <FileArchive size={14} />
                                                </a>
                                                <a
                                                    href={job.status === 'completed' ? (job.downloadUrl || `${CLOUD_RENDER_API}/download/${job.jobId}`) : '#'}
                                                    target="_blank" rel="noreferrer"
                                                    onClick={e => job.status !== 'completed' && e.preventDefault()}
                                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${job.status === 'completed'
                                                        ? 'bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/30 text-blue-300'
                                                        : 'bg-white/5 border border-white/5 text-white/20 cursor-not-allowed'
                                                        }`}>
                                                    <Download size={12} /> MP4
                                                </a>
                                                <button onClick={() => removeJob(job.jobId)}
                                                    className="p-2 bg-white/5 hover:bg-red-900/20 border border-white/10 hover:border-red-500/30 rounded-lg text-white/25 hover:text-red-400 transition-all" title="ลบ">
                                                    <Trash2 size={12} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
