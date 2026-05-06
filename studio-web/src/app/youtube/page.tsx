'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
    ArrowRight, BarChart3, Bot, CalendarDays, Eye, Film, Heart,
    Lightbulb, Loader2, LogOut, MessageCircle, Plus, RefreshCw,
    TrendingUp, Tv, Unplug, Youtube, Zap,
} from 'lucide-react';
import { useUserWorkspaces } from '@/lib/useUserWorkspaces';
import { useYoutubePlannerStore, CONTENT_STATUSES } from '@/lib/youtube-planner-store';
import { useYoutubePerformanceStore } from '@/lib/youtube-performance-store';
import { useYoutubeAnalyzerStore } from '@/lib/youtube-analyzer-store';
import { useYoutubeUploaderStore } from '@/lib/youtube-uploader-store';
import YoutubeConnectButton from '@/components/YoutubeConnectButton';

interface TrafficSource {
    source: string;
    views: number;
    watchMinutes: number;
}

function trafficSourceLabel(src: string): string {
    const map: Record<string, string> = {
        SUBSCRIBER: 'Subscribers',
        YT_SEARCH: 'YouTube Search',
        SUGGESTED: 'Related Videos',
        EXT_URL: 'External',
        NOTIFICATION: 'Notifications',
        PLAYLIST: 'Playlists',
        BROWSE_FEATURES: 'Browse / Home',
        YT_CHANNEL: 'Channel Page',
        NO_LINK_OTHER: 'Other',
        END_SCREEN: 'End Screens',
        YT_OTHER_PAGE: 'Other YT Pages',
        SHORTS: 'Shorts Feed',
    };
    return map[src] || src;
}

function parseNum(v: string): number {
    const n = parseInt(v.replace(/[^0-9]/g, ''), 10);
    return isNaN(n) ? 0 : n;
}

function formatCompact(n: number): string {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
    return n.toLocaleString();
}

interface YTChannelInfo {
    connected: boolean;
    channel?: {
        title: string;
        subscriberCount: string;
        videoCount: string;
        viewCount: string;
        thumbnail: string;
    };
}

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

