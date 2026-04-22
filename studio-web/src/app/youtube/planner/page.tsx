'use client';

import { FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, ChevronDown, ChevronUp, Plus, TrendingUp, Trash2 } from 'lucide-react';
import { useUserWorkspaces } from '@/lib/useUserWorkspaces';
import { useYoutubeStrategyStore } from '@/lib/youtube-strategy-store';
import { useYoutubePlannerStore, CONTENT_STATUSES, ContentStatus } from '@/lib/youtube-planner-store';
import { useYoutubePerformanceStore } from '@/lib/youtube-performance-store';

const inputClass = 'w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/40';
const labelClass = 'mb-1.5 block text-xs text-white/45';

const formatOptions = ['Long-form', 'Shorts', 'Live', 'Podcast', 'Community Post'];

function formatTime(ts: number) {
    return new Date(ts).toLocaleString('th-TH');
}

export default function YoutubePlannerPage() {
    const { activeWorkspace } = useUserWorkspaces();

    const { strategies } = useYoutubeStrategyStore();
    const strategy = useMemo(() => {
        if (!activeWorkspace) return null;
        return strategies.find((s) => s.workspaceId === activeWorkspace.id) || null;
    }, [activeWorkspace, strategies]);

    const pillars = strategy?.contentPillars || [];

    const { items, addItem, updateItem, moveStatus, removeItem } = useYoutubePlannerStore();
    const { entries: perfEntries, addEntry: addPerfEntry } = useYoutubePerformanceStore();
    const workspaceItems = items.filter((i) => activeWorkspace && i.workspaceId === activeWorkspace.id);
    const loggedTitles = useMemo(() => new Set(perfEntries.map((e) => e.title)), [perfEntries]);

    const [title, setTitle] = useState('');
    const [pillarId, setPillarId] = useState('');
    const [angle, setAngle] = useState('');
    const [format, setFormat] = useState('Long-form');
    const [targetDate, setTargetDate] = useState('');
    const [hookIdea, setHookIdea] = useState('');
    const [thumbnailIdea, setThumbnailIdea] = useState('');
    const [notes, setNotes] = useState('');
    const [error, setError] = useState('');

    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [filterStatus, setFilterStatus] = useState<ContentStatus | 'all'>('all');

    function resetForm() {
        setTitle(''); setPillarId(''); setAngle('');
        setFormat('Long-form'); setTargetDate('');
        setHookIdea(''); setThumbnailIdea('');
        setNotes(''); setError('');
    }

    function handleAdd(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!activeWorkspace) { setError('สร้าง workspace ก่อนที่หน้า Channels'); return; }
        if (!title.trim()) { setError('กรุณาใส่ชื่อคลิป / หัวข้อ'); return; }
        const pillar = pillars.find((p) => p.id === pillarId);
        addItem({
            workspaceId: activeWorkspace.id,
            pillarId: pillar?.id,
            pillarName: pillar?.name,
            title: title.trim(),
            angle, format, targetDate, hookIdea, thumbnailIdea, notes,
        });
        resetForm();
    }

    const filtered = filterStatus === 'all'
        ? workspaceItems
        : workspaceItems.filter((i) => i.status === filterStatus);

    const statusCounts = CONTENT_STATUSES.map((s) => ({
        ...s,
        count: workspaceItems.filter((i) => i.status === s.value).length,
    }));

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">Content Planner</p>
                <h1 className="mt-2 text-3xl font-black text-white">Content Pipeline</h1>
                <p className="mt-3 max-w-4xl text-sm leading-6 text-white/55">
                    วางแผนคอนเทนต์ล่วงหน้า — ผูกกับ Content Pillars จาก Strategy Canvas ติดตามสถานะ idea → script → filmed → edited → scheduled → published
                </p>
            </div>

            {/* Status pipeline bar */}
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {statusCounts.map((s) => (
                    <button
                        key={s.value}
                        type="button"
                        onClick={() => setFilterStatus(filterStatus === s.value ? 'all' : s.value)}
                        className={`rounded-2xl border p-3 text-left transition ${filterStatus === s.value ? 'border-white/25 bg-white/[0.08]' : 'border-white/10 bg-[#11111f]'}`}
                    >
                        <div className="mb-1 flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                            <span className="text-[10px] uppercase tracking-widest text-white/40">{s.label}</span>
                        </div>
                        <p className="text-xl font-black text-white">{s.count}</p>
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
                {/* Form */}
                <div className="space-y-6">
                    {!activeWorkspace && (
                        <div className="rounded-3xl border border-dashed border-white/10 bg-[#11111f] p-6 text-center shadow-xl">
                            <p className="text-sm text-white/45">สร้าง workspace ที่หน้า <Link href="/youtube/channels" className="text-cyan-200 underline underline-offset-2">Channels</Link> ก่อน</p>
                        </div>
                    )}

                    {activeWorkspace && !strategy && (
                        <div className="rounded-3xl border border-dashed border-white/10 bg-[#11111f] p-6 text-center shadow-xl">
                            <p className="text-sm text-white/45">แนะนำให้วาง <Link href="/youtube/strategy" className="text-purple-200 underline underline-offset-2">Strategy Canvas</Link> ก่อน เพื่อผูก Content Pillars</p>
                            <p className="mt-1 text-xs text-white/30">(สร้างคอนเทนต์โดยไม่มี pillars ก็ได้)</p>
                        </div>
                    )}

                    <form onSubmit={handleAdd} className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300"><Plus size={18} /></div>
                            <div>
                                <h2 className="text-lg font-bold text-white">New Content Idea</h2>
                                <p className="text-xs text-white/35">{activeWorkspace?.name || 'เลือก workspace ก่อน'}</p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <div><label className={labelClass}>Title / หัวข้อคลิป</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="เช่น ทำไมคนเราถึงผัดวันประกันพรุ่ง" /></div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClass}>Content Pillar</label>
                                    <select value={pillarId} onChange={(e) => setPillarId(e.target.value)} className={inputClass}>
                                        <option value="" className="bg-[#161625]">— ไม่ระบุ —</option>
                                        {pillars.map((p) => (
                                            <option key={p.id} value={p.id} className="bg-[#161625]">{p.name || `Pillar (${p.id.slice(-4)})`}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelClass}>Format</label>
                                    <select value={format} onChange={(e) => setFormat(e.target.value)} className={inputClass}>
                                        {formatOptions.map((f) => <option key={f} value={f} className="bg-[#161625]">{f}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div><label className={labelClass}>Angle / มุมนำเสนอ</label><input value={angle} onChange={(e) => setAngle(e.target.value)} className={inputClass} placeholder="มุมที่ทำให้คนอยากคลิก เช่น เรื่องจริงจากงานวิจัย MIT" /></div>

                            <div><label className={labelClass}>Hook Idea</label><input value={hookIdea} onChange={(e) => setHookIdea(e.target.value)} className={inputClass} placeholder="3 วินาทีแรกจะพูดอะไร?" /></div>

                            <div><label className={labelClass}>Thumbnail Idea</label><input value={thumbnailIdea} onChange={(e) => setThumbnailIdea(e.target.value)} className={inputClass} placeholder="ภาพอะไร? ข้อความอะไรบน thumbnail?" /></div>

                            <div><label className={labelClass}>Target Date</label><input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputClass} /></div>

                            <div><label className={labelClass}>Notes</label><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={inputClass} placeholder="โน้ตเพิ่มเติม" /></div>

                            {error && <p className="text-xs text-red-300">{error}</p>}
                            <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:from-cyan-500 hover:to-teal-500"><Plus size={16} />Add to Pipeline</button>
                        </div>
                    </form>
                </div>

                {/* Pipeline list */}
                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-white">Pipeline {filterStatus !== 'all' && <span className="text-sm font-normal text-white/40">· {filterStatus}</span>}</h2>
                        {filterStatus !== 'all' && (
                            <button type="button" onClick={() => setFilterStatus('all')} className="text-xs text-white/40 underline underline-offset-2 hover:text-white/60">Show all</button>
                        )}
                    </div>

                    {filtered.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-8 text-center">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] text-white/35"><CalendarDays size={24} /></div>
                            <h3 className="text-base font-semibold text-white/70">{filterStatus === 'all' ? 'ยังไม่มีคอนเทนต์' : `ไม่มีคอนเทนต์สถานะ "${filterStatus}"`}</h3>
                            <p className="mx-auto mt-2 max-w-md text-sm text-white/40">เริ่มเพิ่ม idea แรกจากฟอร์มด้านซ้าย</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filtered.map((item) => {
                                const isExpanded = expandedId === item.id;
                                const statusInfo = CONTENT_STATUSES.find((s) => s.value === item.status)!;
                                const statusIdx = CONTENT_STATUSES.findIndex((s) => s.value === item.status);
                                const nextStatus = statusIdx < CONTENT_STATUSES.length - 1 ? CONTENT_STATUSES[statusIdx + 1] : null;
                                const prevStatus = statusIdx > 0 ? CONTENT_STATUSES[statusIdx - 1] : null;

                                return (
                                    <div key={item.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <button type="button" onClick={() => setExpandedId(isExpanded ? null : item.id)} className="min-w-0 flex-1 text-left">
                                                <div className="mb-2 flex flex-wrap items-center gap-2">
                                                    <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest" style={{ borderColor: statusInfo.color + '40', backgroundColor: statusInfo.color + '15', color: statusInfo.color }}>
                                                        {statusInfo.label}
                                                    </span>
                                                    {item.pillarName && (
                                                        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/45">{item.pillarName}</span>
                                                    )}
                                                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/35">{item.format}</span>
                                                    {item.targetDate && <span className="text-[10px] text-white/30">{item.targetDate}</span>}
                                                </div>
                                                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                                                {!isExpanded && item.angle && <p className="mt-1 line-clamp-1 text-xs text-white/40">{item.angle}</p>}
                                            </button>
                                            <div className="flex shrink-0 items-center gap-2">
                                                {isExpanded ? <ChevronUp size={14} className="text-white/30" /> : <ChevronDown size={14} className="text-white/30" />}
                                            </div>
                                        </div>

                                        {isExpanded && (
                                            <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
                                                <div className="flex flex-wrap gap-2">
                                                    {prevStatus && (
                                                        <button type="button" onClick={() => moveStatus(item.id, prevStatus.value)} className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] text-white/50 transition hover:bg-white/[0.08]">
                                                            ← {prevStatus.label}
                                                        </button>
                                                    )}
                                                    {nextStatus && (
                                                        <button type="button" onClick={() => moveStatus(item.id, nextStatus.value)} className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition hover:brightness-110" style={{ borderColor: nextStatus.color + '40', backgroundColor: nextStatus.color + '15', color: nextStatus.color }}>
                                                            {nextStatus.label} →
                                                        </button>
                                                    )}
                                                    <button type="button" onClick={() => removeItem(item.id)} className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-200 transition hover:bg-red-500/20"><Trash2 size={12} /></button>
                                                </div>

                                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                    <div>
                                                        <label className={labelClass}>Angle</label>
                                                        <input value={item.angle} onChange={(e) => updateItem(item.id, { angle: e.target.value })} className={inputClass} />
                                                    </div>
                                                    <div>
                                                        <label className={labelClass}>Hook Idea</label>
                                                        <input value={item.hookIdea} onChange={(e) => updateItem(item.id, { hookIdea: e.target.value })} className={inputClass} />
                                                    </div>
                                                    <div>
                                                        <label className={labelClass}>Thumbnail Idea</label>
                                                        <input value={item.thumbnailIdea} onChange={(e) => updateItem(item.id, { thumbnailIdea: e.target.value })} className={inputClass} />
                                                    </div>
                                                    <div>
                                                        <label className={labelClass}>Target Date</label>
                                                        <input type="date" value={item.targetDate} onChange={(e) => updateItem(item.id, { targetDate: e.target.value })} className={inputClass} />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className={labelClass}>Notes</label>
                                                    <textarea value={item.notes} onChange={(e) => updateItem(item.id, { notes: e.target.value })} rows={2} className={inputClass} />
                                                </div>
                                                {item.status === 'published' && !loggedTitles.has(item.title) && activeWorkspace && (
                                                    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-3">
                                                        <div className="flex items-center gap-2">
                                                            <TrendingUp size={13} className="text-emerald-300" />
                                                            <span className="text-xs font-semibold text-emerald-200">คลิปนี้ Published แล้ว — บันทึกผลลัพธ์เลย!</span>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                addPerfEntry({
                                                                    workspaceId: activeWorkspace.id,
                                                                    title: item.title,
                                                                    pillarId: item.pillarId,
                                                                    pillarName: item.pillarName,
                                                                    format: item.format,
                                                                    publishedDate: item.targetDate,
                                                                });
                                                            }}
                                                            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                                                        >
                                                            <Plus size={12} /> สร้าง Performance Log
                                                        </button>
                                                    </div>
                                                )}
                                                {item.status === 'published' && loggedTitles.has(item.title) && (
                                                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.03] px-3 py-2">
                                                        <TrendingUp size={12} className="text-emerald-300/60" />
                                                        <span className="text-[11px] text-emerald-200/50">Performance Log สร้างแล้ว</span>
                                                        <Link href="/youtube/performance" className="ml-auto text-[11px] text-emerald-200 underline underline-offset-2">ดูผล</Link>
                                                    </div>
                                                )}
                                                <p className="text-[10px] text-white/20">Updated: {formatTime(item.updatedAt)}</p>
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
