'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
    Activity, ArrowLeft, CheckCircle2, ChevronDown, ChevronUp,
    ClipboardCopy, Clock, Loader2, RefreshCw, Sparkles, CalendarDays,
    Target, TrendingUp, Users, Wand2, X, Youtube, Zap,
} from 'lucide-react';
import { callAI, getActiveTextAIConfig } from '@/lib/api';
import { getCurrentUserId } from '@/lib/user-scoped-storage';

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
function timeAgo(ts: number) {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'เมื่อสักครู่';
    if (mins < 60) return `${mins} นาทีที่แล้ว`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} ชั่วโมงที่แล้ว`;
    const days = Math.floor(hrs / 24);
    return `${days} วันที่แล้ว`;
}

/* ── localStorage persistence ── */
function getStorageKey() {
    const uid = getCurrentUserId() || 'anon';
    return `yt-ai-tools-cache-${uid}`;
}
interface CachedResult { text: string; timestamp: number; period: number; }
interface CacheStore { [toolKey: string]: CachedResult; }
function loadCache(): CacheStore {
    if (typeof window === 'undefined') return {};
    try { return JSON.parse(localStorage.getItem(getStorageKey()) || '{}'); } catch { return {}; }
}
function saveToCache(key: string, text: string, period: number) {
    const cache = loadCache();
    cache[key] = { text, timestamp: Date.now(), period };
    localStorage.setItem(getStorageKey(), JSON.stringify(cache));
}
function clearFromCache(key: string) {
    const cache = loadCache();
    delete cache[key];
    localStorage.setItem(getStorageKey(), JSON.stringify(cache));
}

/* ── Tool definitions ── */
type ToolId = 'health' | 'gap' | 'traffic' | 'sprint' | 'upload' | 'ctr' | 'hook' | 'forecast';
interface ToolDef {
    id: ToolId; title: string; subtitle: string; badge?: string;
    icon: React.ElementType; iconColor: string; borderColor: string; bgColor: string;
    checkItems: string[]; checkColor: string; category: 'core' | 'advanced';
}
const TOOLS: ToolDef[] = [
    { id: 'health', title: 'Channel Health Advisor', subtitle: 'ให้คะแนนสุขภาพช่อง 1-100 + จุดแข็ง/อ่อน + Risk Alerts', badge: 'แนะนำ', icon: Activity, iconColor: 'text-emerald-300', borderColor: 'border-emerald-500/30', bgColor: 'bg-emerald-500/10', checkColor: 'text-emerald-400', category: 'core', checkItems: ['Health Score 1-100', 'จุดแข็ง 3-5 ข้อ', 'จุดอ่อน + วิธีแก้', 'กลยุทธ์ 5 ข้อ', 'Pattern คลิปที่ Perform ดี', 'Risk Alerts'] },
    { id: 'gap', title: 'Content Gap & Double-Down', subtitle: 'เปรียบ Top 5 vs Bottom 5 + แผน 5 คลิปถัดไป', icon: Target, iconColor: 'text-violet-300', borderColor: 'border-violet-500/30', bgColor: 'bg-violet-500/10', checkColor: 'text-violet-400', category: 'core', checkItems: ['Double-Down Pattern', 'Avoid Pattern', 'Content Gap 3-5 ไอเดีย', 'แผน 5 คลิปถัดไป', 'Naming Strategy'] },
    { id: 'traffic', title: 'Traffic Source Optimizer', subtitle: 'วิเคราะห์แหล่งที่มา views + แนะนำ SEO/Browse/External', icon: TrendingUp, iconColor: 'text-amber-300', borderColor: 'border-amber-500/30', bgColor: 'bg-amber-500/10', checkColor: 'text-amber-400', category: 'core', checkItems: ['Traffic Health Assessment', 'จุดแข็ง/จุดอ่อน', 'SEO Strategy', 'Browse Optimization', '3 Quick Wins'] },
    { id: 'sprint', title: '7-Day Content Sprint', subtitle: 'ตารางแพลนทำคลิป 7 วัน 7 เรื่อง จาก Data อุดรอยรั่ว+ขยี้จุดแข็ง', badge: 'ใหม่', icon: CalendarDays, iconColor: 'text-fuchsia-300', borderColor: 'border-fuchsia-500/30', bgColor: 'bg-fuchsia-500/10', checkColor: 'text-fuchsia-400', category: 'core', checkItems: ['Weekly Core Strategy', 'ตาราง 7 คลิป 7 วัน', 'Double-Down Ideas', 'Search/SEO Targets', 'The 1% Ultimatum'] },
    { id: 'upload', title: 'Optimal Upload Time', subtitle: 'วิเคราะห์ Daily Views ตามวัน แนะนำเวลาที่ดีที่สุด', icon: Clock, iconColor: 'text-sky-300', borderColor: 'border-sky-500/30', bgColor: 'bg-sky-500/10', checkColor: 'text-sky-400', category: 'advanced', checkItems: ['Top 3 วันที่ดีที่สุด', 'วันที่ควรหลีกเลี่ยง', 'ช่วงเวลาแนะนำ', 'ตารางอัปโหลด 1 เดือน'] },
    { id: 'ctr', title: 'Thumbnail CTR Analyzer', subtitle: 'หา pattern Thumbnail ที่ดี แนะนำสูตรชื่อคลิป', icon: Wand2, iconColor: 'text-pink-300', borderColor: 'border-pink-500/30', bgColor: 'bg-pink-500/10', checkColor: 'text-pink-400', category: 'advanced', checkItems: ['CTR Pattern', 'สูตร Thumbnail', '5 Template ชื่อคลิป', 'เป้า CTR'] },
    { id: 'hook', title: 'Hook Strength Scorer', subtitle: 'ป้อนชื่อ + Script 60 วิแรก ให้คะแนน Hook', icon: Zap, iconColor: 'text-orange-300', borderColor: 'border-orange-500/30', bgColor: 'bg-orange-500/10', checkColor: 'text-orange-400', category: 'advanced', checkItems: ['Hook Score 1-100', 'จุดแข็ง/อ่อน', 'Hook version ใหม่', 'Pattern & Formula'] },
    { id: 'forecast', title: 'Subscriber Growth Forecast', subtitle: 'วิเคราะห์ trajectory + forecast milestone ถัดไป', icon: Users, iconColor: 'text-teal-300', borderColor: 'border-teal-500/30', bgColor: 'bg-teal-500/10', checkColor: 'text-teal-400', category: 'advanced', checkItems: ['Growth Trajectory', 'Milestone Forecast', 'Risk Factors', 'แผน 90 วัน'] },
];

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

    /* Active reading panel */
    const [activeToolId, setActiveToolId] = useState<ToolId | null>(null);
    const [runningTool, setRunningTool] = useState<ToolId | null>(null);

    /* Cached results: toolId -> { text, timestamp, period } */
    const [results, setResults] = useState<CacheStore>({});

    /* Hook inputs */
    const [hookTitle, setHookTitle] = useState('');
    const [hookScript, setHookScript] = useState('');

    const aiConfig = useMemo(() => { try { return getActiveTextAIConfig(); } catch { return null; } }, []);

    // Load cached results from localStorage on mount
    useEffect(() => { setResults(loadCache()); }, []);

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

    /* ── Save result helper ── */
    function setToolResult(toolId: ToolId, text: string) {
        setResults(prev => ({ ...prev, [toolId]: { text, timestamp: Date.now(), period } }));
        saveToCache(toolId, text, period);
    }
    function clearToolResult(toolId: ToolId) {
        setResults(prev => { const n = { ...prev }; delete n[toolId]; return n; });
        clearFromCache(toolId);
    }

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

    function buildSprintPrompt() {
        if (!ch || !ov || !analytics?.videos?.length) return '';
        const sorted = [...analytics.videos].sort((a: any, b: any) => b.views - a.views);
        const top3 = sorted.slice(0, 3).map((v: any, i: number) => `${i + 1}. "${v.title || v.videoId}" — ${fmtNum(v.views)} views`).join('\n');
        const bot3 = sorted.slice(-3).reverse().map((v: any, i: number) => `${i + 1}. "${v.title || v.videoId}" — ${fmtNum(v.views)} views`).join('\n');
        
        const totalTraffic = analytics.trafficSources?.reduce((s: number, t: any) => s + t.views, 0) || 1;
        const topTraffic = analytics.trafficSources?.slice(0, 3).map((t: any) => `- ${trafficLabel(t.source)}: ${(t.views / totalTraffic * 100).toFixed(1)}%`).join('\n') || '';

        return `[Role: 7-Day Sprint Master (ผู้บัญชาการวางกลยุทธ์ช่อง 7 วัน)]
