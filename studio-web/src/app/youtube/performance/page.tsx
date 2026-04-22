'use client';

import { FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import { BarChart3, ChevronDown, ChevronUp, Eye, Loader2, Plus, RefreshCw, ThumbsUp, Trash2, TrendingUp, Youtube } from 'lucide-react';
import { useUserWorkspaces } from '@/lib/useUserWorkspaces';
import { useYoutubeStrategyStore } from '@/lib/youtube-strategy-store';
import { useYoutubePerformanceStore } from '@/lib/youtube-performance-store';

const inputClass = 'w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition focus:border-emerald-400/40';
const labelClass = 'mb-1.5 block text-xs text-white/45';
const formatOptions = ['Long-form', 'Shorts', 'Live', 'Podcast', 'Community Post'];

function formatTime(ts: number) {
    return new Date(ts).toLocaleString('th-TH');
}

function parseNum(v: string): number {
    const n = parseInt(v.replace(/[^0-9]/g, ''), 10);
    return isNaN(n) ? 0 : n;
}

export default function YoutubePerformancePage() {
    const { activeWorkspace } = useUserWorkspaces();

    const { strategies } = useYoutubeStrategyStore();
    const strategy = useMemo(() => {
        if (!activeWorkspace) return null;
        return strategies.find((s) => s.workspaceId === activeWorkspace.id) || null;
    }, [activeWorkspace, strategies]);
    const pillars = strategy?.contentPillars || [];

    const { entries, addEntry, updateEntry, removeEntry } = useYoutubePerformanceStore();
    const workspaceEntries = entries.filter((e) => activeWorkspace && e.workspaceId === activeWorkspace.id);

    const [title, setTitle] = useState('');
    const [pillarId, setPillarId] = useState('');
    const [publishedDate, setPublishedDate] = useState('');
    const [format, setFormat] = useState('Long-form');
    const [views, setViews] = useState('');
    const [ctr, setCtr] = useState('');
    const [error, setError] = useState('');

    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [syncing, setSyncing] = useState(false);
    const [syncMsg, setSyncMsg] = useState('');

    async function handleSyncFromYouTube() {
        if (!activeWorkspace) return;
        setSyncing(true);
        setSyncMsg('');
        try {
            const res = await fetch('/api/youtube/videos?max=50');
            const data = await res.json();
            if (!data.connected) { setSyncMsg('YouTube ยังไม่ได้เชื่อมต่อ'); return; }
            if (!data.videos || data.videos.length === 0) { setSyncMsg('ไม่พบวิดีโอในช่อง'); return; }

            const existingTitles = new Set(workspaceEntries.map((e) => e.title));
            let added = 0;
            for (const v of data.videos) {
                if (!existingTitles.has(v.title)) {
                    addEntry({
                        workspaceId: activeWorkspace.id,
                        title: v.title,
                        publishedDate: v.publishedAt ? v.publishedAt.split('T')[0] : '',
                        views: v.views,
                        likes: v.likes,
                        comments: v.comments,
                        format: v.duration && v.duration.match(/PT\d+S$/) ? 'Shorts' : 'Long-form',
                    });
                    added++;
                }
            }
            setSyncMsg(added > 0 ? `เพิ่ม ${added} วิดีโอจาก YouTube สำเร็จ!` : 'ข้อมูลครบแล้ว ไม่มีวิดีโอใหม่');
        } catch (err) {
            setSyncMsg('เกิดข้อผิดพลาดในการ sync');
            console.error(err);
        } finally {
            setSyncing(false);
        }
    }

    function handleAdd(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!activeWorkspace) { setError('สร้าง workspace ก่อนที่หน้า Channels'); return; }
        if (!title.trim()) { setError('กรุณาใส่ชื่อคลิป'); return; }
        const pillar = pillars.find((p) => p.id === pillarId);
        addEntry({
            workspaceId: activeWorkspace.id,
            pillarId: pillar?.id,
            pillarName: pillar?.name,
            title: title.trim(),
            publishedDate, format, views, ctr,
        });
        setTitle(''); setPillarId(''); setPublishedDate('');
        setFormat('Long-form'); setViews(''); setCtr(''); setError('');
    }

    const totalViews = workspaceEntries.reduce((sum, e) => sum + parseNum(e.views), 0);
    const avgCtr = workspaceEntries.length > 0
        ? (workspaceEntries.reduce((sum, e) => sum + (parseFloat(e.ctr) || 0), 0) / workspaceEntries.length).toFixed(1)
        : '0';

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">Performance Log</p>
                <h1 className="mt-2 text-3xl font-black text-white">Video Performance Log</h1>
                <p className="mt-3 max-w-4xl text-sm leading-6 text-white/55">
                    บันทึกผลลัพธ์ของทุกคลิปที่ลง — views, CTR, retention, engagement — เพื่อเรียนรู้ว่า format/หัวข้อ/pillar ไหนเวิร์กจริง
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={handleSyncFromYouTube}
                        disabled={syncing || !activeWorkspace}
                        className="inline-flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                        {syncing ? <Loader2 size={16} className="animate-spin" /> : <Youtube size={16} />}
                        {syncing ? 'กำลัง Sync...' : 'Sync from YouTube'}
                    </button>
                    {syncMsg && <span className="text-xs text-white/50">{syncMsg}</span>}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Videos Logged</p>
                    <p className="mt-2 text-2xl font-black text-white">{workspaceEntries.length}</p>
                </div>
                <div className="rounded-2xl border border-emerald-500/20 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-emerald-200/40">Total Views</p>
                    <p className="mt-2 text-2xl font-black text-emerald-200">{totalViews.toLocaleString()}</p>
                </div>
                <div className="rounded-2xl border border-blue-500/20 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-blue-200/40">Avg CTR</p>
                    <p className="mt-2 text-2xl font-black text-blue-200">{avgCtr}%</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Channel</p>
                    <p className="mt-2 truncate text-sm font-bold text-white">{activeWorkspace?.name || '—'}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
                <div className="space-y-6">
                    {!activeWorkspace && (
                        <div className="rounded-3xl border border-dashed border-white/10 bg-[#11111f] p-6 text-center shadow-xl">
                            <p className="text-sm text-white/45">สร้าง workspace ที่หน้า <Link href="/youtube/channels" className="text-emerald-200 underline underline-offset-2">Channels</Link> ก่อน</p>
                        </div>
                    )}

                    <form onSubmit={handleAdd} className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300"><Plus size={18} /></div>
                            <div>
                                <h2 className="text-lg font-bold text-white">Log Video</h2>
                                <p className="text-xs text-white/35">บันทึกผลคลิปที่เผยแพร่แล้ว</p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <div><label className={labelClass}>Video Title</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="ชื่อคลิปที่ลงไปแล้ว" /></div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClass}>Content Pillar</label>
                                    <select value={pillarId} onChange={(e) => setPillarId(e.target.value)} className={inputClass}>
                                        <option value="" className="bg-[#161625]">— ไม่ระบุ —</option>
                                        {pillars.map((p) => <option key={p.id} value={p.id} className="bg-[#161625]">{p.name || `Pillar`}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClass}>Format</label>
                                    <select value={format} onChange={(e) => setFormat(e.target.value)} className={inputClass}>
                                        {formatOptions.map((f) => <option key={f} value={f} className="bg-[#161625]">{f}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <div><label className={labelClass}>Published Date</label><input type="date" value={publishedDate} onChange={(e) => setPublishedDate(e.target.value)} className={inputClass} /></div>
                                <div><label className={labelClass}>Views</label><input value={views} onChange={(e) => setViews(e.target.value)} className={inputClass} placeholder="12,500" /></div>
                                <div><label className={labelClass}>CTR %</label><input value={ctr} onChange={(e) => setCtr(e.target.value)} className={inputClass} placeholder="5.2" /></div>
                            </div>
                            {error && <p className="text-xs text-red-300">{error}</p>}
                            <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:from-emerald-500 hover:to-teal-500"><Plus size={16} />Log Video</button>
                        </div>
                    </form>
                </div>

                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <h2 className="mb-4 text-lg font-bold text-white">Performance History</h2>
                    {workspaceEntries.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-8 text-center">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] text-white/35"><BarChart3 size={24} /></div>
                            <h3 className="text-base font-semibold text-white/70">ยังไม่มี Video Log</h3>
                            <p className="mx-auto mt-2 max-w-md text-sm text-white/40">เพิ่มคลิปแรกจากฟอร์มด้านซ้าย</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {workspaceEntries.map((entry) => {
                                const isExpanded = expandedId === entry.id;
                                return (
                                    <div key={entry.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <button type="button" onClick={() => setExpandedId(isExpanded ? null : entry.id)} className="min-w-0 flex-1 text-left">
                                                <div className="mb-2 flex flex-wrap items-center gap-2">
                                                    {entry.pillarName && <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/45">{entry.pillarName}</span>}
                                                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/35">{entry.format}</span>
                                                    {entry.publishedDate && <span className="text-[10px] text-white/30">{entry.publishedDate}</span>}
                                                </div>
                                                <h3 className="text-sm font-semibold text-white">{entry.title}</h3>
                                                <div className="mt-2 flex flex-wrap items-center gap-3">
                                                    {entry.views && <span className="inline-flex items-center gap-1 text-xs text-emerald-200"><Eye size={11} />{entry.views} views</span>}
                                                    {entry.ctr && <span className="inline-flex items-center gap-1 text-xs text-blue-200"><TrendingUp size={11} />{entry.ctr}% CTR</span>}
                                                    {entry.likes && <span className="inline-flex items-center gap-1 text-xs text-pink-200"><ThumbsUp size={11} />{entry.likes}</span>}
                                                </div>
                                            </button>
                                            <div className="flex shrink-0 items-center gap-2">
                                                {isExpanded ? <ChevronUp size={14} className="text-white/30" /> : <ChevronDown size={14} className="text-white/30" />}
                                            </div>
                                        </div>

                                        {isExpanded && (
                                            <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
                                                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                                                    <div><label className={labelClass}>Views</label><input value={entry.views} onChange={(e) => updateEntry(entry.id, { views: e.target.value })} className={inputClass} /></div>
                                                    <div><label className={labelClass}>CTR %</label><input value={entry.ctr} onChange={(e) => updateEntry(entry.id, { ctr: e.target.value })} className={inputClass} /></div>
                                                    <div><label className={labelClass}>Avg Retention %</label><input value={entry.avgRetention} onChange={(e) => updateEntry(entry.id, { avgRetention: e.target.value })} className={inputClass} placeholder="45" /></div>
                                                    <div><label className={labelClass}>Impressions</label><input value={entry.impressions} onChange={(e) => updateEntry(entry.id, { impressions: e.target.value })} className={inputClass} placeholder="250,000" /></div>
                                                </div>
                                                <div className="grid grid-cols-3 gap-4">
                                                    <div><label className={labelClass}>Likes</label><input value={entry.likes} onChange={(e) => updateEntry(entry.id, { likes: e.target.value })} className={inputClass} /></div>
                                                    <div><label className={labelClass}>Comments</label><input value={entry.comments} onChange={(e) => updateEntry(entry.id, { comments: e.target.value })} className={inputClass} /></div>
                                                    <div><label className={labelClass}>New Subs</label><input value={entry.newSubs} onChange={(e) => updateEntry(entry.id, { newSubs: e.target.value })} className={inputClass} /></div>
                                                </div>
                                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                    <div><label className={labelClass}>What Worked</label><textarea value={entry.whatWorked} onChange={(e) => updateEntry(entry.id, { whatWorked: e.target.value })} rows={2} className={inputClass} placeholder="อะไรที่ทำให้คลิปนี้เวิร์ก" /></div>
                                                    <div><label className={labelClass}>What Didn't</label><textarea value={entry.whatDidnt} onChange={(e) => updateEntry(entry.id, { whatDidnt: e.target.value })} rows={2} className={inputClass} placeholder="อะไรที่ไม่เวิร์ก" /></div>
                                                </div>
                                                <div><label className={labelClass}>Lesson Learned</label><textarea value={entry.lessonLearned} onChange={(e) => updateEntry(entry.id, { lessonLearned: e.target.value })} rows={2} className={inputClass} placeholder="บทเรียนที่จะนำไปใช้กับคลิปถัดไป" /></div>
                                                <div className="flex items-center justify-between">
                                                    <p className="text-[10px] text-white/20">Updated: {formatTime(entry.updatedAt)}</p>
                                                    <button type="button" onClick={() => removeEntry(entry.id)} className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-200 transition hover:bg-red-500/20"><Trash2 size={12} /></button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
