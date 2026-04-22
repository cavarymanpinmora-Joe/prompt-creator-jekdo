'use client';

import { FormEvent, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CalendarClock, CheckCircle2, Clock3, FileVideo, ImageIcon, Loader2, Plus, Trash2, UploadCloud, X, Youtube } from 'lucide-react';
import { useUserWorkspaces } from '@/lib/useUserWorkspaces';
import { useYoutubeUploaderStore, YoutubePrivacy, YoutubeUploadStatus } from '@/lib/youtube-uploader-store';

const inputClass = 'w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition focus:border-red-400/40';
const labelClass = 'mb-1.5 block text-xs text-white/45';

const privacyOptions: Array<{ value: YoutubePrivacy; label: string }> = [
    { value: 'private', label: 'Private' },
    { value: 'unlisted', label: 'Unlisted' },
    { value: 'public', label: 'Public' },
    { value: 'scheduled', label: 'Scheduled' },
];

const statusColors: Record<YoutubeUploadStatus, string> = {
    draft: 'border-white/10 bg-white/[0.04] text-white/50',
    queued: 'border-blue-500/30 bg-blue-500/10 text-blue-200',
    ready: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
    uploaded: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
    failed: 'border-red-500/30 bg-red-500/10 text-red-200',
};

function formatTime(ts: number) {
    return new Date(ts).toLocaleString('th-TH');
}

