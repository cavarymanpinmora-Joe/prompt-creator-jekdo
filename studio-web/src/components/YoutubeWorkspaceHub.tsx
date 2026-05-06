'use client';

import { FormEvent, useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Plus, Target, UploadCloud, UserRound, Users, Youtube } from 'lucide-react';
import { useYoutubeWorkspaceStore, YoutubeWorkspaceKind, YoutubeWorkspaceStage } from '@/lib/youtube-store';
import { useAuthUser } from '@/lib/useAuthUser';
import YoutubeConnectButton from '@/components/YoutubeConnectButton';

const stageOptions: Array<{ value: YoutubeWorkspaceStage; label: string }> = [
    { value: 'idea', label: 'Idea' },
    { value: 'building', label: 'Building' },
    { value: 'active', label: 'Active' },
];

const inputClass = 'w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition focus:border-red-400/40';
const selectClass = inputClass;
const labelClass = 'mb-1.5 block text-xs text-white/45';

function formatDateTime(ts?: number) {
    if (!ts) return '—';
    return new Date(ts).toLocaleString('th-TH');
}

export default function YoutubeWorkspaceHub() {
    const { userId } = useAuthUser();
    const {
        workspaces: allWorkspaces,
        activeWorkspaceId,
        setActiveWorkspace,
        addWorkspace,
        updateWorkspace,
        removeWorkspace,
    } = useYoutubeWorkspaceStore();

    const workspaces = useMemo(
        () => allWorkspaces.filter((w) => !w.userId || w.userId === userId),
        [allWorkspaces, userId]
    );

    const [name, setName] = useState('');
    const [url, setUrl] = useState('');
    const [handle, setHandle] = useState('');
    const [niche, setNiche] = useState('');
    const [kind, setKind] = useState<YoutubeWorkspaceKind>('mine');
    const [stage, setStage] = useState<YoutubeWorkspaceStage>('idea');
    const [language, setLanguage] = useState('');
    const [targetAudience, setTargetAudience] = useState('');
    const [positioning, setPositioning] = useState('');
    const [primaryGoal, setPrimaryGoal] = useState('');
    const [uploadCadence, setUploadCadence] = useState('');
    const [notes, setNotes] = useState('');
    const [error, setError] = useState('');

    const activeWorkspace = useMemo(
        () => workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0] || null,
        [activeWorkspaceId, workspaces]
    );

    const myCount = workspaces.filter((w) => w.kind === 'mine').length;
    const compCount = workspaces.filter((w) => w.kind === 'competitor').length;
    const analyzedCount = workspaces.filter((w) => w.lastAnalyzedAt).length;
    const uploadedCount = workspaces.filter((w) => w.lastUploadedAt).length;

    function resetForm() {
        setName(''); setUrl(''); setHandle(''); setNiche('');
        setKind('mine'); setStage('idea'); setLanguage('');
        setTargetAudience(''); setPositioning('');
        setPrimaryGoal(''); setUploadCadence('');
        setNotes(''); setError('');
    }

    function handleCreate(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!name.trim()) { setError('กรุณาใส่ชื่อ workspace หรือชื่อ channel'); return; }
        addWorkspace({ name: name.trim(), userId, url, handle, niche, kind, stage, language, targetAudience, positioning, primaryGoal, uploadCadence, notes });
        resetForm();
    }

    const syncedWorkspace = useMemo(
        () => workspaces.find((w) => w.youtubeChannelId),
        [workspaces]
    );

    return (
        <div className="space-y-6">
            {/* YouTube Connection */}
            <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-500/15 text-red-300"><Youtube size={18} /></div>
                    <div>
                        <h2 className="text-lg font-bold text-white">เชื่อมต่อช่อง YouTube</h2>
                        <p className="text-xs text-white/35">เชื่อมต่อแล้วระบบจะสร้าง Workspace อัตโนมัติ</p>
                    </div>
                </div>
                <YoutubeConnectButton />
                {syncedWorkspace && (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] px-4 py-2.5">
                        <CheckCircle2 size={14} className="text-emerald-300" />
                        <span className="text-xs text-emerald-200">Workspace "{syncedWorkspace.name}" ถูกสร้างอัตโนมัติและตั้งเป็น Active แล้ว</span>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">My Channels</p>
                    <p className="mt-2 text-2xl font-black text-white">{myCount}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Competitors</p>
                    <p className="mt-2 text-2xl font-black text-white">{compCount}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Analyzed</p>
                    <p className="mt-2 text-2xl font-black text-white">{analyzedCount}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11111f] p-4">
                    <p className="text-[11px] uppercase tracking-widest text-white/30">Uploaded</p>
                    <p className="mt-2 text-2xl font-black text-white">{uploadedCount}</p>
                </div>
            </div>

            {/* Manual Create (collapsible) */}
            <details className="group">
                <summary className="cursor-pointer rounded-2xl border border-white/10 bg-[#11111f] p-4 text-sm font-semibold text-white/60 transition hover:bg-white/[0.04]">
                    <span className="ml-1">สร้าง Workspace เพิ่มเติมด้วยตนเอง (เช่น ช่องคู่แข่ง)</span>
                </summary>
            <div className="mt-4 grid grid-cols-1 gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
                <form onSubmit={handleCreate} className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-500/15 text-red-300"><Plus size={18} /></div>
                        <div>
                            <h2 className="text-lg font-bold text-white">Create Workspace</h2>
                            <p className="text-xs text-white/35">สร้างช่องของตัวเองหรือช่องคู่แข่งไว้ในระบบ</p>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div><label className={labelClass}>ชื่อ Workspace / Channel</label><input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="เช่น ช่องเรื่องเล่าจิตวิทยา" /></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className={labelClass}>ประเภท</label>
                                <select value={kind} onChange={(e) => setKind(e.target.value as YoutubeWorkspaceKind)} className={selectClass}>
                                    <option value="mine" className="bg-[#161625]">ช่องของฉัน</option>
                                    <option value="competitor" className="bg-[#161625]">ช่องคู่แข่ง</option>
                                </select>
                            </div>
                            <div><label className={labelClass}>Stage</label>
                                <select value={stage} onChange={(e) => setStage(e.target.value as YoutubeWorkspaceStage)} className={selectClass}>
                                    {stageOptions.map((o) => <option key={o.value} value={o.value} className="bg-[#161625]">{o.label}</option>)}
                                </select>
                            </div>
                        </div>
                        <div><label className={labelClass}>Channel URL</label><input value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} placeholder="https://www.youtube.com/@example" /></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className={labelClass}>Handle</label><input value={handle} onChange={(e) => setHandle(e.target.value)} className={inputClass} placeholder="@example" /></div>
                            <div><label className={labelClass}>Niche</label><input value={niche} onChange={(e) => setNiche(e.target.value)} className={inputClass} placeholder="จิตวิทยา, finance" /></div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className={labelClass}>Language</label><input value={language} onChange={(e) => setLanguage(e.target.value)} className={inputClass} placeholder="Thai, English" /></div>
                            <div><label className={labelClass}>Upload Cadence</label><input value={uploadCadence} onChange={(e) => setUploadCadence(e.target.value)} className={inputClass} placeholder="3 videos / week" /></div>
                        </div>
                        <div><label className={labelClass}>Target Audience</label><input value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} className={inputClass} placeholder="วัยทำงาน 25-34, คนเริ่มทำธุรกิจ" /></div>
                        <div><label className={labelClass}>Positioning</label><input value={positioning} onChange={(e) => setPositioning(e.target.value)} className={inputClass} placeholder="ช่องความรู้สั้น เข้าใจง่าย ใช้ได้จริง" /></div>
                        <div><label className={labelClass}>Primary Goal</label><input value={primaryGoal} onChange={(e) => setPrimaryGoal(e.target.value)} className={inputClass} placeholder="โต subscribers, ปั้น leads, ขายสินค้า" /></div>
                        <div><label className={labelClass}>Notes</label><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={inputClass} placeholder="จุดแข็ง, จุดอ่อน, format ที่สนใจ" /></div>
                        {error && <p className="text-xs text-red-300">{error}</p>}
                        <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-pink-600 px-4 py-3 text-sm font-semibold text-white transition hover:from-red-500 hover:to-pink-500"><Plus size={16} />สร้าง Workspace</button>
                    </div>
                </form>

                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <h2 className="mb-4 text-lg font-bold text-white">Workspace List</h2>
                    {workspaces.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-8 text-center">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] text-white/35"><Users size={24} /></div>
                            <h3 className="text-base font-semibold text-white/70">ยังไม่มี Workspace</h3>
                            <p className="mx-auto mt-2 max-w-xl text-sm text-white/40">สร้างช่องของคุณเองก่อน 1 ช่อง แล้วค่อยเพิ่มช่องคู่แข่ง</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
                            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                                {workspaces.map((w) => {
                                    const isActive = w.id === (activeWorkspace?.id || '');
                                    return (
                                        <button key={w.id} type="button" onClick={() => setActiveWorkspace(w.id)}
                                            className={`w-full rounded-2xl border p-4 text-left transition ${isActive ? 'border-red-500/40 bg-red-500/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.05]'}`}>
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[10px] uppercase tracking-widest text-white/45">
                                                        {w.kind === 'mine' ? <UserRound size={12} /> : <Target size={12} />}
                                                        {w.kind === 'mine' ? 'Mine' : 'Competitor'}
                                                    </div>
                                                    <p className="truncate text-sm font-semibold text-white">{w.name}</p>
                                                    <p className="mt-1 truncate text-xs text-white/35">{w.handle || w.url || 'ยังไม่มี URL'}</p>
                                                </div>
                                                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] text-white/40">{w.stage}</span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {activeWorkspace && (
                                <div className="space-y-4">
                                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                            <div>
                                                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-xs text-red-200">
                                                    {activeWorkspace.kind === 'mine' ? 'My Channel Workspace' : 'Competitor Workspace'}
                                                </div>
                                                <h3 className="text-2xl font-black text-white">{activeWorkspace.name}</h3>
                                                <p className="mt-2 text-sm text-white/45">{activeWorkspace.url || 'ยังไม่ได้ใส่ channel URL'}</p>
                                            </div>
                                            <button type="button" onClick={() => removeWorkspace(activeWorkspace.id)} className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-200 transition hover:bg-red-500/20">ลบ Workspace</button>
                                        </div>

                                        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
                                            <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                                                <p className="text-[11px] uppercase tracking-widest text-white/30">Handle</p>
                                                <p className="mt-1 text-sm font-semibold text-white">{activeWorkspace.handle || '—'}</p>
                                            </div>
                                            <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                                                <p className="text-[11px] uppercase tracking-widest text-white/30">Niche</p>
                                                <p className="mt-1 text-sm font-semibold text-white">{activeWorkspace.niche || '—'}</p>
                                            </div>
                                            <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                                                <p className="text-[11px] uppercase tracking-widest text-white/30">Language</p>
                                                <p className="mt-1 text-sm font-semibold text-white">{activeWorkspace.language || '—'}</p>
                                            </div>
                                            <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                                                <p className="text-[11px] uppercase tracking-widest text-white/30">Stage</p>
                                                <select value={activeWorkspace.stage} onChange={(e) => updateWorkspace(activeWorkspace.id, { stage: e.target.value as YoutubeWorkspaceStage })} className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 text-sm text-white outline-none">
                                                    {stageOptions.map((o) => <option key={o.value} value={o.value} className="bg-[#161625]">{o.label}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                                        <h4 className="mb-3 text-sm font-bold text-white">Channel Strategy</h4>
                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                            <div>
                                                <label className={labelClass}>Target Audience</label>
                                                <input value={activeWorkspace.targetAudience || ''} onChange={(e) => updateWorkspace(activeWorkspace.id, { targetAudience: e.target.value })} className={inputClass} placeholder="วัยทำงาน 25-34" />
                                            </div>
                                            <div>
                                                <label className={labelClass}>Upload Cadence</label>
                                                <input value={activeWorkspace.uploadCadence || ''} onChange={(e) => updateWorkspace(activeWorkspace.id, { uploadCadence: e.target.value })} className={inputClass} placeholder="3 videos / week" />
                                            </div>
                                            <div>
                                                <label className={labelClass}>Positioning</label>
                                                <input value={activeWorkspace.positioning || ''} onChange={(e) => updateWorkspace(activeWorkspace.id, { positioning: e.target.value })} className={inputClass} placeholder="ช่องความรู้สั้น ใช้ได้จริง" />
                                            </div>
                                            <div>
                                                <label className={labelClass}>Primary Goal</label>
                                                <input value={activeWorkspace.primaryGoal || ''} onChange={(e) => updateWorkspace(activeWorkspace.id, { primaryGoal: e.target.value })} className={inputClass} placeholder="โต subscribers, ขายสินค้า" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                                        <h4 className="mb-3 text-sm font-bold text-white">Activity</h4>
                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                            <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                                                <p className="text-[11px] uppercase tracking-widest text-white/30">Created</p>
                                                <p className="mt-1 text-xs text-white/55">{formatDateTime(activeWorkspace.createdAt)}</p>
                                            </div>
                                            <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                                                <p className="text-[11px] uppercase tracking-widest text-white/30">Last Analyzed</p>
                                                <p className="mt-1 text-xs text-white/55">{formatDateTime(activeWorkspace.lastAnalyzedAt)}</p>
                                            </div>
                                            <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                                                <p className="text-[11px] uppercase tracking-widest text-white/30">Last Uploaded</p>
                                                <p className="mt-1 text-xs text-white/55">{formatDateTime(activeWorkspace.lastUploadedAt)}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                                        <label className={labelClass}>Notes</label>
                                        <textarea value={activeWorkspace.notes} onChange={(e) => updateWorkspace(activeWorkspace.id, { notes: e.target.value })} rows={4} className={inputClass} />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
            </details>
        </div>
    );
}
