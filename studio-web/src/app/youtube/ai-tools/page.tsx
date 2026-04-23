'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
    Activity, CheckCircle2, ChevronDown, ChevronUp,
    ClipboardCopy, Clock, Loader2, RefreshCw, Sparkles,
    Target, TrendingUp, Users, Wand2, Youtube, Zap,
} from 'lucide-react';
import { callAI, getActiveTextAIConfig } from '@/lib/api';

/* ── Helpers ── */
function fmtNum(n: number) {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
    return n.toLocaleString();
}
function fmtDuration(s: number) {
    const m = Math.floor(s / 60); const sec = Math.round(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
}
function fmtISODuration(iso: string) {
    const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!m) return iso;
    const h = parseInt(m[1] || '0'), min = parseInt(m[2] || '0'), sec = parseInt(m[3] || '0');
    if (h > 0) return `${h}:${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    return `${min}:${sec.toString().padStart(2, '0')}`;
}
function trafficLabel(src: string) {
    const map: Record<string, string> = {
        SUBSCRIBER: 'Subscribers', YT_SEARCH: 'YouTube Search', SUGGESTED: 'Suggested Videos',
        EXT_URL: 'External Links', NOTIFICATION: 'Notifications', PLAYLIST: 'Playlists',
        BROWSE_FEATURES: 'Browse / Home', YT_CHANNEL: 'Channel Page', NO_LINK_OTHER: 'Other',
        END_SCREEN: 'End Screens', YT_OTHER_PAGE: 'Other YT Pages', SHORTS: 'Shorts Feed',
    };
    return map[src] || src;
}
function dayOfWeek(dateStr: string) {
    const days = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
    return days[new Date(dateStr).getDay()];
}

/* ── Result Box ── */
function ResultBox({ result, onClear }: { result: string; onClear: () => void }) {
    const [expanded, setExpanded] = useState(true);
    const [copied, setCopied] = useState(false);
    async function copy() {
        await navigator.clipboard.writeText(result).catch(() => { });
        setCopied(true); setTimeout(() => setCopied(false), 1500);
    }
    return (
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03]">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-2.5">
                <div className="flex items-center gap-2">
                    <CheckCircle2 size={13} className="text-emerald-400" />
                    <span className="text-[11px] text-white/50">ผลการวิเคราะห์</span>
                </div>
                <div className="flex items-center gap-1">
                    <button onClick={copy} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] text-white/35 transition hover:bg-white/[0.06] hover:text-white">
                        {copied ? <CheckCircle2 size={11} className="text-emerald-400" /> : <ClipboardCopy size={11} />}
                        {copied ? 'Copied!' : 'Copy'}
                    </button>
                    <button onClick={onClear} className="rounded-lg px-2 py-1 text-[10px] text-white/25 transition hover:bg-red-500/10 hover:text-red-300">ล้าง</button>
                    <button onClick={() => setExpanded(!expanded)} className="rounded-lg p-1 text-white/25 transition hover:text-white">
                        {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                </div>
            </div>
            {expanded && (
                <div className="px-4 py-4">
                    <pre className="whitespace-pre-wrap text-sm leading-7 text-white/75">{result}</pre>
                </div>
            )}
        </div>
    );
}

/* ── Tool Card ── */
function ToolCard({
    icon: Icon, iconColor, borderColor, bgColor, title, subtitle, badge,
    canRun, onRun, loading, result, onClear, children, runLabel, notReadyLabel,
}: {
    icon: React.ElementType; iconColor: string; borderColor: string; bgColor: string;
    title: string; subtitle: string; badge?: string; runLabel?: string; notReadyLabel?: string;
    canRun: boolean; onRun: () => void; loading: boolean;
    result: string; onClear: () => void;
    children?: React.ReactNode;
}) {
    return (
        <div className={`flex flex-col rounded-3xl border ${result ? borderColor : 'border-white/10'} bg-[#11111f] p-6 shadow-xl transition-all duration-300`}>
            <div className="flex items-start gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${bgColor}`}>
                    <Icon size={18} className={iconColor} />
                </div>
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-white">{title}</h3>
                        {badge && <span className="rounded-full bg-purple-500/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-purple-300">{badge}</span>}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-5 text-white/40">{subtitle}</p>
                </div>
            </div>

            {children && <div className="mt-4">{children}</div>}

            <button
                onClick={onRun}
                disabled={!canRun || loading}
                className={`mt-5 inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-40 ${result
                    ? 'border-white/10 bg-white/[0.04] text-white/60 hover:bg-white/[0.07]'
                    : `${borderColor} ${bgColor} ${iconColor} hover:brightness-110`
                    }`}
            >
                {loading ? (
                    <><Loader2 size={14} className="animate-spin" /> วิเคราะห์อยู่...</>
                ) : result ? (
                    <><RefreshCw size={14} /> วิเคราะห์ใหม่</>
                ) : (
                    <><Sparkles size={14} /> {canRun ? (runLabel ?? 'เริ่มวิเคราะห์') : (notReadyLabel ?? 'กรุณาเชื่อมต่อ YouTube ก่อน')}</>
                )}
            </button>

            {result && <ResultBox result={result} onClear={onClear} />}
        </div>
    );
}

