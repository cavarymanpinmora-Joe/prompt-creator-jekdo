'use client';

import { FormEvent, useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import {
    AlertTriangle, CalendarClock, CheckCircle2, Clock3,
    FileVideo, ImageIcon, Loader2, Plus, Trash2,
    UploadCloud, X, Youtube, Info, ChevronRight,
    Film, Tag, Globe, ListVideo, Calendar, Sparkles
} from 'lucide-react';
import { useUserWorkspaces } from '@/lib/useUserWorkspaces';
import { useYoutubeUploaderStore, YoutubePrivacy, YoutubeUploadStatus } from '@/lib/youtube-uploader-store';
import { saveFileToDb, getFileFromDb } from '@/lib/indexeddb';

/* ─── base styles ──────────────────────────────────────── */
const inputClass =
    'w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-red-400/50 focus:bg-white/[0.07] focus:ring-2 focus:ring-red-400/10';
const labelClass = 'mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-white/40';

const privacyOptions: Array<{ value: YoutubePrivacy; label: string; desc: string; color: string }> = [
    { value: 'private', label: 'Private', desc: 'เฉพาะคุณเท่านั้น', color: 'text-white/60' },
    { value: 'unlisted', label: 'Unlisted', desc: 'ใครมีลิงก์เห็นได้', color: 'text-amber-300' },
    { value: 'public', label: 'Public', desc: 'สาธารณะทุกคน', color: 'text-emerald-300' },
    { value: 'scheduled', label: 'Scheduled', desc: 'ตั้งเวลาเผยแพร่', color: 'text-blue-300' },
];

const statusConfig: Record<YoutubeUploadStatus, { color: string; dot: string; label: string }> = {
    draft:    { color: 'border-white/10 bg-white/[0.04] text-white/50',       dot: 'bg-white/30',     label: 'Draft' },
    queued:   { color: 'border-blue-500/30 bg-blue-500/10 text-blue-200',     dot: 'bg-blue-400',     label: 'Queued' },
    ready:    { color: 'border-amber-500/30 bg-amber-500/10 text-amber-200',  dot: 'bg-amber-400',    label: 'Ready' },
    uploaded: { color: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200', dot: 'bg-emerald-400', label: 'Uploaded' },
    failed:   { color: 'border-red-500/30 bg-red-500/10 text-red-200',       dot: 'bg-red-400',      label: 'Failed' },
};

function formatTime(ts: number) {
    return new Date(ts).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });
}

/* ─── Stat Card ────────────────────────────────────────── */
function StatCard({ label, value, accent }: { label: string; value: number; accent: string }) {
    return (
        <div className={`group relative overflow-hidden rounded-3xl border bg-[#0e0e1c] p-5 transition hover:scale-[1.02] ${accent}`}>
            <div className="absolute inset-0 opacity-0 transition group-hover:opacity-100"
                style={{ background: 'radial-gradient(circle at 50% 0%, rgba(255,255,255,0.04) 0%, transparent 70%)' }} />
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/35">{label}</p>
            <p className={`mt-2 text-3xl font-black tabular-nums ${value > 0 ? 'text-white' : 'text-white/20'}`}>{value}</p>
        </div>
    );
}