const PIPELINE_COLORS: Record<string, { bar: string; badge: string; dot: string }> = {
    idea:      { bar: 'from-slate-500 to-slate-400',   badge: 'bg-slate-500/20 text-slate-300 border-slate-500/20',  dot: 'bg-slate-400' },
    script:    { bar: 'from-blue-500 to-blue-400',     badge: 'bg-blue-500/20 text-blue-300 border-blue-500/20',     dot: 'bg-blue-400' },
    filmed:    { bar: 'from-cyan-500 to-cyan-400',     badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/20',     dot: 'bg-cyan-400' },
    edited:    { bar: 'from-violet-500 to-violet-400', badge: 'bg-violet-500/20 text-violet-300 border-violet-500/20', dot: 'bg-violet-400' },
    scheduled: { bar: 'from-amber-500 to-amber-400',   badge: 'bg-amber-500/20 text-amber-300 border-amber-500/20',  dot: 'bg-amber-400' },
    published: { bar: 'from-emerald-500 to-emerald-400', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/20', dot: 'bg-emerald-400' },
};

export default function YoutubePage() {
    const { workspaces, activeWorkspace } = useUserWorkspaces();
    const { items: plannerItems } = useYoutubePlannerStore();
    const { entries: perfEntries } = useYoutubePerformanceStore();
    const { sessions: analyzerSessions } = useYoutubeAnalyzerStore();
    const { uploads } = useYoutubeUploaderStore();

    const wsId = activeWorkspace?.id || '';

    const [ytChannel, setYtChannel] = useState<YTChannelInfo | null>(null);
    const [ytVideos, setYtVideos] = useState<YTVideo[]>([]);
    const [ytLoading, setYtLoading] = useState(true);
    const [disconnecting, setDisconnecting] = useState(false);
    const [trafficSources, setTrafficSources] = useState<TrafficSource[]>([]);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const fetchYT = useCallback(async (showLoading = true) => {
        if (showLoading) setYtLoading(true);
        try {
            const [chRes, vRes, aRes] = await Promise.all([
                fetch('/api/youtube/channel'),
                fetch('/api/youtube/videos?max=7'),
                fetch('/api/youtube/analytics?period=7'),
            ]);
            const chData = await chRes.json();
            const vData = await vRes.json();
            const aData = await aRes.json();
            setYtChannel(chData);
            setYtVideos(vData.videos || []);
            setTrafficSources(aData.trafficSources || []);
        } catch {
            setYtChannel(null); setYtVideos([]); setTrafficSources([]);
        } finally {
            setYtLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchYT();
        timerRef.current = setInterval(() => fetchYT(false), 5 * 60 * 1000);
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [fetchYT]);

    const isConnected = ytChannel?.connected === true;
    const ch = ytChannel?.channel;
    const ytSubs = ch?.subscriberCount || '0';
    const ytTotalViews = ch?.viewCount || '0';
    const ytVideoCount = ch?.videoCount || '0';

    const wsPlannerItems = plannerItems.filter((i) => i.workspaceId === wsId);
    const pipelineCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        CONTENT_STATUSES.forEach((s) => { counts[s.value] = 0; });
        wsPlannerItems.forEach((i) => { counts[i.status] = (counts[i.status] || 0) + 1; });
        return counts;
    }, [wsPlannerItems]);

    const wsPerf = perfEntries.filter((e) => e.workspaceId === wsId);
    const avgCtr = wsPerf.length > 0
        ? (wsPerf.reduce((sum, e) => sum + (parseFloat(e.ctr) || 0), 0) / wsPerf.length).toFixed(1)
        : '0';

    const wsAnalyzer = analyzerSessions.filter((s) => s.workspaceId === wsId);
    const uploadQueue = uploads.filter((u) => u.workspaceId === wsId && (u.status === 'draft' || u.status === 'queued')).length;

    async function handleDisconnect() {
        if (disconnecting) return;
        setDisconnecting(true);
        try {
            await fetch('/api/youtube/status', { method: 'DELETE' });
            setYtChannel(null);
            setYtVideos([]);
        } finally {
            setDisconnecting(false);
        }
    }

    return (
        <div className="space-y-5">


            {/* ── Channel Hero ─────────────────────────────────────── */}
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#14142a] via-[#0f0f1e] to-[#1a1030] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.4)]">
                {/* bg glow */}
                <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-red-500/10 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-10 left-10 h-48 w-48 rounded-full bg-violet-500/8 blur-3xl" />

                {/* Refresh icon-only (Intelligence style) */}
                {isConnected && (
                    <button
                        onClick={() => fetchYT()}
                        disabled={ytLoading}
                        title="Refresh"
                        className="absolute right-4 top-4 z-10 rounded-xl border border-white/10 bg-white/[0.04] p-2 text-white/40 transition hover:bg-white/[0.08] hover:text-white disabled:opacity-40"
                    >
                        <RefreshCw size={15} className={ytLoading ? 'animate-spin' : ''} />
                    </button>
                )}

                <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                    {/* Left: Channel info */}
                    <div className="flex items-center gap-5">
                        {/* Avatar */}
                        <div className="relative shrink-0">
                            {ytLoading ? (
                                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/5">
                                    <Loader2 size={24} className="animate-spin text-white/30" />
                                </div>
                            ) : isConnected && ch?.thumbnail ? (
                                <img
                                    src={ch.thumbnail}
                                    alt={ch.title}
                                    className="h-20 w-20 rounded-2xl object-cover ring-2 ring-red-500/30 ring-offset-2 ring-offset-transparent"
                                />
                            ) : (
                                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500/20 to-pink-500/20 ring-2 ring-red-500/20">
                                    <Youtube size={32} className="text-red-300" />
                                </div>
                            )}
                            {isConnected && (
                                <span className="absolute -bottom-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-[#0f0f1e]">
                                    <span className="text-[9px] font-black text-white">✓</span>
                                </span>
                            )}
                        </div>

                        {/* Name + workspace */}
                        <div>
                            <div className="mb-1 flex items-center gap-2">
                                <p className="text-[11px] uppercase tracking-[0.2em] text-white/30">Active Workspace</p>
                                {isConnected && (
                                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
                                        Connected
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-2xl font-black text-white">
                                    {isConnected && ch?.title ? ch.title : (activeWorkspace?.name || 'YouTube Dashboard')}
                                </h1>
                                {isConnected && (
                                    <button
                                        onClick={handleDisconnect}
                                        disabled={disconnecting}
                                        title="ตัดการเชื่อมต่อช่อง YouTube"
                                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/20 bg-red-500/[0.06] px-2 py-1 text-[10px] text-red-300/50 transition hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-200 disabled:opacity-40"
                                    >
                                        {disconnecting ? <Loader2 size={10} className="animate-spin" /> : <Unplug size={10} />}
                                        Logout
                                    </button>
                                )}
                            </div>
                            {isConnected && ch && (
                                <p className="mt-0.5 text-sm text-white/40">
                                    {activeWorkspace?.name}
                                </p>
                            )}
                            {!isConnected && (
                                <div className="mt-2">
                                    <YoutubeConnectButton />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Stats */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:shrink-0">
                        {[
                            { label: 'Subscribers', value: isConnected ? formatCompact(parseNum(ytSubs)) : '—', color: 'text-red-300', border: 'border-red-500/15', bg: 'bg-red-500/5' },
                            { label: 'Total Views', value: isConnected ? formatCompact(parseNum(ytTotalViews)) : '—', color: 'text-emerald-300', border: 'border-emerald-500/15', bg: 'bg-emerald-500/5' },
                            { label: 'Videos', value: isConnected ? Number(ytVideoCount).toLocaleString() : '—', color: 'text-blue-300', border: 'border-blue-500/15', bg: 'bg-blue-500/5' },
                            { label: 'Avg CTR', value: `${avgCtr}%`, color: 'text-purple-300', border: 'border-purple-500/15', bg: 'bg-purple-500/5' },
                        ].map((stat) => (
                            <div key={stat.label} className={`rounded-2xl border ${stat.border} ${stat.bg} p-4 text-center`}>
                                <p className="text-[10px] uppercase tracking-widest text-white/35">{stat.label}</p>
                                {ytLoading && stat.label !== 'Avg CTR' ? (
                                    <Loader2 size={16} className="mx-auto mt-2.5 animate-spin text-white/25" />
                                ) : (
                                    <p className={`mt-1.5 text-2xl font-black ${stat.color}`}>{stat.value}</p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>



            {/* ── Main Grid: Recent Videos + Pipeline ───────────────── */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">

                {/* Recent Videos */}
                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <div className="mb-4 flex items-center gap-2">
                        <Film size={15} className="text-emerald-300" />
                        <h2 className="text-sm font-bold text-white">วิดีโอล่าสุด</h2>
                        <span className="ml-auto text-xs text-white/30">
                            {isConnected ? `${ytVideos.length} จาก YouTube` : `${wsPerf.length} logged`}
                        </span>
                        <Link href="/youtube/performance" className="inline-flex items-center gap-1 text-xs text-emerald-300 hover:underline">
                            ดูทั้งหมด <ArrowRight size={11} />
                        </Link>
                    </div>

                    {ytLoading ? (
                        <div className="flex items-center gap-3 py-10 justify-center text-white/30">
                            <Loader2 size={18} className="animate-spin" />
                            <span className="text-sm">กำลังโหลด...</span>
                        </div>
                    ) : isConnected && ytVideos.length > 0 ? (
                        <div className="space-y-2">
                            {ytVideos.slice(0, 7).map((v, i) => (
                                <a
                                    key={v.videoId}
                                    href={`https://www.youtube.com/watch?v=${v.videoId}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3 transition-all hover:border-emerald-500/25 hover:bg-white/[0.045]"
                                >
                                    {/* Rank number - outside thumbnail */}
                                    <span className="w-6 shrink-0 text-center text-xs font-black text-white/30">{i + 1}</span>
                                    {/* Thumbnail */}
                                    <div className="shrink-0">
                                        {v.thumbnail ? (
                                            <img src={v.thumbnail} alt="" className="h-[54px] w-[96px] rounded-xl object-cover" />
                                        ) : (
                                            <div className="flex h-[54px] w-[96px] items-center justify-center rounded-xl bg-white/5">
                                                <Film size={18} className="text-white/20" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="line-clamp-2 text-sm font-semibold text-white/90 leading-snug group-hover:text-white transition-colors">{v.title}</p>
                                        <div className="mt-2 flex flex-wrap items-center gap-3">
                                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                                                <Eye size={10} />{formatCompact(parseNum(v.views))}
                                            </span>
                                            <span className="inline-flex items-center gap-1 text-[11px] text-pink-300">
                                                <Heart size={10} />{formatCompact(parseNum(v.likes))}
                                            </span>
                                            {v.comments && (
                                                <span className="inline-flex items-center gap-1 text-[11px] text-white/35">
                                                    <MessageCircle size={10} />{formatCompact(parseNum(v.comments))}
                                                </span>
                                            )}
                                            <span className="ml-auto text-[11px] text-white/25">
                                                {new Date(v.publishedAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}
                                            </span>
                                        </div>
                                    </div>
                                </a>
                            ))}
                        </div>
                    ) : !isConnected ? (
                        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-12 text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10">
                                <Youtube size={24} className="text-red-300/60" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-white/50">ยังไม่ได้เชื่อมต่อ YouTube</p>
                                <p className="mt-1 text-xs text-white/30">เชื่อมต่อช่องเพื่อดูวิดีโอล่าสุด</p>
                            </div>
                            <YoutubeConnectButton />
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-12 text-center">
                            <Film size={24} className="text-white/20" />
                            <p className="text-sm text-white/40">ยังไม่มีวิดีโอ</p>
                        </div>
                    )}
                </div>

                {/* Right sidebar: Pipeline + mini stats */}
                <div className="flex flex-col gap-5">

                    {/* Video Views Bar Chart (last 7 videos) */}
                    <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-3 flex items-center gap-2">
                            <BarChart3 size={15} className="text-emerald-400" />
                            <h2 className="text-sm font-bold text-white">Daily Views (7 วิดีโอล่าสุด)</h2>
                            <span className="ml-auto text-[10px] text-white/30">Views / Video</span>
                        </div>

                        {isConnected && ytVideos.length > 0 ? (() => {
                            const chartData = ytVideos.slice(0, 7).map(v => ({
                                label: new Date(v.publishedAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }),
                                views: parseNum(v.views),
                            }));
                            const maxViews = Math.max(...chartData.map(d => d.views), 1);
                            const totalViews = chartData.reduce((s, d) => s + d.views, 0);
                            const avgViews = Math.round(totalViews / chartData.length);
                            const topViews = Math.max(...chartData.map(d => d.views));

                            return (
                                <div>
                                    {/* Bar chart */}
                                    <div className="flex h-32 items-end gap-1.5 px-1">
                                        {chartData.map((d, i) => {
                                            const heightPct = Math.max((d.views / maxViews) * 100, 4);
                                            const isTop = d.views === topViews;
                                            return (
                                                <div key={i} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                                                    {/* Tooltip */}
                                                    <div className="pointer-events-none absolute -top-7 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black/80 px-2 py-1 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                                                        {formatCompact(d.views)}
                                                    </div>
                                                    <div
                                                        className={`w-full rounded-t-md transition-all duration-500 ${isTop ? 'bg-gradient-to-t from-emerald-600 to-emerald-400' : 'bg-gradient-to-t from-emerald-800/60 to-emerald-600/40'}`}
                                                        style={{ height: `${heightPct}%` }}
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                    {/* Date labels */}
                                    <div className="mt-1.5 flex gap-1.5 px-1">
                                        {chartData.map((d, i) => (
                                            <span key={i} className="flex-1 text-center text-[8px] text-white/25 truncate">{d.label}</span>
                                        ))}
                                    </div>
                                    {/* Summary stats */}
                                    <div className="mt-4 grid grid-cols-3 gap-2">
                                        {[
                                            { label: 'Total', value: formatCompact(totalViews), color: 'text-emerald-300' },
                                            { label: 'Avg', value: formatCompact(avgViews), color: 'text-blue-300' },
                                            { label: 'Top', value: formatCompact(topViews), color: 'text-amber-300' },
                                        ].map(s => (
                                            <div key={s.label} className="rounded-xl bg-white/[0.03] py-2 text-center">
                                                <p className="text-[9px] uppercase tracking-wider text-white/30">{s.label}</p>
                                                <p className={`text-base font-black ${s.color}`}>{s.value}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })() : (
                            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-10 text-center">
                                <BarChart3 size={20} className="text-white/20" />
                                <p className="text-xs text-white/30">เชื่อมต่อ YouTube เพื่อดูกราฟ</p>
                            </div>
                        )}
                    </div>

                    {/* Traffic Sources (7 days) */}
                    <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-3 flex items-center gap-2">
                            <TrendingUp size={15} className="text-amber-400" />
                            <h2 className="text-sm font-bold text-white">Traffic Sources</h2>
                            <span className="ml-auto text-[10px] text-white/30">7 วันล่าสุด</span>
                        </div>

                        {isConnected && trafficSources.length > 0 ? (() => {
                            const total = trafficSources.reduce((s, t) => s + t.views, 0) || 1;
                            const top5 = [...trafficSources]
                                .sort((a, b) => b.views - a.views)
                                .slice(0, 5);
                            return (
                                <div className="space-y-2.5">
                                    {top5.map((t) => {
                                        const pct = (t.views / total) * 100;
                                        return (
                                            <div key={t.source}>
                                                <div className="mb-1 flex items-center justify-between">
                                                    <span className="text-[11px] text-white/60 truncate max-w-[140px]">{trafficSourceLabel(t.source)}</span>
                                                    <span className="text-[11px] font-bold text-white/50">{pct.toFixed(1)}%</span>
                                                </div>
                                                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                                                    <div
                                                        className="h-full rounded-full bg-gradient-to-r from-amber-500/70 to-amber-400/40 transition-all duration-500"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <Link href="/youtube/intelligence" className="mt-2 inline-flex items-center gap-1 text-[11px] text-amber-300/70 hover:text-amber-300 transition">
                                        ดูทั้งหมด <ArrowRight size={10} />
                                    </Link>
                                </div>
                            );
                        })() : ytLoading ? (
                            <div className="flex justify-center py-6">
                                <Loader2 size={16} className="animate-spin text-white/20" />
                            </div>
                        ) : (
                            <div className="flex flex-col items-center gap-2 py-6 text-center">
                                <TrendingUp size={18} className="text-white/20" />
                                <p className="text-xs text-white/30">เชื่อมต่อ YouTube เพื่อดูแหล่งที่มา</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