/* ── CheckList ── */
function CheckList({ items, color }: { items: string[]; color: string }) {
    return (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[11px] text-white/40">
            <p className="mb-1 font-semibold text-white/55">จะวิเคราะห์:</p>
            <ul className="space-y-0.5">
                {items.map(t => <li key={t} className="flex items-center gap-1.5"><span className={color}>✓</span>{t}</li>)}
            </ul>
        </div>
    );
}

/* ── Periods ── */
const PERIODS = [{ v: 7, l: '7 วัน' }, { v: 28, l: '28 วัน' }, { v: 90, l: '90 วัน' }, { v: 365, l: '1 ปี' }];

/* ══════════════════════════════════
   Main Page
   ══════════════════════════════════ */
export default function AIGrowthToolsPage() {
    const [period, setPeriod] = useState(28);
    const [loading, setLoading] = useState(true);
    const [channelInfo, setChannelInfo] = useState<any>(null);
    const [analytics, setAnalytics] = useState<any>(null);

    /* Tool states */
    const [healthR, setHealthR] = useState(''); const [healthL, setHealthL] = useState(false);
    const [gapR, setGapR] = useState(''); const [gapL, setGapL] = useState(false);
    const [trafficR, setTrafficR] = useState(''); const [trafficL, setTrafficL] = useState(false);
    const [uploadR, setUploadR] = useState(''); const [uploadL, setUploadL] = useState(false);
    const [ctrR, setCtrR] = useState(''); const [ctrL, setCtrL] = useState(false);
    const [hookR, setHookR] = useState(''); const [hookL, setHookL] = useState(false);
    const [hookTitle, setHookTitle] = useState('');
    const [hookScript, setHookScript] = useState('');
    const [forecastR, setForecastR] = useState(''); const [forecastL, setForecastL] = useState(false);

    const aiConfig = useMemo(() => { try { return getActiveTextAIConfig(); } catch { return null; } }, []);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [chRes, aRes] = await Promise.all([
                fetch('/api/youtube/channel'),
                fetch(`/api/youtube/analytics?period=${period}`),
            ]);
            setChannelInfo(await chRes.json());
            setAnalytics(await aRes.json());
        } catch { setChannelInfo(null); setAnalytics(null); }
        finally { setLoading(false); }
    }, [period]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const ch = channelInfo?.channel;
    const ov = analytics?.overview;
    const isConnected = channelInfo?.connected === true;
    const hasData = isConnected && ov;

    const avgViews = useMemo(() => {
        if (!analytics?.videos?.length) return 0;
        return analytics.videos.reduce((s: number, v: any) => s + v.views, 0) / analytics.videos.length;
    }, [analytics]);

    /* ── Prompt Builders ── */
    function buildHealthPrompt() {
        if (!ch || !ov || !analytics) return '';
        const topVideos = analytics.videos.slice(0, 10).map((v: any, i: number) =>
            `${i + 1}. "${v.title || v.videoId}" — ${fmtNum(v.views)} views, Engage ${v.views > 0 ? ((v.likes + v.comments) / v.views * 100).toFixed(1) : 0}%, Retention ${v.avgViewPercentage.toFixed(1)}%, Watch ${fmtDuration(v.avgViewDuration)}`
        ).join('\n');
        const trafficText = analytics.trafficSources.slice(0, 8).map((t: any) => `- ${trafficLabel(t.source)}: ${fmtNum(t.views)} views`).join('\n');
        const subsNet = ov.subscribersGained - ov.subscribersLost;
        return `You are an expert YouTube channel analyst. Respond in Thai.\n\n=== CHANNEL ===\n"${ch.title}" | Subs: ${Number(ch.subscriberCount).toLocaleString()} | Videos: ${ch.videoCount} | Views: ${Number(ch.viewCount).toLocaleString()} | Created: ${ch.publishedAt?.slice(0, 10)}\n\n=== LAST ${period} DAYS ===\nViews: ${fmtNum(ov.views)} | WatchTime: ${fmtNum(ov.estimatedMinutesWatched)}min | AvgDuration: ${fmtDuration(ov.averageViewDuration)} | Retention: ${ov.averageViewPercentage.toFixed(1)}%\nImpressions: ${fmtNum(ov.impressions)} | Engagement: ${ov.views > 0 ? ((ov.likes + ov.comments) / ov.views * 100).toFixed(2) : 0}%\nSubs net: ${subsNet >= 0 ? '+' : ''}${subsNet} (+${ov.subscribersGained}/-${ov.subscribersLost})\nLikes: ${fmtNum(ov.likes)} | Comments: ${fmtNum(ov.comments)} | Shares: ${fmtNum(ov.shares)}\n\n=== TOP VIDEOS ===\n${topVideos}\n\n=== TRAFFIC ===\n${trafficText}\n\n=== DAILY ===\nAvg: ${analytics.daily.length > 0 ? Math.round(analytics.daily.reduce((s: number, d: any) => s + d.views, 0) / analytics.daily.length) : 0} views/day | Peak: ${analytics.daily.length > 0 ? Math.max(...analytics.daily.map((d: any) => d.views)) : 0}\n\nRespond in Thai:\n1. **📊 Channel Health Score** (1-100 พร้อมเหตุผลจากตัวเลขจริง)\n2. **💪 จุดแข็ง** (3-5 ข้อ อ้างอิงตัวเลข)\n3. **⚠️ จุดที่ต้องปรับปรุง** (3-5 ข้อ อ้างอิงตัวเลข)\n4. **🎯 แนะนำเชิงกลยุทธ์** (5 ข้อทำได้ทันที)\n5. **📈 Pattern ที่พบ** (คลิปแบบไหน perform ดี)\n6. **🚨 Risk Alerts** (สัญญาณน่ากังวล)\n\nใช้ตัวเลขจริงทุกข้อ อย่าพูดกว้างๆ`;
    }

    function buildGapPrompt() {
        if (!ch || !ov || !analytics?.videos?.length) return '';
        const sorted = [...analytics.videos].sort((a: any, b: any) => b.views - a.views);
        const top5 = sorted.slice(0, 5).map((v: any, i: number) =>
            `${i + 1}. "${v.title || v.videoId}" — ${fmtNum(v.views)} views, Engage ${v.views > 0 ? ((v.likes + v.comments) / v.views * 100).toFixed(1) : 0}%, Retention ${v.avgViewPercentage.toFixed(1)}%, Duration ${v.duration ? fmtISODuration(v.duration) : 'N/A'}`
        ).join('\n');
        const bot5 = sorted.slice(-5).reverse().map((v: any, i: number) =>
            `${i + 1}. "${v.title || v.videoId}" — ${fmtNum(v.views)} views, Engage ${v.views > 0 ? ((v.likes + v.comments) / v.views * 100).toFixed(1) : 0}%, Retention ${v.avgViewPercentage.toFixed(1)}%`
        ).join('\n');
        return `You are an expert YouTube growth strategist. Respond in Thai.\n\n=== CHANNEL ===\n"${ch.title}" | Subs: ${Number(ch.subscriberCount).toLocaleString()} | Last ${period} days | AvgViews/video: ${Math.round(avgViews)}\n\n=== TOP 5 ===\n${top5}\n\n=== BOTTOM 5 ===\n${bot5}\n\n=== AVG ===\nRetention: ${ov.averageViewPercentage.toFixed(1)}% | Duration: ${fmtDuration(ov.averageViewDuration)}\n\nRespond in Thai:\n1. **🔥 Double-Down Pattern** — จุดร่วมของ Top 5 (หัวข้อ, ความยาว, วิธีตั้งชื่อ, วันลง)\n2. **⚠️ Avoid Pattern** — จุดร่วมของ Bottom 5\n3. **📊 Content Gap** — ไอเดียที่ยังไม่ได้ทำ แต่น่าจะ perform ดี (3-5 ไอเดีย)\n4. **🗓️ แผน 5 คลิปถัดไป** — หัวข้อ + ความยาว + เหตุผล\n5. **💡 Naming Strategy** — สูตรตั้งชื่อสำหรับช่องนี้\n\nอ้างอิงตัวเลขจริงทุกข้อ`;
    }

    function buildTrafficPrompt() {
        if (!ch || !ov || !analytics?.trafficSources?.length) return '';
        const total = analytics.trafficSources.reduce((s: number, t: any) => s + t.views, 0);
        const trafficText = analytics.trafficSources.map((t: any) =>
            `- ${trafficLabel(t.source)}: ${fmtNum(t.views)} views (${total > 0 ? (t.views / total * 100).toFixed(1) : 0}%), ${fmtNum(t.watchMinutes)} min`
        ).join('\n');
        return `You are an expert YouTube traffic strategist. Respond in Thai.\n\n=== CHANNEL ===\n"${ch.title}" | Subs: ${Number(ch.subscriberCount).toLocaleString()} | Last ${period} days | Total views: ${fmtNum(ov.views)}\n\n=== TRAFFIC SOURCES ===\n${trafficText}\n\n=== METRICS ===\nAvgDuration: ${fmtDuration(ov.averageViewDuration)} | Retention: ${ov.averageViewPercentage.toFixed(1)}% | SubsNet: ${ov.subscribersGained - ov.subscribersLost >= 0 ? '+' : ''}${ov.subscribersGained - ov.subscribersLost}\n\nRespond in Thai:\n1. **📊 Traffic Health Assessment** — สัดส่วนสุขภาพดีหรือไม่\n2. **🔥 จุดแข็ง** — แหล่งที่มาที่ดีที่สุดและทำไม\n3. **⚠️ จุดอ่อน** — แหล่งที่ต่ำผิดปกติ\n4. **🎯 Optimization Plan** — แผนปรับปรุงแยกตามแหล่ง (SEO/Browse/External/Subs)\n5. **🚀 Quick Wins** — 3 สิ่งทำได้ทันที\n\nอ้างอิงตัวเลขจริงทุกข้อ`;
    }

    function buildUploadTimePrompt() {
        if (!ch || !analytics?.daily?.length) return '';
        // Group by day of week
        const byDay: Record<string, number[]> = { 'จ': [], 'อ': [], 'พ': [], 'พฤ': [], 'ศ': [], 'ส': [], 'อา': [] };
        analytics.daily.forEach((d: any) => {
            const dow = dayOfWeek(d.date);
            if (byDay[dow]) byDay[dow].push(d.views);
        });
        const dayStats = Object.entries(byDay).map(([day, views]) => {
            if (!views.length) return `${day}: ไม่มีข้อมูล`;
            const avg = Math.round(views.reduce((a, b) => a + b, 0) / views.length);
            const max = Math.max(...views);
            return `${day}: avg ${fmtNum(avg)} views/day, peak ${fmtNum(max)}`;
        }).join('\n');
        const dailyText = analytics.daily.slice(-14).map((d: any) =>
            `${d.date} (${dayOfWeek(d.date)}): ${d.views.toLocaleString()} views`
        ).join('\n');
        return `You are an expert YouTube publishing strategist. Respond in Thai.\n\n=== CHANNEL ===\n"${ch.title}" | Subs: ${Number(ch.subscriberCount).toLocaleString()} | Last ${period} days\n\n=== DAILY VIEWS BY DAY OF WEEK ===\n${dayStats}\n\n=== LAST 14 DAYS DETAIL ===\n${dailyText}\n\n=== OVERALL ===\nAvg daily views: ${Math.round(analytics.daily.reduce((s: number, d: any) => s + d.views, 0) / analytics.daily.length)}\nPeak day: ${Math.max(...analytics.daily.map((d: any) => d.views))} views\nLowest: ${Math.min(...analytics.daily.map((d: any) => d.views))} views\n\nRespond in Thai:\n1. **📅 วันที่ดีที่สุดในการอัปโหลด** — อันดับ 1-3 พร้อมเหตุผลจากข้อมูล\n2. **❌ วันที่ควรหลีกเลี่ยง** — อธิบายว่าทำไม\n3. **⏰ ช่วงเวลาแนะนำ** — อัปโหลดกี่ชั่วโมงก่อน peak traffic\n4. **📊 Pattern ที่เห็น** — trend รายสัปดาห์มีความสม่ำเสมอขนาดไหน\n5. **🗓️ ตารางอัปโหลดแนะนำ** — สำหรับ 1 เดือนถัดไป\n\nอ้างอิงตัวเลขจริงทุกข้อ`;
    }

    function buildCTRPrompt() {
        if (!ch || !ov || !analytics?.videos?.length) return '';
        const videosWithCTR = analytics.videos
            .filter((v: any) => v.ctr > 0)
            .sort((a: any, b: any) => b.ctr - a.ctr);
        const topCTR = videosWithCTR.slice(0, 5).map((v: any, i: number) =>
            `${i + 1}. "${v.title || v.videoId}" — CTR ${(v.ctr * 100).toFixed(2)}%, Views ${fmtNum(v.views)}, Impressions ${fmtNum(v.impressions)}, Duration ${v.duration ? fmtISODuration(v.duration) : 'N/A'}`
        ).join('\n');
        const botCTR = videosWithCTR.slice(-5).reverse().map((v: any, i: number) =>
            `${i + 1}. "${v.title || v.videoId}" — CTR ${(v.ctr * 100).toFixed(2)}%, Views ${fmtNum(v.views)}`
        ).join('\n');
        const avgCTR = videosWithCTR.length > 0 ? (videosWithCTR.reduce((s: number, v: any) => s + v.ctr, 0) / videosWithCTR.length * 100).toFixed(2) : '0';
        return `You are a YouTube thumbnail and CTR optimization expert. Respond in Thai.\n\n=== CHANNEL ===\n"${ch.title}" | Subs: ${Number(ch.subscriberCount).toLocaleString()} | Avg CTR: ${avgCTR}%\nChannel avg impressions CTR: ${ov.ctr ? (ov.ctr * 100).toFixed(2) : 'N/A'}%\n\n=== TOP 5 HIGH CTR VIDEOS ===\n${topCTR || 'ไม่มีข้อมูล CTR'}\n\n=== BOTTOM 5 LOW CTR VIDEOS ===\n${botCTR || 'ไม่มีข้อมูล CTR'}\n\nRespond in Thai:\n1. **🖼️ CTR Pattern ที่พบ** — วิเคราะห์จากชื่อคลิป High CTR vs Low CTR\n2. **🔥 สูตร Thumbnail ที่น่าจะได้ผล** — จากชื่อคลิป High CTR (สี, หน้าคน, ตัวเลข, emotion)\n3. **⚠️ สิ่งที่ทำให้ CTR ต่ำ** — Pattern ของ Low CTR videos\n4. **💡 หัวข้อคลิก-as-hell** — 5 รูปแบบชื่อคลิปที่ควรใช้ (template)\n5. **📈 เป้า CTR** — ช่อง ${ch.title} ควรมี CTR เป้าหมายเท่าไร และต้องทำอะไร\n\nอ้างอิงชื่อคลิปและตัวเลขจริง`;
    }

    function buildHookPrompt(title: string, script: string) {
        if (!title.trim() || !script.trim()) return '';
        const channelCtx = ch ? `Channel: "${ch.title}" | Subs: ${Number(ch.subscriberCount).toLocaleString()} | Avg Retention: ${ov?.averageViewPercentage?.toFixed(1) ?? 'N/A'}%` : 'No channel data';
        return `You are an expert YouTube hook and opening sequence analyst. Respond in Thai.\n\n=== CHANNEL CONTEXT ===\n${channelCtx}\n\n=== VIDEO TITLE ===\n${title}\n\n=== OPENING HOOK / SCRIPT (first ~60 seconds) ===\n${script}\n\nRespond in Thai:\n1. **⚡ Hook Score** (1-100) — พร้อมเหตุผลละเอียด\n2. **✅ จุดแข็งของ Hook นี้** — สิ่งที่ดึงดูดผู้ชม\n3. **❌ จุดอ่อน** — สิ่งที่อาจทำให้คนกด skip\n4. **✏️ แนะนำ Hook ใหม่** — เขียน Hook version ที่ดีกว่า ความยาวใกล้เคียง\n5. **🎯 Pattern & Formula** — สูตร Hook ที่ใช้ได้กับช่องนี้\n\nวิเคราะห์โดยใช้ framework: Curiosity Gap, Pattern Interrupt, Emotional Hook, Specific Promise`;
    }

    function buildForecastPrompt() {
        if (!ch || !analytics?.daily?.length) return '';
        const currentSubs = Number(ch.subscriberCount);
        const milestones = [1000, 5000, 10000, 50000, 100000, 500000, 1000000];
        const nextMilestone = milestones.find(m => m > currentSubs) ?? currentSubs * 2;
        const dailySubsData = analytics.daily.map((d: any) =>
            `${d.date}: +${d.subsGained || 0}/-${d.subsLost || 0} (net: ${(d.subsGained || 0) - (d.subsLost || 0)})`
        ).join('\n');
        const totalNet = analytics.daily.reduce((s: number, d: any) => s + ((d.subsGained || 0) - (d.subsLost || 0)), 0);
        const avgNetPerDay = totalNet / analytics.daily.length;
        return `You are an expert YouTube growth forecaster. Respond in Thai.\n\n=== CHANNEL ===\n"${ch.title}"\nCurrent Subscribers: ${currentSubs.toLocaleString()}\nNext Milestone: ${nextMilestone.toLocaleString()}\nGap to milestone: ${(nextMilestone - currentSubs).toLocaleString()} subs needed\n\n=== LAST ${period} DAYS SUBSCRIBER DATA ===\nTotal net subs: ${totalNet >= 0 ? '+' : ''}${totalNet}\nAvg net per day: ${avgNetPerDay.toFixed(1)}\nGained: +${analytics.daily.reduce((s: number, d: any) => s + (d.subsGained || 0), 0)}\nLost: -${analytics.daily.reduce((s: number, d: any) => s + (d.subsLost || 0), 0)}\n\n=== DAILY DETAIL (last 14 days) ===\n${analytics.daily.slice(-14).map((d: any) => `${d.date}: net ${(d.subsGained || 0) - (d.subsLost || 0) >= 0 ? '+' : ''}${(d.subsGained || 0) - (d.subsLost || 0)}`).join('\n')}\n\n=== PERFORMANCE ===\nRetention: ${ov?.averageViewPercentage?.toFixed(1) ?? 'N/A'}% | AvgViews: ${Math.round(avgViews)} per video\nEngagement: ${ov && ov.views > 0 ? ((ov.likes + ov.comments) / ov.views * 100).toFixed(2) : 0}%\n\nRespond in Thai:\n1. **📈 Growth Trajectory** — Momentum ตอนนี้เป็นแบบไหน (เร่งขึ้น/ช้าลง/คงที่)\n2. **🎯 Milestone Forecast** — ถ้า continue rate นี้ จะถึง ${nextMilestone.toLocaleString()} subs เมื่อไร\n3. **🚀 Accelerated Forecast** — ถ้าปรับกลยุทธ์ตามที่แนะนำ จะถึงได้เร็วขึ้นแค่ไหน\n4. **⚠️ Risk Factors** — อะไรที่อาจทำให้การเติบโตช้าลง\n5. **🗓️ แผน 90 วัน** — ต้องทำอะไรบ้างเพื่อ maximize subscriber growth\n\nอ้างอิงตัวเลขจริง คำนวณจากข้อมูลที่ให้`;
    }

    /* ── Run Tool ── */
    async function runTool(getPrompt: () => string, setR: (r: string) => void, setL: (b: boolean) => void) {
        const prompt = getPrompt();
        if (!prompt) return;
        if (!aiConfig?.apiKey) {
            try { await navigator.clipboard.writeText(prompt); setR('📋 Copied prompt! วางใน ChatGPT / Claude เพื่อวิเคราะห์'); }
            catch { setR(prompt); }
            return;
        }
        setL(true); setR('');
        try { setR(await callAI(prompt)); }
        catch (err: unknown) { setR(`❌ Error: ${err instanceof Error ? err.message : String(err)}`); }
        finally { setL(false); }
    }

    /* ── Render ── */
    return (
        <div className="space-y-6">

            {/* Hero */}
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#0f0f22] via-[#110e24] to-[#180f30] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.4)]">
                <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-10 left-20 h-48 w-48 rounded-full bg-violet-500/8 blur-3xl" />
                <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">AI Growth Tools</p>
                        <h1 className="mt-2 text-2xl font-black text-white">AI วิเคราะห์ช่องจากข้อมูลจริง</h1>
                        <p className="mt-2 text-sm text-white/45">
                            เลือกเครื่องมือ → กด <span className="text-purple-300">เริ่มวิเคราะห์</span> → AI อ่านข้อมูลช่องจริงแล้วให้คำแนะนำเชิงกลยุทธ์
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex rounded-xl border border-white/10 bg-white/[0.04]">
                            {PERIODS.map((p) => (
                                <button key={p.v} onClick={() => setPeriod(p.v)}
                                    className={`px-3 py-2 text-xs transition ${period === p.v ? 'bg-purple-500/20 text-purple-200 font-semibold' : 'text-white/40 hover:text-white/70'} ${p.v === 7 ? 'rounded-l-xl' : ''} ${p.v === 365 ? 'rounded-r-xl' : ''}`}
                                >{p.l}</button>
                            ))}
                        </div>
                        <button onClick={fetchData} disabled={loading} className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-white/40 transition hover:text-white disabled:opacity-40">
                            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                        </button>
                    </div>
                </div>

                {ch && (
                    <div className="relative mt-5 flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                        {ch.thumbnail && <img src={ch.thumbnail} alt="" className="h-10 w-10 rounded-full ring-2 ring-purple-500/20" />}
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-white">{ch.title}</p>
                            <p className="text-xs text-white/35">{ch.customUrl} · สร้าง {ch.publishedAt?.slice(0, 10)}</p>
                        </div>
                        <div className="flex gap-5">
                            {[{ l: 'Subs', v: fmtNum(Number(ch.subscriberCount)), c: 'text-red-200' }, { l: 'Views', v: fmtNum(Number(ch.viewCount)), c: 'text-emerald-200' }, { l: 'Videos', v: ch.videoCount, c: 'text-blue-200' }].map(s => (
                                <div key={s.l} className="text-center">
                                    <p className={`text-base font-black ${s.c}`}>{s.v}</p>
                                    <p className="text-[10px] text-white/30">{s.l}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                {!isConnected && !loading && (
                    <div className="relative mt-4 rounded-2xl border border-dashed border-white/10 p-4 text-center">
                        <Youtube size={20} className="mx-auto text-red-400" />
                        <p className="mt-2 text-sm text-white/40">ยังไม่ได้เชื่อมต่อ YouTube —&nbsp;<Link href="/youtube" className="text-purple-300 underline underline-offset-2">ไปที่ Overview</Link></p>
                    </div>
                )}
            </div>

            {/* ── Row 1: 3 Core Tools ── */}
            <div>
                <p className="mb-3 text-[11px] uppercase tracking-widest text-white/25">Core Analysis</p>
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

                    <ToolCard icon={Activity} iconColor="text-emerald-300" borderColor="border-emerald-500/30" bgColor="bg-emerald-500/10"
                        title="Channel Health Advisor" subtitle="AI ให้คะแนนสุขภาพช่อง 1-100 จากข้อมูลจริง วิเคราะห์จุดแข็ง/อ่อน + Risk Alerts"
                        badge="แนะนำ" canRun={!!hasData} loading={healthL} result={healthR} onClear={() => setHealthR('')}
                        onRun={() => runTool(buildHealthPrompt, setHealthR, setHealthL)}
                    >
                        <CheckList color="text-emerald-400" items={['Health Score 1-100', 'จุดแข็ง 3-5 ข้อ (ตัวเลขจริง)', 'จุดอ่อน + วิธีแก้', 'กลยุทธ์ 5 ข้อทำได้ทันที', 'Pattern คลิปที่ Perform ดี', 'Risk Alerts']} />
                    </ToolCard>

                    <ToolCard icon={Target} iconColor="text-violet-300" borderColor="border-violet-500/30" bgColor="bg-violet-500/10"
                        title="Content Gap & Double-Down" subtitle="AI เปรียบ Top 5 vs Bottom 5 หาว่าควรทำเนื้อหาแบบไหน + แผน 5 คลิปถัดไป"
                        canRun={!!hasData && (analytics?.videos?.length ?? 0) >= 5} loading={gapL} result={gapR} onClear={() => setGapR('')}
                        onRun={() => runTool(buildGapPrompt, setGapR, setGapL)}
                    >
                        <CheckList color="text-violet-400" items={['Double-Down Pattern จาก Top 5', 'Avoid Pattern จาก Bottom 5', 'Content Gap ไอเดียใหม่ 3-5 ข้อ', 'แผน 5 คลิปถัดไป + เหตุผล', 'Naming Strategy สูตรตั้งชื่อ']} />
                    </ToolCard>

                    <ToolCard icon={TrendingUp} iconColor="text-amber-300" borderColor="border-amber-500/30" bgColor="bg-amber-500/10"
                        title="Traffic Source Optimizer" subtitle="AI วิเคราะห์แหล่งที่มา views ทั้งหมด แนะนำวิธีเพิ่ม Browse, SEO, External"
                        canRun={!!hasData && (analytics?.trafficSources?.length ?? 0) > 0} loading={trafficL} result={trafficR} onClear={() => setTrafficR('')}
                        onRun={() => runTool(buildTrafficPrompt, setTrafficR, setTrafficL)}
                    >
                        <CheckList color="text-amber-400" items={['Traffic Health Assessment', 'จุดแข็ง/จุดอ่อนแต่ละแหล่ง', 'SEO Strategy', 'Browse & Suggested Optimization', '3 Quick Wins ทำได้ทันที']} />
                    </ToolCard>
                </div>
            </div>

            {/* ── Row 2: 4 Advanced Tools ── */}
            <div>
                <p className="mb-3 text-[11px] uppercase tracking-widest text-white/25">Advanced Tools</p>
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-4">

                    {/* Optimal Upload Time */}
                    <ToolCard icon={Clock} iconColor="text-sky-300" borderColor="border-sky-500/30" bgColor="bg-sky-500/10"
                        title="Optimal Upload Time" subtitle="AI วิเคราะห์ Daily Views ตามวันในสัปดาห์ แนะนำวัน/เวลาที่ดีที่สุด"
                        canRun={!!hasData && (analytics?.daily?.length ?? 0) >= 7} loading={uploadL} result={uploadR} onClear={() => setUploadR('')}
                        onRun={() => runTool(buildUploadTimePrompt, setUploadR, setUploadL)}
                    >
                        <CheckList color="text-sky-400" items={['Top 3 วันที่ดีที่สุด', 'วันที่ควรหลีกเลี่ยง', 'ช่วงเวลาแนะนำ', 'Pattern รายสัปดาห์', 'ตารางอัปโหลด 1 เดือน']} />
                    </ToolCard>

                    {/* Thumbnail CTR Analyzer */}
                    <ToolCard icon={Wand2} iconColor="text-pink-300" borderColor="border-pink-500/30" bgColor="bg-pink-500/10"
                        title="Thumbnail CTR Analyzer" subtitle="AI อ่าน CTR แต่ละคลิป หา pattern Thumbnail ที่ดี แนะนำสูตร"
                        canRun={!!hasData && (analytics?.videos?.length ?? 0) > 0} loading={ctrL} result={ctrR} onClear={() => setCtrR('')}
                        onRun={() => runTool(buildCTRPrompt, setCtrR, setCtrL)}
                    >
                        <CheckList color="text-pink-400" items={['Pattern High CTR vs Low CTR', 'สูตร Thumbnail ที่ได้ผล', 'สิ่งที่ทำให้ CTR ต่ำ', '5 Template ชื่อคลิก-as-hell', 'เป้า CTR สำหรับช่องนี้']} />
                    </ToolCard>

                    {/* Hook Strength Scorer */}
                    <ToolCard icon={Zap} iconColor="text-orange-300" borderColor="border-orange-500/30" bgColor="bg-orange-500/10"
                        title="Hook Strength Scorer" subtitle="ป้อนชื่อคลิป + Script 60 วินาทีแรก AI ให้คะแนน Hook + แนะนำวิธีปรับปรุง"
                        canRun={hookTitle.trim().length > 0 && hookScript.trim().length > 0} loading={hookL} result={hookR} onClear={() => setHookR('')}
                        onRun={() => runTool(() => buildHookPrompt(hookTitle, hookScript), setHookR, setHookL)}
                        runLabel="วิเคราะห์ Hook"
                        notReadyLabel="กรอก Title และ Script ก่อน"
                    >
                        <div className="space-y-2">
                            <input
                                value={hookTitle}
                                onChange={(e) => setHookTitle(e.target.value)}
                                placeholder="ชื่อคลิป (Title)..."
                                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white placeholder-white/25 outline-none transition focus:border-orange-500/40 focus:bg-white/[0.06]"
                            />
                            <textarea
                                value={hookScript}
                                onChange={(e) => setHookScript(e.target.value)}
                                placeholder="Script 60 วินาทีแรก หรือ Hook ที่จะใช้..."
                                rows={4}
                                className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white placeholder-white/25 outline-none transition focus:border-orange-500/40 focus:bg-white/[0.06]"
                            />
                            <p className="text-[10px] text-white/25">* ไม่ต้องเชื่อมต่อ YouTube ก็ใช้ได้</p>
                        </div>
                    </ToolCard>

                    {/* Subscriber Growth Forecast */}
                    <ToolCard icon={Users} iconColor="text-teal-300" borderColor="border-teal-500/30" bgColor="bg-teal-500/10"
                        title="Subscriber Growth Forecast" subtitle="AI อ่าน Subs Gained/Lost รายวัน วิเคราะห์ trajectory + forecast milestone"
                        canRun={!!hasData && (analytics?.daily?.length ?? 0) >= 7} loading={forecastL} result={forecastR} onClear={() => setForecastR('')}
                        onRun={() => runTool(buildForecastPrompt, setForecastR, setForecastL)}
                    >
                        <CheckList color="text-teal-400" items={['Growth Trajectory ตอนนี้', 'Forecast ถึง Milestone ถัดไป', 'Accelerated Forecast', 'Risk Factors', 'แผน 90 วัน maximize growth']} />
                    </ToolCard>
                </div>
            </div>
        </div>
    );
}
