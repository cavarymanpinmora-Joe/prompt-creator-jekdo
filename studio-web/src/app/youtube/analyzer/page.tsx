'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Compass, Gift, Lightbulb, Plus, Search, Target, Trash2, TrendingUp } from 'lucide-react';
import { useUserWorkspaces } from '@/lib/useUserWorkspaces';
import { useYoutubeAnalyzerStore } from '@/lib/youtube-analyzer-store';
import { useYoutubePlannerStore } from '@/lib/youtube-planner-store';

const inputClass = 'w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition focus:border-amber-400/40';
const labelClass = 'mb-1.5 block text-xs text-white/45';
const sectionTitle = 'mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest';

function formatTime(ts: number) {
    return new Date(ts).toLocaleString('th-TH');
}

export default function YoutubeAnalyzerPage() {
    const { activeWorkspace } = useUserWorkspaces();

    const { sessions, addSession, updateSession, removeSession } = useYoutubeAnalyzerStore();
    const { addItem: addPlannerItem } = useYoutubePlannerStore();
    const workspaceSessions = sessions.filter((s) => activeWorkspace && s.workspaceId === activeWorkspace.id);

    const [channelUrl, setChannelUrl] = useState('');
    const [channelName, setChannelName] = useState('');
    const [subscriberRange, setSubscriberRange] = useState('');
    const [avgViews, setAvgViews] = useState('');
    const [error, setError] = useState('');

    const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

    function handleCreate(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!activeWorkspace) { setError('กรุณาสร้าง workspace ก่อนที่หน้า Channels'); return; }
        if (!channelName.trim() && !channelUrl.trim()) { setError('กรุณาใส่ชื่อช่องหรือ URL'); return; }
        addSession({
            workspaceId: activeWorkspace.id,
            channelUrl, channelName, subscriberRange, avgViews,
        });
        setChannelUrl(''); setChannelName('');
        setSubscriberRange(''); setAvgViews('');
        setError('');
    }

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">Analyzer</p>
                <h1 className="mt-2 text-3xl font-black text-white">Competitor & Channel Analyzer</h1>
                <p className="mt-3 max-w-4xl text-sm leading-6 text-white/55">
                    วิเคราะห์ช่องตัวเอง + คู่แข่ง — บันทึก topic clusters, title/thumbnail patterns, SWOT และ <strong className="text-amber-200">"What to Steal"</strong> เพื่อเอาไปปรับใช้กับช่องคุณ
                </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Sessions</p>
                    <p className="mt-2 text-2xl font-black text-white">{workspaceSessions.length}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Target</p>
                    <p className="mt-2 truncate text-sm font-bold text-white">{activeWorkspace?.name || '—'}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Total</p>
                    <p className="mt-2 text-2xl font-black text-white">{sessions.length}</p>
                </div>
                <div className="rounded-2xl border border-amber-500/20 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-amber-200/40">Guide</p>
                    <p className="mt-2 text-xs text-amber-200/60">สร้าง session → กรอก insight ทีละ section</p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-5">
                    <Compass className="text-blue-300" size={18} />
                    <h3 className="mt-3 text-base font-bold text-white">Content Map</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">Topic clusters, formats, เนื้อหาที่ลงซ้ำแล้วเวิร์ก</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-5">
                    <Target className="text-amber-300" size={18} />
                    <h3 className="mt-3 text-base font-bold text-white">Packaging Pattern</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">Title formula, thumbnail style, hook patterns</p>
                </div>
                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-5">
                    <Gift className="text-amber-300" size={18} />
                    <h3 className="mt-3 text-base font-bold text-amber-200">What to Steal</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">สิ่งที่เอามาปรับใช้กับช่องคุณได้เลย</p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
                <div className="space-y-6">
                    <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-3 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300"><Search size={18} /></div>
                            <div>
                                <h2 className="text-lg font-bold text-white">Target Workspace</h2>
                                <p className="text-xs text-white/35">{activeWorkspace ? activeWorkspace.name : 'ยังไม่ได้เลือก'}</p>
                            </div>
                        </div>
                        {!activeWorkspace && (
                            <p className="text-sm text-white/45">สร้าง workspace ที่หน้า <Link href="/youtube/channels" className="text-amber-200 underline underline-offset-2">Channels</Link> ก่อน</p>
                        )}
                    </div>

                    <form onSubmit={handleCreate} className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300"><Plus size={18} /></div>
                            <div>
                                <h2 className="text-lg font-bold text-white">New Analysis Session</h2>
                                <p className="text-xs text-white/35">วาง URL ช่อง แล้วกรอก insight ทีละส่วนได้</p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div><label className={labelClass}>Channel Name</label><input value={channelName} onChange={(e) => setChannelName(e.target.value)} className={inputClass} placeholder="ชื่อช่อง" /></div>
                                <div><label className={labelClass}>Channel URL</label><input value={channelUrl} onChange={(e) => setChannelUrl(e.target.value)} className={inputClass} placeholder="https://youtube.com/@..." /></div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div><label className={labelClass}>Subscribers (ประมาณ)</label><input value={subscriberRange} onChange={(e) => setSubscriberRange(e.target.value)} className={inputClass} placeholder="50K-100K" /></div>
                                <div><label className={labelClass}>Avg Views</label><input value={avgViews} onChange={(e) => setAvgViews(e.target.value)} className={inputClass} placeholder="10K-30K" /></div>
                            </div>
                            {error && <p className="text-xs text-red-300">{error}</p>}
                            <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-3 text-sm font-semibold text-white transition hover:from-amber-500 hover:to-orange-500"><Plus size={16} />Create Session</button>
                        </div>
                    </form>
                </div>

                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <h2 className="mb-4 text-lg font-bold text-white">Analysis Sessions</h2>
                    {workspaceSessions.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-8 text-center">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] text-white/35"><Lightbulb size={24} /></div>
                            <h3 className="text-base font-semibold text-white/70">ยังไม่มี Session</h3>
                            <p className="mx-auto mt-2 max-w-md text-sm text-white/40">สร้าง session ใหม่จากฟอร์มด้านซ้าย แล้วกรอก insight ทีละ section</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {workspaceSessions.map((session) => {
                                const isExpanded = activeSessionId === session.id;
                                return (
                                    <div key={session.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <button type="button" onClick={() => setActiveSessionId(isExpanded ? null : session.id)} className="min-w-0 flex-1 text-left">
                                                <div className="flex items-center gap-2">
                                                    <h3 className="truncate text-sm font-semibold text-white">{session.channelName || session.channelUrl || 'Unnamed'}</h3>
                                                    {session.subscriberRange && <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/40">{session.subscriberRange} subs</span>}
                                                </div>
                                                <p className="mt-1 text-[11px] text-white/30">{formatTime(session.updatedAt)}</p>
                                                {!isExpanded && session.topicClusters && <p className="mt-2 line-clamp-1 text-xs text-white/40">{session.topicClusters}</p>}
                                                {!isExpanded && session.whatToSteal && <p className="mt-1 line-clamp-1 text-xs text-amber-200/50">🎁 {session.whatToSteal}</p>}
                                            </button>
                                            <button type="button" onClick={() => removeSession(session.id)} className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-200 transition hover:bg-red-500/20"><Trash2 size={12} /></button>
                                        </div>

                                        {isExpanded && (
                                            <div className="mt-4 space-y-5 border-t border-white/10 pt-4">
                                                {session.channelUrl && <p className="text-xs text-white/35">URL: <a href={session.channelUrl} target="_blank" rel="noopener noreferrer" className="text-amber-200 underline underline-offset-2">{session.channelUrl}</a></p>}

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div><label className={labelClass}>Subscribers</label><input value={session.subscriberRange || ''} onChange={(e) => updateSession(session.id, { subscriberRange: e.target.value })} className={inputClass} placeholder="50K-100K" /></div>
                                                    <div><label className={labelClass}>Avg Views</label><input value={session.avgViews || ''} onChange={(e) => updateSession(session.id, { avgViews: e.target.value })} className={inputClass} placeholder="10K-30K" /></div>
                                                </div>

                                                <div>
                                                    <p className={sectionTitle}><Compass size={13} className="text-blue-300" /><span className="text-blue-200/60">Content Map</span></p>
                                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                        <div><label className={labelClass}>Topic Clusters</label><textarea value={session.topicClusters} onChange={(e) => updateSession(session.id, { topicClusters: e.target.value })} rows={3} className={inputClass} placeholder="หัวข้อหลักๆ ที่ช่องทำ" /></div>
                                                        <div><label className={labelClass}>Format Breakdown</label><textarea value={session.formatBreakdown || ''} onChange={(e) => updateSession(session.id, { formatBreakdown: e.target.value })} rows={3} className={inputClass} placeholder="Long-form: 60%, Shorts: 30%, Live: 10%" /></div>
                                                    </div>
                                                </div>

                                                <div>
                                                    <p className={sectionTitle}><Target size={13} className="text-amber-300" /><span className="text-amber-200/60">Packaging Patterns</span></p>
                                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                        <div><label className={labelClass}>Title Patterns</label><textarea value={session.titlePatterns || ''} onChange={(e) => updateSession(session.id, { titlePatterns: e.target.value })} rows={3} className={inputClass} placeholder="ใช้ตัวเลข, คำถาม, ชื่อคน, controversy" /></div>
                                                        <div><label className={labelClass}>Thumbnail Patterns</label><textarea value={session.thumbnailPatterns || ''} onChange={(e) => updateSession(session.id, { thumbnailPatterns: e.target.value })} rows={3} className={inputClass} placeholder="หน้าคน close-up, text 3 คำ, สีแดง-เหลือง" /></div>
                                                    </div>
                                                    <div className="mt-4"><label className={labelClass}>General Packaging Notes</label><textarea value={session.packagingNotes} onChange={(e) => updateSession(session.id, { packagingNotes: e.target.value })} rows={2} className={inputClass} placeholder="Hook format, CTA style, opening pattern" /></div>
                                                </div>

                                                <div>
                                                    <p className={sectionTitle}><TrendingUp size={13} className="text-emerald-300" /><span className="text-emerald-200/60">Growth & Cadence</span></p>
                                                    <div><label className={labelClass}>Cadence Notes</label><input value={session.cadenceNotes} onChange={(e) => updateSession(session.id, { cadenceNotes: e.target.value })} className={inputClass} placeholder="ลง 3 คลิป/สัปดาห์, Shorts ทุกวัน" /></div>
                                                </div>

                                                <div>
                                                    <p className={sectionTitle}><span className="text-white/40">SWOT</span></p>
                                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                                        <div><label className={labelClass}>Strengths</label><textarea value={session.strengths} onChange={(e) => updateSession(session.id, { strengths: e.target.value })} rows={3} className={inputClass} placeholder="จุดแข็ง" /></div>
                                                        <div><label className={labelClass}>Weaknesses</label><textarea value={session.weaknesses} onChange={(e) => updateSession(session.id, { weaknesses: e.target.value })} rows={3} className={inputClass} placeholder="จุดอ่อน" /></div>
                                                        <div><label className={labelClass}>Opportunities</label><textarea value={session.opportunities} onChange={(e) => updateSession(session.id, { opportunities: e.target.value })} rows={3} className={inputClass} placeholder="โอกาส / content gaps" /></div>
                                                    </div>
                                                </div>

                                                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-4">
                                                    <p className={sectionTitle}><Gift size={13} className="text-amber-300" /><span className="text-amber-200">What to Steal</span></p>
                                                    <textarea value={session.whatToSteal || ''} onChange={(e) => updateSession(session.id, { whatToSteal: e.target.value })} rows={3} className={inputClass} placeholder="สิ่งที่เอามาปรับใช้กับช่องคุณได้เลย เช่น title formula, thumbnail style, content angle, opening hook" />
                                                    {session.whatToSteal && activeWorkspace && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                addPlannerItem({
                                                                    workspaceId: activeWorkspace.id,
                                                                    title: `[Stolen] ${session.channelName || 'Competitor'}: ${session.whatToSteal.slice(0, 80)}`,
                                                                    angle: session.whatToSteal,
                                                                    notes: `จากการวิเคราะห์ช่อง ${session.channelName || session.channelUrl || 'N/A'}\nTitle patterns: ${session.titlePatterns || '-'}\nThumbnail patterns: ${session.thumbnailPatterns || '-'}`,
                                                                    format: 'Long-form',
                                                                });
                                                            }}
                                                            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
                                                        >
                                                            <CalendarDays size={12} /> Add to Planner
                                                        </button>
                                                    )}
                                                </div>

                                                <div>
                                                    <label className={labelClass}>Next Actions</label>
                                                    <textarea value={session.nextActions} onChange={(e) => updateSession(session.id, { nextActions: e.target.value })} rows={2} className={inputClass} placeholder="สิ่งที่ควรทำต่อจาก insight นี้" />
                                                </div>

                                                <p className="text-[10px] text-white/20">Updated: {formatTime(session.updatedAt)}</p>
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
