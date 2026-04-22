'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { BarChart3, ChevronDown, ChevronUp, Eye, Heart, Loader2, MessageCircle, Plus, RefreshCw, ThumbsUp, Trash2, TrendingUp, Youtube } from 'lucide-react';
import { useUserWorkspaces } from '@/lib/useUserWorkspaces';
import { useYoutubeStrategyStore } from '@/lib/youtube-strategy-store';
import { useYoutubePerformanceStore } from '@/lib/youtube-performance-store';

interface YTVideo {
    videoId: string;
    title: string;
    publishedAt: string;
    thumbnail: string;
    views: string;
    likes: string;
    comments: string;
    duration: string;
}

interface YTChannel {
    connected: boolean;
    channel?: { title: string; subscriberCount: string; videoCount: string; viewCount: string; thumbnail: string };
}

const AUTO_REFRESH_MS = 5 * 60 * 1000;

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

    const [ytChannel, setYtChannel] = useState<YTChannel | null>(null);
    const [ytVideos, setYtVideos] = useState<YTVideo[]>([]);
    const [ytLoading, setYtLoading] = useState(true);
    const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const fetchYouTubeData = useCallback(async (showLoading = true) => {
        if (showLoading) setYtLoading(true);
        try {
            const [chRes, vRes] = await Promise.all([
                fetch('/api/youtube/channel'),
                fetch('/api/youtube/videos?max=50'),
            ]);
            const chData = await chRes.json();
            const vData = await vRes.json();
            setYtChannel(chData);
            setYtVideos(vData.videos || []);
            setLastRefresh(new Date());
        } catch {
            setYtChannel(null);
            setYtVideos([]);
        } finally {
            setYtLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchYouTubeData();
        timerRef.current = setInterval(() => fetchYouTubeData(false), AUTO_REFRESH_MS);
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [fetchYouTubeData]);

    const isConnected = ytChannel?.connected === true;
    const ytTotalViews = ytChannel?.channel?.viewCount || '0';
    const ytSubs = ytChannel?.channel?.subscriberCount || '0';
    const ytVideoCount = ytChannel?.channel?.videoCount || '0';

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

    const ytTotalViewsNum = isConnected ? Number(ytTotalViews) : 0;
    const ytTotalLikes = ytVideos.reduce((sum, v) => sum + Number(v.likes || 0), 0);
    const ytTotalComments = ytVideos.reduce((sum, v) => sum + Number(v.comments || 0), 0);

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">Performance Log</p>
                <h1 className="mt-2 text-3xl font-black text-white">Video Performance Log</h1>
                <p className="mt-3 max-w-4xl text-sm leading-6 text-white/55">
                    ดูข้อมูลจริงจาก YouTube API — views, likes, comments อัปเดตอัตโนมัติทุก 5 นาที
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={() => fetchYouTubeData()}
                        disabled={ytLoading}
                        className="inline-flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                        {ytLoading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                        {ytLoading ? 'กำลังโหลด...' : 'Refresh Now'}
                    </button>
                    {lastRefresh && <span className="text-[11px] text-white/30">อัปเดตล่าสุด: {lastRefresh.toLocaleTimeString('th-TH')} (อัตโนมัติทุก 5 นาที)</span>}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-red-500/20 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-red-200/40">Subscribers</p>
                    {ytLoading ? <Loader2 size={18} className="mt-2 animate-spin text-white/30" /> : (
                        <p className="mt-2 text-2xl font-black text-red-200">{isConnected ? Number(ytSubs).toLocaleString() : '—'}</p>
                    )}
                </div>
                <div className="rounded-2xl border border-emerald-500/20 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-emerald-200/40">Total Views</p>
                    {ytLoading ? <Loader2 size={18} className="mt-2 animate-spin text-white/30" /> : (
                        <p className="mt-2 text-2xl font-black text-emerald-200">{isConnected ? ytTotalViewsNum.toLocaleString() : '—'}</p>
                    )}
                </div>
                <div className="rounded-2xl border border-blue-500/20 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-blue-200/40">Videos</p>
                    {ytLoading ? <Loader2 size={18} className="mt-2 animate-spin text-white/30" /> : (
                        <p className="mt-2 text-2xl font-black text-blue-200">{isConnected ? Number(ytVideoCount).toLocaleString() : '—'}</p>
                    )}
                </div>
                <div className="rounded-2xl border border-pink-500/20 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-pink-200/40">Total Likes</p>
                    {ytLoading ? <Loader2 size={18} className="mt-2 animate-spin text-white/30" /> : (
                        <p className="mt-2 text-2xl font-black text-pink-200">{isConnected ? ytTotalLikes.toLocaleString() : '—'}</p>
                    )}
                </div>
            </div>

            {/* YouTube Videos from API */}
            {isConnected && ytVideos.length > 0 && (
                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <div className="mb-4 flex items-center gap-2">
                        <Youtube size={16} className="text-red-400" />
                        <h2 className="text-lg font-bold text-white">YouTube Videos</h2>
                        <span className="ml-auto text-xs text-white/30">{ytVideos.length} วิดีโอล่าสุด</span>
                    </div>
                    <div className="space-y-3">
                        {ytVideos.map((v) => (
                            <a key={v.videoId} href={`https://www.youtube.com/watch?v=${v.videoId}`} target="_blank" rel="noopener noreferrer" className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-emerald-500/20 hover:bg-white/[0.05]">
                                {v.thumbnail && <img src={v.thumbnail} alt="" className="h-16 w-28 shrink-0 rounded-xl object-cover" />}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-white">{v.title}</p>
                                    <div className="mt-2 flex flex-wrap items-center gap-4">
                                        <span className="inline-flex items-center gap-1 text-xs text-emerald-200"><Eye size={12} />{Number(v.views).toLocaleString()} views</span>
                                        <span className="inline-flex items-center gap-1 text-xs text-pink-200"><Heart size={12} />{Number(v.likes).toLocaleString()}</span>
                                        <span className="inline-flex items-center gap-1 text-xs text-blue-200"><MessageCircle size={12} />{Number(v.comments).toLocaleString()}</span>
                                        <span className="text-[11px] text-white/30">{new Date(v.publishedAt).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                                        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/40">{v.duration && v.duration.match(/PT\d+S$/) ? 'Shorts' : 'Long-form'}</span>
                                    </div>
                                </div>
                            </a>
                        ))}
                    </div>
                </div>
            )}

            {!isConnected && !ytLoading && (
                <div className="rounded-3xl border border-dashed border-red-500/20 bg-red-500/[0.03] p-6 text-center">
                    <Youtube size={32} className="mx-auto text-red-300/50" />
                    <h3 className="mt-3 text-base font-semibold text-white/70">เชื่อมต่อ YouTube เพื่อดูข้อมูลจริง</h3>
                    <p className="mx-auto mt-2 max-w-md text-sm text-white/40">กด Connect YouTube Channel ที่หน้า <Link href="/youtube" className="text-red-200 underline underline-offset-2">Overview</Link> เพื่อดึงข้อมูล views, likes, comments จริงจากช่อง</p>
                </div>
            )}

            {/* Manual Log Section */}
            <details className="group">
                <summary className="cursor-pointer rounded-2xl border border-white/10 bg-[#11111f] p-4 text-sm font-semibold text-white/60 transition hover:bg-white/[0.04]">
                    <span className="ml-1">บันทึกเพิ่มเติมด้วยตัวเอง (Manual Log)</span>
                </summary>
                <div className="mt-4 grid grid-cols-1 gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">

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
            </details>
        </div>
    );
}
