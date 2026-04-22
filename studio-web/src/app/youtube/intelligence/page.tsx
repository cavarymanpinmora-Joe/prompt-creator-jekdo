'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
    Activity, ArrowDown, ArrowUp, BarChart3, Bot, Brain, ChevronDown, ChevronUp,
    Clock, Eye, ExternalLink, Heart, Loader2, MessageCircle, MousePointerClick,
    Play, RefreshCw, Share2, Sparkles, TrendingUp, Users, Youtube,
} from 'lucide-react';
import { callAI, getActiveTextAIConfig } from '@/lib/api';

/* ── Types ── */
interface AnalyticsOverview {
    views: number;
    estimatedMinutesWatched: number;
    averageViewDuration: number;
    averageViewPercentage: number;
    subscribersGained: number;
    subscribersLost: number;
    likes: number;
    comments: number;
    shares: number;
    impressions: number;
    ctr: number;
}

interface DailyData {
    date: string;
    views: number;
    watchMinutes: number;
    subsGained: number;
    subsLost: number;
}

interface VideoAnalytics {
    videoId: string;
    views: number;
    watchMinutes: number;
    avgViewDuration: number;
    avgViewPercentage: number;
    likes: number;
    comments: number;
    shares: number;
    impressions: number;
    ctr: number;
    title?: string;
    thumbnail?: string;
    publishedAt?: string;
    duration?: string;
}

interface TrafficSource {
    source: string;
    views: number;
    watchMinutes: number;
}

interface ChannelInfo {
    connected: boolean;
    channel?: {
        id: string;
        title: string;
        description: string;
        thumbnail: string;
        subscriberCount: string;
        videoCount: string;
        viewCount: string;
        customUrl: string;
        publishedAt: string;
    };
}

interface AnalyticsData {
    connected: boolean;
    period: number;
    overview: AnalyticsOverview | null;
    daily: DailyData[];
    videos: VideoAnalytics[];
    trafficSources: TrafficSource[];
    error?: string;
}

/* ── Helpers ── */
function fmtNum(n: number): string {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
    return n.toLocaleString();
}