export default function YoutubeUploaderPage() {
    const { activeWorkspace } = useUserWorkspaces();

    const { uploads, addDraft, updateUpload, queueUpload, markUploaded, markFailed, removeUpload } = useYoutubeUploaderStore();
    const workspaceUploads = uploads.filter((u) => activeWorkspace && u.workspaceId === activeWorkspace.id);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [tags, setTags] = useState('');
    const [videoPath, setVideoPath] = useState('');
    const [thumbnailPath, setThumbnailPath] = useState('');
    const [privacy, setPrivacy] = useState<YoutubePrivacy>('private');
    const [scheduledFor, setScheduledFor] = useState('');
    const [playlist, setPlaylist] = useState('');
    const [error, setError] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);
    const thumbInputRef = useRef<HTMLInputElement>(null);
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
    const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
    const [uploadingId, setUploadingId] = useState<string | null>(null);
    const [uploadFileMap, setUploadFileMap] = useState<Record<string, File>>({});
    const [thumbFileMap, setThumbFileMap] = useState<Record<string, File>>({});
    const [thumbPreviewMap, setThumbPreviewMap] = useState<Record<string, string>>({});

    function resetForm() {
        setTitle(''); setDescription(''); setTags('');
        setVideoPath(''); setThumbnailPath('');
        setPrivacy('private'); setScheduledFor('');
        setPlaylist(''); setError('');
        setThumbnailFile(null);
        if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
        setThumbnailPreview(null);
    }

    function handleAddDraft(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!activeWorkspace) { setError('กรุณาสร้าง workspace ก่อนที่หน้า Channels'); return; }
        if (!title.trim()) { setError('กรุณาใส่ Title'); return; }
        const newId = crypto.randomUUID ? crypto.randomUUID() : `yt-upload-${Date.now()}`;
        addDraft({
            workspaceId: activeWorkspace.id,
            title: title.trim(),
            description,
            tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
            videoPath: videoFile ? videoFile.name : videoPath,
            thumbnailPath,
            privacy,
            scheduledFor,
            playlist,
        });
        const latestUploads = useYoutubeUploaderStore.getState().uploads;
        const newest = latestUploads[0];
        if (newest) {
            if (videoFile) {
                setUploadFileMap((prev) => ({ ...prev, [newest.id]: videoFile }));
            }
            if (thumbnailFile) {
                setThumbFileMap((prev) => ({ ...prev, [newest.id]: thumbnailFile }));
                if (thumbnailPreview) {
                    setThumbPreviewMap((prev) => ({ ...prev, [newest.id]: thumbnailPreview }));
                }
            }
        }
        resetForm();
        setVideoFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        if (thumbInputRef.current) thumbInputRef.current.value = '';
    }

    async function handleUploadToYouTube(uploadId: string) {
        const upload = uploads.find((u) => u.id === uploadId);
        if (!upload) return;

        const file = uploadFileMap[uploadId];
        if (!file) {
            markFailed(uploadId, 'ไม่พบไฟล์วิดีโอ กรุณาลบและสร้าง draft ใหม่พร้อมแนบไฟล์');
            return;
        }

        setUploadingId(uploadId);
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('title', upload.title);
            formData.append('description', upload.description);
            formData.append('tags', upload.tags.join(','));
            formData.append('privacy', upload.privacy === 'scheduled' ? 'private' : upload.privacy);

            const thumbFile = thumbFileMap[uploadId];
            if (thumbFile) {
                formData.append('thumbnail', thumbFile);
            }

            const res = await fetch('/api/youtube/upload', { method: 'POST', body: formData });
            const data = await res.json();

            if (data.success) {
                markUploaded(uploadId);
                setUploadFileMap((prev) => { const next = { ...prev }; delete next[uploadId]; return next; });
                setThumbFileMap((prev) => { const next = { ...prev }; delete next[uploadId]; return next; });
                if (thumbPreviewMap[uploadId]) {
                    URL.revokeObjectURL(thumbPreviewMap[uploadId]);
                    setThumbPreviewMap((prev) => { const next = { ...prev }; delete next[uploadId]; return next; });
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

    const draftCount = workspaceUploads.filter((u) => u.status === 'draft').length;
    const queuedCount = workspaceUploads.filter((u) => u.status === 'queued').length;
    const uploadedCount = workspaceUploads.filter((u) => u.status === 'uploaded').length;
    const failedCount = workspaceUploads.filter((u) => u.status === 'failed').length;

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">Uploader</p>
                <h1 className="mt-2 text-3xl font-black text-white">Upload + Schedule Pipeline</h1>
                <p className="mt-3 max-w-4xl text-sm leading-6 text-white/55">
                    สร้าง draft วิดีโอ, เตรียม metadata, จัดคิว และเมื่อเชื่อม OAuth แล้วจะกดอัปโหลดจริงได้ทันที ตอนนี้เป็นระบบ draft/queue ในเครื่องก่อน
                </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Drafts</p>
                    <p className="mt-2 text-2xl font-black text-white">{draftCount}</p>
                </div>
                <div className="rounded-2xl border border-blue-500/20 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-blue-200/50">Queued</p>
                    <p className="mt-2 text-2xl font-black text-blue-200">{queuedCount}</p>
                </div>
                <div className="rounded-2xl border border-emerald-500/20 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-emerald-200/50">Uploaded</p>
                    <p className="mt-2 text-2xl font-black text-emerald-200">{uploadedCount}</p>
                </div>
                <div className="rounded-2xl border border-red-500/20 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-red-200/50">Failed</p>
                    <p className="mt-2 text-2xl font-black text-red-200">{failedCount}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
                <div className="space-y-6">
                    <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-3 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-500/15 text-red-300"><UploadCloud size={18} /></div>
                            <div>
                                <h2 className="text-lg font-bold text-white">Target Channel</h2>
                                <p className="text-xs text-white/35">{activeWorkspace ? activeWorkspace.name : 'ยังไม่ได้เลือก workspace'}</p>
                            </div>
                        </div>
                        {!activeWorkspace && (
                            <p className="text-sm text-white/45">เริ่มจากสร้าง workspace ที่หน้า <Link href="/youtube/channels" className="text-red-200 underline underline-offset-2">Channels</Link> ก่อน</p>
                        )}
                    </div>

                    <form onSubmit={handleAddDraft} className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-300"><Plus size={18} /></div>
                            <div>
                                <h2 className="text-lg font-bold text-white">New Upload Draft</h2>
                                <p className="text-xs text-white/35">เตรียม metadata ก่อน พอเชื่อม OAuth แล้วกด upload ได้เลย</p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <div><label className={labelClass}>Title</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="ชื่อวิดีโอที่จะขึ้น YouTube" /></div>
                            <div><label className={labelClass}>Description</label><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={inputClass} placeholder="คำอธิบายวิดีโอ" /></div>
                            <div><label className={labelClass}>Tags (comma separated)</label><input value={tags} onChange={(e) => setTags(e.target.value)} className={inputClass} placeholder="tag1, tag2, tag3" /></div>
                            <div className="grid grid-cols-2 gap-4">
                                <div><label className={labelClass}>Privacy</label>
                                    <select value={privacy} onChange={(e) => setPrivacy(e.target.value as YoutubePrivacy)} className={inputClass}>
                                        {privacyOptions.map((o) => <option key={o.value} value={o.value} className="bg-[#161625]">{o.label}</option>)}
                                    </select>
                                </div>
                                <div><label className={labelClass}>Playlist</label><input value={playlist} onChange={(e) => setPlaylist(e.target.value)} className={inputClass} placeholder="ชื่อ playlist" /></div>
                            </div>
                            {privacy === 'scheduled' && (
                                <div><label className={labelClass}>Schedule Date/Time</label><input type="datetime-local" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} className={inputClass} /></div>
                            )}
                            <div>
                                <label className={labelClass}>Video File</label>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="video/*"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0] || null;
                                        setVideoFile(f);
                                        if (f) setVideoPath(f.name);
                                    }}
                                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white/60 file:mr-3 file:rounded-lg file:border-0 file:bg-red-500/15 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-red-200 hover:file:bg-red-500/25"
                                />
                                {videoFile && <p className="mt-1 text-[11px] text-white/30">{(videoFile.size / 1024 / 1024).toFixed(1)} MB</p>}
                            </div>
                            <div>
                                <label className={labelClass}>Thumbnail</label>
                                <input
                                    ref={thumbInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0] || null;
                                        setThumbnailFile(f);
                                        if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
                                        setThumbnailPreview(f ? URL.createObjectURL(f) : null);
                                        setThumbnailPath(f ? f.name : '');
                                    }}
                                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white/60 file:mr-3 file:rounded-lg file:border-0 file:bg-purple-500/15 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-purple-200 hover:file:bg-purple-500/25"
                                />
                                {thumbnailPreview && (
                                    <div className="relative mt-2 inline-block">
                                        <img src={thumbnailPreview} alt="Thumbnail preview" className="h-20 w-36 rounded-lg border border-white/10 object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setThumbnailFile(null);
                                                URL.revokeObjectURL(thumbnailPreview);
                                                setThumbnailPreview(null);
                                                setThumbnailPath('');
                                                if (thumbInputRef.current) thumbInputRef.current.value = '';
                                            }}
                                            className="absolute -right-1.5 -top-1.5 rounded-full bg-red-500/80 p-0.5 text-white transition hover:bg-red-500"
                                        >
                                            <X size={10} />
                                        </button>
                                        <p className="mt-1 text-[10px] text-white/30">{(thumbnailFile!.size / 1024).toFixed(0)} KB • {thumbnailFile!.name}</p>
                                    </div>
                                )}
                            </div>
                            {error && <p className="text-xs text-red-300">{error}</p>}
                            <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-3 text-sm font-semibold text-white transition hover:from-blue-500 hover:to-cyan-500"><Plus size={16} />Save Draft</button>
                        </div>
                    </form>
                </div>

                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <h2 className="mb-4 text-lg font-bold text-white">Upload Queue</h2>
                    {workspaceUploads.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-8 text-center">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] text-white/35"><FileVideo size={24} /></div>
                            <h3 className="text-base font-semibold text-white/70">ยังไม่มี Upload Draft</h3>
                            <p className="mx-auto mt-2 max-w-md text-sm text-white/40">สร้าง draft แรกจากฟอร์มด้านซ้าย เพื่อเตรียม metadata ก่อน upload จริง</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {workspaceUploads.map((upload) => (
                                <div key={upload.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <div className="mb-2 flex flex-wrap items-center gap-2">
                                                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest ${statusColors[upload.status]}`}>
                                                    {upload.status === 'uploaded' && <CheckCircle2 size={11} />}
                                                    {upload.status === 'failed' && <AlertTriangle size={11} />}
                                                    {upload.status === 'queued' && <Clock3 size={11} />}
                                                    {upload.status}
                                                </span>
                                                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] text-white/40">{upload.privacy}</span>
                                                {upload.scheduledFor && <span className="inline-flex items-center gap-1 text-[10px] text-amber-200"><CalendarClock size={11} />{upload.scheduledFor}</span>}
                                            </div>
                                            <h3 className="truncate text-sm font-semibold text-white">{upload.title}</h3>
                                            {upload.description && <p className="mt-1 line-clamp-2 text-xs text-white/40">{upload.description}</p>}
                                            {upload.tags.length > 0 && (
                                                <div className="mt-2 flex flex-wrap gap-1.5">
                                                    {upload.tags.map((tag) => (
                                                        <span key={tag} className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/45">{tag}</span>
                                                    ))}
                                                </div>
                                            )}
                                            {upload.videoPath && <p className="mt-2 truncate text-[11px] text-white/30">Video: {upload.videoPath}</p>}
                                            {thumbPreviewMap[upload.id] && (
                                                <div className="mt-2 flex items-center gap-2">
                                                    <img src={thumbPreviewMap[upload.id]} alt="thumb" className="h-10 w-[72px] rounded-md border border-white/10 object-cover" />
                                                    <span className="text-[10px] text-purple-200/60">Thumbnail ready</span>
                                                </div>
                                            )}
                                            {upload.error && <p className="mt-2 text-xs text-red-300">{upload.error}</p>}
                                            <p className="mt-2 text-[10px] text-white/20">Updated: {formatTime(upload.updatedAt)}</p>
                                        </div>
                                        <div className="flex shrink-0 flex-col gap-2">
                                            {upload.status === 'draft' && (
                                                <button type="button" onClick={() => queueUpload(upload.id)} className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-[11px] font-semibold text-blue-200 transition hover:bg-blue-500/20">Queue</button>
                                            )}
                                            {upload.status === 'queued' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleUploadToYouTube(upload.id)}
                                                    disabled={uploadingId === upload.id}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[11px] font-semibold text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
                                                >
                                                    {uploadingId === upload.id ? <Loader2 size={12} className="animate-spin" /> : <Youtube size={12} />}
                                                    {uploadingId === upload.id ? 'Uploading...' : 'Upload to YouTube'}
                                                </button>
                                            )}
                                            {upload.status === 'failed' && (
                                                <button
                                                    type="button"
                                                    onClick={() => { queueUpload(upload.id); }}
                                                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/20"
                                                >
                                                    Retry
                                                </button>
                                            )}
                                            <button type="button" onClick={() => removeUpload(upload.id)} className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-200 transition hover:bg-red-500/20"><Trash2 size={12} /></button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