/* ─── Drag-drop zone ───────────────────────────────────── */
function DropZone({
    label, hint, accept, icon, color, file, onFile,
}: {
    label: string; hint: string; accept: string;
    icon: React.ReactNode; color: string;
    file: File | null; onFile: (f: File | null) => void;
}) {
    const ref = useRef<HTMLInputElement>(null);
    const [drag, setDrag] = useState(false);

    return (
        <div
            onClick={() => ref.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
                e.preventDefault(); setDrag(false);
                const f = e.dataTransfer.files[0];
                if (f) onFile(f);
            }}
            className={`relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-all
                ${drag ? 'scale-[1.01] border-opacity-80 bg-white/[0.08]' : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'}`}
        >
            <input ref={ref} type="file" accept={accept} className="hidden"
                onChange={(e) => onFile(e.target.files?.[0] || null)} />
            <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${color}`}>
                {icon}
            </div>
            {file ? (
                <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-white truncate max-w-[180px]">{file.name}</p>
                    <p className="text-[11px] text-white/35">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
            ) : (
                <div>
                    <p className="text-sm font-medium text-white/70">{label}</p>
                    <p className="mt-0.5 text-[11px] text-white/30">{hint}</p>
                </div>
            )}
            {file && (
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onFile(null); }}
                    className="absolute right-2.5 top-2.5 rounded-full bg-white/10 p-1 text-white/50 transition hover:bg-red-500/50 hover:text-white"
                >
                    <X size={12} />
                </button>
            )}
        </div>
    );
}

/* ─── Queue Card ───────────────────────────────────────── */
function QueueCard({
    upload, thumbPreview, isUploading,
    onQueue, onUpload, onRetry, onRemove,
}: {
    upload: ReturnType<typeof useYoutubeUploaderStore.getState>['uploads'][0];
    thumbPreview?: string;
    isUploading: boolean;
    onQueue: () => void;
    onUpload: () => void;
    onRetry: () => void;
    onRemove: () => void;
}) {
    const cfg = statusConfig[upload.status];
    return (
        <div className="group relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-white/[0.04] to-transparent p-5 transition hover:border-white/15">
            {/* status strip */}
            <div className={`absolute left-0 top-0 h-full w-1 rounded-l-3xl ${cfg.dot}`} />

            <div className="flex items-start gap-4">
                {/* thumbnail / placeholder */}
                <div className="relative shrink-0">
                    {thumbPreview ? (
                        <img src={thumbPreview} alt="thumb"
                            className="h-[58px] w-[104px] rounded-xl border border-white/10 object-cover shadow-lg" />
                    ) : (
                        <div className="flex h-[58px] w-[104px] items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                            <ImageIcon size={20} className="text-white/20" />
                        </div>
                    )}
                    <span className={`absolute -bottom-1.5 -right-1.5 flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${cfg.color}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                        {cfg.label}
                    </span>
                </div>

                {/* info */}
                <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-white leading-tight">{upload.title}</h3>
                    {upload.description && (
                        <p className="mt-1 line-clamp-1 text-[11px] text-white/35">{upload.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] text-white/40">
                            {upload.privacy}
                        </span>
                        {upload.playlist && (
                            <span className="rounded-full border border-purple-500/20 bg-purple-500/10 px-2 py-0.5 text-[10px] text-purple-200">
                                📋 {upload.playlist}
                            </span>
                        )}
                        {upload.scheduledFor && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-amber-300">
                                <CalendarClock size={10} /> {upload.scheduledFor}
                            </span>
                        )}
                    </div>
                    {upload.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                            {upload.tags.slice(0, 5).map((tag) => (
                                <span key={tag} className="rounded-full border border-white/[0.08] px-2 py-0.5 text-[9px] text-white/30">
                                    #{tag}
                                </span>
                            ))}
                            {upload.tags.length > 5 && (
                                <span className="text-[9px] text-white/20">+{upload.tags.length - 5}</span>
                            )}
                        </div>
                    )}
                    {upload.error && (
                        <p className="mt-2 flex items-center gap-1 text-[11px] text-red-300">
                            <AlertTriangle size={11} /> {upload.error}
                        </p>
                    )}
                    <p className="mt-2 text-[9px] text-white/15">{formatTime(upload.updatedAt)}</p>
                </div>

                {/* actions */}
                <div className="flex shrink-0 flex-col gap-2">
                    {upload.status === 'draft' && (
                        <button onClick={onQueue}
                            className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-[11px] font-semibold text-blue-300 transition hover:bg-blue-500/25 hover:text-blue-100">
                            Queue →
                        </button>
                    )}
                    {upload.status === 'queued' && (
                        <button onClick={onUpload} disabled={isUploading}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[11px] font-semibold text-red-300 transition hover:bg-red-500/25 hover:text-red-100 disabled:opacity-40">
                            {isUploading ? <Loader2 size={12} className="animate-spin" /> : <Youtube size={12} />}
                            {isUploading ? 'Uploading…' : 'Upload'}
                        </button>
                    )}
                    {upload.status === 'failed' && (
                        <button onClick={onRetry}
                            className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] font-semibold text-amber-300 transition hover:bg-amber-500/25">
                            Retry
                        </button>
                    )}
                    {upload.status === 'uploaded' && (
                        <div className="flex items-center gap-1 text-[11px] text-emerald-300">
                            <CheckCircle2 size={12} /> Done
                        </div>
                    )}
                    <button onClick={onRemove}
                        className="rounded-xl border border-white/10 bg-white/[0.03] p-1.5 text-white/30 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300">
                        <Trash2 size={13} />
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ─── Main Page ─────────────────────────────────────────── */
export default function YoutubeUploaderPage() {
    const { activeWorkspace } = useUserWorkspaces();
    const { uploads, addDraft, updateUpload, queueUpload, markUploaded, markFailed, removeUpload } =
        useYoutubeUploaderStore();
    const workspaceUploads = uploads.filter(
        (u) => activeWorkspace && u.workspaceId === activeWorkspace.id
    );

    /* form state */
    const [title, setTitle]               = useState('');
    const [description, setDescription]   = useState('');
    const [tags, setTags]                 = useState('');
    const [privacy, setPrivacy]           = useState<YoutubePrivacy>('private');
    const [scheduledFor, setScheduledFor] = useState('');
    const [playlist, setPlaylist]         = useState('');
    const [error, setError]               = useState('');
    const [videoFile, setVideoFile]       = useState<File | null>(null);
    const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
    const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
    const [step, setStep] = useState<1 | 2>(1);      // 1 = metadata, 2 = files
    const [alteredContent, setAlteredContent] = useState(false); // YouTube AI disclosure

    /* queue previews */
    const [thumbPreviewMap, setThumbPreviewMap] = useState<Record<string, string>>({});
    const [uploadingId, setUploadingId]       = useState<string | null>(null);

    // Auto-load thumbnails from IndexedDB for queue cards
    useEffect(() => {
        workspaceUploads.forEach(async (upload) => {
            if (upload.thumbnailPath && !thumbPreviewMap[upload.id]) {
                try {
                    const tf = await getFileFromDb(`${upload.id}_thumb`);
                    if (tf) {
                        const url = URL.createObjectURL(tf);
                        setThumbPreviewMap(prev => ({ ...prev, [upload.id]: url }));
                    }
                } catch (err) {
                    console.error('Failed to load thumb from DB', err);
                }
            }
        });
    }, [workspaceUploads.length]); // Re-run when queue size changes


    function resetForm() {
        setTitle(''); setDescription(''); setTags('');
        setPrivacy('private'); setScheduledFor(''); setPlaylist('');
        setError('');
        setVideoFile(null);
        setThumbnailFile(null);
        if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
        setThumbnailPreview(null);
        setAlteredContent(false);
        setStep(1);
    }

    async function handleAddDraft(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!activeWorkspace) { setError('กรุณาสร้าง workspace ที่หน้า Channels ก่อน'); return; }
        if (!title.trim())    { setError('กรุณาใส่ชื่อวิดีโอ (Title)'); return; }

        addDraft({
            workspaceId: activeWorkspace.id,
            title: title.trim(),
            description,
            tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
            videoPath:     videoFile ? videoFile.name : '',
            thumbnailPath: thumbnailFile ? thumbnailFile.name : '',
            privacy,
            scheduledFor,
            playlist,
            alteredContent,
        });

        // Current store implementation puts new items at [0]
        const newest = useYoutubeUploaderStore.getState().uploads[0];
        if (newest) {
            if (videoFile)     await saveFileToDb(`${newest.id}_video`, videoFile);
            if (thumbnailFile) await saveFileToDb(`${newest.id}_thumb`, thumbnailFile);
        }
        
        resetForm();
    }

    async function handleUploadToYouTube(uploadId: string) {
        const upload = uploads.find((u) => u.id === uploadId);
        if (!upload) return;

        setUploadingId(uploadId);
        try {
            const file = await getFileFromDb(`${uploadId}_video`);
            if (!file) { 
                markFailed(uploadId, 'ไม่พบไฟล์วิดีโอ (อาจถูกลบไปจากเครื่อง) — สร้าง draft ใหม่นะครับ'); 
                setUploadingId(null);
                return; 
            }

            const fd = new FormData();
            fd.append('file', file);
            fd.append('title', upload.title);
            fd.append('description', upload.description);
            fd.append('tags', upload.tags.join(','));
            fd.append('privacy', upload.privacy === 'scheduled' ? 'private' : upload.privacy);
            fd.append('alteredContent', String(upload.alteredContent));
            
            const tf = await getFileFromDb(`${uploadId}_thumb`);
            if (tf) fd.append('thumbnail', tf);

            const res  = await fetch('/api/youtube/upload', { method: 'POST', body: fd });
            const data = await res.json();

            if (data.success) {
                markUploaded(uploadId);
                // Note: markUploaded will automatically trigger DB deletion so we save space!
                if (thumbPreviewMap[uploadId]) {
                    URL.revokeObjectURL(thumbPreviewMap[uploadId]);
                    setThumbPreviewMap((p) => { const n = { ...p }; delete n[uploadId]; return n; });
                }
            } else {
                markFailed(uploadId, data.error || 'Upload failed');
            }
        } catch (err) {
            markFailed(uploadId, err instanceof Error ? err.message : 'Upload error');
        } finally {
            setUploadingId(null);
        }
    }

    const draftCount    = workspaceUploads.filter((u) => u.status === 'draft').length;
    const queuedCount   = workspaceUploads.filter((u) => u.status === 'queued').length;
    const uploadedCount = workspaceUploads.filter((u) => u.status === 'uploaded').length;
    const failedCount   = workspaceUploads.filter((u) => u.status === 'failed').length;

    /* ── render ── */
    return (
        <div className="min-h-screen space-y-6 pb-12">

            {/* ── Hero banner ── */}
            <div className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#16162e] via-[#0e0e1e] to-[#13131f] p-8 shadow-2xl">
                {/* glow */}
                <div className="pointer-events-none absolute -top-16 right-10 h-56 w-56 rounded-full bg-red-600/10 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-10 left-20 h-40 w-40 rounded-full bg-blue-600/10 blur-3xl" />

                <div className="relative flex items-start justify-between gap-6">
                    <div>
                        <p className="text-[10px] uppercase tracking-[0.3em] text-white/25">YouTube Module</p>
                        <h1 className="mt-2 text-4xl font-black tracking-tight text-white">
                            Upload <span className="bg-gradient-to-r from-red-400 to-rose-400 bg-clip-text text-transparent">Pipeline</span>
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/45">
                            ออกแบบให้สร้าง Draft → เตรียม Metadata → จัดคิว → อัปโหลดจริงได้ในคลิกเดียว<br />
                            รองรับ Thumbnail Preview, Scheduled Publishing และ Playlist อัตโนมัติ
                        </p>
                    </div>
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-red-500/15 text-red-400 shadow-lg">
                        <UploadCloud size={28} />
                    </div>
                </div>

                {/* how-to-use strip */}
                <div className="relative mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                    {[
                        { icon: <Plus size={14} />, title: 'สร้าง Draft', desc: 'กรอกข้อมูลวิดีโอและแนบไฟล์' },
                        { icon: <Clock3 size={14} />, title: 'จัดคิว', desc: 'กด Queue เพื่อเตรียม Upload' },
                        { icon: <Youtube size={14} />, title: 'อัปโหลด', desc: 'กด Upload เมื่อ OAuth พร้อม' },
                    ].map((s, i) => (
                        <div key={i} className="flex items-start gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-white/50">
                                {s.icon}
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-white/70">{i + 1}. {s.title}</p>
                                <p className="text-[11px] text-white/30">{s.desc}</p>
                            </div>
                            {i < 2 && <ChevronRight size={14} className="mt-1.5 shrink-0 text-white/15" />}
                        </div>
                    ))}
                </div>
            </div>

            {/* ── Stats ── */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard label="Drafts"    value={draftCount}    accent="border-white/[0.07]" />
                <StatCard label="Queued"    value={queuedCount}   accent="border-blue-500/20" />
                <StatCard label="Uploaded"  value={uploadedCount} accent="border-emerald-500/20" />
                <StatCard label="Failed"    value={failedCount}   accent="border-red-500/20" />
            </div>

            {/* ── Main Grid ── */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[460px_minmax(0,1fr)]">

                {/* ── LEFT PANEL: Draft Form ── */}
                <div className="space-y-4">
                    {/* Workspace indicator */}
                    <div className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#0e0e1c] px-4 py-3">
                        <div className="h-2.5 w-2.5 rounded-full bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.8)]" />
                        <div className="min-w-0">
                            <p className="text-[10px] uppercase tracking-widest text-white/25">Target Channel</p>
                            <p className="truncate text-sm font-semibold text-white">
                                {activeWorkspace ? activeWorkspace.name : (
                                    <Link href="/youtube/channels" className="text-red-300 underline underline-offset-2 hover:text-red-200">
                                        เลือก Workspace ก่อน →
                                    </Link>
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Form card */}
                    <form onSubmit={handleAddDraft}
                        className="rounded-3xl border border-white/[0.07] bg-gradient-to-b from-[#111120] to-[#0d0d1b] p-6 shadow-2xl">

                        {/* Step tabs */}
                        <div className="mb-6 flex gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-1">
                            {[
                                { n: 1 as const, label: 'ข้อมูลวิดีโอ', icon: <Film size={13} /> },
                                { n: 2 as const, label: 'ไฟล์วิดีโอ & ปก', icon: <ImageIcon size={13} /> },
                            ].map(({ n, label, icon }) => (
                                <button
                                    key={n}
                                    type="button"
                                    onClick={() => setStep(n)}
                                    className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition
                                        ${step === n
                                            ? 'bg-white/10 text-white shadow-sm'
                                            : 'text-white/35 hover:text-white/60'}`}
                                >
                                    {icon} {label}
                                </button>
                            ))}
                        </div>

                        {/* ── STEP 1: Metadata ── */}
                        {step === 1 && (
                            <div className="space-y-4">
                                {/* Title */}
                                <div>
                                    <label className={labelClass}>
                                        <Film size={12} className="text-red-400" /> ชื่อวิดีโอ
                                        <span className="ml-auto text-red-400/70">*จำเป็น</span>
                                    </label>
                                    <input
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        className={inputClass}
                                        placeholder="เช่น: 7 ความลับที่คน 1% รู้ | ออมเงิน | MONEY CONTROL"
                                    />
                                    <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-white/25">
                                        <Info size={10} />
                                        แนะนำ: ความยาวไม่เกิน 100 ตัวอักษร เพื่อ SEO ที่ดีที่สุด ({title.length}/100)
                                    </p>
                                </div>

                                {/* Description */}
                                <div>
                                    <label className={labelClass}>
                                        <Sparkles size={12} className="text-amber-400" /> คำอธิบาย
                                    </label>
                                    <textarea
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        rows={4}
                                        className={`${inputClass} resize-none`}
                                        placeholder={"ใส่คำอธิบายวิดีโอ — ยิ่งอัด SEO Keyword มากยิ่งดี\nเช่น: #ออมเงิน #ลงทุน #จิตวิทยา"}
                                    />
                                    <p className="mt-1.5 text-[10px] text-white/20">150 คำแรกสำคัญมาก — ให้อัด Keyword ลงไปแบบธรรมชาติ</p>
                                </div>

                                {/* Tags */}
                                <div>
                                    <label className={labelClass}>
                                        <Tag size={12} className="text-purple-400" /> Tags
                                    </label>
                                    <input
                                        value={tags}
                                        onChange={(e) => setTags(e.target.value)}
                                        className={inputClass}
                                        placeholder="ออมเงิน, ลงทุน, จิตวิทยา, คน1%, MONEYCONTROL"
                                    />
                                    <p className="mt-1.5 text-[10px] text-white/20">คั่นด้วยเครื่องหมาย comma (,) ระหว่าง tag</p>
                                </div>

                                {/* Privacy + Playlist */}
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className={labelClass}>
                                            <Globe size={12} className="text-blue-400" /> Privacy
                                        </label>
                                        <select
                                            value={privacy}
                                            onChange={(e) => setPrivacy(e.target.value as YoutubePrivacy)}
                                            className={inputClass}
                                        >
                                            {privacyOptions.map((o) => (
                                                <option key={o.value} value={o.value} className="bg-[#131325]">
                                                    {o.label} — {o.desc}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className={labelClass}>
                                            <ListVideo size={12} className="text-purple-400" /> Playlist
                                        </label>
                                        <input
                                            value={playlist}
                                            onChange={(e) => setPlaylist(e.target.value)}
                                            className={inputClass}
                                            placeholder="ชื่อ Playlist (ถ้ามี)"
                                        />
                                    </div>
                                </div>

                                {/* Scheduled */}
                                {privacy === 'scheduled' && (
                                    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
                                        <label className={`${labelClass} text-amber-300/70`}>
                                            <Calendar size={12} className="text-amber-400" /> วันเวลาเผยแพร่
                                        </label>
                                        <input
                                            type="datetime-local"
                                            value={scheduledFor}
                                            onChange={(e) => setScheduledFor(e.target.value)}
                                            className={`${inputClass} border-amber-500/20`}
                                        />
                                        <p className="mt-2 text-[10px] text-amber-300/40">
                                            วิดีโอจะถูกเซ็ต Private ก่อน และ YouTube จะเผยแพร่ให้ตามเวลาที่กำหนด
                                        </p>
                                    </div>
                                )}

                                {/* Altered / Synthetic Content disclosure */}
                                <div
                                    onClick={() => setAlteredContent((v) => !v)}
                                    className={`flex cursor-pointer items-start gap-4 rounded-2xl border p-4 transition-all
                                        ${alteredContent
                                            ? 'border-violet-500/40 bg-violet-500/10'
                                            : 'border-white/[0.07] bg-white/[0.02] hover:border-white/15'}`}
                                >
                                    {/* toggle */}
                                    <div className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-all
                                        ${alteredContent ? 'bg-violet-500' : 'bg-white/15'}`}>
                                        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all
                                            ${alteredContent ? 'left-[18px]' : 'left-0.5'}`} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className={`text-sm font-semibold ${alteredContent ? 'text-violet-200' : 'text-white/60'}`}>
                                            Altered or Synthetic Content
                                        </p>
                                        <p className="mt-1 text-[11px] leading-relaxed text-white/30">
                                            เปิดตัวเลือกนี้หากวิดีโอมีการใช้ <span className="text-violet-300/70">AI สร้างเนื้อหา</span>,
                                            ใบหน้าดิจิทัล, เสียงสังเคราะห์ หรือ Deepfake ตามนโยบายใหม่ของ YouTube
                                            เพื่อป้องกันไม่ให้ถูกลบโดยอัตโนมัติ
                                        </p>
                                        {alteredContent && (
                                            <div className="mt-2 flex items-center gap-1.5 rounded-xl border border-violet-500/20 bg-violet-500/10 px-3 py-1.5">
                                                <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                                                <span className="text-[10px] font-medium text-violet-300">
                                                    YouTube จะแสดง Label "เนื้อหา AI" บนวิดีโอของคุณ
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setStep(2)}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white/[0.07] px-4 py-3 text-sm font-semibold text-white/80 transition hover:bg-white/[0.10]"
                                >
                                    ถัดไป: แนบไฟล์ <ChevronRight size={16} />
                                </button>
                            </div>
                        )}

                        {/* ── STEP 2: Files ── */}
                        {step === 2 && (
                            <div className="space-y-4">
                                <div>
                                    <label className={labelClass}>
                                        <Film size={12} className="text-red-400" /> ไฟล์วิดีโอ
                                    </label>
                                    <DropZone
                                        label="ลากไฟล์วิดีโอมาวางที่นี่ หรือคลิกเพื่อเลือก"
                                        hint="รองรับ MP4, MOV, AVI"
                                        accept="video/*"
                                        icon={<FileVideo size={20} />}
                                        color="bg-red-500/15 text-red-400"
                                        file={videoFile}
                                        onFile={setVideoFile}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        <ImageIcon size={12} className="text-purple-400" /> Thumbnail (ปก)
                                        <span className="ml-auto text-white/20 normal-case tracking-normal">JPG/PNG · แนะนำ 1280×720</span>
                                    </label>
                                    <DropZone
                                        label="ลากภาพปกมาวางที่นี่ หรือคลิกเพื่อเลือก"
                                        hint="JPG, PNG, WEBP — ขนาดแนะนำ 1280×720"
                                        accept="image/jpeg,image/png,image/webp"
                                        icon={<ImageIcon size={20} />}
                                        color="bg-purple-500/15 text-purple-400"
                                        file={thumbnailFile}
                                        onFile={(f) => {
                                            setThumbnailFile(f);
                                            if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
                                            setThumbnailPreview(f ? URL.createObjectURL(f) : null);
                                        }}
                                    />
                                    {thumbnailPreview && (
                                        <div className="mt-3 overflow-hidden rounded-2xl border border-white/10">
                                            <img src={thumbnailPreview} alt="Thumbnail preview"
                                                className="h-auto w-full object-cover" />
                                            <p className="bg-white/[0.03] py-1.5 text-center text-[10px] text-white/30">
                                                Preview — {thumbnailFile?.name}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="flex-1 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-medium text-white/50 transition hover:text-white/80"
                                    >
                                        ← ย้อนกลับ
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-[2] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 to-rose-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-red-500/20 transition hover:from-red-500 hover:to-rose-400 hover:shadow-red-500/30"
                                    >
                                        <Plus size={16} /> บันทึก Draft
                                    </button>
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                                <AlertTriangle size={15} /> {error}
                            </div>
                        )}
                    </form>
                </div>

                {/* ── RIGHT PANEL: Queue ── */}
                <div className="rounded-3xl border border-white/[0.07] bg-gradient-to-b from-[#111120] to-[#0d0d1b] p-6 shadow-2xl">
                    <div className="mb-5 flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-white">Upload Queue</h2>
                            <p className="text-[11px] text-white/30">
                                {workspaceUploads.length > 0
                                    ? `${workspaceUploads.length} รายการ — Draft → Queue → Upload`
                                    : 'ยังไม่มีวิดีโอในคิว'}
                            </p>
                        </div>
                        {workspaceUploads.length > 0 && (
                            <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-white/40">
                                {workspaceUploads.length} items
                            </span>
                        )}
                    </div>

                    {workspaceUploads.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-white/[0.07] bg-white/[0.02] py-20 text-center">
                            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/[0.04] text-white/20">
                                <UploadCloud size={28} />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold text-white/50">ยังไม่มี Upload Draft</h3>
                                <p className="mt-1.5 max-w-xs text-sm text-white/25 leading-relaxed">
                                    กรอกข้อมูลในฟอร์มด้านซ้ายแล้วกด "บันทึก Draft" เพื่อเริ่มต้น
                                </p>
                            </div>
                            {/* mini guide */}
                            <div className="mt-2 grid w-full max-w-sm grid-cols-3 gap-2 px-4">
                                {['Draft', 'Queue', 'Upload'].map((s, i) => (
                                    <div key={s} className="flex flex-col items-center gap-1.5">
                                        <div className={`h-2 w-2 rounded-full ${i === 0 ? 'bg-white/20' : i === 1 ? 'bg-blue-400/30' : 'bg-red-400/30'}`} />
                                        <p className="text-[9px] uppercase tracking-widest text-white/20">{s}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {workspaceUploads.map((upload) => (
                                <QueueCard
                                    key={upload.id}
                                    upload={upload}
                                    thumbPreview={thumbPreviewMap[upload.id]}
                                    isUploading={uploadingId === upload.id}
                                    onQueue={() => queueUpload(upload.id)}
                                    onUpload={() => handleUploadToYouTube(upload.id)}
                                    onRetry={() => queueUpload(upload.id)}
                                    onRemove={() => {
                                        if (thumbPreviewMap[upload.id]) URL.revokeObjectURL(thumbPreviewMap[upload.id]);
                                        removeUpload(upload.id);
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
