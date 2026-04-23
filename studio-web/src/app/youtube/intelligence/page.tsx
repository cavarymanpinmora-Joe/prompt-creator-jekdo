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

    // AI Video Post-Mortem
    const [postMortemLoading, setPostMortemLoading] = useState<string | null>(null);
    const [postMortemResults, setPostMortemResults] = useState<Record<string, string>>({});

    // AI Content Gap & Double-Down
    const [contentGapResult, setContentGapResult] = useState('');
    const [contentGapLoading, setContentGapLoading] = useState(false);

    // AI Traffic Source Optimizer
    const [trafficResult, setTrafficResult] = useState('');
    const [trafficLoading, setTrafficLoading] = useState(false);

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
            `${i + 1}. "${v.title || v.videoId}" — ${fmtNum(v.views)} views, Engage ${v.views > 0 ? ((v.likes + v.comments) / v.views * 100).toFixed(1) : 0}%, Avg Watch ${fmtDuration(v.avgViewDuration)}, Retention ${v.avgViewPercentage.toFixed(1)}%, ${v.likes} likes, ${v.comments} comments`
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
Engagement Rate: ${ov.views > 0 ? ((ov.likes + ov.comments) / ov.views * 100).toFixed(2) : 0}%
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

    // ── AI Video Post-Mortem ──
    async function handleVideoPostMortem(video: VideoAnalytics) {
        if (!ch || !ov || !analytics) return;

        const engRate = video.views > 0 ? ((video.likes + video.comments) / video.views * 100) : 0;
        const avgEngRate = ov.views > 0 ? ((ov.likes + ov.comments) / ov.views * 100) : 0;
        const avgRetention = ov.averageViewPercentage;
        const avgDuration = ov.averageViewDuration;

        const prompt = `You are an expert YouTube video analyst. Analyze this specific video's performance compared to the channel average and explain WHY it performed this way.

=== CHANNEL AVERAGES (last ${period} days) ===
Avg Views per video: ${Math.round(avgViews)}
Avg Engagement Rate: ${avgEngRate.toFixed(2)}%
Avg Retention: ${avgRetention.toFixed(1)}%
Avg View Duration: ${fmtDuration(avgDuration)}

=== THIS VIDEO ===
Title: "${video.title || video.videoId}"
Published: ${video.publishedAt?.slice(0, 10) || 'N/A'}
Duration: ${video.duration ? fmtISODuration(video.duration) : 'N/A'}
Views: ${video.views.toLocaleString()} (${video.views > avgViews ? `+${((video.views / avgViews - 1) * 100).toFixed(0)}% above avg` : `${((1 - video.views / avgViews) * 100).toFixed(0)}% below avg`})
Engagement Rate: ${engRate.toFixed(2)}% (channel avg: ${avgEngRate.toFixed(2)}%)
Retention: ${video.avgViewPercentage.toFixed(1)}% (channel avg: ${avgRetention.toFixed(1)}%)
Avg Watch Duration: ${fmtDuration(video.avgViewDuration)} (channel avg: ${fmtDuration(avgDuration)})
Likes: ${video.likes} | Comments: ${video.comments} | Shares: ${video.shares}
Watch Time: ${video.watchMinutes} minutes

=== TOP TRAFFIC SOURCES (channel-level) ===
${analytics.trafficSources.slice(0, 5).map(t => `- ${trafficSourceLabel(t.source)}: ${((t.views / analytics.trafficSources.reduce((s, x) => s + x.views, 0)) * 100).toFixed(1)}%`).join('\n')}

Please respond in Thai with these sections:
1. **📊 Performance Score** (1-100 เทียบกับค่าเฉลี่ยช่อง)
2. **✅ ทำไมคลิปนี้ทำได้ดี / ❌ ทำไมคลิปนี้ไม่ดี** (วิเคราะห์จากตัวเลขจริง)
3. **🔍 สาเหตุที่เป็นไปได้** (Hook แรก 15 วิ, ชื่อคลิป, Thumbnail, ความยาว, หัวข้อ)
4. **🎯 สิ่งที่ควรทำต่อ** (2-3 ข้อที่ทำได้ทันที)

ใช้ตัวเลขจริงจากข้อมูลในการอ้างอิงทุกข้อ กระชับ ไม่เกิน 500 คำ`;

        if (!aiConfig?.apiKey) {
            try { await navigator.clipboard.writeText(prompt); setPostMortemResults(prev => ({ ...prev, [video.videoId]: '📋 Copied prompt! วางใน ChatGPT / Claude เพื่อวิเคราะห์' })); } catch { setPostMortemResults(prev => ({ ...prev, [video.videoId]: prompt })); }
            return;
        }

        setPostMortemLoading(video.videoId);
        try {
            const result = await callAI(prompt);
            setPostMortemResults(prev => ({ ...prev, [video.videoId]: result }));
        } catch (err: unknown) {
            setPostMortemResults(prev => ({ ...prev, [video.videoId]: `❌ Error: ${err instanceof Error ? err.message : String(err)}` }));
        } finally {
            setPostMortemLoading(null);
        }
    }

    // ── AI Content Gap & Double-Down Strategy ──
    async function handleContentGap() {
        if (!ch || !ov || !analytics || analytics.videos.length === 0) return;

        const sorted = [...analytics.videos].sort((a, b) => b.views - a.views);
        const top5 = sorted.slice(0, 5);
        const bottom5 = sorted.slice(-5).reverse();

        const topText = top5.map((v, i) => {
            const eng = v.views > 0 ? ((v.likes + v.comments) / v.views * 100).toFixed(2) : '0';
            return `${i + 1}. "${v.title || v.videoId}" — ${fmtNum(v.views)} views, Engage ${eng}%, Retention ${v.avgViewPercentage.toFixed(1)}%, Duration ${v.duration ? fmtISODuration(v.duration) : 'N/A'}, Published ${v.publishedAt?.slice(0, 10) || 'N/A'}`;
        }).join('\n');

        const bottomText = bottom5.map((v, i) => {
            const eng = v.views > 0 ? ((v.likes + v.comments) / v.views * 100).toFixed(2) : '0';
            return `${i + 1}. "${v.title || v.videoId}" — ${fmtNum(v.views)} views, Engage ${eng}%, Retention ${v.avgViewPercentage.toFixed(1)}%, Duration ${v.duration ? fmtISODuration(v.duration) : 'N/A'}, Published ${v.publishedAt?.slice(0, 10) || 'N/A'}`;
        }).join('\n');

        const prompt = `You are an expert YouTube growth strategist. Analyze the channel's best and worst performing videos to find patterns and recommend content strategy.

=== CHANNEL INFO ===
Channel: "${ch.title}" | Subs: ${Number(ch.subscriberCount).toLocaleString()} | Total Videos: ${ch.videoCount}
Analysis Period: Last ${period} days

=== TOP 5 BEST PERFORMING VIDEOS ===
${topText}

=== 5 LOWEST PERFORMING VIDEOS ===
${bottomText}

=== CHANNEL AVERAGES ===
Avg Views: ${Math.round(avgViews)} per video
Avg Retention: ${ov.averageViewPercentage.toFixed(1)}%
Avg Duration: ${fmtDuration(ov.averageViewDuration)}
Engagement Rate: ${ov.views > 0 ? ((ov.likes + ov.comments) / ov.views * 100).toFixed(2) : 0}%

Please respond in Thai with these sections:
1. **🔥 Double-Down Pattern** — วิเคราะห์จุดร่วมของ Top 5 (หัวข้อ, ความยาว, วิธีตั้งชื่อ, วันลง) แล้วแนะนำว่าควรทำเนื้อหาแบบไหนซ้ำ
2. **⚠️ Avoid Pattern** — วิเคราะห์จุดร่วมของ Bottom 5 ว่าทำไมไม่ดี แล้วแนะนำว่าควรหลีกเลี่ยงอะไร
3. **📊 Content Gap** — หัวข้อหรือมุมมองที่ช่องยังไม่ได้ทำ แต่น่าจะ perform ดีจากข้อมูลที่เห็น (3-5 ไอเดีย)
4. **🗓️ แผนคลิปถัดไป 5 คลิป** — แนะนำหัวข้อ + ความยาว + เหตุผลว่าทำไมจะ perform ดี (อิงจาก Pattern จริง)
5. **💡 Naming Strategy** — สูตรตั้งชื่อคลิปที่ channel นี้ควรใช้ (สกัดจาก Top videos)

ใช้ตัวเลขจริงจากข้อมูลในการอ้างอิงทุกข้อ`;

        if (!aiConfig?.apiKey) {
            try { await navigator.clipboard.writeText(prompt); setContentGapResult('📋 Copied prompt! วางใน ChatGPT / Claude เพื่อวิเคราะห์'); } catch { setContentGapResult(prompt); }
            return;
        }

        setContentGapLoading(true);
        try {
            const result = await callAI(prompt);
            setContentGapResult(result);
        } catch (err: unknown) {
            setContentGapResult(`❌ Error: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
            setContentGapLoading(false);
        }
    }

    // ── AI Traffic Source Optimizer ──
    async function handleTrafficOptimizer() {
        if (!ch || !ov || !analytics || analytics.trafficSources.length === 0) return;

        const totalViews = analytics.trafficSources.reduce((s, t) => s + t.views, 0);
        const trafficText = analytics.trafficSources.map(t => {
            const pct = totalViews > 0 ? (t.views / totalViews * 100) : 0;
            return `- ${trafficSourceLabel(t.source)}: ${fmtNum(t.views)} views (${pct.toFixed(1)}%), ${fmtNum(t.watchMinutes)} min watched`;
        }).join('\n');

        const prompt = `You are an expert YouTube traffic and discovery strategist. Analyze this channel's traffic sources and provide optimization recommendations.

=== CHANNEL INFO ===
Channel: "${ch.title}" | Subs: ${Number(ch.subscriberCount).toLocaleString()} | Total Videos: ${ch.videoCount}
Analysis Period: Last ${period} days
Total Views: ${fmtNum(ov.views)} | Total Watch Time: ${fmtNum(ov.estimatedMinutesWatched)} min

=== TRAFFIC SOURCES (sorted by views) ===
${trafficText}

=== KEY METRICS ===
Avg View Duration: ${fmtDuration(ov.averageViewDuration)}
Avg Retention: ${ov.averageViewPercentage.toFixed(1)}%
Subscribers Gained: +${ov.subscribersGained} / Lost: -${ov.subscribersLost} (net: ${ov.subscribersGained - ov.subscribersLost >= 0 ? '+' : ''}${ov.subscribersGained - ov.subscribersLost})
Engagement Rate: ${ov.views > 0 ? ((ov.likes + ov.comments) / ov.views * 100).toFixed(2) : 0}%

Please respond in Thai with these sections:
1. **📊 Traffic Health Assessment** — วิเคราะห์สัดส่วน Traffic ว่าสุขภาพดีหรือไม่ (Browse/Suggested vs Search vs Subs vs External)
2. **🔥 จุดแข็งของ Traffic** — แหล่งที่มาไหนดีที่สุดและทำไม
3. **⚠️ จุดอ่อนของ Traffic** — แหล่งที่มาไหนที่ต่ำผิดปกติและต้องแก้ไข
4. **🎯 Optimization Plan** — แผนปรับปรุง Traffic แต่ละแหล่ง:
   - ถ้า YouTube Search ต่ำ → แนะนำ SEO strategy
   - ถ้า Browse/Suggested สูง → แนะนำวิธีรักษาและขยาย
   - ถ้า External ต่ำ → แนะนำ cross-promotion strategy
   - ถ้า Subscribers ต่ำ → แนะนำ community engagement
5. **🚀 Quick Wins** — 3 สิ่งที่ทำได้ทันทีเพื่อเพิ่ม Traffic

ใช้ตัวเลขจริงจากข้อมูลในการอ้างอิงทุกข้อ`;

        if (!aiConfig?.apiKey) {
            try { await navigator.clipboard.writeText(prompt); setTrafficResult('📋 Copied prompt! วางใน ChatGPT / Claude เพื่อวิเคราะห์'); } catch { setTrafficResult(prompt); }
            return;
        }

        setTrafficLoading(true);
        try {
            const result = await callAI(prompt);
            setTrafficResult(result);
        } catch (err: unknown) {
            setTrafficResult(`❌ Error: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
            setTrafficLoading(false);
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
                                <Heart size={14} className="text-amber-300" />
                                <span className="text-[10px] uppercase tracking-widest text-white/30">Likes</span>
                            </div>
                            <p className="mt-2 text-2xl font-black text-amber-200">{fmtNum(ov.likes)}</p>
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
                                    <span className="w-16 text-right">Engage%</span>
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
                                                <span className="hidden w-16 text-right text-sm text-amber-200 lg:block">{video.views > 0 ? ((video.likes + video.comments) / video.views * 100).toFixed(1) : '0'}%</span>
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
                                                            <p className="text-[10px] text-white/30">Engagement</p>
                                                            <p className="text-lg font-black text-amber-200">{video.views > 0 ? ((video.likes + video.comments) / video.views * 100).toFixed(2) : 0}%</p>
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
                                                    <div className="mt-3 flex items-center gap-3">
                                                        <a
                                                            href={`https://www.youtube.com/watch?v=${video.videoId}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1.5 text-xs text-purple-200 hover:underline"
                                                        >
                                                            <ExternalLink size={12} /> ดูบน YouTube
                                                        </a>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => { e.stopPropagation(); handleVideoPostMortem(video); }}
                                                            disabled={postMortemLoading === video.videoId}
                                                            className="inline-flex items-center gap-1.5 rounded-lg bg-fuchsia-500/15 px-3 py-1.5 text-xs font-semibold text-fuchsia-300 transition hover:bg-fuchsia-500/25 disabled:opacity-50"
                                                        >
                                                            {postMortemLoading === video.videoId ? <><Loader2 size={12} className="animate-spin" />วิเคราะห์...</> : <><Brain size={12} />AI Post-Mortem</>}
                                                        </button>
                                                    </div>
                                                    {postMortemResults[video.videoId] && (
                                                        <div className="mt-3 rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/5 p-4">
                                                            <p className="mb-2 text-[10px] uppercase tracking-widest text-fuchsia-300/60">AI Video Post-Mortem</p>
                                                            <pre className="whitespace-pre-wrap text-sm leading-7 text-white/75">{postMortemResults[video.videoId]}</pre>
                                                        </div>
                                                    )}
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

                    {/* ── AI Tools Grid ── */}
                    <div>
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-300"><Brain size={18} /></div>
                            <div>
                                <h2 className="text-lg font-bold text-white">AI Growth Tools</h2>
                                <p className="text-xs text-white/35">เครื่องมือ AI วิเคราะห์ช่องจากข้อมูลจริง — กดแต่ละหัวข้อเพื่อให้ AI วิเคราะห์</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {/* ── Tool 1: Channel Health Advisor ── */}
                            <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300"><Activity size={16} /></div>
                                        <div>
                                            <h3 className="text-sm font-bold text-white">Channel Health Advisor</h3>
                                            <p className="text-[11px] text-white/35">วิเคราะห์สุขภาพช่องภาพรวม + ให้คะแนน + จุดแข็ง/จุดอ่อน</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleAIAnalysis}
                                        disabled={aiLoading}
                                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-4 py-2 text-xs font-semibold text-white transition hover:from-purple-500 hover:to-fuchsia-500 disabled:opacity-50"
                                    >
                                        {aiLoading ? <><Loader2 size={14} className="animate-spin" />กำลังวิเคราะห์...</>
                                            : aiConfig?.apiKey ? <><Sparkles size={14} />วิเคราะห์</>
                                                : <><Sparkles size={14} />Copy Prompt</>}
                                    </button>
                                </div>
                                {aiError && <p className="mt-3 text-xs text-red-300">{aiError}</p>}
                                {aiResult && (
                                    <div className="mt-4 rounded-2xl border border-purple-500/20 bg-purple-500/5 p-5">
                                        <pre className="whitespace-pre-wrap text-sm leading-7 text-white/75">{aiResult}</pre>
                                    </div>
                                )}
                            </div>

                            {/* ── Tool 2: Content Gap & Double-Down ── */}
                            <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300"><TrendingUp size={16} /></div>
                                        <div>
                                            <h3 className="text-sm font-bold text-white">Content Gap & Double-Down</h3>
                                            <p className="text-[11px] text-white/35">สกัดจุดร่วม Top Videos + แนะนำทิศทางคลิปถัดไป + Naming Strategy</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleContentGap}
                                        disabled={contentGapLoading}
                                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50"
                                    >
                                        {contentGapLoading ? <><Loader2 size={14} className="animate-spin" />กำลังวิเคราะห์...</>
                                            : aiConfig?.apiKey ? <><Sparkles size={14} />วิเคราะห์</>
                                                : <><Sparkles size={14} />Copy Prompt</>}
                                    </button>
                                </div>
                                {contentGapResult && (
                                    <div className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5">
                                        <pre className="whitespace-pre-wrap text-sm leading-7 text-white/75">{contentGapResult}</pre>
                                    </div>
                                )}
                            </div>

                            {/* ── Tool 3: Traffic Source Optimizer ── */}
                            <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300"><BarChart3 size={16} /></div>
                                        <div>
                                            <h3 className="text-sm font-bold text-white">Traffic Source Optimizer</h3>
                                            <p className="text-[11px] text-white/35">วิเคราะห์สัดส่วน Traffic + แนะนำกลยุทธ์เพิ่มคนดูแต่ละแหล่ง</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleTrafficOptimizer}
                                        disabled={trafficLoading}
                                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-2 text-xs font-semibold text-white transition hover:from-amber-500 hover:to-orange-500 disabled:opacity-50"
                                    >
                                        {trafficLoading ? <><Loader2 size={14} className="animate-spin" />กำลังวิเคราะห์...</>
                                            : aiConfig?.apiKey ? <><Sparkles size={14} />วิเคราะห์</>
                                                : <><Sparkles size={14} />Copy Prompt</>}
                                    </button>
                                </div>
                                {trafficResult && (
                                    <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">
                                        <pre className="whitespace-pre-wrap text-sm leading-7 text-white/75">{trafficResult}</pre>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