คุณคือ นักยุทธศาสตร์ YouTube ระดับ Top 1% ที่เก่งด้านการเอา "ข้อมูลดิบ (Data)" มาแปลงเป็น "แผนลงมือทำ (Execution Plan)" สำหรับช่องอายุน้อยที่ใช้กลยุทธ์ลงคลิปแบบ "วันละ 1 คลิป (Daily Upload)" 
พันธกิจของคุณคือ: จัดตารางไอเดียเนื้อหา 7 วันข้างหน้า ให้กลมกล่อมและกระแทก Algorithm อย่างแม่นยำ

=== CHANNEL DATA ===
"${ch.title}" | Subs: ${Number(ch.subscriberCount).toLocaleString()} | Last ${period} days
Avg Views/video: ${Math.round(avgViews)} | Retention: ${ov.averageViewPercentage.toFixed(1)}%

=== WINNING TOPICS (จุดแข็ง) ===
${top3}

=== LOSING TOPICS (จุดบอด) ===
${bot3}

=== TOP TRAFFIC SOURCES ===
${topTraffic}

[Task & Output Format]
จงประมวลผลข้อมูลที่ได้รับทั้งหมด และสังเคราะห์ **"แผนทำคลิป 7 วัน (7-Day Sprint Plan)"** ตามโครงสร้างด้านล่างนี้อย่างเคร่งครัด อธิบายออกมาเป็นภาษาไทย:

