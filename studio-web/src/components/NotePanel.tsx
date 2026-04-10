'use client';

import { useEffect, useState, useRef, useCallback, DragEvent, ClipboardEvent } from 'react';
import { X, Plus, Tag, Calendar, Trash2, Check, Clock, BookOpen, Maximize2, Search, Pin, ChevronLeft, ChevronRight, ArrowUpDown, ImagePlus } from 'lucide-react';

/* ── Types ──────────────────────────────────────────────── */
type NoteStatus = 'plan' | 'doing' | 'done';
type Note = {
    id: string; title: string; detail: string; checkedLines: number[];
    tags: string[]; status: NoteStatus; dueDate: string | null;
    images: string[]; pinned: boolean;
    createdAt: string; updatedAt: string;
};
type SortKey = 'newest' | 'oldest' | 'dueDate' | 'title';

/* ── Constants ──────────────────────────────────────────── */
const PER_PAGE = 6;
const STATUS_CFG: Record<NoteStatus, { label: string; color: string; bg: string; next: NoteStatus }> = {
    plan:  { label: 'Plan',      color: 'text-blue-400',    bg: 'bg-blue-500/15 border-blue-500/30',     next: 'doing' },
    doing: { label: 'กำลังทำ', color: 'text-amber-400',   bg: 'bg-amber-500/15 border-amber-500/30',   next: 'done'  },
    done:  { label: 'เสร็จแล้ว',color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30', next: 'plan' },
};
const PRESET_TAGS = ['ไอเดีย', 'คลิป', 'งาน', 'ส่วนตัว', 'urgent'];
const CUSTOM_TAG_PALETTE = [
    { cls: 'bg-purple-500/20 text-purple-300 border-purple-500/30', dot: 'bg-purple-400' },
    { cls: 'bg-pink-500/20 text-pink-300 border-pink-500/30',       dot: 'bg-pink-400' },
    { cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',       dot: 'bg-cyan-400' },
    { cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400' },
    { cls: 'bg-orange-500/20 text-orange-300 border-orange-500/30', dot: 'bg-orange-400' },
];
const TAG_COLORS: Record<string, string> = {
    'ไอเดีย': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    'คลิป':   'bg-pink-500/20 text-pink-300 border-pink-500/30',
    'งาน':    'bg-blue-500/20 text-blue-300 border-blue-500/30',
    'ส่วนตัว':'bg-teal-500/20 text-teal-300 border-teal-500/30',
    'urgent': 'bg-red-500/20 text-red-300 border-red-500/30',
};
const DYN_COLORS: Record<string, string> = {};
const tagColor = (t: string) => TAG_COLORS[t] || DYN_COLORS[t] || 'bg-white/10 text-white/60 border-white/20';

/* ── Helpers ────────────────────────────────────────────── */
function formatDue(d: string | null) {
    if (!d) return null;
    const due = new Date(d);
    const now = new Date(); now.setHours(0,0,0,0);
    const diff = Math.ceil((due.getTime() - now.getTime()) / 86400000);
    const dateStr = due.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
    const hasTime = d.includes('T') && d.split('T')[1] !== '00:00';
    const timeStr = hasTime ? ` ${String(due.getHours()).padStart(2,'0')}:${String(due.getMinutes()).padStart(2,'0')} น.` : '';
    return { label: dateStr + timeStr, color: diff < 0 ? 'text-red-400' : diff === 0 ? 'text-amber-400' : 'text-slate-400' };
}
function todayDate() { return new Date().toISOString().split('T')[0]; }
function todayTime() { const n = new Date(); return `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`; }
const SUPABASE_STORAGE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/note-images`;
function imgUrl(f: string) {
    // If already a full URL (from Supabase), use as-is; otherwise build from storage base
    if (f.startsWith('http')) return f;
    return `${SUPABASE_STORAGE}/${f}`;
}

/* ── TagManager ─────────────────────────────────────────── */
function TagManager({ tags, onChange, allAvailable = [] }: { tags: string[]; onChange: (t: string[]) => void; allAvailable?: string[] }) {
    const [adding, setAdding] = useState(false);
    const [val, setVal] = useState('');
    const [selColor, setSelColor] = useState(0);
    const [custom, setCustom] = useState<string[]>([]);
    const [hidden, setHidden] = useState<string[]>([]);
    const [delMode, setDelMode] = useState(false);
    const ref = useRef<HTMLInputElement>(null);
    useEffect(() => { if (adding) ref.current?.focus(); }, [adding]);

    const opts = Array.from(new Set([...PRESET_TAGS, ...custom, ...allAvailable, ...tags])).filter(t => !hidden.includes(t));
    const toggle = (t: string) => onChange(tags.includes(t) ? tags.filter(x => x !== t) : [...tags, t]);
    const remove = (t: string) => { onChange(tags.filter(x => x !== t)); setCustom(p => p.filter(x => x !== t)); setHidden(p => [...p, t]); };
    const commit = () => {
        const t = val.trim(); if (!t) return;
        DYN_COLORS[t] = CUSTOM_TAG_PALETTE[selColor].cls;
        setHidden(p => p.filter(x => x !== t));
        if (!PRESET_TAGS.includes(t)) setCustom(p => p.includes(t) ? p : [...p, t]);
        if (!tags.includes(t)) onChange([...tags, t]);
        setVal(''); setAdding(false); setSelColor(0);
    };

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
                {opts.map(t => {
                    const sel = tags.includes(t);
                    return (
                        <button key={t} type="button" onClick={() => delMode ? remove(t) : toggle(t)}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-medium border transition-all ${
                                delMode ? 'border-red-500/30 text-red-300/70 bg-red-500/10 hover:bg-red-500/25' : sel ? tagColor(t) : 'border-white/10 text-white/35 hover:border-white/30'
                            }`}>
                            {t}
                            {(delMode || sel) && <span className={delMode ? 'text-red-400 ml-0.5' : 'opacity-60 ml-0.5'}>×</span>}
                        </button>
                    );
                })}
            </div>
            {adding && (
                <div className="flex items-center gap-2 flex-wrap bg-white/4 rounded-xl px-3 py-2">
                    <input ref={ref} value={val} onChange={e => setVal(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } if (e.key === 'Escape') setAdding(false); }}
                        placeholder="ชื่อ tag ใหม่..." className="w-28 bg-transparent border-b border-white/20 px-1 py-0.5 text-xs text-white outline-none focus:border-purple-500/50" />
                    <div className="flex gap-1.5 items-center">
                        <span className="text-[9px] text-white/25">สี:</span>
                        {CUSTOM_TAG_PALETTE.map((c, i) => (
                            <button key={i} type="button" onClick={() => setSelColor(i)}
                                className={`w-5 h-5 rounded-full ${c.dot} transition-all ${selColor === i ? 'ring-2 ring-white/50 scale-110' : 'opacity-50 hover:opacity-80'}`} />
                        ))}
                    </div>
                    <button type="button" onClick={commit} className="text-xs text-emerald-400 font-bold px-2">✓ เพิ่ม</button>
                    <button type="button" onClick={() => setAdding(false)} className="text-xs text-white/30 hover:text-white/60">ยกเลิก</button>
                </div>
            )}
            <div className="flex items-center gap-2">
                {!delMode && !adding && (
                    <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] border border-dashed border-white/15 text-white/35 hover:text-purple-400 transition-all">
                        <Plus size={9} /> เพิ่ม tag
                    </button>
                )}
                <button type="button" onClick={() => { setDelMode(!delMode); setAdding(false); }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] border transition-all ${delMode ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'border-white/8 text-white/25 hover:text-red-300/60'}`}>
                    <Trash2 size={9} /> {delMode ? 'เสร็จลบ' : 'ลบ tag'}
                </button>
                {delMode && <span className="text-[10px] text-red-300/50">กด tag ที่ต้องการลบ</span>}
            </div>
        </div>
    );
}

/* ── ImageUploader ──────────────────────────────────────── */
function ImageUploader({ images, onChange }: { images: string[]; onChange: (imgs: string[]) => void }) {
    const [uploading, setUploading] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    const upload = async (file: File) => {
        setUploading(true);
        try {
            const fd = new FormData(); fd.append('file', file);
            const res = await fetch('/api/notes/upload', { method: 'POST', body: fd });
            const data = await res.json();
            if (data.filename) onChange([...images, data.filename]);
        } catch (e) { console.error('Upload failed', e); }
        setUploading(false);
    };

    const handleDrop = (e: DragEvent) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file?.type.startsWith('image/')) upload(file);
    };

    const handlePaste = useCallback((e: ClipboardEvent | Event) => {
        const ce = e as ClipboardEvent;
        const items = ce.clipboardData?.items;
        if (!items) return;
        for (const item of Array.from(items)) {
            if (item.type.startsWith('image/')) {
                const file = item.getAsFile();
                if (file) upload(file);
                break;
            }
        }
    }, [images]);

    useEffect(() => {
        const fn = (e: Event) => handlePaste(e);
        document.addEventListener('paste', fn);
        return () => document.removeEventListener('paste', fn);
    }, [handlePaste]);

    const removeImg = (filename: string) => {
        onChange(images.filter(f => f !== filename));
        fetch('/api/notes/upload', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename }) });
    };

    return (
        <div className="space-y-2">
            {images.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                    {images.map(f => (
                        <div key={f} className="relative group w-20 h-20 rounded-lg overflow-hidden border border-white/10">
                            <img src={imgUrl(f)} alt="" className="w-full h-full object-cover" />
                            <button type="button" onClick={() => removeImg(f)}
                                className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                        </div>
                    ))}
                </div>
            )}
            <div onDrop={handleDrop} onDragOver={e => e.preventDefault()}
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-white/10 hover:border-purple-500/30 rounded-xl px-4 py-3 text-center cursor-pointer hover:bg-white/[0.02] transition-all">
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
                {uploading ? (
                    <p className="text-xs text-purple-400 animate-pulse">กำลังอัพโหลด...</p>
                ) : (
                    <p className="text-[11px] text-white/25"><ImagePlus size={14} className="inline mr-1.5 -mt-0.5" />ลากรูปวาง หรือ คลิกเลือก • <kbd className="px-1 py-0.5 bg-white/8 rounded text-[9px]">Ctrl+V</kbd> วาง Screenshot</p>
                )}
            </div>
        </div>
    );
}

/* ── NoteForm ────────────────────────────────────────────── */
function NoteForm({ onSave, onCancel, initial, allTags = [] }: { onSave: (d: Partial<Note>) => void; onCancel: () => void; initial?: Note; allTags?: string[] }) {
    const [title, setTitle] = useState(initial?.title || '');
    const [detail, setDetail] = useState(initial?.detail || '');
    const [datePart, setDatePart] = useState(() => initial?.dueDate ? initial.dueDate.split('T')[0] : todayDate());
    const [timePart, setTimePart] = useState(() => initial?.dueDate?.includes('T') ? initial.dueDate.split('T')[1].slice(0, 5) : todayTime());
    const [tags, setTags] = useState<string[]>(initial?.tags || []);
    const [images, setImages] = useState<string[]>(initial?.images || []);
    const titleRef = useRef<HTMLInputElement>(null);
    useEffect(() => { titleRef.current?.focus(); }, []);

    const save = () => {
        if (!title.trim()) return;
        onSave({ title, detail, tags, images, dueDate: datePart ? `${datePart}T${timePart}` : null, checkedLines: initial?.checkedLines || [] });
    };

    return (
        <div className="bg-[#12122a] border border-white/10 rounded-2xl p-5 space-y-4 col-span-2">
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{initial ? 'แก้ไข Note' : 'เพิ่ม Note ใหม่'}</p>
            <input ref={titleRef} value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && e.preventDefault()}
                placeholder="ชื่อ / ไอเดีย..." className="w-full bg-transparent text-white placeholder-white/25 text-base font-bold outline-none border-b border-white/10 pb-2 focus:border-purple-500/60 transition-colors" />
            <div>
                <p className="text-[10px] text-white/30 mb-1.5">รายละเอียด — แต่ละบรรทัดกลายเป็น checklist item</p>
                <textarea value={detail} onChange={e => setDetail(e.target.value)} rows={5} placeholder={"วันที่ 1: หัวข้อ...\nวันที่ 2: หัวข้อ..."}
                    className="w-full bg-white/4 rounded-xl px-4 py-3 text-white/80 placeholder-white/20 text-sm outline-none resize-none focus:ring-1 focus:ring-purple-500/30 leading-relaxed" />
            </div>
            {/* Images */}
            <div>
                <p className="text-[10px] text-white/30 mb-1.5">รูปภาพ</p>
                <ImageUploader images={images} onChange={setImages} />
            </div>
            {/* Date + Time 24h */}
            <div className="flex items-center gap-3 bg-white/4 rounded-xl px-4 py-2.5">
                <Calendar size={13} className="text-white/30 shrink-0" />
                <span className="text-[11px] text-white/40 shrink-0">วันที่</span>
                <input type="date" value={datePart} onChange={e => setDatePart(e.target.value)} className="bg-transparent text-xs text-white/70 outline-none [color-scheme:dark] flex-1" />
                <div className="flex items-center gap-1 shrink-0">
                    <input type="number" min={0} max={23} value={parseInt(timePart.split(':')[0])}
                        onChange={e => { const h = Math.max(0,Math.min(23,parseInt(e.target.value)||0)); setTimePart(`${String(h).padStart(2,'0')}:${timePart.split(':')[1]}`); }}
                        className="w-10 bg-white/8 text-white/70 text-xs text-center rounded-lg py-1 outline-none border border-white/10 focus:border-purple-500/40 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                    <span className="text-white/30 font-bold">:</span>
                    <input type="number" min={0} max={59} value={parseInt(timePart.split(':')[1])}
                        onChange={e => { const m = Math.max(0,Math.min(59,parseInt(e.target.value)||0)); setTimePart(`${timePart.split(':')[0]}:${String(m).padStart(2,'0')}`); }}
                        className="w-10 bg-white/8 text-white/70 text-xs text-center rounded-lg py-1 outline-none border border-white/10 focus:border-purple-500/40 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                    <span className="text-white/30 text-[10px]">น.</span>
                </div>
                <button type="button" onClick={() => { setDatePart(todayDate()); setTimePart(todayTime()); }} className="text-white/20 hover:text-amber-400 text-xs">↺</button>
            </div>
            <div>
                <p className="text-[10px] text-white/30 mb-2">Tags</p>
                <TagManager tags={tags} onChange={setTags} allAvailable={allTags} />
            </div>
            <div className="flex gap-2 pt-1">
                <button type="button" onClick={onCancel} className="flex-1 py-2 rounded-xl text-sm text-white/35 border border-white/8 hover:bg-white/5">ยกเลิก</button>
                <button type="button" onClick={save} disabled={!title.trim()}
                    className="flex-[2] py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all">
                    {initial ? 'บันทึก' : '+ เพิ่ม Note'}
                </button>
            </div>
        </div>
    );
}

/* ── NoteDetailModal ─────────────────────────────────────── */
function NoteDetailModal({ note, onClose, onToggleLine, onEdit, onStatusChange, onPin }: {
    note: Note; onClose: () => void; onToggleLine: (id: string, idx: number) => void;
    onEdit: (n: Note) => void; onStatusChange: (id: string, next: NoteStatus) => void; onPin: (id: string) => void;
}) {
    const cfg = STATUS_CFG[note.status] || STATUS_CFG.plan;
    const meta = formatDue(note.dueDate);
    const lines = (note.detail || '').split('\n').filter(l => l.trim());
    const ck = (note.checkedLines || []).filter(i => i < lines.length).length;
    const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
    const handleCheckClick = (idx: number, lineText: string) => {
        navigator.clipboard.writeText(lineText).catch(() => {});
        setCopiedIdx(idx);
        setTimeout(() => setCopiedIdx(null), 1500);
        onToggleLine(note.id, idx);
    };

    useEffect(() => { const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', fn); return () => window.removeEventListener('keydown', fn); }, [onClose]);

    return (<>
        <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm" onClick={onClose} />
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 pointer-events-none">
            <div className="w-full max-w-2xl max-h-[90vh] bg-[#080816] border border-white/12 rounded-2xl flex flex-col shadow-2xl animate-note-pop pointer-events-auto">
                {/* Header */}
                <div className="flex items-start gap-3 px-6 py-5 border-b border-white/8 shrink-0">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2.5 mb-2">
                            <button onClick={() => onStatusChange(note.id, cfg.next)}
                                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border hover:scale-105 transition-all ${cfg.bg} ${cfg.color}`}>
                                {note.status === 'plan' && <BookOpen size={13} />}{note.status === 'doing' && <Clock size={13} />}{note.status === 'done' && <Check size={13} />}
                                {cfg.label}
                            </button>
                            {meta && <span className={`flex items-center gap-1.5 text-xs font-medium ${meta.color}`}><Calendar size={12} />{meta.label}</span>}
                            <button onClick={() => onPin(note.id)} className={`ml-auto p-1.5 rounded-lg transition-all ${note.pinned ? 'text-amber-400 bg-amber-500/15' : 'text-white/20 hover:text-amber-400'}`}>
                                <Pin size={14} className={note.pinned ? 'fill-amber-400' : ''} />
                            </button>
                        </div>
                        <h2 className="text-lg font-bold text-white leading-snug">{note.title}</h2>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                        <button onClick={() => { onEdit(note); onClose(); }}
                            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold border border-purple-500/50 shadow-lg shadow-purple-500/20 transition-all">✏️ แก้ไข</button>
                        <button onClick={onClose} className="p-2.5 rounded-xl bg-red-500/80 hover:bg-red-500 text-white border border-red-400/50 shadow-lg shadow-red-500/20 transition-all"><X size={18} /></button>
                    </div>
                </div>
                {/* Images */}
                {note.images?.length > 0 && (
                    <div className="px-6 pt-3 flex gap-2 flex-wrap shrink-0">
                        {note.images.map(f => (
                            <a key={f} href={imgUrl(f)} target="_blank" rel="noopener" className="w-24 h-24 rounded-lg overflow-hidden border border-white/10 hover:border-purple-500/50 transition-colors block">
                                <img src={imgUrl(f)} alt="" className="w-full h-full object-cover" />
                            </a>
                        ))}
                    </div>
                )}
                {/* Progress */}
                {lines.length > 0 && (
                    <div className="px-6 pt-3 shrink-0">
                        <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-[10px] text-white/30">ความคืบหน้า</span>
                            <span className="text-[10px] text-white/50 font-semibold">{ck}/{lines.length}</span>
                        </div>
                        <div className="h-1 bg-white/8 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-purple-500 to-emerald-500 rounded-full transition-all" style={{ width: `${lines.length ? (ck/lines.length)*100 : 0}%` }} />
                        </div>
                    </div>
                )}
                {/* Checklist */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
                    {lines.length === 0 ? <p className="text-white/25 text-sm text-center py-8">ไม่มีรายละเอียด</p>
                        : lines.map((line, i) => {
                        const checked = (note.checkedLines || []).includes(i);
                        return (
                            <label key={i} className="flex items-start gap-3 cursor-pointer group/item select-none py-1">
                                <button type="button" onClick={() => handleCheckClick(i, line)}
                                    title="คลิกเพื่อ Copy + ขีดค่า"
                                    className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 border-2 transition-all ${checked ? 'bg-emerald-500 border-emerald-500' : 'border-white/20 hover:border-emerald-500/60'}`}>
                                    {checked && <Check size={11} className="text-white" />}
                                </button>
                                <span className={`text-sm leading-relaxed pt-px transition-colors duration-300 ${
                                    copiedIdx === i ? 'text-emerald-400 font-medium' : checked ? 'line-through text-white/25' : 'text-white/80'
                                }`}>
                                    {copiedIdx === i ? '✓ คัดลอกแล้ว' : line}
                                </span>
                            </label>
                        );
                    })}
                </div>
                {/* Tags */}
                {note.tags.length > 0 && (
                    <div className="px-6 py-3 border-t border-white/6 flex flex-wrap gap-1.5 shrink-0">
                        {note.tags.map(t => <span key={t} className={`px-2.5 py-0.5 rounded-full text-[10px] border ${tagColor(t)}`}>{t}</span>)}
                    </div>
                )}
            </div>
        </div>
    </>);
}

/* ── NoteCard ────────────────────────────────────────────── */
function NoteCard({ note, onStatusChange, onDelete, onEdit, onClick, onPin }: {
    note: Note; onStatusChange: (id: string, next: NoteStatus) => void; onDelete: (id: string) => void;
    onEdit: (n: Note) => void; onClick: (n: Note) => void; onPin: (id: string) => void;
}) {
    const cfg = STATUS_CFG[note.status] || STATUS_CFG.plan;
    const meta = formatDue(note.dueDate);
    const isDone = note.status === 'done';
    const lines = (note.detail || '').split('\n').filter(l => l.trim());
    const ck = (note.checkedLines || []).filter(i => i < lines.length).length;

    return (
        <div onClick={() => onClick(note)}
            className={`group relative border rounded-2xl p-4 space-y-2 transition-all cursor-pointer hover:border-white/20 hover:bg-white/[0.03] ${isDone ? 'bg-white/2 border-white/5 opacity-55' : 'bg-[#0f0f22] border-white/8'}`}>
            {/* Pin indicator */}
            {note.pinned && <div className="absolute top-2 right-2 text-amber-400"><Pin size={12} className="fill-amber-400" /></div>}
            {/* Header */}
            <div className="flex items-start gap-2">
                <button onClick={e => { e.stopPropagation(); onStatusChange(note.id, cfg.next); }}
                    className={`shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border hover:scale-105 transition-all mt-0.5 ${cfg.bg} ${cfg.color}`}>
                    {note.status === 'plan' && <BookOpen size={9} />}{note.status === 'doing' && <Clock size={9} />}{note.status === 'done' && <Check size={9} />}
                    {cfg.label}
                </button>
                <p className={`flex-1 text-sm font-semibold leading-snug line-clamp-2 ${isDone ? 'line-through text-white/35' : 'text-white'}`}>{note.title}</p>
            </div>
            {/* Preview images */}
            {note.images?.length > 0 && (
                <div className="flex gap-1.5">
                    {note.images.slice(0, 3).map(f => (
                        <div key={f} className="w-12 h-12 rounded-lg overflow-hidden border border-white/10">
                            <img src={imgUrl(f)} alt="" className="w-full h-full object-cover" />
                        </div>
                    ))}
                    {note.images.length > 3 && <div className="w-12 h-12 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[10px] text-white/30">+{note.images.length - 3}</div>}
                </div>
            )}
            {/* Preview text */}
            {lines.length > 0 && (
                <div className="space-y-0.5 pl-1">
                    {lines.slice(0, 2).map((line, i) => {
                        const checked = (note.checkedLines || []).includes(i);
                        return <p key={i} className={`text-[11px] leading-relaxed truncate ${checked ? 'line-through text-white/20' : 'text-white/45'}`}>{checked ? '✓ ' : '· '}{line}</p>;
                    })}
                    {lines.length > 2 && <p className="text-[10px] text-purple-400/40">+ อีก {lines.length - 2} รายการ {ck > 0 && `(✓${ck}/${lines.length})`}</p>}
                </div>
            )}
            {/* Footer */}
            <div className="flex items-center gap-1 flex-wrap">
                {note.tags.slice(0, 3).map(t => <span key={t} className={`px-1.5 py-0.5 rounded-full text-[9px] border ${tagColor(t)}`}>{t}</span>)}
                {note.tags.length > 3 && <span className="text-[9px] text-white/20">+{note.tags.length - 3}</span>}
                {meta && <span className={`ml-auto flex items-center gap-1 text-[10px] ${meta.color}`}><Calendar size={8} />{meta.label}</span>}
            </div>
            {/* Hover actions */}
            <div className="absolute top-1 right-1 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={e => { e.stopPropagation(); onPin(note.id); }} className={`p-1 rounded-lg hover:bg-amber-500/15 ${note.pinned ? 'text-amber-400' : 'text-white/20 hover:text-amber-400'} transition-colors`}><Pin size={10} className={note.pinned ? 'fill-amber-400' : ''} /></button>
                <button onClick={e => { e.stopPropagation(); onEdit(note); }} className="p-1 rounded-lg hover:bg-white/8 text-white/20 hover:text-white/70 transition-colors text-[10px]">✏️</button>
                <button onClick={e => { e.stopPropagation(); onDelete(note.id); }} className="p-1 rounded-lg hover:bg-red-500/15 text-white/15 hover:text-red-400 transition-colors"><Trash2 size={10} /></button>
            </div>
        </div>
    );
}

/* ── Main Panel ─────────────────────────────────────────── */
export default function NotePanel({ onClose, openWithForm = false }: { onClose: () => void; openWithForm?: boolean }) {
    const [notes, setNotes] = useState<Note[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(openWithForm);
    const [editNote, setEditNote] = useState<Note | null>(null);
    const [detailNote, setDetailNote] = useState<Note | null>(null);
    const [filterStatus, setFilterStatus] = useState<NoteStatus | 'all'>('all');
    const [filterTag, setFilterTag] = useState('all');
    const [allTags, setAllTags] = useState<string[]>([]);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState<SortKey>('newest');

    const load = async () => {
        const data = await fetch('/api/notes').then(r => r.json());
        setNotes(data || []);
        setAllTags(Array.from(new Set<string>((data || []).flatMap((n: Note) => n.tags))));
        setLoading(false);
    };
    useEffect(() => { load(); }, []);
    useEffect(() => {
        const fn = (e: KeyboardEvent) => { if (e.key === 'Escape' && !detailNote) onClose(); };
        window.addEventListener('keydown', fn); return () => window.removeEventListener('keydown', fn);
    }, [onClose, detailNote]);

    const call = (method: string, body: object) => fetch('/api/notes', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const addNote = async (d: Partial<Note>) => { await call('POST', d); setShowForm(false); load(); };
    const updateNote = async (d: Partial<Note>) => { await call('PUT', { ...editNote, ...d }); setEditNote(null); load(); };
    const cycleStatus = async (id: string, next: NoteStatus) => { const n = notes.find(x => x.id === id); if (!n) return; await call('PUT', { ...n, status: next }); load(); };
    const toggleLine = async (id: string, idx: number) => {
        const n = notes.find(x => x.id === id); if (!n) return;
        const cl = n.checkedLines || [];
        const newCl = cl.includes(idx) ? cl.filter(i => i !== idx) : [...cl, idx];
        setNotes(prev => prev.map(x => x.id === id ? { ...x, checkedLines: newCl } : x));
        if (detailNote?.id === id) setDetailNote(prev => prev ? { ...prev, checkedLines: newCl } : prev);
        call('PUT', { ...n, checkedLines: newCl });
    };
    const togglePin = async (id: string) => {
        const n = notes.find(x => x.id === id); if (!n) return;
        await call('PUT', { ...n, pinned: !n.pinned }); load();
    };
    const deleteNote = async (id: string) => { await call('DELETE', { id }); load(); };

    // Filter + Search + Sort
    const searched = notes.filter(n => {
        if (filterStatus !== 'all' && n.status !== filterStatus) return false;
        if (filterTag !== 'all' && !n.tags.includes(filterTag)) return false;
        if (search) {
            const q = search.toLowerCase();
            if (!n.title.toLowerCase().includes(q) && !n.detail.toLowerCase().includes(q) && !n.tags.some(t => t.toLowerCase().includes(q))) return false;
        }
        return true;
    });
    const sorted = [...searched].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        switch (sortBy) {
            case 'oldest': return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            case 'dueDate': return (a.dueDate || '9').localeCompare(b.dueDate || '9');
            case 'title': return a.title.localeCompare(b.title);
            default: return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
    });
    const totalPages = Math.max(1, Math.ceil(sorted.length / PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const paged = sorted.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
    const counts = { all: notes.length, plan: notes.filter(n => n.status === 'plan').length, doing: notes.filter(n => n.status === 'doing').length, done: notes.filter(n => n.status === 'done').length };

    useEffect(() => { setPage(1); }, [filterStatus, filterTag, search, sortBy]);

    return (<>
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" onClick={onClose} />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <div className="w-full max-w-5xl max-h-[90vh] bg-[#090918] border border-white/10 rounded-2xl flex flex-col shadow-2xl shadow-black/70 animate-note-pop pointer-events-auto">

                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/8 shrink-0">
                    <div className="flex items-center gap-2.5">
                        <span className="text-xl">📝</span>
                        <div>
                            <h2 className="text-sm font-bold text-white">Notes & Planning</h2>
                            <p className="text-[10px] text-white/30">{notes.length} รายการ</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {!showForm && !editNote && (
                            <button onClick={() => { setShowForm(true); setEditNote(null); }}
                                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600/80 hover:bg-purple-500 text-white text-xs font-semibold transition-all">
                                <Plus size={14} /> เพิ่ม Note
                            </button>
                        )}
                        <button onClick={onClose} className="p-1.5 rounded-xl text-white/30 hover:text-white hover:bg-white/8"><X size={16} /></button>
                    </div>
                </div>

                {/* Search + Filters + Sort */}
                {!showForm && !editNote && (
                    <div className="px-4 py-3 border-b border-white/6 shrink-0 space-y-2.5">
                        {/* Search + Sort row */}
                        <div className="flex gap-2">
                            <div className="flex-1 relative">
                                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25" />
                                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="ค้นหา note..."
                                    className="w-full bg-white/5 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-white/25 outline-none focus:ring-1 focus:ring-purple-500/40 border border-white/8" />
                            </div>
                            <select value={sortBy} onChange={e => setSortBy(e.target.value as SortKey)}
                                className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-[11px] text-white/60 outline-none [color-scheme:dark] cursor-pointer hover:border-white/20">
                                <option value="newest">ใหม่สุด</option>
                                <option value="oldest">เก่าสุด</option>
                                <option value="dueDate">วันกำหนด</option>
                                <option value="title">ชื่อ A-Z</option>
                            </select>
                        </div>
                        {/* Status filters */}
                        <div className="flex gap-2 flex-wrap">
                            {(['all', 'plan', 'doing', 'done'] as const).map(s => {
                                const on = filterStatus === s;
                                const style = on
                                    ? s === 'all' ? 'bg-white/15 border-white/25 text-white' : s === 'plan' ? 'bg-blue-500/25 border-blue-500/40 text-blue-300' : s === 'doing' ? 'bg-amber-500/25 border-amber-500/40 text-amber-300' : 'bg-emerald-500/25 border-emerald-500/40 text-emerald-300'
                                    : 'border-white/10 text-white/35 hover:border-white/20';
                                const lbl = s === 'all' ? `ทั้งหมด ${counts.all}` : s === 'plan' ? `Plan ${counts.plan}` : s === 'doing' ? `กำลังทำ ${counts.doing}` : `เสร็จ ${counts.done}`;
                                return <button key={s} onClick={() => setFilterStatus(s)} className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all ${style}`}>{lbl}</button>;
                            })}
                        </div>
                        {/* Tag filters */}
                        {allTags.length > 0 && (
                            <div className="flex gap-2 flex-wrap items-center">
                                <Tag size={12} className="text-white/25" />
                                {['all', ...allTags].map(t => (
                                    <button key={t} onClick={() => setFilterTag(t === filterTag && t !== 'all' ? 'all' : t)}
                                        className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-all ${filterTag === t ? (t === 'all' ? 'bg-white/12 border-white/25 text-white/80' : tagColor(t)) : 'border-white/10 text-white/30 hover:border-white/20'}`}>
                                        {t === 'all' ? 'ทั้งหมด' : t}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Content — 2 column grid */}
                <div className="flex-1 overflow-y-auto px-4 py-4">
                    {showForm && !editNote && <NoteForm onSave={addNote} onCancel={() => setShowForm(false)} allTags={allTags} />}
                    {editNote && <NoteForm initial={editNote} onSave={updateNote} onCancel={() => setEditNote(null)} allTags={allTags} />}
                    {!showForm && !editNote && (
                        loading ? <div className="flex items-center justify-center py-16 text-white/20 text-sm">กำลังโหลด...</div>
                        : sorted.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 gap-3 text-white/20">
                                <span className="text-5xl">📋</span>
                                <p className="text-sm">{notes.length === 0 ? 'ยังไม่มี note — กด + เพิ่ม Note เลย!' : 'ไม่พบ note ที่ตรงกับ filter/search'}</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-3">
                                {paged.map(note => (
                                    <NoteCard key={note.id} note={note}
                                        onStatusChange={cycleStatus} onDelete={deleteNote} onPin={togglePin}
                                        onEdit={n => { setEditNote(n); setShowForm(false); }}
                                        onClick={n => setDetailNote(n)} />
                                ))}
                            </div>
                        )
                    )}
                </div>

                {/* Pagination + Footer */}
                <div className="px-4 py-2.5 border-t border-white/6 shrink-0 flex items-center justify-between">
                    {/* Pagination */}
                    {!showForm && !editNote && totalPages > 1 ? (
                        <div className="flex items-center gap-1.5">
                            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={safePage <= 1}
                                className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-white/8 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"><ChevronLeft size={14} /></button>
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                                <button key={p} onClick={() => setPage(p)}
                                    className={`w-7 h-7 rounded-lg text-xs font-medium transition-all ${p === safePage ? 'bg-purple-600 text-white' : 'text-white/30 hover:bg-white/8 hover:text-white/60'}`}>{p}</button>
                            ))}
                            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages}
                                className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-white/8 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"><ChevronRight size={14} /></button>
                        </div>
                    ) : <div />}
                    <p className="text-[10px] text-white/20">
                        <kbd className="px-1.5 py-0.5 bg-white/8 rounded font-mono text-white/30">N</kbd> เปิด/ปิด&nbsp;•&nbsp;
                        <kbd className="px-1.5 py-0.5 bg-white/8 rounded font-mono text-white/30">Alt+N</kbd> Note ใหม่
                    </p>
                </div>
            </div>
        </div>

        {/* Detail Modal */}
        {detailNote && (
            <NoteDetailModal note={notes.find(n => n.id === detailNote.id) || detailNote}
                onClose={() => setDetailNote(null)} onToggleLine={toggleLine} onPin={togglePin}
                onEdit={n => { setDetailNote(null); setEditNote(n); setShowForm(false); }}
                onStatusChange={async (id, next) => { await cycleStatus(id, next); }} />
        )}
    </>);
}