function fmtDuration(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

function fmtISODuration(iso: string): string {
    const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!m) return iso;
    const h = parseInt(m[1] || '0');
    const min = parseInt(m[2] || '0');
    const sec = parseInt(m[3] || '0');
    if (h > 0) return `${h}:${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    return `${min}:${sec.toString().padStart(2, '0')}`;
}

function trafficSourceLabel(src: string): string {
    const map: Record<string, string> = {
        SUBSCRIBER: 'Subscribers',
        YT_SEARCH: 'YouTube Search',
        SUGGESTED: 'Suggested Videos',
        EXT_URL: 'External Links',
        NOTIFICATION: 'Notifications',
        PLAYLIST: 'Playlists',
        BROWSE_FEATURES: 'Browse / Home',
        YT_CHANNEL: 'Channel Page',
        NO_LINK_OTHER: 'Other',
        END_SCREEN: 'End Screens',
        YT_OTHER_PAGE: 'Other YT Pages',
        SHORTS: 'Shorts Feed',
        HASHTAGS: 'Hashtags',
        CAMPAIGN_CARD: 'Cards',
        ADVERTISING: 'Ads',
    };
    return map[src] || src;
}

/* ── Mini sparkline bar chart ── */
function MiniChart({ data, color }: { data: number[]; color: string }) {
    if (data.length === 0) return null;
    const max = Math.max(...data, 1);
    return (
        <div className="flex items-end gap-[2px]" style={{ height: 48 }}>
            {data.map((v, i) => (
                <div
                    key={i}
                    className="rounded-t-sm transition-all"
                    style={{
                        width: `${Math.max(100 / data.length - 1, 2)}%`,
                        height: `${Math.max((v / max) * 100, 2)}%`,
                        backgroundColor: color,
                        opacity: 0.7 + (i / data.length) * 0.3,
                    }}
                />
            ))}
        </div>
    );
}

/* ── Video Performance Tag ── */
function PerfTag({ video, avgViews }: { video: VideoAnalytics; avgViews: number }) {
    if (video.views > avgViews * 2) return <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">🔥 Top</span>;
    if (video.views > avgViews * 1.2) return <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-300">📈 Above Avg</span>;
    if (video.views < avgViews * 0.4) return <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-300">⚠️ Under</span>;
    return <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/40">Normal</span>;
}

/* ── Period tabs ── */
const PERIODS = [
    { value: 7, label: '7 วัน' },
    { value: 28, label: '28 วัน' },
    { value: 90, label: '90 วัน' },
    { value: 365, label: '1 ปี' },
];

/* ════════════════════════════════════════════════
   Main Component
   ════════════════════════════════════════════════ */
export default function YoutubeIntelligencePage() {
    const [period, setPeriod] = useState(28);
    const [loading, setLoading] = useState(true);
    const [channelInfo, setChannelInfo] = useState<ChannelInfo | null>(null);
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
    const [expandedVideoId, setExpandedVideoId] = useState<string | null>(null);

    // AI Advisor
    const [aiResult, setAiResult] = useState('');
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState('');

    const aiConfig = useMemo(() => {
        try { return getActiveTextAIConfig(); } catch { return null; }
    }, []);

    const fetchData = useCallback(async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const [chRes, aRes] = await Promise.all([
                fetch('/api/youtube/channel'),
                fetch(`/api/youtube/analytics?period=${period}`),
            ]);
            const chData = await chRes.json();
            const aData = await aRes.json();
            setChannelInfo(chData);
            setAnalytics(aData);
        } catch {
            setChannelInfo(null);
            setAnalytics(null);
        } finally {
            setLoading(false);
        }
    }, [period]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // Auto-refresh every 5 min
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    useEffect(() => {
        timerRef.current = setInterval(() => fetchData(false), 5 * 60 * 1000);
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [fetchData]);

    const ch = channelInfo?.channel;
    const ov = analytics?.overview;
    const isConnected = channelInfo?.connected === true;

    const avgViews = useMemo(() => {
        if (!analytics?.videos.length) return 0;
        return analytics.videos.reduce((s, v) => s + v.views, 0) / analytics.videos.length;
    }, [analytics?.videos]);

    // ── Build AI prompt from real data ──
    function buildAdvisorPrompt(): string {
        if (!ch || !ov || !analytics) return '';

        const topVideos = analytics.videos.slice(0, 10).map((v, i) =>
            `${i + 1}. "${v.title || v.videoId}" — ${fmtNum(v.views)} views, CTR ${v.ctr.toFixed(1)}%, Avg Watch ${fmtDuration(v.avgViewDuration)}, Retention ${v.avgViewPercentage.toFixed(1)}%, ${v.likes} likes, ${v.comments} comments`
        ).join('\n');

        const trafficText = analytics.trafficSources.slice(0, 8).map((t) =>
            `- ${trafficSourceLabel(t.source)}: ${fmtNum(t.views)} views (${fmtNum(t.watchMinutes)} min watched)`
        ).join('\n');

        const subsNet = ov.subscribersGained - ov.subscribersLost;

        return `You are an expert YouTube channel analyst and growth consultant. Analyze this channel's real data and provide actionable insights.

=== CHANNEL INFO ===
Channel: "${ch.title}"
Subscribers: ${Number(ch.subscriberCount).toLocaleString()}
Total Videos: ${ch.videoCount}
Total Lifetime Views: ${Number(ch.viewCount).toLocaleString()}
Created: ${ch.publishedAt?.slice(0, 10)}

=== LAST ${period} DAYS PERFORMANCE ===
Views: ${fmtNum(ov.views)}
Watch Time: ${fmtNum(ov.estimatedMinutesWatched)} minutes
Avg View Duration: ${fmtDuration(ov.averageViewDuration)}
Avg Retention: ${ov.averageViewPercentage.toFixed(1)}%
Impressions: ${fmtNum(ov.impressions)}
CTR: ${ov.ctr.toFixed(2)}%
New Subscribers: +${ov.subscribersGained} / -${ov.subscribersLost} (net: ${subsNet >= 0 ? '+' : ''}${subsNet})
Likes: ${fmtNum(ov.likes)} | Comments: ${fmtNum(ov.comments)} | Shares: ${fmtNum(ov.shares)}

=== TOP ${analytics.videos.slice(0, 10).length} VIDEOS (by views in period) ===
${topVideos}

=== TRAFFIC SOURCES ===
${trafficText}

=== DAILY TREND (${analytics.daily.length} days) ===
Average daily views: ${analytics.daily.length > 0 ? Math.round(analytics.daily.reduce((s, d) => s + d.views, 0) / analytics.daily.length) : 0}
Peak day views: ${analytics.daily.length > 0 ? Math.max(...analytics.daily.map(d => d.views)) : 0}
Lowest day views: ${analytics.daily.length > 0 ? Math.min(...analytics.daily.map(d => d.views)) : 0}

Please analyze and respond in Thai with these sections:
1. **📊 Channel Health Score** (ให้คะแนน 1-100 พร้อมเหตุผล)
2. **💪 จุดแข็ง** (3-5 ข้อ จากข้อมูลจริง)
3. **⚠️ จุดที่ต้องปรับปรุง** (3-5 ข้อ จากข้อมูลจริง)
4. **🎯 แนะนำเชิงกลยุทธ์** (5 ข้อที่ทำได้ทันที)
5. **📈 Pattern ที่พบ** (วิเคราะห์ว่าคลิปแบบไหน perform ดี — ความยาว, หัวข้อ, วันลง)
6. **🚨 Risk Alerts** (ถ้ามีสัญญาณที่น่ากังวล)

Be specific — ใช้ตัวเลขจริงจากข้อมูลในการอ้างอิงทุกข้อ อย่าพูดกว้างๆ`;
    }

    async function handleAIAnalysis() {
        const prompt = buildAdvisorPrompt();
        if (!prompt) {
            setAiError('ไม่มีข้อมูลให้วิเคราะห์ — กรุณาเชื่อมต่อ YouTube ก่อน');
            return;
        }

        if (!aiConfig?.apiKey) {
            // Copy prompt mode
            try {
                await navigator.clipboard.writeText(prompt);
                setAiResult('📋 Copied prompt! วางใน ChatGPT / Claude เพื่อวิเคราะห์');
            } catch {
                setAiResult(prompt);
            }
            return;
        }

        setAiLoading(true);
        setAiError('');
        setAiResult('');
        try {
            const result = await callAI(prompt);
            setAiResult(result);
        } catch (err: unknown) {
            setAiError(err instanceof Error ? err.message : String(err));
        } finally {
            setAiLoading(false);
        }
    }

    /* ════════════════════════════════════════════════
       RENDER
       ════════════════════════════════════════════════ */
    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">Channel Intelligence</p>
                        <h1 className="mt-2 text-3xl font-black text-white">Channel Intelligence</h1>
                        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/55">
                            วิเคราะห์ช่องจากข้อมูลจริง — ดู performance แต่ละคลิป, traffic sources, trends + ให้ AI แนะนำเชิงกลยุทธ์
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Period selector */}
                        <div className="flex rounded-xl border border-white/10 bg-white/[0.04]">
                            {PERIODS.map((p) => (
                                <button
                                    key={p.value}
                                    onClick={() => setPeriod(p.value)}
                                    className={`px-3 py-2 text-xs transition ${period === p.value
                                        ? 'bg-purple-500/20 text-purple-200 font-semibold'
                                        : 'text-white/40 hover:text-white/60'
                                    } ${p.value === PERIODS[0].value ? 'rounded-l-xl' : ''} ${p.value === PERIODS[PERIODS.length - 1].value ? 'rounded-r-xl' : ''}`}
                                >
                                    {p.label}
                                </button>
                            ))}
                        </div>
                        <button onClick={() => fetchData()} className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-white/40 transition hover:text-white">
                            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                {/* Channel card */}
                {ch && (
                    <div className="mt-5 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                        {ch.thumbnail && <img src={ch.thumbnail} alt="" className="h-12 w-12 rounded-full" />}
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-white">{ch.title}</p>
                            <p className="text-xs text-white/40">{ch.customUrl} · สร้างเมื่อ {ch.publishedAt?.slice(0, 10)}</p>
                        </div>
                        <div className="flex gap-6">
                            <div className="text-center">
                                <p className="text-lg font-black text-red-200">{fmtNum(Number(ch.subscriberCount))}</p>
                                <p className="text-[10px] text-white/30">Subs</p>
                            </div>
                            <div className="text-center">
                                <p className="text-lg font-black text-emerald-200">{fmtNum(Number(ch.viewCount))}</p>
                                <p className="text-[10px] text-white/30">Total Views</p>
                            </div>
                            <div className="text-center">
                                <p className="text-lg font-black text-blue-200">{ch.videoCount}</p>
                                <p className="text-[10px] text-white/30">Videos</p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <Loader2 size={32} className="animate-spin text-purple-400" />
                    <span className="ml-3 text-sm text-white/40">กำลังโหลดข้อมูล Analytics...</span>
                </div>
            ) : !isConnected ? (
                <div className="rounded-3xl border border-dashed border-white/10 bg-[#11111f] p-10 text-center shadow-xl">
                    <Youtube size={32} className="mx-auto text-red-400" />
                    <h3 className="mt-4 text-lg font-bold text-white">ยังไม่ได้เชื่อมต่อ YouTube</h3>
                    <p className="mt-2 text-sm text-white/40">กรุณาเชื่อมต่อ YouTube ที่หน้า <Link href="/youtube" className="text-purple-200 underline underline-offset-2">Overview</Link> ก่อน</p>
                </div>
            ) : !ov ? (
                <div className="rounded-3xl border border-dashed border-white/10 bg-[#11111f] p-10 text-center shadow-xl">
                    <BarChart3 size={32} className="mx-auto text-amber-400" />
                    <h3 className="mt-4 text-lg font-bold text-white">ไม่พบข้อมูล Analytics</h3>
                    <p className="mt-2 text-sm text-white/40">อาจเป็นเพราะช่องยังไม่มี views ในช่วง {period} วันที่ผ่านมา หรือต้อง reconnect YouTube เพื่อขอ Analytics scope</p>
                </div>
            ) : (
                <>
                    {/* ── Overview Cards ── */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                        <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                            <div className="flex items-center gap-2">
                                <Eye size={14} className="text-emerald-300" />
                                <span className="text-[10px] uppercase tracking-widest text-white/30">Views</span>
                            </div>
                            <p className="mt-2 text-2xl font-black text-emerald-200">{fmtNum(ov.views)}</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                            <div className="flex items-center gap-2">
                                <Clock size={14} className="text-blue-300" />
                                <span className="text-[10px] uppercase tracking-widest text-white/30">Watch Time</span>
                            </div>
                            <p className="mt-2 text-2xl font-black text-blue-200">{fmtNum(Math.round(ov.estimatedMinutesWatched / 60))}h</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                            <div className="flex items-center gap-2">
                                <Play size={14} className="text-purple-300" />
                                <span className="text-[10px] uppercase tracking-widest text-white/30">Avg Duration</span>
                            </div>
                            <p className="mt-2 text-2xl font-black text-purple-200">{fmtDuration(ov.averageViewDuration)}</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                            <div className="flex items-center gap-2">
                                <MousePointerClick size={14} className="text-amber-300" />
                                <span className="text-[10px] uppercase tracking-widest text-white/30">CTR</span>
                            </div>
                            <p className="mt-2 text-2xl font-black text-amber-200">{ov.ctr.toFixed(1)}%</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                            <div className="flex items-center gap-2">
                                <Users size={14} className="text-red-300" />
                                <span className="text-[10px] uppercase tracking-widest text-white/30">Subs Net</span>
                            </div>
                            <p className={`mt-2 text-2xl font-black ${ov.subscribersGained - ov.subscribersLost >= 0 ? 'text-emerald-200' : 'text-red-200'}`}>
                                {ov.subscribersGained - ov.subscribersLost >= 0 ? '+' : ''}{ov.subscribersGained - ov.subscribersLost}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                            <div className="flex items-center gap-2">
                                <Activity size={14} className="text-pink-300" />
                                <span className="text-[10px] uppercase tracking-widest text-white/30">Retention</span>
                            </div>
                            <p className="mt-2 text-2xl font-black text-pink-200">{ov.averageViewPercentage.toFixed(1)}%</p>
                        </div>
                    </div>

                    {/* ── Daily Trend + Traffic Sources ── */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                        {/* Daily views chart */}
                        <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                            <div className="mb-4 flex items-center gap-2">
                                <TrendingUp size={16} className="text-emerald-300" />
                                <h2 className="text-sm font-bold text-white">Daily Views ({period} วัน)</h2>
                            </div>
                            {analytics && analytics.daily.length > 0 ? (
                                <div>
                                    <MiniChart data={analytics.daily.map((d) => d.views)} color="#34d399" />
                                    <div className="mt-3 flex items-center justify-between text-[10px] text-white/30">
                                        <span>{analytics.daily[0]?.date}</span>
                                        <span>Avg: {fmtNum(Math.round(analytics.daily.reduce((s, d) => s + d.views, 0) / analytics.daily.length))}/day</span>
                                        <span>{analytics.daily[analytics.daily.length - 1]?.date}</span>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-xs text-white/30">ไม่มีข้อมูลรายวัน</p>
                            )}

                            {/* Engagement summary */}
                            <div className="mt-5 grid grid-cols-3 gap-3">
                                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
                                    <Heart size={14} className="mx-auto text-pink-300" />
                                    <p className="mt-1 text-lg font-black text-white">{fmtNum(ov.likes)}</p>
                                    <p className="text-[10px] text-white/30">Likes</p>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
                                    <MessageCircle size={14} className="mx-auto text-blue-300" />
                                    <p className="mt-1 text-lg font-black text-white">{fmtNum(ov.comments)}</p>
                                    <p className="text-[10px] text-white/30">Comments</p>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
                                    <Share2 size={14} className="mx-auto text-emerald-300" />
                                    <p className="mt-1 text-lg font-black text-white">{fmtNum(ov.shares)}</p>
                                    <p className="text-[10px] text-white/30">Shares</p>
                                </div>
                            </div>
                        </div>

                        {/* Traffic Sources */}
                        <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                            <div className="mb-4 flex items-center gap-2">
                                <BarChart3 size={16} className="text-amber-300" />
                                <h2 className="text-sm font-bold text-white">Traffic Sources</h2>
                            </div>
                            {analytics && analytics.trafficSources.length > 0 ? (
                                <div className="space-y-3">
                                    {analytics.trafficSources.map((t) => {
                                        const totalViews = analytics.trafficSources.reduce((s, x) => s + x.views, 0);
                                        const pct = totalViews > 0 ? (t.views / totalViews) * 100 : 0;
                                        return (
                                            <div key={t.source}>
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="text-white/60">{trafficSourceLabel(t.source)}</span>
                                                    <span className="text-white/40">{fmtNum(t.views)} ({pct.toFixed(1)}%)</span>
                                                </div>
                                                <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                                                    <div className="h-full rounded-full bg-gradient-to-r from-amber-500/50 to-amber-500/20 transition-all" style={{ width: `${pct}%` }} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="text-xs text-white/30">ไม่มีข้อมูล Traffic Sources</p>
                            )}
                        </div>
                    </div>

                    {/* ── Video-by-Video Breakdown ── */}
                    <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-4 flex items-center gap-2">
                            <Play size={16} className="text-purple-300" />
                            <h2 className="text-sm font-bold text-white">Video Performance Breakdown</h2>
                            <span className="ml-auto text-xs text-white/30">{analytics?.videos.length || 0} videos</span>
                        </div>

                        {analytics && analytics.videos.length > 0 ? (
                            <div className="space-y-2">
                                {/* Header */}
                                <div className="hidden items-center gap-3 rounded-xl bg-white/[0.03] px-4 py-2 text-[10px] uppercase tracking-widest text-white/30 lg:flex">
                                    <span className="w-8">#</span>
                                    <span className="flex-1">Video</span>
                                    <span className="w-20 text-right">Views</span>
                                    <span className="w-16 text-right">CTR</span>
                                    <span className="w-20 text-right">Avg Watch</span>
                                    <span className="w-20 text-right">Retention</span>
                                    <span className="w-20 text-right">Engagement</span>
                                    <span className="w-20 text-right">Status</span>
                                </div>

                                {analytics.videos.map((video, idx) => {
                                    const isExpanded = expandedVideoId === video.videoId;
                                    const engRate = video.views > 0 ? ((video.likes + video.comments) / video.views * 100) : 0;
                                    return (
                                        <div key={video.videoId}>
                                            <button
                                                type="button"
                                                onClick={() => setExpandedVideoId(isExpanded ? null : video.videoId)}
                                                className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-left transition hover:border-purple-500/20 hover:bg-white/[0.04]"
                                            >
                                                <span className="w-8 text-xs font-bold text-white/30">{idx + 1}</span>
                                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                                    {video.thumbnail && <img src={video.thumbnail} alt="" className="hidden h-10 w-16 rounded-lg object-cover sm:block" />}
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-semibold text-white">{video.title || video.videoId}</p>
                                                        <div className="flex items-center gap-2 text-[10px] text-white/30">
                                                            {video.publishedAt && <span>{new Date(video.publishedAt).toLocaleDateString('th-TH')}</span>}
                                                            {video.duration && <span>{fmtISODuration(video.duration)}</span>}
                                                        </div>
                                                    </div>
                                                </div>
                                                <span className="hidden w-20 text-right text-sm font-bold text-emerald-200 lg:block">{fmtNum(video.views)}</span>
                                                <span className="hidden w-16 text-right text-sm text-amber-200 lg:block">{video.ctr.toFixed(1)}%</span>
                                                <span className="hidden w-20 text-right text-sm text-blue-200 lg:block">{fmtDuration(video.avgViewDuration)}</span>
                                                <span className="hidden w-20 text-right text-sm text-pink-200 lg:block">{video.avgViewPercentage.toFixed(1)}%</span>
                                                <span className="hidden w-20 text-right text-sm text-white/50 lg:block">{engRate.toFixed(2)}%</span>
                                                <span className="hidden w-20 text-right lg:block"><PerfTag video={video} avgViews={avgViews} /></span>
                                                {isExpanded ? <ChevronUp size={14} className="text-white/30" /> : <ChevronDown size={14} className="text-white/30" />}
                                            </button>

                                            {isExpanded && (
                                                <div className="mt-1 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                                                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                                                        <div>
                                                            <p className="text-[10px] text-white/30">Views</p>
                                                            <p className="text-lg font-black text-emerald-200">{video.views.toLocaleString()}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] text-white/30">Impressions</p>
                                                            <p className="text-lg font-black text-white/70">{fmtNum(video.impressions)}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] text-white/30">CTR</p>
                                                            <p className={`text-lg font-black ${video.ctr >= 5 ? 'text-emerald-200' : video.ctr >= 3 ? 'text-amber-200' : 'text-red-200'}`}>{video.ctr.toFixed(2)}%</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] text-white/30">Watch Time</p>
                                                            <p className="text-lg font-black text-blue-200">{fmtNum(video.watchMinutes)} min</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] text-white/30">Likes / Comments</p>
                                                            <p className="text-lg font-black text-pink-200">{fmtNum(video.likes)} / {fmtNum(video.comments)}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] text-white/30">Shares</p>
                                                            <p className="text-lg font-black text-white/70">{fmtNum(video.shares)}</p>
                                                        </div>
                                                    </div>
                                                    <a
                                                        href={`https://www.youtube.com/watch?v=${video.videoId}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="mt-3 inline-flex items-center gap-1.5 text-xs text-purple-200 hover:underline"
                                                    >
                                                        <ExternalLink size={12} /> ดูบน YouTube
                                                    </a>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-xs text-white/30">ไม่มีข้อมูล video ในช่วง {period} วัน</p>
                        )}
                    </div>

                    {/* ── AI Channel Advisor ── */}
                    <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-300"><Brain size={18} /></div>
                                <div>
                                    <h2 className="text-lg font-bold text-white">AI Channel Advisor</h2>
                                    <p className="text-xs text-white/35">ส่งข้อมูลสถิติจริงทั้งหมดให้ AI วิเคราะห์ + แนะนำ</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleAIAnalysis}
                                disabled={aiLoading}
                                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:from-fuchsia-500 hover:to-purple-500 disabled:opacity-50"
                            >
                                {aiLoading ? <><Loader2 size={16} className="animate-spin" />กำลังวิเคราะห์...</>
                                    : aiConfig?.apiKey ? <><Sparkles size={16} />วิเคราะห์ด้วย AI</>
                                        : <><Sparkles size={16} />Copy Prompt</>}
                            </button>
                        </div>

                        {aiError && <p className="mb-3 text-xs text-red-300">{aiError}</p>}

                        {aiResult ? (
                            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
                                <pre className="whitespace-pre-wrap text-sm leading-7 text-white/75">{aiResult}</pre>
                            </div>
                        ) : !aiLoading ? (
                            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center">
                                <Bot size={28} className="mx-auto text-white/20" />
                                <p className="mt-3 text-sm text-white/40">
                                    กดปุ่ม "{aiConfig?.apiKey ? 'วิเคราะห์ด้วย AI' : 'Copy Prompt'}" เพื่อให้ AI วิเคราะห์ช่องจากข้อมูลจริง {period} วันล่าสุด
                                </p>
                            </div>
                        ) : null}
                    </div>
                </>
            )}
        </div>
    );
}
