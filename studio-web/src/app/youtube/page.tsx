'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, BarChart3, Bot, CalendarDays, Compass, Eye, Lightbulb, Plus, Target, TrendingUp, Tv } from 'lucide-react';
import { useUserWorkspaces } from '@/lib/useUserWorkspaces';
import { useYoutubeStrategyStore } from '@/lib/youtube-strategy-store';
import { useYoutubePlannerStore, CONTENT_STATUSES } from '@/lib/youtube-planner-store';
import { useYoutubePerformanceStore } from '@/lib/youtube-performance-store';
import { useYoutubeAnalyzerStore } from '@/lib/youtube-analyzer-store';
import { useYoutubeUploaderStore } from '@/lib/youtube-uploader-store';
import YoutubeConnectButton from '@/components/YoutubeConnectButton';

function parseNum(v: string): number {
    const n = parseInt(v.replace(/[^0-9]/g, ''), 10);
    return isNaN(n) ? 0 : n;
}

export default function YoutubePage() {
    const { workspaces, activeWorkspace } = useUserWorkspaces();
    const { strategies } = useYoutubeStrategyStore();
    const { items: plannerItems } = useYoutubePlannerStore();
    const { entries: perfEntries } = useYoutubePerformanceStore();
    const { sessions: analyzerSessions } = useYoutubeAnalyzerStore();
    const { uploads } = useYoutubeUploaderStore();

    const wsId = activeWorkspace?.id || '';

    const myChannels = workspaces.filter((w) => w.kind === 'mine').length;
    const competitorChannels = workspaces.filter((w) => w.kind === 'competitor').length;

    const strategy = useMemo(() => strategies.find((s) => s.workspaceId === wsId) || null, [strategies, wsId]);
    const strategyFields = strategy ? [strategy.channelMission, strategy.valueProposition, strategy.targetPersona, strategy.brandVoice, strategy.differentiator].filter(Boolean).length : 0;
    const strategyPillars = strategy?.contentPillars.length || 0;
    const strategyMax = 5 + 3;
    const strategyScore = strategy ? Math.round(((strategyFields + Math.min(strategyPillars, 3)) / strategyMax) * 100) : 0;

    const wsPlannerItems = plannerItems.filter((i) => i.workspaceId === wsId);
    const pipelineCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        CONTENT_STATUSES.forEach((s) => { counts[s.value] = 0; });
        wsPlannerItems.forEach((i) => { counts[i.status] = (counts[i.status] || 0) + 1; });
        return counts;
    }, [wsPlannerItems]);

    const wsPerf = perfEntries.filter((e) => e.workspaceId === wsId);
    const totalViews = wsPerf.reduce((sum, e) => sum + parseNum(e.views), 0);
    const topVideo = useMemo(() => {
        if (wsPerf.length === 0) return null;
        return wsPerf.reduce((best, e) => parseNum(e.views) > parseNum(best.views) ? e : best, wsPerf[0]);
    }, [wsPerf]);
    const avgCtr = wsPerf.length > 0
        ? (wsPerf.reduce((sum, e) => sum + (parseFloat(e.ctr) || 0), 0) / wsPerf.length).toFixed(1)
        : '0';

    const wsAnalyzer = analyzerSessions.filter((s) => s.workspaceId === wsId);
    const uploadQueue = uploads.filter((u) => u.workspaceId === wsId && (u.status === 'draft' || u.status === 'queued')).length;

    const pipelineColors: Record<string, string> = {
        idea: 'bg-white/10 text-white/60',
        script: 'bg-blue-500/15 text-blue-200',
        filmed: 'bg-cyan-500/15 text-cyan-200',
        edited: 'bg-purple-500/15 text-purple-200',
        scheduled: 'bg-amber-500/15 text-amber-200',
        published: 'bg-emerald-500/15 text-emerald-200',
    };

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <h1 className="text-3xl font-black text-white">YouTube Intelligence Hub</h1>
                        <p className="mt-2 max-w-3xl text-sm leading-6 text-white/55">
                            Dashboard ภาพรวมของช่อง {activeWorkspace?.name || '—'} — pipeline, performance, strategy และ quick actions
                        </p>
                        <div className="mt-3">
                            <YoutubeConnectButton />
                        </div>
                    </div>
                    <div className="grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                            <p className="text-[11px] uppercase tracking-widest text-white/30">My Channels</p>
                            <p className="mt-2 text-2xl font-black text-white">{myChannels}</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                            <p className="text-[11px] uppercase tracking-widest text-white/30">Competitors</p>
                            <p className="mt-2 text-2xl font-black text-white">{competitorChannels}</p>
                        </div>
                        <div className="rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.04] p-4">
                            <p className="text-[11px] uppercase tracking-widest text-emerald-200/40">Total Views</p>
                            <p className="mt-2 text-2xl font-black text-emerald-200">{totalViews.toLocaleString()}</p>
                        </div>
                        <div className="rounded-2xl border border-blue-500/15 bg-blue-500/[0.04] p-4">
                            <p className="text-[11px] uppercase tracking-widest text-blue-200/40">Avg CTR</p>
                            <p className="mt-2 text-2xl font-black text-blue-200">{avgCtr}%</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <div className="mb-4 flex items-center gap-2">
                        <CalendarDays size={16} className="text-cyan-300" />
                        <h2 className="text-sm font-bold text-white">Content Pipeline</h2>
                        <span className="ml-auto text-xs text-white/30">{wsPlannerItems.length} items</span>
                    </div>
                    {wsPlannerItems.length === 0 ? (
                        <p className="text-xs text-white/35">ยังไม่มี content ใน Planner — <Link href="/youtube/planner" className="text-cyan-200 underline underline-offset-2">เพิ่มเลย</Link></p>
                    ) : (
                        <div className="space-y-2">
                            {CONTENT_STATUSES.map((s) => (
                                <div key={s.value} className="flex items-center gap-3">
                                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase ${pipelineColors[s.value] || 'bg-white/10 text-white/50'}`}>{s.label}</span>
                                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                                        <div className="h-full rounded-full bg-gradient-to-r from-cyan-500/40 to-cyan-500/20 transition-all" style={{ width: `${wsPlannerItems.length > 0 ? (pipelineCounts[s.value] / wsPlannerItems.length) * 100 : 0}%` }} />
                                    </div>
                                    <span className="w-6 text-right text-xs font-bold text-white/60">{pipelineCounts[s.value]}</span>
                                </div>
                            ))}
                        </div>
                    )}
                    <Link href="/youtube/planner" className="mt-4 inline-flex items-center gap-1 text-xs text-cyan-200 hover:underline">Planner <ArrowRight size={12} /></Link>
                </div>

                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <div className="mb-4 flex items-center gap-2">
                        <TrendingUp size={16} className="text-emerald-300" />
                        <h2 className="text-sm font-bold text-white">Performance Highlights</h2>
                        <span className="ml-auto text-xs text-white/30">{wsPerf.length} videos</span>
                    </div>
                    {wsPerf.length === 0 ? (
                        <p className="text-xs text-white/35">ยังไม่มี video log — <Link href="/youtube/performance" className="text-emerald-200 underline underline-offset-2">บันทึกคลิปแรก</Link></p>
                    ) : (
                        <div className="space-y-3">
                            {topVideo && (
                                <div className="rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.04] p-3">
                                    <p className="text-[10px] uppercase tracking-widest text-emerald-200/50">Top Video</p>
                                    <p className="mt-1 truncate text-sm font-semibold text-white">{topVideo.title}</p>
                                    <div className="mt-2 flex items-center gap-3">
                                        <span className="inline-flex items-center gap-1 text-xs text-emerald-200"><Eye size={11} />{topVideo.views} views</span>
                                        {topVideo.ctr && <span className="text-xs text-blue-200">{topVideo.ctr}% CTR</span>}
                                    </div>
                                </div>
                            )}
                            <div className="grid grid-cols-3 gap-2">
                                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-center">
                                    <p className="text-[10px] text-white/30">Videos</p>
                                    <p className="mt-1 text-lg font-black text-white">{wsPerf.length}</p>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-center">
                                    <p className="text-[10px] text-white/30">Total Views</p>
                                    <p className="mt-1 text-lg font-black text-emerald-200">{totalViews.toLocaleString()}</p>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-center">
                                    <p className="text-[10px] text-white/30">Avg CTR</p>
                                    <p className="mt-1 text-lg font-black text-blue-200">{avgCtr}%</p>
                                </div>
                            </div>
                        </div>
                    )}
                    <Link href="/youtube/performance" className="mt-4 inline-flex items-center gap-1 text-xs text-emerald-200 hover:underline">Performance Log <ArrowRight size={12} /></Link>
                </div>

                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <div className="mb-4 flex items-center gap-2">
                        <Compass size={16} className="text-purple-300" />
                        <h2 className="text-sm font-bold text-white">Strategy Completion</h2>
                        <span className="ml-auto text-xs font-bold text-purple-200">{strategyScore}%</span>
                    </div>
                    {!strategy ? (
                        <p className="text-xs text-white/35">ยังไม่มี Strategy Canvas — <Link href="/youtube/strategy" className="text-purple-200 underline underline-offset-2">สร้างเลย</Link></p>
                    ) : (
                        <div className="space-y-3">
                            <div className="h-3 overflow-hidden rounded-full bg-white/[0.06]">
                                <div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 transition-all" style={{ width: `${strategyScore}%` }} />
                            </div>
                            <div className="space-y-1.5">
                                {[
                                    { label: 'Mission', done: !!strategy.channelMission },
                                    { label: 'Value Prop', done: !!strategy.valueProposition },
                                    { label: 'Persona', done: !!strategy.targetPersona },
                                    { label: 'Brand Voice', done: !!strategy.brandVoice },
                                    { label: 'Differentiator', done: !!strategy.differentiator },
                                    { label: `Pillars (${strategyPillars}/3+)`, done: strategyPillars >= 3 },
                                ].map((item) => (
                                    <div key={item.label} className="flex items-center gap-2 text-xs">
                                        <span className={`h-2 w-2 rounded-full ${item.done ? 'bg-purple-400' : 'bg-white/15'}`} />
                                        <span className={item.done ? 'text-white/70' : 'text-white/30'}>{item.label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <Link href="/youtube/strategy" className="mt-4 inline-flex items-center gap-1 text-xs text-purple-200 hover:underline">Strategy Canvas <ArrowRight size={12} /></Link>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Analyzer Sessions</p>
                    <p className="mt-2 text-2xl font-black text-amber-200">{wsAnalyzer.length}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Upload Queue</p>
                    <p className="mt-2 text-2xl font-black text-blue-200">{uploadQueue}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Ideas in Pipeline</p>
                    <p className="mt-2 text-2xl font-black text-cyan-200">{pipelineCounts['idea'] || 0}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Published</p>
                    <p className="mt-2 text-2xl font-black text-emerald-200">{pipelineCounts['published'] || 0}</p>
                </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                <div className="mb-4 flex items-center gap-2">
                    <Lightbulb size={16} className="text-amber-300" />
                    <h2 className="text-sm font-bold text-white">Quick Actions</h2>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                    <Link href="/youtube/planner" className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs text-white/70 transition hover:border-cyan-500/25 hover:bg-cyan-500/[0.04]">
                        <Plus size={14} className="text-cyan-300" /> สร้าง Idea ใหม่
                    </Link>
                    <Link href="/youtube/performance" className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs text-white/70 transition hover:border-emerald-500/25 hover:bg-emerald-500/[0.04]">
                        <Plus size={14} className="text-emerald-300" /> Log Video
                    </Link>
                    <Link href="/youtube/analyzer" className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs text-white/70 transition hover:border-amber-500/25 hover:bg-amber-500/[0.04]">
                        <Plus size={14} className="text-amber-300" /> วิเคราะห์ช่อง
                    </Link>
                    <Link href="/youtube/coach" className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs text-white/70 transition hover:border-fuchsia-500/25 hover:bg-fuchsia-500/[0.04]">
                        <Bot size={14} className="text-fuchsia-300" /> AI Coach
                    </Link>
                    <Link href="/youtube/strategy" className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs text-white/70 transition hover:border-purple-500/25 hover:bg-purple-500/[0.04]">
                        <Compass size={14} className="text-purple-300" /> Strategy Canvas
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
                <Link href="/youtube/channels" className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl transition hover:border-red-500/25 hover:bg-[#141425]">
                    <p className="text-xs uppercase tracking-widest text-red-200/70">Step 1</p>
                    <h3 className="mt-2 text-lg font-bold text-white">สร้าง Workspace</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">แยกช่องตัวเอง + คู่แข่ง</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm text-red-200">Channels <ArrowRight size={15} /></span>
                </Link>
                <Link href="/youtube/strategy" className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl transition hover:border-purple-500/25 hover:bg-[#141425]">
                    <p className="text-xs uppercase tracking-widest text-purple-200/70">Step 2</p>
                    <h3 className="mt-2 text-lg font-bold text-white">วาง Strategy</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">Mission, Pillars, Persona</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm text-purple-200">Strategy <ArrowRight size={15} /></span>
                </Link>
                <Link href="/youtube/planner" className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl transition hover:border-cyan-500/25 hover:bg-[#141425]">
                    <p className="text-xs uppercase tracking-widest text-cyan-200/70">Step 3</p>
                    <h3 className="mt-2 text-lg font-bold text-white">วางแผน Content</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">Pipeline: idea → published</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm text-cyan-200">Planner <ArrowRight size={15} /></span>
                </Link>
                <Link href="/youtube/coach" className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl transition hover:border-fuchsia-500/25 hover:bg-[#141425]">
                    <p className="text-xs uppercase tracking-widest text-fuchsia-200/70">Step 4</p>
                    <h3 className="mt-2 text-lg font-bold text-white">AI Coach</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">Title, Topic, Analysis</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm text-fuchsia-200">Coach <ArrowRight size={15} /></span>
                </Link>
            </div>
        </div>
    );
}
