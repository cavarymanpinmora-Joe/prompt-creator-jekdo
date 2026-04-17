"use client";

import { useEffect, useState } from "react";
import { useRenderQueueStore, useSettingsStore } from "@/lib/store";
import {
    Download, Activity, Trash2, FileArchive, Loader2,
    CheckCircle2, XCircle, Clock, Cpu, RefreshCw, Ban, Timer, Power
} from "lucide-react";

function formatDuration(ms: number): string {
    const s = Math.floor(ms / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}m ${rem}s`;
}

function formatRenderTime(startedAt?: number, completedAt?: number): string | null {
    if (!startedAt || !completedAt) return null;
    const ms = completedAt - startedAt;
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    if (m === 0) return `${s} วิ`;
    return `${m} นาที ${s} วิ`;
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

// Active Job Hero Card — แสดงงานที่กำลัง Render
function ActiveJobCard({
    job, now, cancelling, onCancel, cloudApi
}: {
    job: import("@/lib/store").RenderJob;
    now: number;
    cancelling: string | null;
    onCancel: (id: string) => void;
    cloudApi: string;
}) {
    return (
        <div className="relative glass-card rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-950/40 via-black/60 to-violet-950/30 overflow-hidden p-5 flex-1 min-w-0">
            {/* Animated background glow */}
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-violet-600/5 animate-pulse pointer-events-none" />

            {/* Top thin progress line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-black/40">
                <div
                    className="h-full bg-gradient-to-r from-blue-500 via-violet-500 to-indigo-400 transition-all duration-1000 ease-out"
                    style={{ width: `${job.progress}%` }}
                />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                        <StatusChip status={job.status} />
                        <span className="text-[10px] text-white/30 font-mono">#{job.jobId.slice(0, 8)}</span>
                    </div>
                    <h3 className="text-base font-bold text-white leading-snug line-clamp-2" title={job.projectName}>
                        {job.projectName}
                    </h3>
                    <p className="text-xs text-white/40 mt-1 flex items-center gap-1.5">
                        <Clock size={11} />
                        เริ่ม {new Date(job.createdAt).toLocaleTimeString('th-TH')}
                        <span className="text-white/20">•</span>
                        ผ่านไป {formatDuration(now - job.createdAt)}
                    </p>
                </div>
                <div className="text-right shrink-0">
                    <span className="text-3xl font-black text-white tabular-nums">{job.progress}</span>
                    <span className="text-base font-bold text-white/50">%</span>
                </div>
            </div>

            {/* Progress bar */}
            <div className="h-2.5 w-full bg-black/50 rounded-full overflow-hidden mb-2">
                <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-indigo-400 transition-all duration-1000 ease-out shadow-[0_0_12px_rgba(99,102,241,0.5)]"
                    style={{ width: `${job.progress}%` }}
                />
            </div>

            {/* Progress segments */}
            <div className="flex gap-0.5 mb-4">
                {Array.from({ length: 20 }).map((_, i) => (
                    <div key={i}
                        className={`flex-1 h-0.5 rounded-full transition-all duration-500 ${(i + 1) * 5 <= job.progress ? 'bg-violet-400/80' : 'bg-white/5'}`}
                    />
                ))}
            </div>

            {/* Stats + Cancel */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-[10px] text-white/40 flex-wrap">
                    <span className="flex items-center gap-1"><Cpu size={10} /> NVIDIA L4 GPU</span>
                    <span className="text-white/10">|</span>
                    <span>1080p • H264 NVENC</span>
                </div>
                <button
                    onClick={() => onCancel(job.jobId)}
                    disabled={cancelling === job.jobId}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600/20 hover:bg-red-600/40 border border-red-500/30 text-red-300 rounded-lg text-xs font-medium transition-colors disabled:opacity-50">
                    {cancelling === job.jobId ? <Loader2 size={11} className="animate-spin" /> : <Ban size={11} />}
                    ยกเลิก
                </button>
            </div>
        </div>
    );
}

export default function StatusPage() {
    const { jobs, updateJob, removeJob, clearCompleted } = useRenderQueueStore();
    const { cloudRenderApi, autoShutdownEnabled, setSettings } = useSettingsStore();
    const [now, setNow] = useState(Date.now());
    const [cancelling, setCancelling] = useState<string | null>(null);
    const [shutdownTriggered, setShutdownTriggered] = useState(false);
    const [shutdownCountdown, setShutdownCountdown] = useState(0);
    const CLOUD_RENDER_API = typeof window !== 'undefined' && window.location.hostname !== 'localhost'
        ? '/api/render-proxy'
        : cloudRenderApi;

    async function handleCancel(jobId: string) {
        setCancelling(jobId);
        try {
            const res = await fetch(`${CLOUD_RENDER_API}/cancel/${jobId}`, { method: 'DELETE' });
            if (res.ok) {
                useRenderQueueStore.getState().updateJob(jobId, {
                    status: 'failed',
                    error: 'ยกเลิกโดยผู้ใช้',
                    completedAt: Date.now(),
                });
            }
        } catch { /* silent */ } finally {
            setCancelling(null);
        }
    }

    // Auto-shutdown: countdown + trigger
    useEffect(() => {
        if (shutdownCountdown <= 0) return;
        const timer = setInterval(() => {
            setShutdownCountdown(prev => {
                if (prev <= 1) {
                    // Fire shutdown
                    fetch('/api/gcp/stop', { method: 'POST' }).catch(() => {});
                    setShutdownTriggered(true);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [shutdownCountdown > 0]);

    // Polling + live clock
    useEffect(() => {
        let hadActiveJobs = false;
        const clockInterval = setInterval(() => setNow(Date.now()), 1000);
        const pollInterval = setInterval(async () => {
            const allJobs = useRenderQueueStore.getState().jobs;
            const activeJobs = allJobs.filter(
                j => j.status !== 'completed' && j.status !== 'failed'
            );

            // Track if we had active jobs before
            if (activeJobs.length > 0) hadActiveJobs = true;

            for (const job of activeJobs) {
                try {
                    const res = await fetch(`${CLOUD_RENDER_API}/status/${job.jobId}`);
                    if (res.ok) {
                        const data = await res.json();

                        // Track startedAt เมื่อ job เปลี่ยนสถานะเป็น active ครั้งแรก
                        const patch: Partial<import("@/lib/store").RenderJob> = {
                            status: data.state,
                            progress: data.progress || 0,
                            error: data.error,
                            gdriveUrl: data.gdriveUrl,
                            downloadUrl: data.downloadUrl ? `${CLOUD_RENDER_API}${data.downloadUrl}` : undefined,
                        };

                        if (data.state === 'active' && !job.startedAt) {
                            patch.startedAt = Date.now();
                        }
                        if ((data.state === 'completed' || data.state === 'failed') && !job.completedAt) {
                            patch.completedAt = Date.now();
                        }

                        useRenderQueueStore.getState().updateJob(job.jobId, patch);
                    }
                } catch { /* silent */ }
            }

            // Auto-shutdown: all jobs just finished
            const { autoShutdownEnabled: autoOn } = useSettingsStore.getState();
            const updatedJobs = useRenderQueueStore.getState().jobs;
            const stillActive = updatedJobs.filter(j => j.status !== 'completed' && j.status !== 'failed');
            if (autoOn && hadActiveJobs && stillActive.length === 0 && updatedJobs.length > 0) {
                hadActiveJobs = false;
                setShutdownCountdown(480); // 8 minute countdown before shutdown
            }
        }, 5000);
        return () => { clearInterval(clockInterval); clearInterval(pollInterval); };
    }, []);

    // แยก active jobs (max 2) และ jobs อื่นๆ
    const activeJobs = jobs.filter(j => j.status === 'active' || j.status === 'uploading');
    const waitingJobs = jobs.filter(j => j.status === 'waiting');
    const doneJobs = jobs.filter(j => j.status === 'completed' || j.status === 'failed');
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
                    {/* Auto-Shutdown Toggle */}
                    <button
                        onClick={() => {
                            setSettings({ autoShutdownEnabled: !autoShutdownEnabled });
                            if (!autoShutdownEnabled === false) { setShutdownCountdown(0); setShutdownTriggered(false); }
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${autoShutdownEnabled
                            ? 'bg-amber-600/20 hover:bg-amber-600/30 border-amber-500/40 text-amber-300'
                            : 'bg-white/5 hover:bg-white/10 border-white/10 text-white/40 hover:text-white/60'
                            }`}
                        title={autoShutdownEnabled ? 'Auto-shutdown: ON — ปิดเครื่อง 60 วินาทีหลัง render เสร็จทุกงาน' : 'Auto-shutdown: OFF'}
                    >
                        <Power size={12} />
                        Auto Off {autoShutdownEnabled ? '✓' : ''}
                    </button>
                    {doneJobs.length > 0 && (
                        <button onClick={clearCompleted}
                            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white/50 hover:text-white flex items-center gap-1.5 transition-colors">
                            <Trash2 size={12} /> ล้างงานที่เสร็จ
                        </button>
                    )}
                </div>
            </div>

            {/* Auto-Shutdown Countdown Banner */}
            {shutdownCountdown > 0 && (
                <div className="mb-4 p-4 rounded-xl border border-amber-500/40 bg-amber-950/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                            <Power size={20} className="text-amber-400" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-amber-300">Auto-Shutdown ใน {shutdownCountdown >= 60 ? `${Math.floor(shutdownCountdown / 60)} นาที ${shutdownCountdown % 60} วิ` : `${shutdownCountdown} วินาที`}</p>
                            <p className="text-[11px] text-amber-400/60">งาน Render เสร็จทั้งหมดแล้ว — เครื่องจะปิดอัตโนมัติ</p>
                        </div>
                    </div>
                    <button
                        onClick={() => { setShutdownCountdown(0); }}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-xs font-bold text-white transition-colors"
                    >
                        ยกเลิก
                    </button>
                </div>
            )}
            {shutdownTriggered && shutdownCountdown === 0 && (
                <div className="mb-4 p-4 rounded-xl border border-red-500/40 bg-red-950/30 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                        <Power size={20} className="text-red-400" />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-red-300">กำลังปิดเครื่อง Render Server...</p>
                        <p className="text-[11px] text-red-400/60">ส่งคำสั่ง shutdown ไปยัง GCP แล้ว เครื่องจะปิดภายใน 1-2 นาที</p>
                    </div>
                </div>
            )}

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

                    {/* ── Active Jobs (แสดงพร้อมกันสูงสุด 2 งาน) ── */}
                    {activeJobs.length > 0 && (
                        <div>
                            <h3 className="text-xs font-semibold text-blue-400/70 uppercase tracking-widest mb-2 px-1 flex items-center gap-1.5">
                                <Loader2 size={10} className="animate-spin" />
                                กำลัง Render อยู่ ({activeJobs.length}/2)
                            </h3>
                            <div className={`flex gap-3 ${activeJobs.length === 1 ? '' : 'flex-col sm:flex-row'}`}>
                                {activeJobs.map(job => (
                                    <ActiveJobCard
                                        key={job.jobId}
                                        job={job}
                                        now={now}
                                        cancelling={cancelling}
                                        onCancel={handleCancel}
                                        cloudApi={CLOUD_RENDER_API}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ── Waiting Jobs ── */}
                    {waitingJobs.length > 0 && (
                        <div>
                            <h3 className="text-xs font-semibold text-slate-400/60 uppercase tracking-widest mb-2 px-1 flex items-center gap-1.5">
                                <Clock size={10} />
                                รอคิว ({waitingJobs.length})
                            </h3>
                            <div className="space-y-2">
                                {waitingJobs.map(job => (
                                    <div key={job.jobId} className="glass-card rounded-xl border border-slate-500/20 bg-slate-950/20 px-4 py-3 flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-slate-500/10 flex items-center justify-center shrink-0">
                                            <Clock className="text-slate-400" size={15} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-white/70 truncate">{job.projectName}</p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <StatusChip status={job.status} />
                                                <span className="text-[10px] text-white/25">
                                                    {new Date(job.createdAt).toLocaleTimeString('th-TH')}
                                                </span>
                                            </div>
                                        </div>
                                        <button onClick={() => removeJob(job.jobId)}
                                            className="p-2 bg-white/5 hover:bg-red-900/20 border border-white/10 hover:border-red-500/30 rounded-lg text-white/25 hover:text-red-400 transition-all" title="ลบ">
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ── Done Jobs (completed / failed) ── */}
                    {doneJobs.length > 0 && (
                        <div>
                            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-2 px-1">
                                รายการงานที่เสร็จแล้ว
                            </h3>
                            <div className="space-y-2">
                                {doneJobs.map(job => {
                                    const renderTime = formatRenderTime(job.startedAt, job.completedAt);
                                    return (
                                        <div key={job.jobId}
                                            className={`relative glass-card rounded-xl border overflow-hidden transition-all ${job.status === 'completed'
                                                ? 'border-emerald-500/20 bg-emerald-950/10'
                                                : 'border-red-500/20 bg-red-950/10'
                                                }`}>
                                            {job.status === 'completed' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-emerald-500" />}
                                            {job.status === 'failed' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-red-500" />}

                                            <div className="flex items-center gap-3 px-4 py-3">
                                                {/* Status icon */}
                                                <div className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-black/30">
                                                    {job.status === 'completed' && <CheckCircle2 className="text-emerald-400" size={18} />}
                                                    {job.status === 'failed' && <XCircle className="text-red-400" size={18} />}
                                                </div>

                                                {/* Text */}
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-semibold text-white truncate" title={job.projectName}>
                                                        {job.projectName.length > 65 ? job.projectName.slice(0, 62) + '…' : job.projectName}
                                                    </p>
                                                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                                        <StatusChip status={job.status} />
                                                        {/* ⏱ เวลาที่ใช้ render */}
                                                        {renderTime && job.status === 'completed' && (
                                                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400/70 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                                                                <Timer size={9} />
                                                                ใช้เวลา {renderTime}
                                                            </span>
                                                        )}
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
                                                    {/* ↓ ZIP download (ชื่อเดียวกับ MP4) */}
                                                    <a
                                                        href={job.status === 'completed' ? `${CLOUD_RENDER_API}/download-zip/${job.jobId}?title=${encodeURIComponent(job.projectName)}` : '#'}
                                                        target="_blank" rel="noreferrer"
                                                        onClick={e => job.status !== 'completed' && e.preventDefault()}
                                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${job.status === 'completed'
                                                            ? 'bg-amber-600/20 hover:bg-amber-600/40 border border-amber-500/30 text-amber-300'
                                                            : 'bg-white/5 border border-white/5 text-white/20 cursor-not-allowed'
                                                            }`}>
                                                        <FileArchive size={12} /> ↓ ZIP
                                                    </a>
                                                    <a
                                                        href={job.status === 'completed' ? `${CLOUD_RENDER_API}/download/${job.jobId}?title=${encodeURIComponent(job.projectName)}` : '#'}
                                                        target="_blank" rel="noreferrer"
                                                        onClick={e => job.status !== 'completed' && e.preventDefault()}
                                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${job.status === 'completed'
                                                            ? 'bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/30 text-blue-300'
                                                            : 'bg-white/5 border border-white/5 text-white/20 cursor-not-allowed'
                                                            }`}>
                                                        <Download size={12} /> ↓ MP4
                                                    </a>
                                                    <button onClick={() => removeJob(job.jobId)}
                                                        className="p-2 bg-white/5 hover:bg-red-900/20 border border-white/10 hover:border-red-500/30 rounded-lg text-white/25 hover:text-red-400 transition-all" title="ลบ">
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