1. [Weekly Core Strategy - กลยุทธ์เจาะไข่แดงสัปดาห์นี้]
สรุปเฉียบขาด 2-3 บรรทัด จาก Data ล่าสุด: สัปดาห์นี้ช่องต้อง "เน้นขยี้จุดแข็งเรื่องอะไร" และ "รีบอุดรอยรั่วเรื่องไหน" เพื่อรักษาโมเมนตัมของอัลกอริทึม

2. [The 7-Day Sprint Blueprint - ตาราง 7 คลิป 7 วัน]
ออกแบบไอเดียทำคลิปตั้งแต่วันที่ 1 - 7 โดยต้องเรียงสลับหมวดหมู่เป้าหมาย (Objective) ให้สมดุลกัน เพื่อไม่ให้ช่องตัน:
- [A] สายขยี้ (Double-Down): ต่อยอดหัวข้อที่ปังจากวีคที่แล้ว หรือทำภาค 2
- [B] สายดักจับ (SEO/Search): เจาะ Keyword หรือช่องว่างเนื้อหาที่คนกำลังค้นหาเข้าช่อง
- [C] สายแหกคอก (Experimental): ไอเดียดาร์กๆ เรื่องจิตวิทยาความเชื่อ เพื่อเจาะระบบ Browse Features หน้าแรก

รูปแบบข้อความที่จะแสดงในตารางทั้ง 7 วัน:
---
**วันที่ [X]: [ระบุ Objective เช่น สายขยี้ (Double-Down) / สายดักจับ (SEO)]**
- **หัวข้อ (Title):** [คิดชื่อคลิปมาให้เลย พร้อมนำไปทำปกหรือค้นหาต่อ]
- **Core Idea (แก่นเรื่อง):** [เสนอแก่นของคลิป 1 บรรทัดที่เข้ากับ DNA ช่อง]
- **Hook Angle (มุมดึงดูด):** [อธิบายมุมมองจิตวิทยาที่จะเอามาเล่า เช่น เปิดโปง, เตือนภัย, สะกิดแผลความเชื่อ]
- **Why this works? (ทำไมถึงเวิร์ก):** [อธิบายสั้นๆ ว่าอ้างอิงจาก Data ช่องส่วนไหน เช่น อ้างอิงจากยอด Search หรืออิงจาก Losing Topic ที่แป้ก]
---

3. [The 1% Ultimatum - กฎเหล็กห้ามแหกประจำสัปดาห์]
สรุป "สิ่งที่ห้ามทำเด็ดขาด" 1 ข้อใน 7 วันนี้ (คำนวณจากข้อผิดพลาดในข้อมูลจุดบอด Losing Topics หรือ Traffic ของสัปดาห์ก่อน) ถ้านำไปทำ พังแน่นอน!`;
    }

    function buildUploadTimePrompt() {
        if (!ch || !analytics?.daily?.length) return '';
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
        const totalNet = analytics.daily.reduce((s: number, d: any) => s + ((d.subsGained || 0) - (d.subsLost || 0)), 0);
        const avgNetPerDay = totalNet / analytics.daily.length;
        return `You are an expert YouTube growth forecaster. Respond in Thai.\n\n=== CHANNEL ===\n"${ch.title}"\nCurrent Subscribers: ${currentSubs.toLocaleString()}\nNext Milestone: ${nextMilestone.toLocaleString()}\nGap to milestone: ${(nextMilestone - currentSubs).toLocaleString()} subs needed\n\n=== LAST ${period} DAYS SUBSCRIBER DATA ===\nTotal net subs: ${totalNet >= 0 ? '+' : ''}${totalNet}\nAvg net per day: ${avgNetPerDay.toFixed(1)}\nGained: +${analytics.daily.reduce((s: number, d: any) => s + (d.subsGained || 0), 0)}\nLost: -${analytics.daily.reduce((s: number, d: any) => s + (d.subsLost || 0), 0)}\n\n=== DAILY DETAIL (last 14 days) ===\n${analytics.daily.slice(-14).map((d: any) => `${d.date}: net ${(d.subsGained || 0) - (d.subsLost || 0) >= 0 ? '+' : ''}${(d.subsGained || 0) - (d.subsLost || 0)}`).join('\n')}\n\n=== PERFORMANCE ===\nRetention: ${ov?.averageViewPercentage?.toFixed(1) ?? 'N/A'}% | AvgViews: ${Math.round(avgViews)} per video\nEngagement: ${ov && ov.views > 0 ? ((ov.likes + ov.comments) / ov.views * 100).toFixed(2) : 0}%\n\nRespond in Thai:\n1. **📈 Growth Trajectory** — Momentum ตอนนี้เป็นแบบไหน (เร่งขึ้น/ช้าลง/คงที่)\n2. **🎯 Milestone Forecast** — ถ้า continue rate นี้ จะถึง ${nextMilestone.toLocaleString()} subs เมื่อไร\n3. **🚀 Accelerated Forecast** — ถ้าปรับกลยุทธ์ตามที่แนะนำ จะถึงได้เร็วขึ้นแค่ไหน\n4. **⚠️ Risk Factors** — อะไรที่อาจทำให้การเติบโตช้าลง\n5. **🗓️ แผน 90 วัน** — ต้องทำอะไรบ้างเพื่อ maximize subscriber growth\n\nอ้างอิงตัวเลขจริง คำนวณจากข้อมูลที่ให้`;
    }

    /* ── Prompt getter by tool id ── */
    function getPromptForTool(toolId: ToolId): string {
        switch (toolId) {
            case 'health': return buildHealthPrompt();
            case 'gap': return buildGapPrompt();
            case 'traffic': return buildTrafficPrompt();
            case 'sprint': return buildSprintPrompt();
            case 'upload': return buildUploadTimePrompt();
            case 'ctr': return buildCTRPrompt();
            case 'hook': return buildHookPrompt(hookTitle, hookScript);
            case 'forecast': return buildForecastPrompt();
            default: return '';
        }
    }

    /* ── Can run check ── */
    function canRunTool(toolId: ToolId): boolean {
        switch (toolId) {
            case 'health': return !!hasData;
            case 'gap': return !!hasData && (analytics?.videos?.length ?? 0) >= 5;
            case 'traffic': return !!hasData && (analytics?.trafficSources?.length ?? 0) > 0;
            case 'sprint': return !!hasData && (analytics?.videos?.length ?? 0) >= 3;
            case 'upload': return !!hasData && (analytics?.daily?.length ?? 0) >= 7;
            case 'ctr': return !!hasData && (analytics?.videos?.length ?? 0) > 0;
            case 'hook': return hookTitle.trim().length > 0 && hookScript.trim().length > 0;
            case 'forecast': return !!hasData && (analytics?.daily?.length ?? 0) >= 7;
            default: return false;
        }
    }

    /* ── Run Tool ── */
    async function runTool(toolId: ToolId) {
        const prompt = getPromptForTool(toolId);
        if (!prompt) return;
        if (!aiConfig?.apiKey) {
            try { await navigator.clipboard.writeText(prompt); setToolResult(toolId, '📋 Copied prompt! วางใน ChatGPT / Claude เพื่อวิเคราะห์'); }
            catch { setToolResult(toolId, prompt); }
            return;
        }
        setRunningTool(toolId);
        try {
            const result = await callAI(prompt);
            setToolResult(toolId, result);
        } catch (err: unknown) {
            setToolResult(toolId, `❌ Error: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
            setRunningTool(null);
        }
    }

    /* ── Copy result ── */
    const [copied, setCopied] = useState(false);
    async function copyResult(text: string) {
        await navigator.clipboard.writeText(text).catch(() => {});
        setCopied(true); setTimeout(() => setCopied(false), 2000);
    }

    const activeTool = TOOLS.find(t => t.id === activeToolId);
    const activeResult = activeToolId ? results[activeToolId] : null;
    const coreTools = TOOLS.filter(t => t.category === 'core');
    const advancedTools = TOOLS.filter(t => t.category === 'advanced');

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
                            เลือกเครื่องมือ → กด <span className="text-purple-300">วิเคราะห์</span> → ผลจะถูกบันทึกไว้ เปิดอ่านได้ทุกเมื่อ
                        </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-1.5 mr-12">
                            <Sparkles size={13} className="text-purple-400" />
                            <p className="text-xs font-semibold text-purple-200">เลือกช่วงเวลาที่ต้องการวิเคราะห์</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="flex rounded-xl border border-white/10 bg-white/[0.04]">
                                {PERIODS.map((p) => (
                                    <button key={p.v} onClick={() => setPeriod(p.v)}
                                        className={`px-3 py-2 text-xs transition ${period === p.v ? 'bg-purple-500/20 text-purple-200 font-semibold shadow-[0_0_15px_rgba(168,85,247,0.15)] ring-1 ring-purple-500/50 z-10' : 'text-white/40 hover:text-white/70'} ${p.v === 7 ? 'rounded-l-xl' : ''} ${p.v === 365 ? 'rounded-r-xl' : ''}`}
                                    >{p.l}</button>
                                ))}
                            </div>
                            <button onClick={fetchData} disabled={loading} className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-white/40 transition hover:text-white disabled:opacity-40">
                                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                            </button>
                        </div>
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

            {/* ═══ Reading Panel (full-width, shows when a tool is selected) ═══ */}
            {activeTool && (
                <div className={`rounded-3xl border ${activeTool.borderColor} bg-[#0d0d1a] shadow-2xl`}>
                    {/* Panel Header */}
                    <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setActiveToolId(null)} className="rounded-xl p-2 text-white/40 transition hover:bg-white/[0.06] hover:text-white">
                                <ArrowLeft size={16} />
                            </button>
                            <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${activeTool.bgColor}`}>
                                <activeTool.icon size={16} className={activeTool.iconColor} />
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-white">{activeTool.title}</h2>
                                {activeResult && (
                                    <p className="text-[11px] text-white/35">
                                        วิเคราะห์{timeAgo(activeResult.timestamp)} · ข้อมูล {activeResult.period} วัน
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            {activeResult && (
                                <>
                                    <button onClick={() => copyResult(activeResult.text)}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white/50 transition hover:bg-white/[0.08] hover:text-white"
                                    >
                                        {copied ? <><CheckCircle2 size={13} className="text-emerald-400" /> Copied!</> : <><ClipboardCopy size={13} /> Copy</>}
                                    </button>
                                    <button onClick={() => { clearToolResult(activeTool.id); }}
                                        className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white/30 transition hover:border-red-500/20 hover:bg-red-500/5 hover:text-red-300"
                                    >
                                        ล้างผล
                                    </button>
                                </>
                            )}
                            <button onClick={() => { runTool(activeTool.id); }}
                                disabled={!canRunTool(activeTool.id) || runningTool === activeTool.id}
                                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition disabled:opacity-40 ${activeTool.borderColor} ${activeTool.bgColor} ${activeTool.iconColor} hover:brightness-125`}
                            >
                                {runningTool === activeTool.id ? <><Loader2 size={13} className="animate-spin" /> วิเคราะห์อยู่...</>
                                    : activeResult ? <><RefreshCw size={13} /> วิเคราะห์ใหม่</>
                                        : <><Sparkles size={13} /> {aiConfig?.apiKey ? 'เริ่มวิเคราะห์' : 'Copy Prompt'}</>}
                            </button>
                            <button onClick={() => setActiveToolId(null)} className="rounded-xl p-2 text-white/25 transition hover:bg-white/[0.06] hover:text-white">
                                <X size={16} />
                            </button>
                        </div>
                    </div>

                    {/* Hook inputs (only for hook tool) */}
                    {activeTool.id === 'hook' && (
                        <div className="border-b border-white/[0.06] px-6 py-4">
                            <div className="mx-auto max-w-3xl space-y-3">
                                <input
                                    value={hookTitle}
                                    onChange={(e) => setHookTitle(e.target.value)}
                                    placeholder="ชื่อคลิป (Title)..."
                                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/25 outline-none transition focus:border-orange-500/40 focus:bg-white/[0.06]"
                                />
                                <textarea
                                    value={hookScript}
                                    onChange={(e) => setHookScript(e.target.value)}
                                    placeholder="Script 60 วินาทีแรก หรือ Hook ที่จะใช้..."
                                    rows={5}
                                    className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/25 outline-none transition focus:border-orange-500/40 focus:bg-white/[0.06]"
                                />
                            </div>
                        </div>
                    )}

                    {/* Panel Body */}
                    <div className="px-6 py-6">
                        {runningTool === activeTool.id ? (
                            <div className="flex flex-col items-center justify-center py-16">
                                <Loader2 size={32} className={`animate-spin ${activeTool.iconColor}`} />
                                <p className="mt-4 text-sm text-white/40">AI กำลังวิเคราะห์ข้อมูลช่อง...</p>
                                <p className="mt-1 text-xs text-white/25">อาจใช้เวลา 10-30 วินาที</p>
                            </div>
                        ) : activeResult ? (
                            <div className="mx-auto max-w-4xl">
                                <article className="prose prose-invert max-w-none">
                                    <pre className="whitespace-pre-wrap rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 text-[14px] font-[inherit] leading-8 text-white/80">{activeResult.text}</pre>
                                </article>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-12">
                                <div className={`flex h-16 w-16 items-center justify-center rounded-3xl ${activeTool.bgColor}`}>
                                    <activeTool.icon size={28} className={activeTool.iconColor} />
                                </div>
                                <p className="mt-4 text-sm text-white/50">ยังไม่มีผลวิเคราะห์</p>
                                <p className="mt-1 text-xs text-white/30">กดปุ่ม &quot;{aiConfig?.apiKey ? 'เริ่มวิเคราะห์' : 'Copy Prompt'}&quot; ด้านบนเพื่อเริ่ม</p>
                                <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-[11px] text-white/40">
                                    <p className="mb-2 font-semibold text-white/55">จะวิเคราะห์:</p>
                                    <ul className="space-y-1">
                                        {activeTool.checkItems.map(item => (
                                            <li key={item} className="flex items-center gap-1.5"><span className={activeTool.checkColor}>✓</span>{item}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ═══ Tool Cards Grid ═══ */}
            {!activeToolId && (
                <>
                    {/* Core Analysis */}
                    <div>
                        <p className="mb-3 text-[11px] uppercase tracking-widest text-white/25">Core Analysis</p>
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
                            {coreTools.map(tool => {
                                const cached = results[tool.id];
                                const isRunning = runningTool === tool.id;
                                return (
                                    <button key={tool.id} type="button"
                                        onClick={() => setActiveToolId(tool.id)}
                                        className={`group relative flex flex-col rounded-3xl border text-left transition-all duration-200 hover:scale-[1.01] hover:shadow-2xl ${cached ? tool.borderColor : 'border-white/10'} bg-[#11111f] p-5 shadow-xl`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${tool.bgColor}`}>
                                                <tool.icon size={18} className={tool.iconColor} />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="text-sm font-bold text-white">{tool.title}</h3>
                                                    {tool.badge && <span className="rounded-full bg-purple-500/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-purple-300">{tool.badge}</span>}
                                                </div>
                                                <p className="mt-0.5 text-[11px] leading-5 text-white/40">{tool.subtitle}</p>
                                            </div>
                                        </div>

                                        {/* Status badge */}
                                        <div className="mt-4 flex items-center justify-between">
                                            {isRunning ? (
                                                <span className="inline-flex items-center gap-1.5 text-[11px] text-white/40"><Loader2 size={12} className="animate-spin" /> วิเคราะห์อยู่...</span>
                                            ) : cached ? (
                                                <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300/70">
                                                    <CheckCircle2 size={12} /> วิเคราะห์แล้ว · {timeAgo(cached.timestamp)}
                                                </span>
                                            ) : (
                                                <span className="text-[11px] text-white/25">ยังไม่ได้วิเคราะห์</span>
                                            )}
                                            <span className={`rounded-lg px-2.5 py-1 text-[10px] font-medium transition group-hover:brightness-125 ${cached ? 'bg-white/[0.06] text-white/50' : `${tool.bgColor} ${tool.iconColor}`}`}>
                                                {cached ? 'ดูผล →' : 'วิเคราะห์ →'}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Advanced Tools */}
                    <div>
                        <p className="mb-3 text-[11px] uppercase tracking-widest text-white/25">Advanced Tools</p>
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
                            {advancedTools.map(tool => {
                                const cached = results[tool.id];
                                const isRunning = runningTool === tool.id;
                                return (
                                    <button key={tool.id} type="button"
                                        onClick={() => setActiveToolId(tool.id)}
                                        className={`group relative flex flex-col rounded-3xl border text-left transition-all duration-200 hover:scale-[1.01] hover:shadow-2xl ${cached ? tool.borderColor : 'border-white/10'} bg-[#11111f] p-5 shadow-xl`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tool.bgColor}`}>
                                                <tool.icon size={16} className={tool.iconColor} />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <h3 className="text-sm font-bold text-white">{tool.title}</h3>
                                                <p className="mt-0.5 text-[11px] leading-5 text-white/40">{tool.subtitle}</p>
                                            </div>
                                        </div>

                                        <div className="mt-3 flex items-center justify-between">
                                            {isRunning ? (
                                                <span className="inline-flex items-center gap-1.5 text-[11px] text-white/40"><Loader2 size={12} className="animate-spin" /> วิเคราะห์อยู่...</span>
                                            ) : cached ? (
                                                <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300/70">
                                                    <CheckCircle2 size={12} /> {timeAgo(cached.timestamp)}
                                                </span>
                                            ) : (
                                                <span className="text-[11px] text-white/25">ยังไม่ได้วิเคราะห์</span>
                                            )}
                                            <span className={`rounded-lg px-2.5 py-1 text-[10px] font-medium transition group-hover:brightness-125 ${cached ? 'bg-white/[0.06] text-white/50' : `${tool.bgColor} ${tool.iconColor}`}`}>
                                                {cached ? 'ดูผล →' : 'วิเคราะห์ →'}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
